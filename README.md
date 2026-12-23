# Casa Memoria

Sitio estático (HTML + Tailwind), desplegado en Vercel. `npm install && npm run build` genera `dist/`.

## Pendiente antes de publicar
1. **Dominio**: sustituir `https://[DOMAINE]` en `scripts/build.mjs` (o definir `SITE_URL` en Vercel).
2. **Formulario**: poner el identificador de Tally en `TALLY_ID` (`scripts/build.mjs`). La página envía a `/gracias` al recibir el envío.
3. **Conversión Google Ads**: añadir el evento en `src/gracias.html`.
4. **Redirección** de `*.vercel.app` al dominio definitivo en `vercel.json` (de momento esas URL llevan `noindex`).
