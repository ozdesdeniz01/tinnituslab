// Yönetim panelinden görsel ve PDF yükleme. Dosya veritabanında saklanır, /dosya/<kimlik>/ adresinden sunulur.
import { randomBytes } from 'node:crypto';
import { q } from '../../lib/db.js';

const SINIR = 4 * 1024 * 1024;
const yanit = (durum, govde) => new Response(JSON.stringify(govde), { status: durum, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

/** Dosyanın gerçek türünü ilk baytlarından belirler. */
function turBul(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ['image/png', 'png'];
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return ['image/webp', 'webp'];
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return ['application/pdf', 'pdf'];
  return null;
}

export async function POST({ request, locals }) {
  if (!locals.yonetici) return yanit(401, { hata: 'Oturumunuz kapanmış. Sayfayı yenileyip yeniden giriş yapınız.' });
  let dosya;
  try {
    dosya = (await request.formData()).get('dosya');
  } catch {
    return yanit(400, { hata: 'Dosya okunamadı.' });
  }
  if (!dosya || typeof dosya === 'string') return yanit(400, { hata: 'Dosya seçilmedi.' });
  if (dosya.size > SINIR) return yanit(413, { hata: 'Dosya çok büyük. En fazla 4 MB yüklenebilir.' });
  const icerik = Buffer.from(await dosya.arrayBuffer());
  const tur = turBul(icerik);
  if (!tur) return yanit(415, { hata: 'Bu dosya türü desteklenmiyor. JPEG, PNG, WebP görsel veya PDF belge yükleyebilirsiniz.' });
  const id = randomBytes(12).toString('hex');
  const ad = String(dosya.name || `dosya.${tur[1]}`).replace(/[\\/\u0000-\u001f]/g, '').slice(0, 120);
  await q('INSERT INTO dosya (id, ad, tur, boyut, icerik) VALUES ($1,$2,$3,$4,$5)', [id, ad, tur[0], icerik.length, icerik]);
  return yanit(200, { yol: `/dosya/${id}/`, ad });
}
