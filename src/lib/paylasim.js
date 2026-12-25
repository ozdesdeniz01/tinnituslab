// Paylaşım: hangi içerik nasıl paylaşılır, görselinin adresi nedir, Instagram açıklaması ne olur.
// Bu dosya hem sayfalarda hem de görsel adresinde kullanılır; görselin çizimi gorsel.js dosyasındadır.
import { TURLER, belgeYolu } from './turler.js';
import { aralikMetni, tarihParcalari } from './takvim.js';
import { duzMetin } from './metin.js';

/** Görselin tasarımı değiştiğinde artırılır; önbellekteki eski görseller böylece yenilenir. */
const TASARIM = 1;

// Gönüllü çağrıları bilerek dışarıda bırakıldı: duyuru metinleri etik kurul onayına bağlıdır.
export const PAYLASILAN_TURLER = ['yazi', 'haber', 'duyuru', 'bilgi', 'etkinlik', 'video'];

const ozetle = (metin) => {
  let h = 5381;
  for (const k of metin) h = ((h * 33) ^ k.codePointAt(0)) >>> 0;
  return h.toString(36);
};
const isoMu = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t ?? '');

export const imza = (site) => site?.uzman?.ad ?? '';

/** İçerik veya tasarım değişince değişen kısa sürüm. */
export const surum = (b, site) => ozetle(`${TASARIM}|${new Date(b.guncelleme).getTime()}|${imza(site)}`);

export const gorselYolu = (b) => `/paylasim/${b.tur}/${b.slug}/`;
export const gorselAdresi = (b, site, bicim = 'og', tema = '') => `${gorselYolu(b)}${bicim}/?v=${surum(b, site)}${tema ? `&tema=${tema}` : ''}`;

export const etiket = (b) => (b.tur === 'etkinlik' ? (b.ek?.tur && b.ek.tur !== 'Diğer' ? b.ek.tur : 'Takvim') : b.tur === 'bilgi' ? 'Bilgi Merkezi' : TURLER[b.tur].ad);

/** Sayfadaki asıl adres; tek sayfada listelenen türlerde ilgili kayda götürür. */
const sayfaYolu = (b) => (b.tur === 'etkinlik' ? `/takvim/#e-${b.id}` : b.tur === 'video' ? `/videolar/#v-${b.id}` : belgeYolu(b));

const ETIKETLER = [
  [/mizofoni/, ['mizofoni', 'misophonia']],
  [/hiperakuzi|hassasiyet/, ['hiperakuzi', 'seshassasiyeti', 'hyperacusis']],
  [/tinnitus|cinlama|çınlama/, ['tinnitus', 'kulakçınlaması']],
  [/uyku|gece/, ['uyku']],
  [/çocuk|cocuk/, ['çocuksağlığı']],
  [/gürültü|gurultu/, ['işitmesağlığı', 'gürültü']],
];

/** Instagram için hazır açıklama metni. */
export function aciklamaMetni(b, adres) {
  const konu = `${b.slug} ${b.baslik} ${b.ozet}`.toLocaleLowerCase('tr-TR');
  const konular = ETIKETLER.filter(([k]) => k.test(konu)).flatMap(([, e]) => e);
  const etiketler = [...new Set([...(konular.length ? konular : ['tinnitus', 'kulakçınlaması']), 'odyoloji', 'işitme', 'tinnituslab'])].slice(0, 8);
  const zaman = b.tur === 'etkinlik' && isoMu(b.tarih) ? `📅 ${[aralikMetni(b.tarih, isoMu(b.ek?.bitis) && b.ek.bitis > b.tarih ? b.ek.bitis : b.tarih), b.ek?.yer].filter(Boolean).join(', ')}` : '';
  const son = b.tur === 'etkinlik' ? 'Takvimin tamamı' : b.tur === 'video' ? 'Video' : 'Yazının tamamı';
  return [b.baslik, zaman, duzMetin(b.ozet), `${son}: ${adres.replace(/^https?:\/\//, '').replace(/#.*$/, '')}`, etiketler.map((e) => `#${e}`).join(' ')].filter(Boolean).join('\n\n');
}

/** Paylaşım penceresinin ihtiyaç duyduğu bilgiler. */
export function paylasimBilgisi(b, site, kok) {
  const adres = new URL(sayfaYolu(b), kok).href;
  return { baslik: b.baslik, adres, gorsel: gorselYolu(b), surum: surum(b, site), metin: aciklamaMetni(b, adres), dosya: `tinnituslab-${b.slug}`.slice(0, 80) };
}

/** Görselin içeriği (gorsel.js için). */
export function gorselIcerigi(b, site, kok) {
  const e = b.tur === 'etkinlik' && isoMu(b.tarih) ? tarihParcalari(b.tarih, b.ek?.bitis) : null;
  return {
    slug: b.slug,
    etiket: etiket(b),
    baslik: b.baslik,
    ozet: duzMetin(b.ozet) || (b.govde ? duzMetin(b.govde).slice(0, 400) : ''),
    alan: new URL(kok).host.replace(/^www\./, ''),
    imza: imza(site),
    ...(e ? { tarihBuyuk: e.buyuk, tarihKucuk: e.kucuk } : {}),
    oynat: b.tur === 'video',
  };
}
