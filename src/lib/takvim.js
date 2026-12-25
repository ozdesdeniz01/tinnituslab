// Takvim: etkinliklerin okunması, tarih hesapları ve "yıl dalgası" çizimi.
import { belgeler } from './veri.js';
import { bugun } from './metin.js';

const GUN = 86400000;
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const KISA_AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const iso = /^\d{4}-\d{2}-\d{2}$/;

/** "2027-02-01" → gün sayısı (UTC). Saat dilimi kaymasından etkilenmez. */
const gunNo = (t) => Math.round(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / GUN);
const parca = (t) => ({ yil: +t.slice(0, 4), ay: +t.slice(5, 7) - 1, gun: +t.slice(8, 10) });
const isoGun = (no) => new Date(no * GUN).toISOString().slice(0, 10);

export const TUR_SINIFI = { 'Farkındalık günü': 'farkindalik', Kongre: 'kongre', Eğitim: 'egitim', Diğer: 'diger' };

/** 3 Mart 2027 · 1–7 Şubat 2027 · 30 Haziran – 2 Temmuz 2027 */
export function aralikMetni(bas, bit) {
  const a = parca(bas);
  if (!bit || bit === bas) return `${a.gun} ${AYLAR[a.ay]} ${a.yil}`;
  const b = parca(bit);
  if (a.yil === b.yil && a.ay === b.ay) return `${a.gun}–${b.gun} ${AYLAR[a.ay]} ${a.yil}`;
  if (a.yil === b.yil) return `${a.gun} ${AYLAR[a.ay]} – ${b.gun} ${AYLAR[b.ay]} ${b.yil}`;
  return `${a.gun} ${AYLAR[a.ay]} ${a.yil} – ${b.gun} ${AYLAR[b.ay]} ${b.yil}`;
}

/** Paylaşım görselindeki tarih: büyük yazılan gün ve yanındaki ay-yıl. "1–7" + "Şubat 2027" */
export function tarihParcalari(bas, bit) {
  const a = parca(bas);
  if (!iso.test(bit ?? '') || bit <= bas) return { buyuk: String(a.gun), kucuk: `${AYLAR[a.ay]} ${a.yil}` };
  const b = parca(bit);
  if (a.yil === b.yil && a.ay === b.ay) return { buyuk: `${a.gun}–${b.gun}`, kucuk: `${AYLAR[a.ay]} ${a.yil}` };
  return { buyuk: String(a.gun), kucuk: `${AYLAR[a.ay]}${a.yil === b.yil ? '' : ` ${a.yil}`} – ${b.gun} ${AYLAR[b.ay]} ${b.yil}` };
}

/** Kaç gün kaldığını okunur biçimde söyler. */
export function kalanMetni(e, bugunTarihi = bugun()) {
  const fark = gunNo(e.bas) - gunNo(bugunTarihi);
  if (fark > 1) return `${fark} gün sonra`;
  if (fark === 1) return 'Yarın';
  if (fark === 0) return 'Bugün';
  return gunNo(e.bit) >= gunNo(bugunTarihi) ? 'Şu anda sürüyor' : 'Geçti';
}

