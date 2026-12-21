// İçerik türleri: site adresleri ve yönetim panelindeki form alanları tek yerden tanımlanır.
// alan.ad "ek." ile başlıyorsa belgenin ek bilgilerine, değilse ana sütuna yazılır.

const baslik = (etiket = 'Başlık', yardim = '') => ({ ad: 'baslik', etiket, tur: 'metin', zorunlu: true, yardim });
const ozet = (etiket = 'Kısa özet', yardim = 'Listelerde ve paylaşım önizlemesinde görünür. Bir iki cümle yeterlidir.') => ({ ad: 'ozet', etiket, tur: 'uzun', yardim });
const govde = (etiket = 'Metin') => ({ ad: 'govde', etiket, tur: 'zengin' });
const kapak = { ad: 'kapak', etiket: 'Kapak görseli', tur: 'gorsel', yardim: 'İsteğe bağlıdır. Eklemezseniz siteye uygun bir kapak kendiliğinden oluşturulur.' };
const tarihAlani = (etiket = 'Tarih') => ({ ad: 'tarih', etiket, tur: 'tarih' });
const sira = { ad: 'sira', etiket: 'Sıra', tur: 'sayi', yardim: 'Küçük sayı önce görünür.' };

const guncel = (ad, cogul, kok) => ({
  ad,
  cogul,
  kok,
  yorum: true,
  liste: 'tarih',
  alanlar: [baslik(), ozet(), kapak, { ad: 'ek.kapakAciklama', etiket: 'Görsel açıklaması', tur: 'metin', yardim: 'Görseli göremeyen okurlar için kısa bir açıklama.' }, govde(), tarihAlani('Yayın tarihi')],
});

