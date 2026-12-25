// Paylaşım görselleri: Instagram gönderisi, hikâye, kare ve bağlantı önizlemesi.
// Görsel sunucuda SVG olarak kurulur, yazılar çizgiye çevrilir (sunucuda yazı tipi kurulu olması gerekmez) ve JPEG'e dönüştürülür.
import opentype from 'opentype.js';
import sharp from 'sharp';
import baslikTtf from '../varlik/fraunces-600.ttf?inline';
import metinTtf from '../varlik/jakarta-500.ttf?inline';
import kalinTtf from '../varlik/jakarta-700.ttf?inline';
import { LOGO_SIMGE, LOGO_TINNITUS, LOGO_LAB } from '../varlik/logo.js';
import { desenCiz, desenSec } from './gorsel-desen.js';
import { BICIMLER, TEMALAR, VARSAYILAN_TEMA } from './gorsel-tema.js';

// ---------- Yazı ----------
let yaziTipleri;
const tipler = () => {
  if (yaziTipleri) return yaziTipleri;
  const oku = (veri) => {
    const b = Buffer.from(veri.slice(veri.indexOf(',') + 1), 'base64');
    return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  };
  return (yaziTipleri = { baslik: oku(baslikTtf), metin: oku(metinTtf), kalin: oku(kalinTtf) });
};

