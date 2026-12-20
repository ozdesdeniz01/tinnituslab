import hamOlcekler from '../data/olcekler.json';
import { slugMetin } from './metin.js';
export { slugMetin, tarih, isoTarih, dosyaYolu } from './metin.js';

/** Site içi bağlantı: u('/yazilar/') */
export const u = (path = '/') => path;

/**
 * Çevrim içi doldurulabilen ölçekler. Yalnızca "yayında" işaretli, maddesi ve
 * en az iki yanıt seçeneği olan ölçekler sayfa olarak sunulur.
 */
export const olcekler = () =>
  (Array.isArray(hamOlcekler) ? hamOlcekler : [])
    .filter((o) => o && o.yayinda === true && o.baslik)
    .map((o) => ({
      ...o,
      slug: slugMetin(o.kisaAd || o.baslik) || 'olcek',
      secenekler: (Array.isArray(o.secenekler) ? o.secenekler : [])
        .filter((s) => s && s.etiket)
        .map((s) => ({ etiket: String(s.etiket), puan: Number(s.puan) || 0 })),
      maddeler: (Array.isArray(o.maddeler) ? o.maddeler : [])
        .map((m) => (typeof m === 'string' ? m : m?.metin))
        .filter(Boolean),
      araliklar: (Array.isArray(o.araliklar) ? o.araliklar : []).filter((a) => a && a.etiket),
    }))
    .filter((o) => o.maddeler.length > 0 && o.secenekler.length >= 2);

/** Paylaşım görseli: kapak görseli, yoksa yazıya özel hazır görsel, o da yoksa genel görsel. */
export const paylasimGorseli = (slug, kapak) => kapak || (__OG_LISTESI__.includes(slug) ? `/og/${slug}.png` : '/og.png');
