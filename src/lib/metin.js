// Metin yardımcıları: adres parçası, tarih biçimi, güvenli HTML.
import sanitizeHtml from 'sanitize-html';

const harf = { ı: 'i', İ: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g', ü: 'u', Ü: 'u', ö: 'o', Ö: 'o', ç: 'c', Ç: 'c', â: 'a', î: 'i', û: 'u' };

/** Başlıktan adres parçası üretir; Türkçe harfleri ve boşlukları düzeltir. */
export const slugMetin = (metin) =>
  String(metin ?? '')
    .replace(/[ıİşŞğĞüÜöÖçÇâîû]/g, (h) => harf[h])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const gecerli = (d) => {
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t;
};

/** 20 Kasım 2026 */
export const tarih = (d) => {
  const t = gecerli(d);
  return t ? t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }) : '';
};

/** 20 Kasım 2026 14:05 */
export const tarihSaat = (d) => {
  const t = gecerli(d);
  return t
    ? t.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })
    : '';
};

/** 2026-11-20 */
export const isoTarih = (d) => {
  const t = gecerli(d);
  return t ? t.toISOString().slice(0, 10) : '';
};

export const bugun = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

/** Yönetim panelinden gelen zengin metni güvenli etiketlerle sınırlar. */
export const temizHtml = (ham) =>
  sanitizeHtml(String(ham ?? ''), {
    allowedTags: ['p', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'a', 'blockquote', 'br', 'img', 'figure', 'figcaption', 'hr'],
    allowedAttributes: { a: ['href', 'title', 'rel', 'target'], img: ['src', 'alt', 'width', 'height', 'loading'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    allowProtocolRelative: false,
    transformTags: {
      b: 'strong',
      i: 'em',
      h1: 'h2',
      h4: 'h3',
      div: 'p',
      a: (tagName, attribs) => {
        const dis = /^https?:\/\//.test(attribs.href || '');
        return { tagName, attribs: { href: attribs.href || '', ...(dis ? { rel: 'noopener', target: '_blank' } : {}) } };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { src: attribs.src || '', alt: attribs.alt || '', loading: 'lazy' } }),
    },
    exclusiveFilter: (f) => f.tag === 'p' && !f.text.trim() && (f.mediaChildren ?? []).length === 0,
  }).trim();

/** HTML'den düz metin (özet ve okuma süresi için). */
export const duzMetin = (h) => sanitizeHtml(String(h ?? ''), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim();

/** Yaklaşık okuma süresi (dakika). */
export const okumaSuresi = (h) => Math.max(1, Math.round(duzMetin(h).split(' ').length / 200));

/** "Ayşe Kaya" → "Ayşe K." */
export const kisaAd = (ad) => {
  const p = String(ad ?? '').trim().split(/\s+/).filter(Boolean);
  if (p.length < 2) return p[0] || 'Ziyaretçi';
  return `${p.slice(0, -1).join(' ')} ${p.at(-1)[0].toLocaleUpperCase('tr-TR')}.`;
};

/** YouTube bağlantısından video kimliğini çıkarır. */
export const youtubeKimlik = (adres) => {
  const m = String(adres ?? '').match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : /^[A-Za-z0-9_-]{11}$/.test(String(adres ?? '').trim()) ? String(adres).trim() : '';
};

/** Dosya yolunu site içi adrese çevirir. */
export const dosyaYolu = (y) => {
  if (!y || typeof y !== 'string') return '';
  if (/^https?:\/\//.test(y)) return y;
  return '/' + y.replace(/^\/+/, '').replace(/^public\//, '');
};
