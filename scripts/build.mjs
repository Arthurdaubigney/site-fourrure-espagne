import { execSync } from 'node:child_process';
import { rmSync, mkdirSync, cpSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';

// ── Ajustes ──────────────────────────────────────────────────────────────
// Dominio definitivo (nunca *.vercel.app).
const SITE_URL = (process.env.SITE_URL || 'https://www.casa-memoria.es').replace(/\/$/, '');
// Identificador del formulario Tally (lo que va después de tally.so/r/).
const TALLY_ID = 'vX2xMQ';
const TEL = '+34600119893';
const TEL_TXT = '+34 600 119 893';
// ─────────────────────────────────────────────────────────────────────────

if (SITE_URL.includes('.vercel.app')) throw new Error('SITE_URL debe ser el dominio definitivo, no *.vercel.app');

const FAQ = JSON.parse(readFileSync('src/data/faq.json', 'utf8'));
const FAQ_SETS = {
  home: ['valor', 'estado', 'tipos', 'gratis', 'pago', 'datos'],
  lujo: ['valor', 'firmas', 'precio', 'tipos', 'gratis', 'pago'],
  usados: ['estado', 'antiguo', 'compro', 'precio', 'gratis', 'formulario'],
  contacto: ['gratis', 'formulario', 'pago', 'datos'],
};
const PAGES = {
  'index.html': '/', 'abrigos-de-piel-de-lujo.html': '/abrigos-de-piel-de-lujo', 'abrigos-de-piel-usados.html': '/abrigos-de-piel-usados',
  'contacto.html': '/contacto', 'aviso-legal.html': '/aviso-legal', 'privacidad.html': '/privacidad', 'cookies.html': '/cookies',
};
// Páginas no indexables y fuera del sitemap
const HIDDEN = { '404.html': '/404', 'gracias.html': '/gracias' };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const partial = (n) => readFileSync(`src/partials/${n}.html`, 'utf8');

function faqBlock(set) {
  const items = FAQ_SETS[set].map((k) => FAQ[k]);
  const html = items.map((f) => `    <details class="group reveal"><summary class="flex cursor-pointer items-center justify-between gap-6 py-7 font-display text-2xl md:text-3xl">${esc(f.q)}<span class="plus text-3xl text-gold-400 transition-transform duration-500" aria-hidden="true">+</span></summary><div class="faq-panel"><div><p class="pb-7 text-bone/70">${esc(f.a)}</p></div></div></details>`).join('\n');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return `<div class="divide-y divide-gold-400/20 border-y border-gold-400/20">\n${html}\n  </div>\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}

function tallyBlock() {
  if (!TALLY_ID) return `<div class="border border-dashed border-gold-400/60 px-6 py-16 text-center"><p class="font-display text-3xl text-gold-200">Formulario disponible en breve</p><p class="mx-auto mt-4 max-w-md text-[15px] text-bone/70">Mientras tanto, puede llamarnos.</p><a href="tel:${TEL}" data-cta="form-tel" class="btn-gold mt-8">${TEL_TXT}</a></div>`;
  return `<iframe data-tally-src="https://tally.so/embed/${TALLY_ID}?dynamicHeight=1" width="100%" height="600" frameborder="0" marginheight="0" marginwidth="0" title="Formulario de tasación — Casa Memoria" class="block w-full"></iframe>
<noscript><p class="text-center"><a class="text-gold-300 underline" href="https://tally.so/r/${TALLY_ID}" rel="noopener">Abrir el formulario de tasación</a></p></noscript>`;
}

const ZONES = ['Madrid', 'Pozuelo de Alarcón', 'La Moraleja', 'Las Rozas de Madrid', 'Majadahonda', 'Boadilla del Monte', 'Aravaca', 'Alcobendas', 'Tres Cantos', 'Comunidad de Madrid'];
// Sirve cada foto en WebP con el ancho adecuado a la pantalla
const WEBP = readdirSync('src/img').filter((f) => f.endsWith('.webp'));
function responsive(html) {
  return html.replace(/<img [^>]*?src="\/assets\/img\/([\w-]+)\.jpg"[^>]*>/g, (tag, name) => {
    const widths = WEBP.map((f) => f.match(new RegExp(`^${name}-(\\d+)\\.webp$`))).filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
    if (!widths.length) return tag;
    const sizes = (tag.match(/data-sizes="([^"]*)"/) || [])[1] || '(min-width: 1024px) 50vw, 100vw';
    const set = widths.map((w) => `/assets/img/${name}-${w}.webp ${w}w`).join(', ');
    return tag.replace(/ data-sizes="[^"]*"/, '').replace(`src="/assets/img/${name}.jpg"`, `src="/assets/img/${name}-${widths.at(-1)}.webp" srcset="${set}" sizes="${sizes}" decoding="async"`);
  });
}

const CRUMBS = { '/abrigos-de-piel-de-lujo': 'Vender abrigo de visón', '/abrigos-de-piel-usados': 'Vender abrigo de piel usado', '/contacto': 'Tasación de abrigo de piel' };

const ld = {
  '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: 'Casa Memoria', url: `${SITE_URL}/`, logo: `${SITE_URL}/favicon.svg`, telephone: TEL },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, url: `${SITE_URL}/`, name: 'Casa Memoria', inLanguage: 'es-ES', publisher: { '@id': `${SITE_URL}/#org` } },
    { '@type': 'Service', name: 'Compra y tasación de abrigos de piel', serviceType: 'Compra de pieles', provider: { '@id': `${SITE_URL}/#org` }, areaServed: ZONES.map((name) => ({ '@type': 'Place', name })) },
  ],
};

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets/fonts', { recursive: true });
cpSync('src/img', 'dist/assets/img', { recursive: true });
cpSync('src/app.js', 'dist/assets/app.js');
cpSync('src/favicon.svg', 'dist/favicon.svg');
cpSync('src/apple-touch-icon.png', 'dist/apple-touch-icon.png');
// Fuentes alojadas en el propio sitio (sin peticiones a terceros)
for (const w of [300, 400, 500, 600]) for (const s of ['normal', 'italic']) {
  const f = `cormorant-garamond-latin-${w}-${s}.woff2`;
  cpSync(`node_modules/@fontsource/cormorant-garamond/files/${f}`, `dist/assets/fonts/${f}`);
}
cpSync('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'dist/assets/fonts/geist-latin-wght-normal.woff2');

for (const [file, path] of Object.entries({ ...PAGES, ...HIDDEN })) {
  let html = readFileSync(`src/${file}`, 'utf8');
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Casa Memoria';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  // El consentimiento por defecto y la etiqueta de Google van justo después de <head>
  html = html.replace('<head>', () => `<head>\n${partial('google')}`);
  html = html.replace(/<!--@include (\w+)-->/g, (_, n) => partial(n));
  html = html.replace('<!--@tally-->', () => tallyBlock());
  html = html.replace(/<!--@faq (\w+)-->/g, (_, s) => faqBlock(s));
  if (path === '/') html = html.replace('</head>', () => `  <script type="application/ld+json">${JSON.stringify(ld)}</script>\n</head>`);
  if (CRUMBS[path]) {
    const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: CRUMBS[path], item: `${SITE_URL}${path}` }] };
    html = html.replace('</head>', () => `  <script type="application/ld+json">${JSON.stringify(bc)}</script>\n</head>`);
  }
  html = responsive(html);
  html = html.replaceAll('%TITLE%', title).replaceAll('%DESC%', desc).replaceAll('%PATH%', path).replaceAll('%SITE_URL%', SITE_URL).replaceAll('%TEL_TXT%', TEL_TXT).replaceAll('%TEL%', TEL);
  if (Object.values(HIDDEN).includes(path)) html = html.replace(/<link rel="canonical"[^>]*>\s*/, '').replace(/<meta property="og:url"[^>]*>\s*/, '').replace('index, follow, max-image-preview:large', 'noindex, nofollow');
  writeFileSync(`dist/${file}`, html);
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.values(PAGES).map((p) => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
execSync('npx tailwindcss -c tailwind.config.js -i src/input.css -o dist/assets/style.css --minify', { stdio: 'inherit' });
