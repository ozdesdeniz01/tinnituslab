// Yönetici girişi: parola özeti (scrypt), oturum çerezi, deneme sınırı.
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { q, onizlemeAcik } from './db.js';

const CEREZ = 'tl_oturum';
const SURE_GUN = 14;

const ozet = (metin) => createHash('sha256').update(metin).digest('hex');

export function parolaOzeti(parola) {
  const tuz = randomBytes(16);
  const anahtar = scryptSync(parola, tuz, 64);
  return `scrypt$${tuz.toString('hex')}$${anahtar.toString('hex')}`;
}

export function parolaDogru(parola, kayit) {
  const [tur, tuzHex, anahtarHex] = String(kayit).split('$');
  if (tur !== 'scrypt' || !tuzHex || !anahtarHex) return false;
  const beklenen = Buffer.from(anahtarHex, 'hex');
  const gelen = scryptSync(parola, Buffer.from(tuzHex, 'hex'), beklenen.length);
  return timingSafeEqual(beklenen, gelen);
}

let tuz; // Promise<string>

/** Adres özetleri için gizli değer: ilk kullanımda rastgele üretilir ve veritabanında saklanır. */
function tuzAl() {
  if (!tuz) {
    tuz = (async () => {
      if (process.env.OTURUM_GIZLI) return process.env.OTURUM_GIZLI;
      await q(`INSERT INTO ayar (anahtar, deger) VALUES ('tuz', to_jsonb($1::text)) ON CONFLICT (anahtar) DO NOTHING`, [randomBytes(24).toString('hex')]);
      const [s] = await q(`SELECT deger #>> '{}' AS deger FROM ayar WHERE anahtar = 'tuz'`);
      return s.deger;
    })().catch((hata) => {
      tuz = undefined;
      throw hata;
    });
  }
  return tuz;
}

/** İstek sahibini tanımlayan, geri döndürülemez iz (IP özetinden). */
export async function izUret(adres) {
  return ozet(`${await tuzAl()}:${adres || 'bilinmiyor'}`).slice(0, 32);
}

export function istemciAdresi(Astro) {
  try {
    return Astro.clientAddress || '';
  } catch {
    return Astro.request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
  }
}

export async function yoneticiVarMi() {
  const [s] = await q('SELECT count(*)::int AS n FROM yonetici');
  return s.n > 0;
}

export async function yoneticiOlustur(eposta, parola) {
  const [s] = await q('INSERT INTO yonetici (eposta, parola) VALUES ($1, $2) RETURNING id', [eposta.toLowerCase().trim(), parolaOzeti(parola)]);
  return s.id;
}

export async function parolaDegistir(yoneticiId, yeni) {
  await q('UPDATE yonetici SET parola = $1 WHERE id = $2', [parolaOzeti(yeni), yoneticiId]);
  await q('DELETE FROM oturum WHERE yonetici_id = $1', [yoneticiId]);
}

export async function cokDenemeMi(iz) {
  const [s] = await q(`SELECT count(*)::int AS n FROM deneme WHERE iz = $1 AND zaman > now() - interval '15 minutes'`, [iz]);
  return s.n >= 8;
}

/** E-posta ve parola doğruysa yöneticiyi döndürür; değilse denemeyi kaydeder. */
export async function girisDene(eposta, parola, iz) {
  const [y] = await q('SELECT * FROM yonetici WHERE eposta = $1', [String(eposta).toLowerCase().trim()]);
  const dogru = y ? parolaDogru(parola, y.parola) : (parolaOzeti(parola), false);
  if (!dogru) {
    await q('INSERT INTO deneme (iz) VALUES ($1)', [iz]);
    return null;
  }
  return y;
}

export async function oturumAc(Astro, yoneticiId) {
  const jeton = randomBytes(32).toString('hex');
  const bitis = new Date(Date.now() + SURE_GUN * 864e5);
  await q('INSERT INTO oturum (jeton, yonetici_id, bitis) VALUES ($1, $2, $3)', [ozet(jeton), yoneticiId, bitis.toISOString()]);
  await q('DELETE FROM oturum WHERE bitis < now()');
  Astro.cookies.set(CEREZ, jeton, {
    httpOnly: true,
    secure: Astro.url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: SURE_GUN * 86400,
  });
}

/** Geçerli oturumun yöneticisi; yoksa null. */
export async function oturumdaki(Astro) {
  const jeton = Astro.cookies.get(CEREZ)?.value;
  if (!jeton) return null;
  const [s] = await q(
    `SELECT y.id, y.eposta FROM oturum o JOIN yonetici y ON y.id = o.yonetici_id WHERE o.jeton = $1 AND o.bitis > now()`,
    [ozet(jeton)]
  );
  return s ?? null;
}

export async function oturumKapat(Astro) {
  const jeton = Astro.cookies.get(CEREZ)?.value;
  if (jeton) await q('DELETE FROM oturum WHERE jeton = $1', [ozet(jeton)]);
  Astro.cookies.delete(CEREZ, { path: '/' });
}

/** Önizleme modunda tek tıkla giriş için örnek yönetici (yalnızca kalıcı olmayan veritabanında). */
export async function onizlemeGirisi(Astro) {
  if (!(await onizlemeAcik())) return false;
  let [y] = await q(`SELECT id FROM yonetici WHERE eposta = 'onizleme@tinnituslab.yerel'`);
  if (!y) [y] = await q(`INSERT INTO yonetici (eposta, parola) VALUES ('onizleme@tinnituslab.yerel', $1) RETURNING id`, [parolaOzeti(randomBytes(24).toString('hex'))]);
  await oturumAc(Astro, y.id);
  return true;
}
