// İlk kurulumda veritabanını mevcut içerikle doldurur. Tablo boş değilse hiçbir şey yapmaz.
import siteJson from '../data/site.json';
import yayinlar from '../data/yayinlar.json';
import sss from '../data/sss.json';
import sozluk from '../data/sozluk.json';
import { slugMetin, bugun } from './metin.js';

const bilgiDosyalari = import.meta.glob('../icerik/bilgi/*.md', { eager: true });
const yaziDosyalari = import.meta.glob('../icerik/notlar/*.md', { eager: true });

export const VARSAYILAN_AYAR = {
  ad: 'TinnitusLab',
  aciklama:
    'Kulak çınlaması (tinnitus), ses hassasiyeti (hiperakuzi) ve mizofoni alanında, uluslararası kılavuzlara ve hakemli yayınlara dayanan bilgilendirme platformu.',
  anaSayfa: {
    baslik: 'Kulak çınlamasını anlamak, onunla baş etmenin ilk adımıdır.',
    giris:
      'Kulak çınlaması, ses hassasiyeti ve mizofoni hakkında güvenilir bilgiye ulaşın, sorularınızı sorun, araştırmalara katkıda bulunun.',
  },
  uzman: {
    ad: 'Dr. Nazife Öztürk Özdeş',
    unvan: 'Odyolog, Akademisyen',
    foto: '/gorseller/nazife-ozturk-ozdes-sunum.jpg',
    fotoAciklama: 'Bir bilimsel toplantıda sunum sırasında',
    kisaOzgecmis: '',
    ozgecmis: '',
    scholar: '',
  },
  hakkimizda:
    'TinnitusLab’i, kulak çınlaması yaşayan insanların en çok ihtiyaç duyduğu şeyi sunmak için kurduk: anlaşılır ve güvenilir bilgi.\n\nÇınlama başladığında insanın aklına ilk gelen sorular hep aynıdır: Bu ses neden var? Geçecek mi? Ciddi bir şeyin habercisi mi? Yanıt bulamayınca kaygı büyür, kaygı büyüdükçe ses daha da öne çıkar. Bu döngüyü kırmanın yolu çoğu zaman doğru bilgiden geçer.\n\nBurada okuduğunuz her yazı uluslararası kılavuzlara ve hakemli dergilerde yayımlanmış araştırmalara dayanır. Bilineni olduğu gibi anlatır, henüz bilinmeyeni de saklamayız. Kanıtı olmayan yöntemleri önermez, kimseye sonuç sözü vermeyiz.\n\nTinnitusLab bir sağlık kuruluşu değildir; muayene etmez, tanı koymaz, tedavi uygulamaz. Amacımız, durumunuzu daha iyi anlamanıza ve başvuracağınız uzmanla daha verimli bir görüşme yapmanıza yardımcı olmaktır.',
  iletisim: { telefon: '', eposta: '', adres: '', calismaSaatleri: '' },
  sosyal: { instagram: '', youtube: '', linkedin: '' },
  yorum: { onay: false, tamAd: false },
};

const html = async (m) => (typeof m.compiledContent === 'function' ? await m.compiledContent() : '');
const gun = (d) => {
  if (!d) return '';
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? '' : t.toISOString().slice(0, 10);
};

