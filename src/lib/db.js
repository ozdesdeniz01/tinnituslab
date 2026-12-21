// Veritabanı bağlantısı.
// DATABASE_URL tanımlıysa gerçek PostgreSQL kullanılır (yayın ortamı).
// Tanımlı değilse bellekte çalışan bir PostgreSQL (PGlite) açılır: önizleme ve test içindir,
// sunucu yeniden başladığında içindeki veriler silinir.
import { tohumla } from './tohum.js';
import { gocEt } from './gocler.js';

const SEMA = [
  `CREATE TABLE IF NOT EXISTS belge (
     id SERIAL PRIMARY KEY,
     tur TEXT NOT NULL,
     slug TEXT NOT NULL,
     baslik TEXT NOT NULL DEFAULT '',
     ozet TEXT NOT NULL DEFAULT '',
     govde TEXT NOT NULL DEFAULT '',
     kapak TEXT NOT NULL DEFAULT '',
     tarih TEXT NOT NULL DEFAULT '',
     sira INTEGER NOT NULL DEFAULT 0,
     yayinda BOOLEAN NOT NULL DEFAULT TRUE,
     ek JSONB NOT NULL DEFAULT '{}'::jsonb,
     olusturma TIMESTAMPTZ NOT NULL DEFAULT now(),
     guncelleme TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (tur, slug)
   )`,
  `CREATE TABLE IF NOT EXISTS yorum (
     id SERIAL PRIMARY KEY,
     belge_id INTEGER NOT NULL REFERENCES belge(id) ON DELETE CASCADE,
     ad TEXT NOT NULL,
     eposta TEXT NOT NULL,
     metin TEXT NOT NULL,
     durum TEXT NOT NULL DEFAULT 'yayinda',
     yanit TEXT NOT NULL DEFAULT '',
     yanit_tarihi TIMESTAMPTZ,
     iz TEXT NOT NULL DEFAULT '',
     tarih TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS yorum_belge ON yorum (belge_id, tarih)`,
  `CREATE TABLE IF NOT EXISTS basvuru (
     id SERIAL PRIMARY KEY,
     tur TEXT NOT NULL,
     ad TEXT NOT NULL DEFAULT '',
     eposta TEXT NOT NULL DEFAULT '',
     veri JSONB NOT NULL DEFAULT '{}'::jsonb,
     okundu BOOLEAN NOT NULL DEFAULT FALSE,
     iz TEXT NOT NULL DEFAULT '',
     tarih TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS ayar (
     anahtar TEXT PRIMARY KEY,
     deger JSONB NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS yonetici (
     id SERIAL PRIMARY KEY,
     eposta TEXT NOT NULL UNIQUE,
     parola TEXT NOT NULL,
     olusturma TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS oturum (
     jeton TEXT PRIMARY KEY,
     yonetici_id INTEGER NOT NULL REFERENCES yonetici(id) ON DELETE CASCADE,
     bitis TIMESTAMPTZ NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS dosya (
     id TEXT PRIMARY KEY,
     ad TEXT NOT NULL,
     tur TEXT NOT NULL,
     boyut INTEGER NOT NULL,
     icerik BYTEA NOT NULL,
     tarih TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS deneme (
     id SERIAL PRIMARY KEY,
     iz TEXT NOT NULL,
     zaman TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
];

let hazir; // Promise<{ tur, q }>

async function baglan() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  let db;
  if (url) {
    const { default: postgres } = await import('postgres');
    const sql = postgres(url, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 15 });
    db = { tur: 'postgres', q: (metin, degerler = []) => sql.unsafe(metin, degerler) };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const pg = new PGlite();
    db = { tur: 'bellek', q: async (metin, degerler = []) => (await pg.query(metin, degerler)).rows };
  }
  for (const ifade of SEMA) await db.q(ifade);
  await tohumla(db);
  await gocEt(db);
  return db;
}

export function vt() {
  if (!hazir) {
    hazir = baglan().catch((hata) => {
      hazir = undefined; // sonraki istekte yeniden denensin
      throw hata;
    });
  }
  return hazir;
}

/** Sorgu çalıştırır, satırları döndürür. */
export async function q(metin, degerler = []) {
  const db = await vt();
  return db.q(metin, degerler);
}

/** Önizleme (kalıcı olmayan) veritabanı mı? */
export async function onizlemeMi() {
  return (await vt()).tur === 'bellek';
}

/** Parolasız önizleme girişi yalnızca geliştirme ortamında veya ONIZLEME=1 iken, kalıcı olmayan veritabanında açılır. */
export async function onizlemeAcik() {
  return (await onizlemeMi()) && (import.meta.env.DEV || process.env.ONIZLEME === '1');
}
