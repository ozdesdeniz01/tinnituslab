// Paylaşım görsellerindeki çizimler. Her konunun kendi deseni vardır; aynı içerik her zaman aynı görseli üretir.
// Tüm çizimler SVG metni döndürür. k = { x, y, w, h } çizimin yerleşeceği kutudur.

/** Metinden üretilen, tekrarlanabilir rastgele sayı üreteci. */
export function rastgele(tohum) {
  let s = 7;
  for (const k of String(tohum)) s = (s * 31 + k.codePointAt(0)) % 2147483647;
  if (s <= 0) s = 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const s1 = (n) => n.toFixed(1);
const cizgi = (noktalar) => `M${noktalar.map(([x, y]) => `${s1(x)} ${s1(y)}`).join('L')}`;
const gecisYatay = (id, x1, x2, renkler) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${s1(x1)}" x2="${s1(x2)}" y1="0" y2="0">${renkler
    .map((r, i) => `<stop offset="${(i / (renkler.length - 1)).toFixed(2)}" stop-color="${r}"/>`)
    .join('')}</linearGradient>`;

/** İpek dalga: iç içe geçen onlarca ince çizgi. */
function ipek(k, r, t, { nabiz = false } = {}) {
  const N = 46;
  const P = 150;
  const f1 = r() * 6.28;
  const f2 = r() * 6.28;
  const ters = r() > 0.5 ? 1 : -1;
  const cy = k.y + k.h / 2;
  const A = k.h * 0.3;
  let d = '';
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1) - 0.5;
    const n = [];
    for (let j = 0; j <= P; j++) {
      const u = j / P;
      const zarf = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.9 + 0.05))), 0.9);
      let y;
      if (nabiz) {
        // Kalp atımıyla eş zamanlı çınlama: düzenli aralıklarla yükselen vuruşlar
        const v = ((u * 3.2 + 0.18) % 1) - 0.5;
        const vurus = 1.35 * Math.exp(-((v / 0.035) ** 2)) - 0.55 * Math.exp(-(((v - 0.075) / 0.035) ** 2)) + 0.22 * Math.exp(-(((v - 0.24) / 0.07) ** 2));
        y = cy - A * vurus * (0.55 + 0.9 * (s + 0.5)) + s * k.h * 0.2 * Math.sin(u * 5 + f1);
      } else {
        const ana = 0.62 * Math.sin(u * 6.1 * ters + f1 + s * 2.3) + 0.3 * Math.sin(u * 11.3 - f2 + s * 4.1) + 0.3 * Math.sin(u * 3.1 + f2);
        y = cy + zarf * (A * ana + s * k.h * 0.56 * Math.sin(u * 4.3 + f2 * 0.5 + 0.6));
      }
      n.push([k.x + u * k.w, y]);
    }
    const o = 0.24 + 0.66 * Math.pow(Math.abs(Math.cos(s * 3.1 + 0.4)), 1.5);
    d += `<path d="${cizgi(n)}" stroke-opacity="${o.toFixed(2)}"/>`;
  }
  return `<defs>${gecisYatay('g-ipek', k.x, k.x + k.w, t.cizgi)}</defs><g fill="none" stroke="url(#g-ipek)" stroke-width="${s1(1.5 * k.o)}" stroke-linejoin="round">${d}</g>`;
}

/** Su halkaları: tek bir damlanın yüzeyde büyüyen dalgası. */
function halkalar(k, r, t) {
  const cx = k.x + k.w * (0.46 + r() * 0.08);
  const satir = 44;
  let d = '';
  for (let j = satir; j >= 0; j--) {
    const z = j / satir; // 1: uzak, 0: yakın
    const olcek = 1 / (0.62 + z * 1.5);
    const taban = k.y + k.h * (0.1 + 0.9 * Math.pow(1 - z, 1.55));
    const n = [];
    for (let i = 0; i <= 150; i++) {
      const X = (i / 150 - 0.5) * 2.9;
      const m = Math.hypot(X, (z - 0.44) * 2.5);
      const h = 0.27 * Math.exp(-m * 1.35) * Math.cos(m * 11.5) + 0.2 * Math.exp(-(((m - 0.62) / 0.16) ** 2));
      n.push([cx + X * k.w * 0.5 * olcek * 1.05, taban - h * k.h * olcek * 0.72]);
    }
    d += `<path d="${cizgi(n)}" stroke-opacity="${(0.3 + 0.62 * (1 - z)).toFixed(2)}"/>`;
  }
  const g = `<radialGradient id="g-halka" gradientUnits="userSpaceOnUse" cx="${s1(cx)}" cy="${s1(k.y + k.h * 0.42)}" r="${s1(k.w * 0.6)}"><stop offset="0" stop-color="${t.cizgi[2]}"/><stop offset=".45" stop-color="${t.cizgi[1]}"/><stop offset="1" stop-color="${t.cizgi[0]}"/></radialGradient>`;
  return `<defs>${g}</defs><g fill="none" stroke="url(#g-halka)" stroke-width="${s1(1.6 * k.o)}" stroke-linejoin="round">${d}</g>`;
}

/** Dikenli küre: içeride büyüyen tepki. */
function diken(k, r, t) {
  const cx = k.x + k.w / 2;
  const cy = k.y + k.h / 2;
  const R = Math.min(k.w, k.h) * 0.245;
  const n = 170;
  const igne = [];
  for (let i = 0; i < n; i++) {
    const a = Math.acos(1 - (2 * (i + 0.5)) / n);
    const b = Math.PI * (1 + Math.sqrt(5)) * i;
    const v = [Math.cos(b) * Math.sin(a), Math.sin(b) * Math.sin(a), Math.cos(a)].map((c) => c + (r() - 0.5) * 0.12);
    const m = Math.hypot(...v);
    igne.push({ v: v.map((c) => c / m), boy: 0.5 + r() * 0.62 });
  }
  igne.sort((p, q) => p.v[2] - q.v[2]);
  const yap = (liste) =>
    liste
      .map(({ v, boy }) => {
        // Doğrudan bize bakan dikenler küçük birer parıltı olarak görünür
        if (v[2] > 0.62) return `<circle cx="${s1(cx + v[0] * R)}" cy="${s1(cy + v[1] * R)}" r="${s1(R * 0.018 * (1 + v[2]))}" stroke="none" fill="${t.diken[2]}" fill-opacity=".8"/>`;
        const uc = 1 + boy;
        const x = v[0] * R;
        const y = v[1] * R;
        const m = Math.hypot(x, y) || 1;
        const g = R * (0.075 - 0.03 * Math.max(0, v[2]));
        const [nx, ny] = [(-y / m) * g, (x / m) * g];
        const o = 0.3 + 0.55 * ((v[2] + 1) / 2);
        return `<path d="M${s1(cx + x * 0.97 + nx)} ${s1(cy + y * 0.97 + ny)}L${s1(cx + x * uc)} ${s1(cy + y * uc)}L${s1(cx + x * 0.97 - nx)} ${s1(cy + y * 0.97 - ny)}Z" fill-opacity="${(o * 0.6).toFixed(2)}" stroke-opacity="${o.toFixed(2)}"/>`;
      })
      .join('');
  const g =
    `<radialGradient id="g-igne" gradientUnits="userSpaceOnUse" cx="${s1(cx)}" cy="${s1(cy)}" r="${s1(R * 2.1)}"><stop offset=".3" stop-color="${t.diken[0]}"/><stop offset=".62" stop-color="${t.diken[1]}"/><stop offset="1" stop-color="${t.diken[2]}"/></radialGradient>` +
    `<radialGradient id="g-kure" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${t.kure[0]}"/><stop offset="1" stop-color="${t.kure[1]}"/></radialGradient>`;
  const orta = igne.findIndex((i) => i.v[2] > 0.62);
  return `<defs>${g}</defs><g fill="url(#g-igne)" stroke="url(#g-igne)" stroke-width="${s1(1.1 * k.o)}" stroke-linejoin="round">${yap(igne.slice(0, orta))}</g><circle cx="${s1(cx)}" cy="${s1(cy)}" r="${s1(R)}" fill="url(#g-kure)" stroke="${t.diken[1]}" stroke-width="${s1(2 * k.o)}"/><g fill="url(#g-igne)" stroke="url(#g-igne)" stroke-width="${s1(1.1 * k.o)}" stroke-linejoin="round">${yap(igne.slice(orta))}</g>`;
}

