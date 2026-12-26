# PDF Studio (browser only)
`npm install`, then `npm run dev` or `npm run build`.

Vercel: import the repo, framework preset **Vite** (build `npm run build`, output `dist`). For AI tools set GEMINI_API_KEY (server-side secret used by api/gemini.js).

Stage one has the PDF tools only. Still to port: AI table extraction, PDF compare, visual editor.
Uses MuPDF.js, which is AGPL-3.0: publish your source or buy a commercial licence.

Office to PDF (/office/index.html) loads LibreOffice WASM from the ZetaOffice CDN using zetajs (MIT).
