// Utilidades compartidas por las funciones de /api (los archivos con "_" no se publican como ruta).
import crypto from 'node:crypto';

import { get, put } from '@vercel/blob';

// Acceso al panel. Al principio vale la clave de siempre (solo su SHA-256, aquí abajo). Desde Ajustes → «Acceso y
// seguridad» se cambia usuario y clave (se guarda con scrypt) y se activa Google Authenticator, todo en
// privado/acceso.json del almacén. Ese archivo también guarda el secreto con el que se firman las sesiones:
// cambiarlo cierra todas las sesiones abiertas.
const ADMIN_HASH = process.env.BSL_ADMIN_HASH || '10e13f83f1e159976fd32f265d70210c0e6baff1a783ce3c497236cfdc9aed27';
// Usuario de solo lectura (comercial): ve todo el panel pero no puede cambiar nada.
const READER_HASH = process.env.BSL_READER_HASH || 'e1cafaf62ccfc07055968f6922daf7805853468cd2bf539e7a485a65ff751ede';
// Secreto de respaldo para firmar la sesión mientras no exista privado/acceso.json.
const SECRET = process.env.BSL_SESSION_SECRET || 'VYpIzBHwkBcdYIC0eofkEYkTY2ByxN8PA5iCZfei';
const SESSION_HOURS = 12;

export const DATA_PATH = 'datos/habitaciones.json';
export const GESTION_PATH = 'privado/gestion.json';
export const ACCESO_PATH = 'privado/acceso.json';
export const ROLES = ['admin', 'lectura'];

const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export { sha256 };

