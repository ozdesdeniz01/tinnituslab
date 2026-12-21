// Veri erişimi: belgeler, yorumlar, başvurular ve site ayarları.
import { q } from './db.js';
import { VARSAYILAN_AYAR } from './tohum.js';
import { slugMetin, temizHtml } from './metin.js';

const SIRALAMA = {
  yazi: 'tarih DESC, id DESC',
  haber: 'tarih DESC, id DESC',
  duyuru: 'tarih DESC, id DESC',
  video: 'tarih DESC, id DESC',
  cagri: 'tarih DESC, id DESC',
  etkinlik: 'tarih ASC, id ASC',
  yayin: "(ek->>'yil') DESC NULLS LAST, sira ASC, id ASC",
  bilgi: 'sira ASC, id ASC',
  calisma: 'sira ASC, id ASC',
  sss: 'sira ASC, id ASC',
  terim: 'baslik ASC',
};

export const GUNCEL_TURLERI = ['yazi', 'haber', 'duyuru'];

/** Bir türdeki belgeler. tumu=true ise taslaklar da gelir (yönetim paneli). */
export async function belgeler(tur, { tumu = false, sinir = 500 } = {}) {
  const turler = Array.isArray(tur) ? tur : [tur];
  const sira = SIRALAMA[turler[0]] || 'id DESC';
  return q(
    `SELECT * FROM belge WHERE tur = ANY($1::text[]) ${tumu ? '' : 'AND yayinda'} ORDER BY ${sira} LIMIT ${Number(sinir) || 500}`,
    [turler]
  );
}

export async function belge(tur, slug, { tumu = false } = {}) {
  const turler = Array.isArray(tur) ? tur : [tur];
  const [b] = await q(`SELECT * FROM belge WHERE tur = ANY($1::text[]) AND slug = $2 ${tumu ? '' : 'AND yayinda'} LIMIT 1`, [turler, slug]);
  return b ?? null;
}

export async function belgeKimlikle(id) {
  const [b] = await q('SELECT * FROM belge WHERE id = $1', [Number(id) || 0]);
  return b ?? null;
}

export async function sayilar() {
  const satirlar = await q('SELECT tur, count(*)::int AS n FROM belge WHERE yayinda GROUP BY tur');
  return Object.fromEntries(satirlar.map((s) => [s.tur, s.n]));
}

/** Aynı türde çakışmayan bir adres parçası üretir. */
async function bosSlug(tur, istenen, haricId) {
  const kok = slugMetin(istenen).slice(0, 90) || tur;
  for (let i = 0; i < 50; i++) {
    const aday = i === 0 ? kok : `${kok}-${i + 1}`;
    const [var_] = await q('SELECT id FROM belge WHERE tur = $1 AND slug = $2 AND id <> $3', [tur, aday, haricId || 0]);
    if (!var_) return aday;
  }
  return `${kok}-${Date.now()}`;
}

/** Belge ekler veya günceller; kimliğini döndürür. */
export async function belgeKaydet(tur, id, v) {
  const govde = temizHtml(v.govde);
  const ek = JSON.stringify(v.ek ?? {});
  if (id) {
    await q(
      `UPDATE belge SET baslik=$1, ozet=$2, govde=$3, kapak=$4, tarih=$5, sira=$6, yayinda=$7, ek=$8::text::jsonb, guncelleme=now()
       WHERE id=$9 AND tur=$10`,
      [v.baslik, v.ozet, govde, v.kapak, v.tarih, v.sira, v.yayinda, ek, id, tur]
    );
    return id;
  }
  const slug = await bosSlug(tur, v.baslik);
  const [s] = await q(
    `INSERT INTO belge (tur, slug, baslik, ozet, govde, kapak, tarih, sira, yayinda, ek)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::text::jsonb) RETURNING id`,
    [tur, slug, v.baslik, v.ozet, govde, v.kapak, v.tarih, v.sira, v.yayinda, ek]
  );
  return s.id;
}

export const belgeSil = (tur, id) => q('DELETE FROM belge WHERE id = $1 AND tur = $2', [id, tur]);

// ---------- Yorumlar ----------
export const yorumlar = (belgeId) =>
  q(`SELECT id, ad, metin, yanit, yanit_tarihi, tarih FROM yorum WHERE belge_id = $1 AND durum = 'yayinda' ORDER BY tarih ASC`, [belgeId]);

export async function yorumSayilari(belgeIdleri) {
  if (!belgeIdleri.length) return {};
  const s = await q(`SELECT belge_id, count(*)::int AS n FROM yorum WHERE durum = 'yayinda' AND belge_id = ANY($1::int[]) GROUP BY belge_id`, [belgeIdleri]);
  return Object.fromEntries(s.map((x) => [x.belge_id, x.n]));
}