/** Gece: hilal, yıldızlar ve suya vuran ışık; ufuk çizgisi hafifçe titrer. */
function gece(k, r, t) {
  const cx = k.x + k.w / 2;
  const ufuk = k.y + k.h * 0.64;
  const R = Math.min(k.h * 0.2, k.w * 0.13);
  const ay = { x: cx, y: k.y + k.h * 0.27 };
  let yildiz = '';
  for (let i = 0; i < 90; i++) {
    const x = k.x + r() * k.w;
    const y = k.y - k.h * 0.12 + r() * k.h * 0.7;
    if (Math.hypot(x - ay.x, y - ay.y) < R * 1.7) continue;
    yildiz += `<circle cx="${s1(x)}" cy="${s1(y)}" r="${s1((0.8 + r() * r() * 3) * k.o)}" fill-opacity="${(0.25 + r() * 0.65).toFixed(2)}"/>`;
  }
  let yansima = '';
  for (let i = 0; i < 20; i++) {
    const u = i / 19;
    const g = (R * 0.35 + u * R * 1.5) * (0.6 + 0.8 * r());
    const x = cx + (r() - 0.5) * R * 0.6 * (0.3 + u);
    yansima += `<rect x="${s1(x - g / 2)}" y="${s1(ufuk + (10 + u * k.h * 0.34) * 1)}" width="${s1(g)}" height="${s1((1.8 + u * 2.4) * k.o)}" rx="${s1(2 * k.o)}" fill-opacity="${((1 - u) * 0.8 + 0.08).toFixed(2)}"/>`;
  }
  let dalga = '';
  for (let i = 0; i < 9; i++) {
    const n = [];
    for (let j = 0; j <= 260; j++) {
      const u = j / 260;
      const zarf = Math.pow(Math.sin(Math.PI * u), 3);
      n.push([k.x + u * k.w, ufuk + zarf * k.h * 0.055 * (0.35 + i * 0.12) * (Math.sin(u * 95 + i * 0.25) * 0.6 + Math.sin(u * 61 - i * 0.3) * 0.5)]);
    }
    dalga += `<path d="${cizgi(n)}" stroke-opacity="${(0.25 + i * 0.075).toFixed(2)}"/>`;
  }
  const hilal = `M${s1(ay.x - R * 0.35)} ${s1(ay.y - R * 0.94)}A${s1(R)} ${s1(R)} 0 1 1 ${s1(ay.x - R * 0.35)} ${s1(ay.y + R * 0.94)}A${s1(R * 0.95)} ${s1(R * 0.95)} 0 0 0 ${s1(ay.x - R * 0.35)} ${s1(ay.y - R * 0.94)}Z`;
  return `<defs>${gecisYatay('g-ufuk', k.x, k.x + k.w, t.cizgi)}<radialGradient id="g-ay"><stop offset="0" stop-color="${t.ay}" stop-opacity=".42"/><stop offset="1" stop-color="${t.ay}" stop-opacity="0"/></radialGradient></defs><circle cx="${s1(ay.x)}" cy="${s1(ay.y)}" r="${s1(R * 2.6)}" fill="url(#g-ay)"/><g fill="${t.yildiz}">${yildiz}</g><path d="${hilal}" fill="${t.ay}"/><g fill="${t.ay}">${yansima}</g><g fill="none" stroke="url(#g-ufuk)" stroke-width="${s1(1.7 * k.o)}" stroke-linejoin="round">${dalga}</g>`;
}

