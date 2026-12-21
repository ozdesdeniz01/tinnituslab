import { q } from '../lib/db.js';
import { belgeYolu, TURLER } from '../lib/turler.js';
import { olcekler } from '../lib/site.js';

export async function GET({ url }) {
  const kok = (process.env.SITE_URL || url.origin).replace(/\/$/, '');
  const sabit = ['/', '/bilgi-merkezi/', '/yazilar/', '/soru-sor/', '/arastirma/', '/arastirma/gonullu-katilim/', '/arastirma/is-birligi/', '/on-degerlendirme/', '/ortam-sesi/', '/sss/', '/sozluk/', '/kime-basvurmali/', '/hakkimizda/', '/iletisim/', '/kvkk/', '/tibbi-uyari/', '/cerez-politikasi/'];
  const belgeler = await q(`SELECT tur, slug, guncelleme FROM belge WHERE yayinda AND tur = ANY($1::text[])`, [Object.keys(TURLER).filter((t) => !TURLER[t].tekSayfa)]);
  const turVar = new Set((await q('SELECT DISTINCT tur FROM belge WHERE yayinda')).map((s) => s.tur));
  const adresler = [
    ...sabit.map((yol) => ({ yol })),
    ...['haber', 'duyuru', 'video', 'etkinlik'].filter((t) => turVar.has(t)).map((t) => ({ yol: TURLER[t].kok })),
    ...belgeler.map((b) => ({ yol: belgeYolu(b), tarih: new Date(b.guncelleme).toISOString().slice(0, 10) })),
    ...olcekler().map((o) => ({ yol: `/olcekler/${o.slug}/` })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${adresler
    .map((a) => `<url><loc>${kok}${a.yol}</loc>${a.tarih ? `<lastmod>${a.tarih}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