export const yorumEkle = (y) =>
  q('INSERT INTO yorum (belge_id, ad, eposta, metin, durum, iz) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [y.belgeId, y.ad, y.eposta, y.metin, y.durum, y.iz]);

export async function sonYorumSayisi(iz, dakika = 10) {
  const [s] = await q(`SELECT count(*)::int AS n FROM yorum WHERE iz = $1 AND tarih > now() - ($2 || ' minutes')::interval`, [iz, String(dakika)]);
  return s.n;
}

export const tumYorumlar = (durum) =>
  q(
    `SELECT y.*, b.baslik AS belge_baslik, b.tur AS belge_tur, b.slug AS belge_slug
     FROM yorum y JOIN belge b ON b.id = y.belge_id
     ${durum ? 'WHERE y.durum = $1' : ''} ORDER BY y.tarih DESC LIMIT 300`,
    durum ? [durum] : []
  );

export const yorumDurum = (id, durum) => q('UPDATE yorum SET durum = $1 WHERE id = $2', [durum, id]);
export const yorumYanitla = (id, yanit) =>
  q('UPDATE yorum SET yanit = $1, yanit_tarihi = CASE WHEN $1 = \'\' THEN NULL ELSE now() END WHERE id = $2', [yanit, id]);
export const yorumSil = (id) => q('DELETE FROM yorum WHERE id = $1', [id]);

// ---------- Başvurular ----------
export const basvuruEkle = (b) =>
  q('INSERT INTO basvuru (tur, ad, eposta, veri, iz) VALUES ($1,$2,$3,$4::text::jsonb,$5) RETURNING id', [b.tur, b.ad, b.eposta, JSON.stringify(b.veri ?? {}), b.iz]);
export const basvurular = () => q('SELECT * FROM basvuru ORDER BY tarih DESC LIMIT 300');
export const basvuruOkundu = (id, okundu) => q('UPDATE basvuru SET okundu = $1 WHERE id = $2', [okundu, id]);
export const basvuruSil = (id) => q('DELETE FROM basvuru WHERE id = $1', [id]);
export async function sonBasvuruSayisi(iz, dakika = 10) {
  const [s] = await q(`SELECT count(*)::int AS n FROM basvuru WHERE iz = $1 AND tarih > now() - ($2 || ' minutes')::interval`, [iz, String(dakika)]);
  return s.n;
}

export async function ozet() {
  const [[y], [b], [by]] = await Promise.all([
    q(`SELECT count(*) FILTER (WHERE tarih > now() - interval '7 days')::int AS hafta,
              count(*) FILTER (WHERE durum = 'bekliyor')::int AS bekleyen,
              count(*) FILTER (WHERE durum = 'yayinda' AND yanit = '')::int AS yanitsiz,
              count(*)::int AS toplam FROM yorum`),
    q(`SELECT count(*) FILTER (WHERE NOT okundu)::int AS yeni, count(*)::int AS toplam FROM basvuru`),
    q(`SELECT count(*) FILTER (WHERE yayinda)::int AS yayinda, count(*) FILTER (WHERE NOT yayinda)::int AS taslak FROM belge WHERE tur = ANY($1::text[])`, [
      [...GUNCEL_TURLERI, 'bilgi', 'video'],
    ]),
  ]);
  return { yorum: y, basvuru: b, icerik: by };
}

// ---------- Ayarlar ----------
const birlestir = (d, v) =>
  Object.fromEntries(
    Object.entries(d).map(([k, dv]) =>
      dv && typeof dv === 'object' && !Array.isArray(dv) ? [k, birlestir(dv, v?.[k] ?? {})] : [k, v?.[k] === undefined || v?.[k] === null ? dv : v[k]]
    )
  );

let onbellek = { zaman: 0, deger: null };

/** Site ayarları; eksik alanlar varsayılanla tamamlanır. 15 saniye önbellekte tutulur. */
export async function ayarlar({ taze = false } = {}) {
  if (!taze && onbellek.deger && Date.now() - onbellek.zaman < 15000) return onbellek.deger;
  const [s] = await q(`SELECT deger FROM ayar WHERE anahtar = 'site'`);
  const deger = birlestir(VARSAYILAN_AYAR, s?.deger ?? {});
  onbellek = { zaman: Date.now(), deger };
  return deger;
}

export async function ayarKaydet(deger) {
  await q(`INSERT INTO ayar (anahtar, deger) VALUES ('site', $1::text::jsonb) ON CONFLICT (anahtar) DO UPDATE SET deger = EXCLUDED.deger`, [JSON.stringify(deger)]);
  onbellek = { zaman: 0, deger: null };
}