/** Ses düzeyi çubukları: gürültü ve korunma. */
function cubuklar(k, r, t) {
  const n = Math.round(k.w / (25 * k.o));
  const adim = k.w / n;
  const f = r() * 6;
  let d = '';
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const zarf = 0.16 + 0.84 * Math.exp(-(((u - 0.5) / 0.23) ** 2));
    const g = Math.abs(0.58 * Math.sin(i * 0.53 + f) + 0.42 * Math.sin(i * 1.27 - f)) * 0.75 + 0.25;
    const h = k.h * 0.86 * zarf * g;
    d += `<rect x="${s1(k.x + i * adim + adim * 0.24)}" y="${s1(k.y + k.h / 2 - h / 2)}" width="${s1(adim * 0.52)}" height="${s1(h)}" rx="${s1(adim * 0.26)}" fill-opacity="${(0.45 + 0.55 * zarf).toFixed(2)}"/>`;
  }
  return `<defs>${gecisYatay('g-cubuk', k.x, k.x + k.w, t.cizgi)}</defs><g fill="url(#g-cubuk)">${d}</g>`;
}

/** Bir arada duran noktalar: bazıları kendi sesini duyar. */
function topluluk(k, r, t) {
  const cx = k.x + k.w / 2;
  const cy = k.y + k.h / 2;
  const c = Math.min(k.w * 0.5, k.h * 0.52) / Math.sqrt(47);
  let d = '';
  for (let i = 0; i < 47; i++) {
    const m = c * Math.sqrt(i + 0.6);
    const a = i * 2.399963;
    const x = cx + m * Math.cos(a) * Math.min(1.35, k.w / k.h);
    const y = cy + m * Math.sin(a);
    const b = c * (0.26 + r() * 0.16);
    const yanik = r() < 0.36;
    d += yanik
      ? `<circle cx="${s1(x)}" cy="${s1(y)}" r="${s1(b * 1.75)}" fill="none" stroke="${t.cizgi[2]}" stroke-opacity=".5" stroke-width="${s1(1.6 * k.o)}"/><circle cx="${s1(x)}" cy="${s1(y)}" r="${s1(b)}" fill="${t.cizgi[2]}"/>`
      : `<circle cx="${s1(x)}" cy="${s1(y)}" r="${s1(b)}" fill="${i % 3 ? t.cizgi[0] : t.cizgi[1]}" fill-opacity="${(0.4 + r() * 0.45).toFixed(2)}"/>`;
  }
  return d;
}

const DESENLER = { ipek, halkalar, diken, gece, cubuklar, topluluk, nabiz: (k, r, t) => ipek(k, r, t, { nabiz: true }) };

// Konu, içeriğin adresinden ve başlığından anlaşılır; ilk eşleşen kullanılır.
const KONULAR = [
  [/gece|uyku|uyuya/, 'gece'],
  [/pulsatil|nab[iı]z|kalp/, 'nabiz'],
  [/cocuk|ergen|bebek|aile/, 'topluluk'],
  [/mizofoni/, 'diken'],
  [/hiperakuzi|ses-hassasiyeti/, 'halkalar'],
  [/gurultu|muzik|kulaklik|isitme|cihaz/, 'cubuklar'],
];

export function desenSec(slug) {
  for (const [kalip, ad] of KONULAR) if (kalip.test(slug)) return ad;
  if (/tinnitus|cinlama/.test(slug)) return 'ipek';
  return ['ipek', 'halkalar', 'cubuklar', 'topluluk'][Math.floor(rastgele(slug)() * 4)];
}

export const desenCiz = (ad, kutu, tohum, tema) => (DESENLER[ad] ?? ipek)(kutu, rastgele(tohum), tema);
