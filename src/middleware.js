import { defineMiddleware } from 'astro:middleware';
import { ayarlar, sayilar } from './lib/veri.js';
import { oturumdaki, yoneticiVarMi } from './lib/oturum.js';
import { onizlemeAcik } from './lib/db.js';

const ACIK_YONETIM = ['/yonetim/giris/', '/yonetim/kurulum/'];

export const onRequest = defineMiddleware(async (context, next) => {
  const yol = context.url.pathname;
  if (yol.startsWith('/_') || yol.startsWith('/dosya/')) return next();

  try {
    context.locals.site = await ayarlar();
    context.locals.sayi = await sayilar();
  } catch (hata) {
    console.error('Veritabanına ulaşılamadı:', hata);
    return new Response(
      '<!doctype html><html lang="tr"><meta charset="utf-8"><title>Geçici sorun</title><body style="font-family:system-ui;max-width:36rem;margin:15vh auto;padding:0 1.5rem;line-height:1.6"><h1>Site şu anda yanıt veremiyor</h1><p>Kısa süre sonra yeniden deneyiniz.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '30' } }
    );
  }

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
  return next();
});
