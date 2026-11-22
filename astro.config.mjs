import { defineConfig } from 'astro/config';

// SITE_URL ve BASE_PATH, GitHub Actions tarafından verilir.
// Özel alan adı bağlandığında BASE_PATH "/" olur.
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.com',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  // Eski adresler: daha önce paylaşılmış bağlantılar kırılmasın.
  redirects: {
    '/notlar': '/yazilar/',
    '/notlar/[slug]': '/yazilar/[slug]',
    '/blog': '/yazilar/',
    '/blog/[slug]': '/yazilar/[slug]',
    '/akademik-calismalar': '/hakkimizda/#akademik-calismalar',
    '/hizmetler': '/bilgi-merkezi/',
    '/test': '/on-degerlendirme/',
  },
});
