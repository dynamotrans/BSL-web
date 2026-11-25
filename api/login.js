import { checkLogin, makeToken, leerAcceso, guardarAcceso, verificarTotp, sha256, send } from './_lib.js';

// Entrada al panel: usuario + clave y, si la cuenta tiene Google Authenticator, el código de 6 cifras
// (o un código de emergencia). Sin código, responde {need2fa: true} para que el panel lo pida.
const fails = new Map(); // intentos fallidos por IP (por instancia)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const f = fails.get(ip) || { n: 0, t: 0 };
  if (f.n >= 8 && Date.now() - f.t < 15 * 60e3) return send(res, 429, { error: 'Demasiados intentos. Espera 15 minutos.' });
  const fallo = async (msg) => { fails.set(ip, { n: f.n + 1, t: Date.now() }); await new Promise((r) => setTimeout(r, 700)); return send(res, 401, { error: msg }); };
  const { user, key, code } = req.body || {};
  const role = await checkLogin(user, key);
  if (!role) return fallo('Usuario o clave incorrectos.');
  const a = await leerAcceso(true), c = a.usuarios[role];
  if (c && c.totp) {
    if (!code) return send(res, 200, { need2fa: true });
    const ahora = Date.now();
    if (c.fallos && c.fallos.n >= 10 && ahora - c.fallos.t < 15 * 60e3) return send(res, 429, { error: 'Demasiados códigos incorrectos. Espera 15 minutos.' });
    const paso = verificarTotp(c.totp, code, c.ultimoPaso, ahora);
    const i = paso ? -1 : (c.recup || []).indexOf(sha256(String(code).trim().toLowerCase()));
    if (!paso && i < 0) { c.fallos = { n: (c.fallos && ahora - c.fallos.t < 15 * 60e3 ? c.fallos.n : 0) + 1, t: ahora }; await guardarAcceso(a); return fallo('Código incorrecto. Mira el código actual en Google Authenticator.'); }
    if (paso) c.ultimoPaso = paso; else c.recup.splice(i, 1);
    delete c.fallos;
    await guardarAcceso(a);
    fails.delete(ip);
    return send(res, 200, { token: await makeToken(role), role, emergenciaRestantes: paso ? undefined : c.recup.length });
  }
  fails.delete(ip);
  return send(res, 200, { token: await makeToken(role), role });
}
