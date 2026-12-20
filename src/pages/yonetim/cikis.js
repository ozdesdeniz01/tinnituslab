import { oturumKapat } from '../../lib/oturum.js';
export async function POST(context) {
  await oturumKapat(context);
  return context.redirect('/yonetim/giris/');
}
export const GET = (context) => context.redirect('/yonetim/');
