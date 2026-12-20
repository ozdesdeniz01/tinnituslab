import { defineMiddleware } from 'astro:middleware';

const ACIK_YONETIM = ['/yonetim/giris/', '/yonetim/kurulum/'];

const hataSayfasi = (hata) => {
  // Önizleme dağıtımlarında hatanın ayrıntısı gösterilir; yayındaki sitede yalnızca genel bir ileti çıkar.
  const ayrinti = process.env.ONIZLEME === '1' ? `<pre style="white-space:pre-wrap;background:#f5f3fb;padding:1rem;border-radius:.5rem;font-size:.85rem">${String(hata?.stack || hata).replace(/[&<>]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[k])}</pre>` : '';
  return new Response(
    `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Geçici sorun</title><body style="font-family:system-ui;max-width:44rem;margin:12vh auto;padding:0 1.5rem;line-height:1.6"><h1>Site şu anda yanıt veremiyor</h1><p>Kısa süre sonra yeniden deneyiniz.</p>${ayrinti}</body></html>`,
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '30', 'Cache-Control': 'no-store' } }
  );
};

export const onRequest = defineMiddleware(async (context, next) => {
  const yol = context.url.pathname;
  if (yol.startsWith('/_')) return next();
  try {
    if (yol.startsWith('/dosya/')) return await next();
    const [{ ayarlar, sayilar }, { oturumdaki, yoneticiVarMi }, { onizlemeAcik }] = await Promise.all([
      import('./lib/veri.js'),
      import('./lib/oturum.js'),
      import('./lib/db.js'),
    ]);
    context.locals.site = await ayarlar();
    context.locals.sayi = await sayilar();

    if (yol.startsWith('/yonetim')) {
      const yonetici = await oturumdaki(context);
      context.locals.yonetici = yonetici;
      if (!yonetici && !ACIK_YONETIM.includes(yol)) {
        return context.redirect((await yoneticiVarMi()) || (await onizlemeAcik()) ? '/yonetim/giris/' : '/yonetim/kurulum/');
      }
      const yanit = await next();
      yanit.headers.set('Cache-Control', 'no-store');
      yanit.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return yanit;
    }
    return await next();
  } catch (hata) {
    console.error('İstek işlenemedi:', yol, hata);
    return hataSayfasi(hata);
  }
});
