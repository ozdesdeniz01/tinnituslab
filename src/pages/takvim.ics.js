// Takvim uygulamalarına eklenebilen dosya: yaklaşan etkinlikler.
import { takvim, icsMetni } from '../lib/takvim.js';

export async function GET({ url }) {
  const kok = (process.env.SITE_URL || url.origin).replace(/\/$/, '');
  const { yaklasan } = await takvim();
  return new Response(icsMetni(yaklasan, { alan: new URL(kok).hostname }), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="tinnituslab-takvim.ics"',
      'Cache-Control': 'public, max-age=600',
    },
  });
}