/** Yazı tipinde bulunmayan işaretleri (emoji vb.) ayıklar; boşlukları sadeleştirir. */
const temizle = (metin, tip) =>
  [...String(metin ?? '').normalize('NFC').replace(/[\u00a0\u2009\u202f\s]+/g, ' ').replace(/[\u2010\u2011]/g, '-').replace(/'/g, '’')]
    .filter((h) => h === ' ' || tip.charToGlyphIndex(h) > 0)
    .join('')
    .replace(/ {2,}/g, ' ')
    .trim();

const genislik = (tip, metin, boy) => tip.getAdvanceWidth(metin, boy);

/** Sözcükler; ayraç içi ("kulak çınlaması") bir satıra sığıyorsa bölünmez. */
const parcala = (tip, metin, boy, en) =>
  (metin.match(/\([^()]+\)[.,:;!?]?|\S+/g) ?? []).flatMap((p) => (p.includes(' ') && genislik(tip, p, boy) > en ? p.split(' ') : [p]));

function satirla(tip, metin, boy, en, parcalar = parcala(tip, metin, boy, en)) {
  const satirlar = [];
  let simdi = '';
  for (const s of parcalar) {
    const aday = simdi ? `${simdi} ${s}` : s;
    if (!simdi || genislik(tip, aday, boy) <= en) simdi = aday;
    else {
      satirlar.push(simdi);
      simdi = s;
    }
  }
  if (simdi) satirlar.push(simdi);
  return satirlar;
}

/** Satır sayısını artırmadan satırları birbirine yakın uzunluğa getirir; tek sözcüklük son satır kalmaz. */
function dengele(tip, metin, boy, en) {
  const parcalar = parcala(tip, metin, boy, en);
  const ilk = satirla(tip, metin, boy, en, parcalar);
  if (ilk.length < 2) return ilk;
  let [alt, ust] = [en * 0.45, en];
  for (let i = 0; i < 12; i++) {
    const orta = (alt + ust) / 2;
    const d = satirla(tip, metin, boy, orta, parcalar);
    if (d.length <= ilk.length && d.every((s) => genislik(tip, s, boy) <= orta)) ust = orta;
    else alt = orta;
  }
  return satirla(tip, metin, boy, ust, parcalar);
}

/** Verilen kutuya sığan en büyük punto. */
function sigdir(tip, metin, { en, buyuk, kucuk, satir, boySiniri = Infinity, aralik = 1.12 }) {
  for (let boy = buyuk; ; boy -= 2) {
    const s = dengele(tip, metin, boy, en);
    // Ayraç içi bölünmesin diye punto en çok beşte bir küçültülür
    const bolunmez = boy < buyuk * 0.8 || (metin.match(/\([^()]+\)/g) ?? []).every((p) => genislik(tip, p, boy) <= en);
    const sigar = bolunmez && s.length <= satir && s.length * boy * aralik <= boySiniri && s.every((x) => genislik(tip, x, boy) <= en);
    if (sigar) return { boy, satirlar: s };
    if (boy <= kucuk) return { boy, satirlar: kes(tip, metin, boy, en, satir) };
  }
}

/** Uzun metni sözcük sınırından keser, sonuna üç nokta koyar. */
function kes(tip, metin, boy, en, satir) {
  const s = satirla(tip, metin, boy, en);
  if (s.length <= satir) return s;
  const kalan = s.slice(0, satir);
  let son = kalan[satir - 1];
  while (son.includes(' ') && genislik(tip, `${son}…`, boy) > en) son = son.slice(0, son.lastIndexOf(' '));
  kalan[satir - 1] = `${son.replace(/[\s.,;:!?–-]+$/, '')}…`;
  return kalan;
}

const yol = (tip, metin, x, y, boy, renk, ek = '') => `<path d="${tip.getPath(metin, x, y, boy).toPathData(1)}" fill="${renk}"${ek}/>`;
const yazdir = (tip, satirlar, x, y, boy, aralik, renk) => satirlar.map((s, i) => yol(tip, s, x, y + i * boy * aralik, boy, renk)).join('');

// ---------- Parçalar ----------
function logo(x, y, boy, t) {
  const o = boy / 96;
  return `<g transform="translate(${x} ${y}) scale(${o.toFixed(4)})" fill-rule="evenodd"><path d="${LOGO_SIMGE}" fill="url(#g-logo)"/><path d="${LOGO_TINNITUS}" fill="${t.logo[2]}"/><path d="${LOGO_LAB}" fill="${t.logo[3]}"/></g>`;
}

function etiketCiz(metin, xSag, y, t, boy = 27) {
  const { kalin } = tipler();
  const g = genislik(kalin, metin, boy);
  const h = boy * 2.05;
  const en = g + boy * 1.7;
  const x = xSag - en;
  return `<rect x="${x.toFixed(1)}" y="${y}" width="${en.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${t.etiket[0]}" fill-opacity="${t.etiket[1]}"/>${yol(kalin, metin, x + boy * 0.85, y + h / 2 + boy * 0.35, boy, t.etiket[2])}`;
}

const zeminCiz = (W, H, t) => {
  const isik = t.isik
    .map(([renk, guc, x, y], i) => `<radialGradient id="g-isik${i}" gradientUnits="userSpaceOnUse" cx="${W * x}" cy="${H * y}" r="${Math.max(W, H) * 0.62}"><stop offset="0" stop-color="${renk}" stop-opacity="${guc}"/><stop offset="1" stop-color="${renk}" stop-opacity="0"/></radialGradient>`)
    .join('');
  return (
    `<defs><linearGradient id="g-zemin" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W * 0.75}" y2="${H}">${t.zemin.map((r, i) => `<stop offset="${i / 2}" stop-color="${r}"/>`).join('')}</linearGradient>${isik}` +
    `<linearGradient id="g-logo" gradientUnits="userSpaceOnUse" x1="20" x2="138" y1="0" y2="0"><stop offset="0" stop-color="${t.logo[0]}"/><stop offset="1" stop-color="${t.logo[1]}"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g-zemin)"/>${t.isik.map((_, i) => `<rect width="${W}" height="${H}" fill="url(#g-isik${i})"/>`).join('')}`
  );
};

/** Panelden yüklenen kapak görseli: yuvarlatılmış köşeli kart. */
async function kapakKarti(kapak, kutu) {
  const { width, height } = await sharp(kapak).rotate().toBuffer({ resolveWithObject: true }).then((s) => s.info);
  const oran = Math.min(Math.max(width / height, 0.8), 2.4);
  const en = Math.min(kutu.w, kutu.h * oran);
  const boy = en / oran;
  const veri = await sharp(kapak).rotate().resize(Math.round(en), Math.round(boy), { fit: 'cover' }).jpeg({ quality: 90 }).toBuffer();
  const x = kutu.x + (kutu.w - en) / 2;
  const y = kutu.y + (kutu.h - boy) / 2;
  const r = 34;
  return `<defs><clipPath id="k-kart"><rect x="${x}" y="${y}" width="${en}" height="${boy}" rx="${r}"/></clipPath></defs><rect x="${x - 1}" y="${y + 14}" width="${en + 2}" height="${boy}" rx="${r}" fill="#0c0820" fill-opacity=".22"/><image x="${x}" y="${y}" width="${en}" height="${boy}" clip-path="url(#k-kart)" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${veri.toString('base64')}"/>`;
}

// Düz geçişlerde bantlaşmayı önleyen çok hafif doku
let doku;
const dokuAl = async () => {
  if (doku) return doku;
  const n = 220;
  const b = Buffer.alloc(n * n * 4);
  let s = 12345;
  for (let i = 0; i < n * n; i++) {
    s = (s * 16807) % 2147483647;
    b[i * 4] = b[i * 4 + 1] = b[i * 4 + 2] = s & 1 ? 255 : 0;
    b[i * 4 + 3] = (s >> 8) % 9;
  }
  return (doku = await sharp(b, { raw: { width: n, height: n, channels: 4 } }).png().toBuffer());
};

/**
 * Görseli üretir.
 * icerik: { slug, etiket, baslik, ozet, alan, imza, kapak?: Buffer, tarihBuyuk?, tarihKucuk?, oynat? }
 */
export async function gorselUret(icerik, bicim = 'gonderi', temaAdi = VARSAYILAN_TEMA) {
  const { en: W, boy: H } = BICIMLER[bicim];
  const t = TEMALAR[temaAdi] ?? TEMALAR[VARSAYILAN_TEMA];
  const f = tipler();
  const baslik = temizle(icerik.baslik, f.baslik);
  const ozet = temizle(icerik.ozet, f.metin);
  const etiket = temizle(icerik.etiket, f.kalin);
  const desen = icerik.desen ?? desenSec(icerik.slug);

  // Kapağı olan içeriğin bağlantı önizlemesi kapağın kendisidir; yalnızca doğru ölçüye getirilir.
  if (bicim === 'og' && icerik.kapak) return sharp(icerik.kapak).rotate().resize(W, H, { fit: 'cover', position: 'attention' }).jpeg({ quality: 84 }).toBuffer();

  let ic = '';
  if (bicim === 'og') {
    const x = 72;
    const genis = 610;
    const b = sigdir(f.baslik, baslik, { en: genis, buyuk: 78, kucuk: 42, satir: 5, boySiniri: 330 });
    const ustu = 150 + (330 - b.satirlar.length * b.boy * 1.12) / 2;
    // Çizim sola doğru silinir; başlığın arkasına girmez
    ic += `<defs><linearGradient id="g-sil" gradientUnits="userSpaceOnUse" x1="650" x2="850" y1="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="m-sil" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#g-sil)"/></mask></defs>`;
    ic += `<g mask="url(#m-sil)">${desenCiz(desen, { x: 560, y: 60, w: 740, h: 510, o: 1 }, icerik.slug, t)}</g>`;
    ic += yol(f.kalin, etiket, x, 104, 27, t.etiket[2]);
    if (icerik.tarihBuyuk) {
      const d = `${icerik.tarihBuyuk} ${icerik.tarihKucuk}`;
      ic += yol(f.baslik, d, x + genislik(f.kalin, etiket, 27) + 26, 104, 29, t.cizgi[2]);
    }
    ic += yazdir(f.baslik, b.satirlar, x, ustu + b.boy * 0.86, b.boy, 1.12, t.yazi);
    ic += logo(x - 4, 508, 74, t);
  } else {
    const M = 84;
    const hikaye = bicim === 'hikaye';
    const kare = bicim === 'kare';
    const ust = hikaye ? 230 : 72;
    // Hikâyede altta bağlantı çıkartması ve yanıt kutusu için boşluk bırakılır
    const altSinir = hikaye ? H - 380 : H - 76;
    const C = W - 2 * M;
    ic += logo(M - 6, ust, kare ? 74 : 84, t) + etiketCiz(etiket, W - M, ust + (kare ? 10 : 14), t);

    // Alttan yukarı doğru: adres satırı, özet, başlık
    const adresY = altSinir;
    ic += `<rect x="${M}" y="${adresY - 62}" width="${C}" height="2" fill="${t.yazi}" fill-opacity="${t.ayrac}"/>`;
    ic += yol(f.kalin, icerik.alan, M, adresY, 31, t.yazi);
    if (icerik.imza) {
      const imza = temizle(icerik.imza, f.metin);
      ic += yol(f.metin, imza, W - M - genislik(f.metin, imza, 26), adresY - 1, 26, t.soluk);
    }
    const ozetBoy = hikaye ? 39 : kare ? 32 : 36;
    const oz = ozet ? kes(f.metin, ozet, ozetBoy, C, kare ? 2 : hikaye ? 5 : 4) : [];
    const ozAralik = 1.42;
    let y = adresY - 62 - (kare ? 40 : 52) - (oz.length ? (oz.length - 1) * ozetBoy * ozAralik : 0);
    if (oz.length) {
      ic += yazdir(f.metin, oz, M, y, ozetBoy, ozAralik, t.soluk);
      y -= ozetBoy + (kare ? 28 : 46);
    }
    const b = sigdir(f.baslik, baslik, { en: C, buyuk: hikaye ? 106 : kare ? 84 : 100, kucuk: 46, satir: hikaye ? 6 : 5, boySiniri: (hikaye ? 440 : kare ? 300 : 400) * (icerik.kapak ? 0.7 : 1), aralik: 1.1 });
    y -= (b.satirlar.length - 1) * b.boy * 1.1;
    ic += yazdir(f.baslik, b.satirlar, M, y, b.boy, 1.1, t.yazi);
    let cizimAlt = y - b.boy * 0.86 - (kare ? 26 : 44);

    if (icerik.tarihBuyuk) {
      const buyuk = temizle(icerik.tarihBuyuk, f.baslik);
      const kucuk = temizle(icerik.tarihKucuk, f.baslik);
      const boy = Math.min(kare ? 150 : 210, (150 * C * 0.62) / genislik(f.baslik, buyuk, 150));
      const g = genislik(f.baslik, buyuk, boy);
      const kb = kare ? 46 : 58;
      ic += yol(f.baslik, buyuk, M - 6, cizimAlt - 6, boy, t.cizgi[2]);
      ic += yol(f.baslik, kucuk, M + g + 22, cizimAlt - 8, Math.min(kb, (kb * (C - g - 22)) / genislik(f.baslik, kucuk, kb)), t.yazi);
      cizimAlt -= boy * 0.86;
    }
    const cizimUst = ust + (kare ? 84 : 118);
    const bosluk = Math.max(120, cizimAlt - cizimUst);
    if (icerik.kapak) ic += await kapakKarti(icerik.kapak, { x: M, y: cizimUst + 20, w: C, h: bosluk - 40 });
    else {
      // Yer bolsa çizim tüm genişliğe taşar
      const h = Math.min(bosluk, hikaye ? 720 : 620);
      const kutu = { x: -30, y: cizimUst + (bosluk - h) / 2, w: W + 60, h, o: 1.25 };
      ic = desenCiz(desen, kutu, icerik.slug, t) + ic;
    }
    if (icerik.oynat) {
      const cy = cizimUst + bosluk / 2;
      ic += `<circle cx="${W / 2}" cy="${cy}" r="74" fill="#ffffff" fill-opacity=".94"/><path d="M${W / 2 - 22} ${cy - 36}L${W / 2 + 40} ${cy}L${W / 2 - 22} ${cy + 36}Z" fill="#5746c7" stroke="#5746c7" stroke-width="8" stroke-linejoin="round"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${zeminCiz(W, H, t)}${ic}</svg>`;
  return sharp(Buffer.from(svg), { limitInputPixels: 8_000_000, unlimited: true })
    .composite([{ input: await dokuAl(), tile: true }])
    .jpeg({ quality: bicim === 'og' ? 84 : 90, chromaSubsampling: bicim === 'og' ? '4:2:0' : '4:4:4' })
    .toBuffer();
}
