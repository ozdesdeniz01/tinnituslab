// Yönetim panelinden yüklenen görsel ve belgeleri sunar.
import { q } from '../../lib/db.js';

export async function GET({ params }) {
  const id = String(params.id ?? '');
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response('Bulunamadı', { status: 404 });
  const [d] = await q('SELECT ad, tur, icerik FROM dosya WHERE id = $1', [id]);
  if (!d) return new Response('Bulunamadı', { status: 404 });
  const gorsel = d.tur.startsWith('image/');
  return new Response(d.icerik, {
    headers: {
      'Content-Type': d.tur,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'Content-Disposition': `${gorsel ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(d.ad)}`,
    },
  });
}