/* ---------- privado/acceso.json (con caché de 20 s por instancia) ---------- */
let cache = null, cacheT = 0;
export async function leerAcceso(fresco) {
  if (!fresco && cache && Date.now() - cacheT < 20e3) return cache;
  let a = {};
  if (blobReady()) {
    try {
      const r = await get(ACCESO_PATH, { access: 'private', useCache: false });
      if (r && r.statusCode === 200) a = JSON.parse((await readStream(r.stream)).toString('utf8'));
    } catch (e) { if (!(e && /not.?found/i.test(e.name + e.message))) throw e; }
  }
  if (!a.usuarios) a.usuarios = {};
  cache = a; cacheT = Date.now();
  return a;
}
export async function guardarAcceso(a) {
  await put(ACCESO_PATH, JSON.stringify(a), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  cache = a; cacheT = Date.now();
}
// Nuevo secreto de sesiones: todas las sesiones abiertas dejan de valer
export function rotarSesiones(a) { a.secreto = crypto.randomBytes(32).toString('hex'); }
async function firma(t) { const a = await leerAcceso(); return crypto.createHmac('sha256', a.secreto || SECRET).update(t).digest('hex'); }

/* ---------- Claves (scrypt) ---------- */
export function hashClave(k) {
  const salt = crypto.randomBytes(16).toString('hex');
  return 'scrypt$' + salt + '$' + crypto.scryptSync(String(k), salt, 32).toString('hex');
}
function verificarClave(k, h) {
  const m = /^scrypt\$([0-9a-f]+)\$([0-9a-f]{64})$/.exec(h || '');
  return !!m && same(crypto.scryptSync(String(k), m[1], 32).toString('hex'), m[2]);
}
// Rol ('admin' | 'lectura') si usuario y clave son correctos; si no, false
export async function checkLogin(user, key) {
  if (typeof user !== 'string' || typeof key !== 'string') return false;
  const u = user.trim().toLowerCase(), k = key.trim(), a = await leerAcceso();
  for (const rol of ROLES) {
    const c = a.usuarios[rol];
    if (c && c.clave) { if (c.user === u && verificarClave(k, c.clave)) return rol; }
    else if (same(sha256(u + ':' + k), rol === 'admin' ? ADMIN_HASH : READER_HASH)) return rol;
  }
  // Recuperación si el administrador olvida la clave: variable BSL_RECUPERAR_CLAVE en Vercel (no en el código).
  // Solo vale para el administrador y solo si tiene Google Authenticator activado (el código sigue siendo obligatorio).
  const rec = recuperacionActiva(a), ad = a.usuarios.admin || {};
  if (rec && (!ad.user || ad.user === u) && same(sha256(k), rec)) return 'admin';
  return false;
}
// Clave temporal de recuperación puesta por Claude (solo su SHA-256; caduca sola). Quitar al cambiar la clave en Ajustes.
const RECUPERAR_TEMPORAL = { hash: '7f16c2d9400327f5bf39922c4bee08e66ee9331491be0daeb96b87c83ac90e0b', hasta: '2026-12-03T23:59:59Z' };
// Devuelve el SHA-256 de la clave de recuperación válida ahora mismo, o '' si no hay ninguna
export function recuperacionActiva(a) {
  if (!(a && a.usuarios && a.usuarios.admin && a.usuarios.admin.totp)) return '';
  const r = String(process.env.BSL_RECUPERAR_CLAVE || '').trim();
  if (r.length >= 10) return sha256(r);
  return RECUPERAR_TEMPORAL.hash && new Date() < new Date(RECUPERAR_TEMPORAL.hasta) ? RECUPERAR_TEMPORAL.hash : '';
}

/* ---------- Google Authenticator (TOTP, RFC 6238: SHA-1, 6 cifras, 30 s) ---------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function nuevoTotp() {
  let bits = '', out = '';
  for (const x of crypto.randomBytes(20)) bits += x.toString(2).padStart(8, '0');
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32(s) {
  let bits = ''; const out = [];
  for (const ch of String(s).toUpperCase()) { const v = B32.indexOf(ch); if (v >= 0) bits += v.toString(2).padStart(5, '0'); }
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function hotp(key, n) {
  const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(n));
  const h = crypto.createHmac('sha1', key).update(c).digest(), o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0');
}
// Devuelve el paso de tiempo del código si es válido (admite ±30 s y nunca el mismo código dos veces), o 0
export function verificarTotp(secret, code, ultimo, ahora) {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return 0;
  const key = b32(secret), t = Math.floor((ahora || Date.now()) / 30000);
  for (const d of [0, -1, 1]) if (t + d > (ultimo || 0) && same(hotp(key, t + d), c)) return t + d;
  return 0;
}
export { hotp as _hotp, b32 as _b32 };
// Códigos de emergencia (un solo uso): se enseñan una vez y se guarda solo su SHA-256
export function codigosEmergencia() {
  const plano = Array.from({ length: 8 }, () => { const h = crypto.randomBytes(4).toString('hex'); return h.slice(0, 4) + '-' + h.slice(4); });
  return { plano, hashes: plano.map((x) => sha256(x)) };
}

/* ---------- Sesión: caducidad.rol.firma (a = admin, r = solo lectura) ---------- */
export async function makeToken(role) {
  const exp = Date.now() + SESSION_HOURS * 3600e3, r = role === 'admin' ? 'a' : 'r';
  return exp + '.' + r + '.' + (await firma(exp + '.' + r));
}
// Rol de la sesión ('admin' | 'lectura') o false si no hay sesión válida
export async function isAuthed(req) {
  const m = /^Bearer (\d+)\.([ar])\.([0-9a-f]{64})$/.exec(req.headers.authorization || '');
  if (!m || +m[1] < Date.now() || !same(await firma(m[1] + '.' + m[2]), m[3])) return false;
  return m[2] === 'a' ? 'admin' : 'lectura';
}
export const canWrite = async (req) => (await isAuthed(req)) === 'admin';
export const READONLY_MSG = 'Tu usuario es de solo lectura: no puede cambiar nada.';

export function blobReady() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

export async function readStream(stream) {
  const chunks = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks);
}