export const TURLER = {
  yazi: guncel('Yazı', 'Yazılar', '/yazilar/'),
  haber: guncel('Haber', 'Haberler', '/haberler/'),
  duyuru: guncel('Duyuru', 'Duyurular', '/duyurular/'),
  bilgi: {
    ad: 'Bilgi yazısı',
    cogul: 'Bilgi Merkezi',
    kok: '/bilgi-merkezi/',
    yorum: true,
    liste: 'sira',
    alanlar: [
      baslik(),
      ozet(),
      { ad: 'ek.grup', etiket: 'Bölüm', tur: 'secim', secenekler: ['Durumlar', 'Günlük yaşam'] },
      govde(),
      { ad: 'ek.kaynaklar', etiket: 'Kaynaklar', tur: 'satirlar', yardim: 'Her satıra bir kaynak yazınız.' },
      { ad: 'ek.guncelleme', etiket: 'Son güncelleme tarihi', tur: 'tarih' },
      { ad: 'ek.denetlendi', etiket: 'İçeriği uzman olarak denetledim', tur: 'onay', yardim: 'İşaretlenirse yazının altında “İçerik denetimi” satırı görünür.' },
      sira,
    ],
  },
  video: {
    ad: 'Video',
    cogul: 'Videolar',
    kok: '/videolar/',
    tekSayfa: true,
    liste: 'tarih',
    alanlar: [
      baslik(),
      { ad: 'ek.adres', etiket: 'YouTube bağlantısı', tur: 'metin', zorunlu: true, yardim: 'Videoyu YouTube’da açıp adres çubuğundaki bağlantıyı buraya yapıştırınız.' },
      { ad: 'ek.konu', etiket: 'Konu', tur: 'secim', secenekler: ['Tinnitus', 'Hiperakuzi', 'Mizofoni', 'Genel'] },
      ozet('Açıklama', 'Videoda ne anlatıldığını bir iki cümleyle yazınız.'),
      tarihAlani(),
    ],
  },
  etkinlik: {
    ad: 'Etkinlik',
    cogul: 'Takvim',
    kok: '/takvim/',
    tekSayfa: true,
    liste: 'tarih',
    alanlar: [
      baslik('Etkinliğin adı'),
      tarihAlani('Başlangıç tarihi'),
      { ad: 'ek.bitis', etiket: 'Bitiş tarihi', tur: 'tarih', yardim: 'Tek günlük etkinlikte boş bırakınız.' },
      { ad: 'ek.tur', etiket: 'Tür', tur: 'secim', secenekler: ['Farkındalık günü', 'Kongre', 'Eğitim', 'Diğer'] },
      { ad: 'ek.yer', etiket: 'Yer', tur: 'metin', yardim: 'Örnek: Londra, Birleşik Krallık. Dünya genelindeki günler için “Dünya genelinde” yazabilirsiniz.' },
      ozet('Kısa açıklama', 'Etkinliğin ne olduğunu ve kimleri ilgilendirdiğini bir iki cümleyle yazınız.'),
      { ad: 'ek.baglanti', etiket: 'Resmî sayfa', tur: 'metin', yardim: 'Düzenleyicinin internet adresi. https:// ile başlamalıdır.' },
    ],
  },
  yayin: {
    ad: 'Yayın',
    cogul: 'Yayınlar',
    kok: '/arastirma/',
    capa: 'yayinlar',
    tekSayfa: true,
    liste: 'yil',
    alanlar: [
      baslik('Makale başlığı'),
      { ad: 'ek.yazarlar', etiket: 'Yazarlar', tur: 'metin' },
      { ad: 'ek.dergi', etiket: 'Dergi', tur: 'metin' },
      { ad: 'ek.yil', etiket: 'Yıl', tur: 'sayi' },
      { ad: 'ek.ayrinti', etiket: 'Cilt, sayı, sayfa', tur: 'metin' },
      { ad: 'ek.baglanti', etiket: 'Bağlantı', tur: 'metin', yardim: 'Makalenin DOI veya dergi sayfası adresi.' },
    ],
  },
  calisma: {
    ad: 'Çalışma',
    cogul: 'Süren çalışmalar',
    kok: '/arastirma/',
    capa: 'calismalar',
    tekSayfa: true,
    liste: 'sira',
    alanlar: [
      baslik('Çalışmanın adı'),
      ozet('Kısa tanıtım', 'Çalışmanın amacını herkesin anlayacağı biçimde yazınız.'),
      { ad: 'ek.durum', etiket: 'Durum', tur: 'secim', secenekler: ['Planlanıyor', 'Sürüyor', 'Tamamlandı'] },
      { ad: 'ek.kurum', etiket: 'Yürütüldüğü kurum', tur: 'metin' },
      { ad: 'ek.ortaklar', etiket: 'Ortaklar', tur: 'metin', yardim: 'Birlikte çalışılan kurum veya araştırmacılar.' },
      sira,
    ],
  },
  cagri: {
    ad: 'Gönüllü çağrısı',
    cogul: 'Gönüllü çağrıları',
    kok: '/arastirma/gonullu-katilim/',
    tekSayfa: true,
    liste: 'tarih',
    alanlar: [
      baslik('Çalışmanın adı'),
      ozet('Kısa tanıtım', 'Çalışmanın amacını ve katılımcıdan ne beklendiğini yazınız.'),
      { ad: 'ek.etik', etiket: 'Etik kurul onayı', tur: 'metin', zorunlu: true, yardim: 'Kurulun adı, karar tarihi ve sayısı. Onayı olmayan çalışma için çağrı yayımlanmamalıdır.' },
      { ad: 'ek.kimler', etiket: 'Kimler katılabilir?', tur: 'uzun' },
      { ad: 'ek.sure', etiket: 'Katılım ne kadar sürer?', tur: 'metin' },
      { ad: 'ek.sonTarih', etiket: 'Son başvuru tarihi', tur: 'tarih' },
      govde('Ayrıntılı bilgi'),
      tarihAlani('Yayın tarihi'),
    ],
  },
  sss: {
    ad: 'Soru',
    cogul: 'Sık sorulan sorular',
    kok: '/sss/',
    tekSayfa: true,
    liste: 'sira',
    alanlar: [baslik('Soru'), ozet('Yanıt', ''), sira],
  },
  terim: {
    ad: 'Terim',
    cogul: 'Sözlük',
    kok: '/sozluk/',
    tekSayfa: true,
    liste: 'ad',
    alanlar: [baslik('Terim'), ozet('Tanım', '')],
  },
};

/** Belgenin sitedeki adresi. */
export const belgeYolu = (b) => {
  const t = TURLER[b.tur];
  if (b.tur === 'sayfa') return `/${b.slug}/`;
  if (!t) return '/';
  if (t.tekSayfa) return t.kok + (t.capa ? `#${t.capa}` : '');
  return `${t.kok}${b.slug}/`;
};

/** Yönetim panelindeki bölümler. */
export const PANEL_BOLUMLERI = [
  { baslik: 'Güncel', turler: ['yazi', 'haber', 'duyuru', 'video', 'etkinlik'] },
  { baslik: 'Bilgi Merkezi', turler: ['bilgi', 'sss', 'terim'] },
  { baslik: 'Araştırma', turler: ['yayin', 'calisma', 'cagri'] },
];

export const GUNCEL_BOLUMLERI = { yazilar: 'yazi', haberler: 'haber', duyurular: 'duyuru' };