/** Yayındaki etkinlikler; tarihi bozuk kayıtlar atlanır. */
export async function etkinlikler() {
  const bugunTarihi = bugun();
  return (await belgeler('etkinlik'))
    .filter((b) => iso.test(b.tarih))
    .map((b) => {
      const bas = b.tarih;
      const bit = iso.test(b.ek?.bitis ?? '') && b.ek.bitis > bas ? b.ek.bitis : bas;
      const a = parca(bas);
      const baglanti = /^https?:\/\/[^\s"'<>]+$/i.test(b.ek?.baglanti ?? '') ? b.ek.baglanti : '';
      const tur = TUR_SINIFI[b.ek?.tur] ? b.ek.tur : 'Diğer';
      return {
        id: b.id,
        belge: b,
        baslik: b.baslik,
        ozet: b.ozet,
        bas,
        bit,
        tur,
        sinif: TUR_SINIFI[tur],
        yer: b.ek?.yer ?? '',
        baglanti,
        gun: a.gun,
        ay: AYLAR[a.ay],
        kisaAy: KISA_AY[a.ay],
        yil: a.yil,
        ayAnahtari: bas.slice(0, 7),
        ayBasligi: `${AYLAR[a.ay]} ${a.yil}`,
        aralik: aralikMetni(bas, bit),
        gecti: bit < bugunTarihi,
        kalan: kalanMetni({ bas, bit }, bugunTarihi),
      };
    });
}

/** Gelecek ve süren etkinlikler (yakından uzağa) ile geçmiştekiler (yeniden eskiye). */
export async function takvim() {
  const hepsi = await etkinlikler();
  return { yaklasan: hepsi.filter((e) => !e.gecti), gecmis: hepsi.filter((e) => e.gecti).reverse() };
}

/**
 * Yıl dalgası: içinde bulunulan ayın ilk gününden başlayan on iki ay, bir ses dalgası olarak çizilir.
 * Etkinlik olan günlerde dalganın genliği artar. Ölçüler SVG birimidir (viewBox 0 0 G Y).
 */
export function yilDalgasi(liste, { G = 1200, Y = 250, kenar = 44, taban = 150, bugunTarihi = bugun() } = {}) {
  const b = parca(bugunTarihi);
  const ilk = Math.round(Date.UTC(b.yil, b.ay, 1) / GUN);
  const son = Math.round(Date.UTC(b.yil + 1, b.ay, 1) / GUN);
  const x = (no) => kenar + ((no - ilk) / (son - ilk)) * (G - 2 * kenar);

  const aylar = Array.from({ length: 12 }, (_, i) => {
    const t = new Date(Date.UTC(b.yil, b.ay + i, 1));
    const no = Math.round(t.getTime() / GUN);
    const sonraki = Math.round(Date.UTC(b.yil, b.ay + i + 1, 1) / GUN);
    return { ad: KISA_AY[t.getUTCMonth()], yil: t.getUTCFullYear(), x: x(no), orta: (x(no) + x(sonraki)) / 2, yilBasi: t.getUTCMonth() === 0 };
  });

  const noktalar = liste
    .map((e) => ({ e, bas: gunNo(e.bas), bit: gunNo(e.bit) }))
    .filter((n) => n.bit >= ilk && n.bas < son)
    .map((n, i) => {
      const x1 = x(Math.max(n.bas, ilk));
      const x2 = x(Math.min(n.bit, son - 1));
      return { no: i + 1, id: n.e.id, baslik: n.e.baslik, aralik: n.e.aralik, sinif: n.e.sinif, x: (x1 + x2) / 2, yari: 15 + (x2 - x1) / 2 };
    });

  // Etiketler üst üste binmesin: soldan sağa en az 34 birim arayla dizilir, sağ kenarı aşarsa geri çekilir.
  const ARA = 34;
  noktalar.forEach((n, i) => (n.ex = i === 0 ? n.x : Math.max(n.x, noktalar[i - 1].ex + ARA)));
  for (let i = noktalar.length - 1; i >= 0; i--) {
    const sinir = i === noktalar.length - 1 ? G - kenar : noktalar[i + 1].ex - ARA;
    if (noktalar[i].ex > sinir) noktalar[i].ex = sinir;
  }

  const genlik = (px) => noktalar.reduce((g, n) => g + 54 * Math.exp(-(((px - n.x) / n.yari) ** 2)), 4.5);
  const N = 560;
  const cizgi = Array.from({ length: N }, (_, i) => {
    const px = kenar + (i / (N - 1)) * (G - 2 * kenar);
    const g = Math.min(genlik(px), 74);
    const y = taban + Math.sin(i * 0.62) * g * (0.72 + 0.28 * Math.sin(i * 0.137 + 1.3));
    return `${px.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const bugunNo = gunNo(bugunTarihi);
  return { G, Y, taban, kenar, aylar, noktalar, cizgi, bugunX: x(bugunNo), yillar: [...new Set(aylar.map((a) => a.yil))] };
}

/** iCalendar (.ics) çıktısı: tüm gün süren etkinlikler. */
export function icsMetni(liste, { alan = 'tinnitusslab.com', ad = 'TinnitusLab Takvimi' } = {}) {
  const kacis = (m) => String(m ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // Satırlar 75 sekizliyi geçmemeli; UTF-8 karakter ortasından bölmemek için karakter karakter sayılır.
  const kat = (satir) => {
    const parcalar = [];
    let simdi = '';
    let boyut = 0;
    for (const k of satir) {
      const b = Buffer.byteLength(k);
      if (boyut + b > 73) {
        parcalar.push(simdi);
        simdi = ' ';
        boyut = 1;
      }
      simdi += k;
      boyut += b;
    }
    parcalar.push(simdi);
    return parcalar.join('\r\n');
  };
  const d = (t) => t.replace(/-/g, '');
  const damga = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const satirlar = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//TinnitusLab//Takvim//TR`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${kacis(ad)}`];
  for (const e of liste) {
    satirlar.push(
      'BEGIN:VEVENT',
      `UID:etkinlik-${e.id}@${alan}`,
      `DTSTAMP:${damga}`,
      `DTSTART;VALUE=DATE:${d(e.bas)}`,
      `DTEND;VALUE=DATE:${d(isoGun(gunNo(e.bit) + 1))}`,
      `SUMMARY:${kacis(e.baslik)}`,
      ...(e.ozet ? [`DESCRIPTION:${kacis(e.ozet)}`] : []),
      ...(e.yer ? [`LOCATION:${kacis(e.yer)}`] : []),
      ...(e.baglanti ? [`URL:${e.baglanti}`] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }
  satirlar.push('END:VCALENDAR');
  return satirlar.map(kat).join('\r\n') + '\r\n';
}
