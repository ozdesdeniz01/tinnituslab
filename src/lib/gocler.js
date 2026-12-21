// Tek seferlik veri güncellemeleri ("göç"). tohum.js yalnızca boş veritabanını doldurur;
// yayındaki siteye sonradan eklenen hazır içerik buradan girer.
// Her göç bir kez çalışır: son çalışanın numarası `ayar` tablosunda `surum` anahtarında tutulur.
// Böylece panelden silinen ya da değiştirilen bir kayıt sonraki açılışta geri gelmez.
import { bugun } from './metin.js';

const belgeEkle = (db, b) =>
  db.q(
    `INSERT INTO belge (tur, slug, baslik, ozet, govde, kapak, tarih, sira, yayinda, ek)
     VALUES ($1,$2,$3,$4,$5,$6,$7,0,TRUE,$8::text::jsonb) ON CONFLICT (tur, slug) DO NOTHING`,
    [b.tur, b.slug, b.baslik, b.ozet || '', b.govde || '', b.kapak || '', b.tarih || '', JSON.stringify(b.ek || {})]
  );

// Tarihler düzenleyicilerin kendi duyurularından alınmıştır (Aralık 2026'da denetlendi).
const ETKINLIKLER_2027 = [
  {
    slug: 'tinnitus-farkindalik-haftasi-2027',
    baslik: 'Tinnitus Farkındalık Haftası',
    tarih: '2027-02-01',
    ek: { bitis: '2027-02-07', tur: 'Farkındalık günü', yer: 'Dünya genelinde', baglanti: 'https://tinnitus.org.uk/' },
    ozet: 'Kulak çınlamasının daha iyi tanınması için her yıl şubat ayının ilk tam haftasında düzenlenir. Hafta boyunca birçok ülkede bilgilendirme etkinlikleri yapılır.',
  },
  {
    slug: 'tinnitus-uk-konferansi-2027',
    baslik: 'Tinnitus UK Konferansı',
    tarih: '2027-02-02',
    ek: { bitis: '', tur: 'Kongre', yer: 'Manchester, Birleşik Krallık', baglanti: 'https://tinnitus.org.uk/event/tinnitus-uk-2027-conference/' },
    ozet: 'Araştırmacıları, klinisyenleri ve kulak çınlaması yaşayan kişileri bir araya getiren bir günlük konferans. Oturum kayıtları sonradan da izlenebilecek.',
  },
  {
    slug: 'dunya-isitme-gunu-2027',
    baslik: 'Dünya İşitme Günü',
    tarih: '2027-03-03',
    ek: { bitis: '', tur: 'Farkındalık günü', yer: 'Dünya genelinde', baglanti: 'https://www.who.int/campaigns/world-hearing-day/2027' },
    ozet: 'Dünya Sağlık Örgütü her yıl 3 Mart’ta işitme sağlığına dikkat çeker. 2027’nin konusu yetişkinlerde işitme kaybı: belirtileri tanımak ve işitmeyi gecikmeden kontrol ettirmek.',
  },
  {
    slug: 'uluslararasi-gurultu-farkindalik-gunu-2027',
    baslik: 'Uluslararası Gürültü Farkındalık Günü',
    tarih: '2027-04-28',
    ek: { bitis: '', tur: 'Farkındalık günü', yer: 'Dünya genelinde', baglanti: 'https://noiseawareness.org/' },
    ozet: 'Gürültünün işitme ve genel sağlık üzerindeki etkilerine dikkat çekmek için 1996’dan beri nisan ayının son çarşamba günü anılır.',
  },
  {
    slug: 'dunya-tinnitus-kongresi-2027',
    baslik: '4. Dünya Tinnitus Kongresi ve 15. Uluslararası Tinnitus Semineri',
    tarih: '2027-06-30',
    ek: { bitis: '2027-07-02', tur: 'Kongre', yer: 'Londra, Birleşik Krallık', baglanti: 'https://wtc2027.co.uk/' },
    ozet: 'Tinnitus alanında çalışan araştırmacı ve klinisyenlerin katıldığı uluslararası bilimsel toplantı. İki toplantı bu yıl birlikte düzenleniyor; programda 11 bilimsel oturum dizisi yer alıyor.',
  },
  {
    slug: 'dunya-mizofoni-farkindalik-gunu-2027',
    baslik: 'Dünya Mizofoni Farkındalık Günü',
    tarih: '2027-07-09',
    ek: { bitis: '', tur: 'Farkındalık günü', yer: 'Dünya genelinde', baglanti: 'https://misophoniaday.com/' },
    ozet: 'Mizofoninin tanınması ve bu durumu yaşayan kişilerin daha iyi anlaşılması için her yıl 9 Temmuz’da anılır.',
  },
];

const GOCLER = [
  [
    1,
    async (db) => {
      for (const e of ETKINLIKLER_2027) await belgeEkle(db, { tur: 'etkinlik', ...e });
      await belgeEkle(db, {
        tur: 'duyuru',
        slug: '2027-takvimi',
        baslik: '2027 takvimi yayında: farkındalık günleri ve bilimsel toplantılar',
        ozet: 'Kulak çınlaması, ses hassasiyeti ve mizofoni alanında 2027’nin öne çıkan günlerini ve toplantılarını tek sayfada topladık.',
        kapak: '/gorseller/takvim-2027.jpg',
        tarih: bugun(),
        ek: { kapakAciklama: 'Bir yılı gösteren ses dalgası; etkinliklerin olduğu günlerde dalga yükseliyor.' },
        govde:
          '<p>Siteye yeni bir sayfa ekledik: <a href="/takvim/">Takvim</a>. Kulak çınlaması, ses hassasiyeti ve mizofoni alanındaki farkındalık günlerini ve bilimsel toplantıları burada tarih sırasıyla bulabilirsiniz.</p>' +
          '<h2>2027’de öne çıkanlar</h2>' +
          '<ul>' +
          '<li><strong>1–7 Şubat:</strong> Tinnitus Farkındalık Haftası</li>' +
          '<li><strong>2 Şubat:</strong> Tinnitus UK Konferansı, Manchester</li>' +
          '<li><strong>3 Mart:</strong> Dünya İşitme Günü</li>' +
          '<li><strong>28 Nisan:</strong> Uluslararası Gürültü Farkındalık Günü</li>' +
          '<li><strong>30 Haziran – 2 Temmuz:</strong> 4. Dünya Tinnitus Kongresi ve 15. Uluslararası Tinnitus Semineri, Londra</li>' +
          '<li><strong>9 Temmuz:</strong> Dünya Mizofoni Farkındalık Günü</li>' +
          '</ul>' +
          '<p>Tarihleri düzenleyicilerin kendi duyurularından aldık. Değişiklik olabileceği için katılmayı düşündüğünüz etkinliğin resmî sayfasına da bakmanızı öneririz; bağlantılar Takvim sayfasında yer alıyor.</p>' +
          '<p>Yeni etkinlikler duyuruldukça takvime eklenecek.</p>',
      });
    },
  ],
];

export async function gocEt(db) {
  await db.q(`INSERT INTO ayar (anahtar, deger) VALUES ('surum', '0'::jsonb) ON CONFLICT (anahtar) DO NOTHING`);
  const [s] = await db.q(`SELECT deger FROM ayar WHERE anahtar = 'surum'`);
  let surum = Number(s?.deger) || 0;
  for (const [no, uygula] of GOCLER) {
    if (no <= surum) continue;
    await uygula(db);
    await db.q(`UPDATE ayar SET deger = $1::text::jsonb WHERE anahtar = 'surum'`, [String(no)]);
    surum = no;
  }
}
