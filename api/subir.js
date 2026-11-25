import { put } from '@vercel/blob';
import { isAuthed, canWrite, READONLY_MSG, blobReady, send } from './_lib.js';


export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!blobReady()) return send(res, 503, { error: 'Almacén no conectado' });
  if (!(await isAuthed(req))) return send(res, 401, { error: 'Sesión caducada. Vuelve a entrar.' });
  if (!(await canWrite(req))) return send(res, 403, { error: READONLY_MSG });
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec((req.body && req.body.foto) || '');
  if (!m) return send(res, 400, { error: 'La foto debe ser JPG' });
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 15 * 1024 * 1024) return send(res, 413, { error: 'La foto pesa demasiado' }); // el panel las reduce a 1000 px antes
  const b = await put('fotos/habitacion.jpg', buf, {
    access: 'private', addRandomSuffix: true, contentType: 'image/jpeg', cacheControlMaxAge: 31536000
  });
  return send(res, 200, { url: '/api/foto?p=' + b.pathname });
}
