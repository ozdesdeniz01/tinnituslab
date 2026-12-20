import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';
import fs from 'node:fs';

// Hazır paylaşım görselleri (public/og/<adres>.png)
const ogListesi = fs.existsSync('public/og')
  ? fs.readdirSync('public/og').filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4))
  : [];

// YEREL=1 ile derlenirse site kendi bilgisayarınızda (node) çalışır; aksi hâlde Vercel için derlenir.
const yerel = process.env.YEREL === '1';

export default defineConfig({
  site: process.env.SITE_URL || 'https://tinnitusslab.com',
  output: 'server',
  adapter: yerel
    ? node({ mode: 'standalone' })
    : vercel({
        // Önizleme veritabanının (PGlite) çalışma dosyaları
        includeFiles: [
          './node_modules/@electric-sql/pglite/dist/pglite.wasm',
          './node_modules/@electric-sql/pglite/dist/pglite.data',
          './node_modules/@electric-sql/pglite/dist/initdb.wasm',
        ],
      }),
  trailingSlash: 'always',
  // Eski adresler: daha önce paylaşılmış bağlantılar kırılmasın.
  redirects: {
    '/notlar': '/yazilar/',
    '/notlar/[slug]': '/yazilar/[slug]',
    '/blog': '/yazilar/',
    '/blog/[slug]': '/yazilar/[slug]',
    '/akademik-calismalar': '/arastirma/#yayinlar',
    '/hizmetler': '/bilgi-merkezi/',
    '/test': '/on-degerlendirme/',
    '/guncel': '/yazilar/',
  },
  vite: {
    define: { __OG_LISTESI__: JSON.stringify(ogListesi) },
    // sanitize-html (CommonJS) yalnızca ESM olan htmlparser2'yi çağırır; Vercel'de bu çalışmadığı için
    // ikisi de sunucu paketine gömülür.
    ssr: { external: ['@electric-sql/pglite', 'postgres'], noExternal: ['dayjs', 'dom-serializer', 'domelementtype', 'domhandler', 'domutils', 'entities', 'escape-string-regexp', 'htmlparser2', 'is-plain-object', 'launder', 'nanoid', 'picocolors', 'postcss', 'sanitize-html', 'source-map-js'] },
  },
});
