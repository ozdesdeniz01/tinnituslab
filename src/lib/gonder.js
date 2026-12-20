// Ziyaretçi formları: yorum ve başvuru. Doğrulama, istenmeyen ileti süzgeci, kayıt.
import { q } from './db.js';
import { yorumEkle, sonYorumSayisi, basvuruEkle, sonBasvuruSayisi } from './veri.js';
import { izUret, istemciAdresi } from './oturum.js';
import { bildir } from './bildirim.js';
import { belgeYolu } from './turler.js';

const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const BAGLANTI = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|info|biz|top|shop|site|online)\b)/i;
const duz = (v, sinir) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, sinir);

/** Otomatik gönderim belirtileri: gizli alan dolu, form çok hızlı doldurulmuş. */
function robotMu(form) {
  if (String(form.get('web') ?? '') !== '') return true;
  const z = Number(form.get('zaman'));
  return !z || Date.now() - z < 2500;
}

/**
 * Yorum formunu işler.
 * Dönen değer: { tamam: true, durum } veya { tamam: false, hata, deger }.
 */
export async function yorumIsle(Astro, belge) {
  const form = await Astro.request.formData();
  const deger = { ad: duz(form.get('ad'), 80), eposta: duz(form.get('eposta'), 160).toLowerCase(), metin: duz(form.get('metin'), 2000) };
  const hata = (m) => ({ tamam: false, hata: m, deger });
  if (robotMu(form)) return { tamam: true, durum: 'tamam' }; // sessizce yok say
  if (deger.ad.length < 3) return hata('Lütfen adınızı ve soyadınızı yazınız.');
  if (!EPOSTA.test(deger.eposta)) return hata('E-posta adresi geçerli görünmüyor. Lütfen kontrol ediniz.');
  if (deger.metin.length < 10) return hata('Yorumunuz çok kısa. Lütfen biraz daha ayrıntı yazınız.');
  if (BAGLANTI.test(deger.metin) || BAGLANTI.test(deger.ad)) return hata('Yorumlarda internet adresi paylaşılamıyor. Lütfen bağlantıyı çıkarıp yeniden gönderiniz.');
  if (form.get('onay') !== 'evet') return hata('Devam etmek için aydınlatma metnini okuduğunuzu onaylayınız.');

  const iz = await izUret(istemciAdresi(Astro));
  if ((await sonYorumSayisi(iz, 10)) >= 3) return hata('Kısa sürede birden çok yorum gönderdiniz. Lütfen birkaç dakika sonra yeniden deneyiniz.');
  const [ayni] = await q(`SELECT id FROM yorum WHERE belge_id = $1 AND eposta = $2 AND metin = $3 LIMIT 1`, [belge.id, deger.eposta, deger.metin]);
  const durum = Astro.locals.site.yorum.onay ? 'bekliyor' : 'yayinda';
  if (!ayni) {
    await yorumEkle({ belgeId: belge.id, ...deger, durum, iz });
    await bildir(
      belge.slug === 'soru-sor' ? 'Yeni soru' : 'Yeni yorum',
      `${deger.ad} (${deger.eposta}) şunu yazdı:\n\n${deger.metin}\n\nSayfa: ${Astro.url.origin}${belgeYolu(belge)}\nYanıtlamak veya gizlemek için: ${Astro.url.origin}/yonetim/yorumlar/`
    );
  }
  return { tamam: true, durum: durum === 'bekliyor' ? 'bekliyor' : 'tamam' };
}

/**
 * Başvuru formunu (iletişim, iş birliği, gönüllü) işler.
 * alanlar: { ad: { etiket, sinir, zorunlu } }
 */
export async function basvuruIsle(Astro, tur, alanlar) {
  const form = await Astro.request.formData();
  const deger = { ad: duz(form.get('ad'), 80), eposta: duz(form.get('eposta'), 160).toLowerCase() };
  for (const [ad, a] of Object.entries(alanlar)) deger[ad] = duz(form.get(ad), a.sinir ?? 300);
  const hata = (m) => ({ tamam: false, hata: m, deger });
  if (robotMu(form)) return { tamam: true };
  if (deger.ad.length < 3) return hata('Lütfen adınızı ve soyadınızı yazınız.');
  if (!EPOSTA.test(deger.eposta)) return hata('E-posta adresi geçerli görünmüyor. Lütfen kontrol ediniz.');
  for (const [ad, a] of Object.entries(alanlar)) {
    if (a.zorunlu && deger[ad].length < (a.enAz ?? 2)) return hata(`“${a.etiket}” alanını doldurunuz.`);
  }
  if (form.get('onay') !== 'evet') return hata('Devam etmek için aydınlatma metnini okuduğunuzu onaylayınız.');
  const iz = await izUret(istemciAdresi(Astro));
  if ((await sonBasvuruSayisi(iz, 10)) >= 3) return hata('Kısa sürede birden çok ileti gönderdiniz. Lütfen birkaç dakika sonra yeniden deneyiniz.');

  const { ad, eposta, ...veri } = deger;
  await basvuruEkle({ tur, ad, eposta, veri, iz });
  const turAdi = { iletisim: 'İletişim iletisi', isbirligi: 'İş birliği başvurusu', gonullu: 'Gönüllü başvurusu' }[tur] ?? 'Yeni başvuru';
  await bildir(turAdi, `${ad} (${eposta})\n\n${Object.entries(veri).map(([k, v]) => `${alanlar[k]?.etiket ?? k}: ${v}`).join('\n')}\n\nPanel: ${Astro.url.origin}/yonetim/basvurular/`);
  return { tamam: true };
}