export function send(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(JSON.stringify(body));
}

// Comprueba que los datos de habitaciones tienen la forma esperada antes de guardarlos
export function cleanData(data) {
  if (!data || !Array.isArray(data.rooms) || data.rooms.length > 30) return null;
  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  const num = (v) => (Number.isFinite(+v) ? +v : 0);
  const iso = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const okUrl = (u) => typeof u === 'string' && (/^images\/[\w.-]+$/.test(u) || /^\/api\/foto\?p=fotos\/[\w.-]+$/.test(u));
  const rooms = data.rooms.map((r, i) => ({
    id: str(r.id || 'h' + (i + 1), 20),
    num: num(r.num) || i + 1,
    nombre: str(r.nombre, 80),
    activa: Boolean(r.activa),
    precio: num(r.precio),
    // Precio por curso: { "2027": 360, … } (año en que empieza el curso)
    preciosCurso: Object.fromEntries(Object.entries(r.preciosCurso && typeof r.preciosCurso === 'object' ? r.preciosCurso : {})
      .filter(([y, p]) => /^20\d\d$/.test(y) && +p > 0 && +p < 10000).slice(0, 12).map(([y, p]) => [y, Math.round(+p * 100) / 100])),
    gastos: num(r.gastos),
    fotosIA: Boolean(r.fotosIA),
    m2: num(r.m2),
    cama: ['90', '105', '110', '120', '135', '140', '150'].includes(String(r.cama)) ? String(r.cama) : '140',
    descripcion: str(r.descripcion, 1200),
    equipamiento: (Array.isArray(r.equipamiento) ? r.equipamiento : []).slice(0, 30).map((x) => str(x, 120)),
    fotos: (Array.isArray(r.fotos) ? r.fotos : []).filter(okUrl).slice(0, 20),
    intervalos: (Array.isArray(r.intervalos) ? r.intervalos : []).slice(0, 300)
      .map((x) => {
        const o = { desde: iso(x.desde), hasta: iso(x.hasta), estado: x.estado === 'libre' ? 'libre' : 'ocupada' };
        if (typeof x.origen === 'string' && /^c:[\w-]{1,40}$/.test(x.origen)) o.origen = x.origen;
        return o;
      })
      .filter((x) => x.desde && x.hasta && x.desde <= x.hasta)
  }));
  const aj = data.ajustes || {};
  const ajustes = {
    cursos: (Array.isArray(aj.cursos) ? aj.cursos : []).map(Number).filter((y) => y > 2000 && y < 2100).slice(0, 6),
    entrarYa: aj.entrarYa !== false,
    fichas: aj.fichas === true
  };
  return { rooms, ajustes, updatedAt: new Date().toISOString() };
}

// Limpieza genérica de los datos privados de gestión (inquilinas, contratos, cobros, incidencias)
export function cleanGestion(g) {
  if (!g || typeof g !== 'object') return null;
  const walk = (v, depth) => {
    if (depth > 4) return null;
    if (v == null) return null;
    if (typeof v === 'string') return v.slice(0, 3000);
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v;
    if (Array.isArray(v)) return v.slice(0, 5000).map((x) => walk(x, depth + 1));
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).slice(0, 60).forEach((k) => { if (/^[\w-]{1,40}$/.test(k)) o[k] = walk(v[k], depth + 1); });
      return o;
    }
    return null;
  };
  const out = {};
  ['inquilinas', 'contratos', 'cobros', 'incidencias', 'cambios', 'consumos'].forEach((k) => { out[k] = Array.isArray(g[k]) ? walk(g[k], 0) : []; });
  out.consumosCfg = g.consumosCfg && typeof g.consumosCfg === 'object' && !Array.isArray(g.consumosCfg) ? walk(g.consumosCfg, 1) : {};
  out.updatedAt = new Date().toISOString();
  return JSON.stringify(out).length > 3 * 1024 * 1024 ? null : out;
}
