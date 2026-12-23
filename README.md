# Casa Memoria

Sitio estático (HTML + Tailwind), desplegado en Vercel. `npm install && npm run build` genera `dist/`.

## Pendiente antes de publicar
1. **Dominio**: conectar `www.casa-memoria.es` en Vercel (Settings → Domains) y en el DNS.
2. **Conversión Google Ads**: añadir el evento en `src/gracias.html`.
3. **Redirección** de `*.vercel.app` al dominio definitivo en `vercel.json` (de momento esas URL llevan `noindex`).

## Publicación
La rama `main` es la de producción en Vercel: cada envío a `main` actualiza el sitio público.