export async function tohumla(db) {
  const [{ n }] = await db.q('SELECT count(*)::int AS n FROM belge');
  if (n > 0) return;

  const ekle = (b) =>
    db.q(
      `INSERT INTO belge (tur, slug, baslik, ozet, govde, kapak, tarih, sira, yayinda, ek)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::text::jsonb) ON CONFLICT (tur, slug) DO NOTHING`,
      [b.tur, b.slug, b.baslik || '', b.ozet || '', b.govde || '', b.kapak || '', b.tarih || '', b.sira || 0, b.yayinda !== false, JSON.stringify(b.ek || {})]
    );

  for (const m of Object.values(bilgiDosyalari)) {
    const f = m.frontmatter ?? {};
    await ekle({
      tur: 'bilgi',
      slug: slugMetin(m.file.split('/').pop().replace(/\.md$/, '')),
      baslik: f.baslik,
      ozet: f.ozet,
      govde: await html(m),
      sira: Number(f.sira) || 0,
      ek: {
        grup: f.grup === 'Günlük yaşam' ? 'Günlük yaşam' : 'Durumlar',
        kaynaklar: Array.isArray(f.kaynaklar) ? f.kaynaklar : [],
        denetlendi: f.denetlendi === true,
        guncelleme: gun(f.guncelleme),
      },
    });
  }
  for (const m of Object.values(yaziDosyalari)) {
    const f = m.frontmatter ?? {};
    if (f.taslak === true) continue;
    await ekle({
      tur: 'yazi',
      slug: slugMetin(m.file.split('/').pop().replace(/\.md$/, '')),
      baslik: f.baslik,
      ozet: f.ozet,
      govde: await html(m),
      kapak: typeof f.kapak === 'string' ? f.kapak : '',
      tarih: gun(f.tarih),
    });
  }
  let i = 0;
  for (const y of Array.isArray(yayinlar) ? yayinlar : []) {
    await ekle({
      tur: 'yayin',
      slug: slugMetin(y.baslik).slice(0, 80) || `yayin-${i}`,
      baslik: y.baslik,
      sira: i++,
      ek: { yil: y.yil, yazarlar: y.yazarlar, dergi: y.dergi, ayrinti: y.ayrinti, baglanti: y.baglanti },
    });
  }
  i = 0;
  for (const s of Array.isArray(sss) ? sss : []) {
    await ekle({ tur: 'sss', slug: slugMetin(s.soru).slice(0, 80) || `soru-${i}`, baslik: s.soru, ozet: s.yanit, sira: i++ });
  }
  i = 0;
  for (const t of Array.isArray(sozluk) ? sozluk : []) {
    await ekle({ tur: 'terim', slug: slugMetin(t.terim).slice(0, 80) || `terim-${i}`, baslik: t.terim, ozet: t.tanim, sira: i++ });
  }
  // Soru Sorun sayfasının soru dizisi için sabit belge
  await ekle({ tur: 'sayfa', slug: 'soru-sor', baslik: 'Soru Sorun' });
  await ekle({
    tur: 'duyuru',
    slug: 'tinnituslab-yenilendi',
    baslik: 'TinnitusLab yenilendi: artık yorum yazabilir, soru sorabilirsiniz',
    ozet: 'Yazıların altına yorum bırakabilir, Soru Sorun sayfasından sorunuzu iletebilirsiniz. Haberler, duyurular ve araştırma bölümleri de eklendi.',
    govde:
      '<p>TinnitusLab’i baştan düzenledik. En önemli yenilik şu: artık yalnızca okumakla kalmayacak, siz de yazabileceksiniz.</p><h2>Neler değişti?</h2><ul><li><strong>Yorumlar:</strong> Yazıların altına adınızı ve e-posta adresinizi yazarak yorum bırakabilirsiniz. E-posta adresiniz sitede görünmez.</li><li><strong>Soru Sorun:</strong> Kulak çınlaması, ses hassasiyeti ve mizofoni hakkındaki sorularınızı iletebilirsiniz. Yanıtlar herkesin yararlanabilmesi için sayfada yayımlanır.</li><li><strong>Güncel:</strong> Yazıların yanına haberler ve duyurular eklendi.</li><li><strong>Araştırma:</strong> Yayınlarımızı, araştırmacılar için iş birliği çağrısını ve gönüllü katılım sayfasını burada bulabilirsiniz.</li></ul><p>Sitedeki bilgiler genel bilgilendirme amacı taşır; tanı ve tedavi için hekime veya ilgili sağlık meslek mensubuna başvurunuz.</p>',
    tarih: bugun(),
  });
  if (db.tur === 'bellek') await ornekler(db);

  const u = siteJson?.uzman ?? {};
  const ayar = structuredClone(VARSAYILAN_AYAR);
  ayar.uzman = {
    ...ayar.uzman,
    kisaOzgecmis:
      'Lisans eğitimini Hacettepe Üniversitesinde, doktorasını Ankara Üniversitesinde tamamladı. Kulak çınlaması ve ses hassasiyeti üzerine çalışıyor.',
    ozgecmis:
      'Dr. Nazife Öztürk Özdeş odyoloji lisans eğitimini Hacettepe Üniversitesinde tamamladı. Doktorasını Ankara Üniversitesi Odyoloji ve Dil Konuşma Bozuklukları programında yaptı; doktora sürecinde TÜBİTAK bursuyla ABD’de Illinois Üniversitesinde araştırmalarını sürdürdü.\n\nÇalışmaları kulak çınlaması, ses hassasiyeti ve mizofoni üzerine yoğunlaşıyor. Bu alanlarda uluslararası hakemli dergilerde yayımlanmış araştırmaları var.',
    scholar: u.scholar || '',
    foto: u.foto || ayar.uzman.foto,
    fotoAciklama: u.fotoAciklama || ayar.uzman.fotoAciklama,
  };
  await db.q(`INSERT INTO ayar (anahtar, deger) VALUES ('site', $1::text::jsonb) ON CONFLICT (anahtar) DO NOTHING`, [JSON.stringify(ayar)]);
}

