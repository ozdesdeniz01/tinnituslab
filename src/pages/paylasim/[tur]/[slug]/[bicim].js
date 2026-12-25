// Paylaşım görseli: /paylasim/<tür>/<adres>/<gonderi|hikaye|kare|og>/
// ?tema=gece|gunduz|gunbatimi  ?indir=1 (dosya olarak indirir)  ?v=<sürüm> (önbellek için)
import { q } from '../../../../lib/db.js';
import { belge } from '../../../../lib/veri.js';
import { dosyaYolu } from '../../../../lib/metin.js';
import { gorselUret } from '../../../../lib/gorsel.js';
import { BICIMLER, TEMALAR, VARSAYILAN_TEMA } from '../../../../lib/gorsel-tema.js';
import { PAYLASILAN_TURLER, gorselIcerigi, surum } from '../../../../lib/paylasim.js';

const bulunamadi = () => new Response('Bulunamadı', { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });

/** Kapak görselinin baytları. Yalnızca sitenin kendi dosyaları okunur; okunamazsa çizim kullanılır. */
async function kapakOku(yol, kok) {
  const adres = dosyaYolu(yol);
  if (!adres) return null;
  const yuklenen = adres.match(/^\/dosya\/([a-f0-9]{24})\/?$/);
  if (yuklenen) {
    const [d] = await q('SELECT tur, icerik FROM dosya WHERE id = $1', [yuklenen[1]]);
    return d?.tur.startsWith('image/') ? Buffer.from(d.icerik) : null;
  }
  const tam = new URL(adres, kok);
  if (tam.origin !== new URL(kok).origin) return null;
  const y = await fetch(tam, { signal: AbortSignal.timeout(4000) });
  if (!y.ok || !y.headers.get('content-type')?.startsWith('image/')) return null;
  return Buffer.from(await y.arrayBuffer());
}

export async function GET({ params, url, locals }) {
  const { tur, slug, bicim } = params;
  if (!PAYLASILAN_TURLER.includes(tur) || !Object.hasOwn(BICIMLER, bicim)) return bulunamadi();
  const b = await belge(tur, slug);
  if (!b) return bulunamadi();
  const istenen = url.searchParams.get('tema') ?? '';
  const tema = Object.hasOwn(TEMALAR, istenen) ? istenen : VARSAYILAN_TEMA;
  const site = locals.site;
  const kok = process.env.SITE_URL || url.origin;

  let guncel = url.searchParams.get('v') === surum(b, site);
  const icerik = gorselIcerigi(b, site, kok);
  if (b.kapak) {
    try {
      icerik.kapak = await kapakOku(b.kapak, url.origin);
    } catch (hata) {
      console.error('Kapak görseli okunamadı:', b.kapak, hata?.message);
    }
    if (!icerik.kapak) guncel = false; // geçici bir sorun kalıcı olarak önbelleğe girmesin
  }
  let resim;
  try {
    resim = await gorselUret(icerik, bicim, tema);
  } catch (hata) {
    if (!icerik.kapak) throw hata;
    // Bozuk kapak dosyası paylaşımı engellemesin
    console.error('Kapak görseli işlenemedi:', b.kapak, hata?.message);
    delete icerik.kapak;
    guncel = false;
    resim = await gorselUret(icerik, bicim, tema);
  }
  const ad = `tinnituslab-${b.slug}`.slice(0, 80) + `-${bicim}.jpg`;
  return new Response(resim, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(resim.length),
      'Cache-Control': guncel ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'public, max-age=300, s-maxage=600',
      'Content-Disposition': `${url.searchParams.get('indir') === '1' ? 'attachment' : 'inline'}; filename="${ad}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
