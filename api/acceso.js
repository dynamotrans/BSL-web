import { recuperacionActiva, isAuthed, leerAcceso, guardarAcceso, rotarSesiones, hashClave, nuevoTotp, verificarTotp, codigosEmergencia, ROLES, blobReady, send } from './_lib.js';

// Ajustes → «Acceso y seguridad» (solo administrador): usuario y clave de cada cuenta y Google Authenticator.
// Lo que cambia la seguridad (clave nueva, activar o quitar el código) cierra todas las sesiones abiertas.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!blobReady()) return send(res, 503, { error: 'Almacén no conectado' });
  if ((await isAuthed(req)) !== 'admin') return send(res, 403, { error: 'Solo el administrador puede cambiar el acceso.' });
  const a = await leerAcceso(true);
  const cuenta = (rol) => a.usuarios[rol] || (a.usuarios[rol] = {});

  if (req.method === 'GET') {
    return send(res, 200, { recuperacion: !!recuperacionActiva(a), cuentas: ROLES.map((rol) => { const c = a.usuarios[rol] || {}; return { rol, user: c.user || '', claveNueva: !!c.clave, totp: !!c.totp, emergencia: (c.recup || []).length }; }) });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const b = req.body || {}, rol = b.rol;
  if (!ROLES.includes(rol)) return send(res, 400, { error: 'Cuenta no válida' });
  const c = cuenta(rol);

  if (b.op === 'clave') {
    const user = String(b.user || '').trim().toLowerCase(), nueva = String(b.nueva || '');
    if (!/^[a-z0-9._@-]{3,40}$/.test(user)) return send(res, 400, { error: 'Usuario: de 3 a 40 letras o números, sin espacios.' });
    if (nueva.trim() !== nueva || nueva.length < 10) return send(res, 400, { error: 'La clave tiene que tener al menos 10 caracteres (sin espacios al principio ni al final).' });
    const otro = a.usuarios[rol === 'admin' ? 'lectura' : 'admin'];
    if (otro && otro.user === user) return send(res, 400, { error: 'Ese usuario ya lo usa la otra cuenta.' });
    c.user = user; c.clave = hashClave(nueva);
    rotarSesiones(a); await guardarAcceso(a);
    return send(res, 200, { ok: true, salir: true });
  }
  if (b.op === 'totp-preparar') {
    const user = String(b.user || c.user || '').trim().toLowerCase();
    if (!/^[a-z0-9._@-]{3,40}$/.test(user)) return send(res, 400, { error: 'Escribe el usuario de esa cuenta.' });
    if (!c.clave) c.user = user; // con la clave de siempre, el usuario solo sirve para la etiqueta de la app
    a.pendiente = a.pendiente || {};
    a.pendiente[rol] = { totp: nuevoTotp(), t: Date.now() };
    await guardarAcceso(a);
    const etiqueta = encodeURIComponent('BSL Panel:' + user);
    return send(res, 200, { secret: a.pendiente[rol].totp, uri: 'otpauth://totp/' + etiqueta + '?secret=' + a.pendiente[rol].totp + '&issuer=' + encodeURIComponent('BSL Panel') + '&digits=6&period=30' });
  }
  if (b.op === 'totp-confirmar') {
    const p = a.pendiente && a.pendiente[rol];
    if (!p || Date.now() - p.t > 30 * 60e3) return send(res, 400, { error: 'El código QR ha caducado. Vuelve a empezar.' });
    const paso = verificarTotp(p.totp, b.code, 0);
    if (!paso) return send(res, 400, { error: 'Ese código no coincide. Escribe el que sale ahora en la app (cambia cada 30 s).' });
    const em = codigosEmergencia();
    c.totp = p.totp; c.ultimoPaso = paso; c.recup = em.hashes; delete a.pendiente[rol]; delete c.fallos;
    rotarSesiones(a); await guardarAcceso(a);
    return send(res, 200, { ok: true, codigos: em.plano, salir: true });
  }
  if (b.op === 'totp-quitar') {
    delete c.totp; delete c.recup; delete c.ultimoPaso; delete c.fallos;
    rotarSesiones(a); await guardarAcceso(a);
    return send(res, 200, { ok: true, salir: true });
  }
  if (b.op === 'emergencia') {
    if (!c.totp) return send(res, 400, { error: 'Esa cuenta no tiene Google Authenticator.' });
    const em = codigosEmergencia(); c.recup = em.hashes; await guardarAcceso(a);
    return send(res, 200, { ok: true, codigos: em.plano });
  }
  return send(res, 400, { error: 'Operación no válida' });
}