// Yalnızca önizleme veritabanında: tasarımın dolu hâlini göstermek için örnek kayıtlar.
async function ornekler(db) {
  const [soru] = await db.q(`SELECT id FROM belge WHERE tur = 'sayfa' AND slug = 'soru-sor'`);
  const [yazi] = await db.q(`SELECT id FROM belge WHERE tur = 'yazi' ORDER BY tarih DESC LIMIT 1`);
  const y = (belge, ad, metin, yanit, saat) =>
    db.q(
      `INSERT INTO yorum (belge_id, ad, eposta, metin, yanit, yanit_tarihi, iz, tarih)
       VALUES ($1,$2,'ornek@example.com',$3,$4, CASE WHEN $4 = '' THEN NULL ELSE now() - ($5 || ' hours')::interval + interval '3 hours' END, 'ornek', now() - ($5 || ' hours')::interval)`,
      [belge, ad, metin, yanit, String(saat)]
    );
  if (soru) {
    await y(soru.id, 'Örnek Ziyaretçi', '(Örnek soru) Çınlamam üç haftadır sürüyor. Ne kadar bekledikten sonra bir uzmana görünmeliyim?', '(Örnek yanıt) Beklemeniz gerekmiyor; üç haftadır süren bir çınlama için kulak burun boğaz hekimine başvurmanız yerinde olur. Çınlama ani işitme kaybıyla birlikte başladıysa aynı gün başvurunuz.', 50);
    await y(soru.id, 'Deneme Kullanıcı', '(Örnek soru) Kulaklıkla müzik dinlemek çınlamayı artırır mı?', '', 20);
  }
  if (yazi) await y(yazi.id, 'Örnek Ziyaretçi', '(Örnek yorum) Gece yatmadan önce hafif bir ortam sesi açmak bende işe yaradı. Yazı için teşekkürler.', '(Örnek yanıt) Deneyiminizi paylaştığınız için teşekkür ederiz.', 30);
  await db.q(
    `INSERT INTO basvuru (tur, ad, eposta, veri, iz) VALUES ('iletisim', 'Örnek Ziyaretçi', 'ornek@example.com', $1::text::jsonb, 'ornek')`,
    [JSON.stringify({ konu: 'Örnek ileti', mesaj: 'Bu, panelin nasıl göründüğünü göstermek için eklenmiş örnek bir iletidir.' })]
  );
}
