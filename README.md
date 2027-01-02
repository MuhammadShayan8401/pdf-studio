# PDF Studio

[![M8ven Verified](https://m8ven.ai/badge/mcp/muhammadshayan8401-pdf-studio-mftwg7?variant=verified&v=6dca3058f265eb71d1eeab76aab49c60)](https://m8ven.ai/mcp/muhammadshayan8401-pdf-studio-mftwg7?s=readme)



A browser-based PDF toolkit built with React and Vite. Most tools run on your own device with MuPDF compiled to WebAssembly.

## Features

- **Organise:** merge, split, reorder, delete, rotate, crop, resize, compress, workflows
- **Edit:** PDF editor, find and replace, watermark, page numbers, forms, bulk fill, letterhead, flatten, QR code and barcode, compare
- **Security:** password protect, unlock, redact
- **Convert:** images, text, Markdown, HTML, Word, Excel, PowerPoint, and Office to PDF (LibreOffice in the browser)
- **Scans:** camera scan, crop and straighten, OCR
- **AI (Gemini):** summarise, translate, ask, rewrite, quiz, data extraction, tables, reports
- **MCP:** a local server, and a public one on Vercel

Some conversions are simpler than in desktop software. Check important output before relying on it.

## Also included

- **History:** AI chats and tool activity, saved only in your browser, with search, export and clear.
- **Camera:** capture several pages with the back or front camera, then crop and straighten.
- **Conversions:** Word and editable PowerPoint keep fonts, colours and positions, with graphics as a background. Excel keeps text styles and number formats. Tables in Word are not real Word tables.

## Limits and usage

- The API routes have a simple per-visitor limit. Also add a Vercel Firewall rate limit and a Gemini spending limit.
- To save bandwidth, host the LibreOffice files on your own storage and set the address in `public/office/config.js`. The storage must send CORS headers and `Cross-Origin-Resource-Policy: cross-origin`.
- For usage statistics, enable **Web Analytics** in the Vercel project.

## Run locally

```bash
npm install
npm run dev
```

The upload page and public MCP server need a Vercel deployment; `npm run dev` does not run them.

## Environment variables

Copy `.env.example` to `.env.local`. Never commit it.

| Name | Used for |
| --- | --- |
| `GEMINI_API_KEY` | AI tools |
| `BLOB_READ_WRITE_TOKEN` | Public MCP server (added by Vercel Blob) |
| `CRON_SECRET` | Daily cleanup of uploaded files |

## Deploy on Vercel

1. Import the repository with the **Vite** preset.
2. For MCP, connect a **private** Blob store.
3. Add the environment variables and redeploy.
4. Add a rate limit for `/api/` and a Gemini spending limit.

## MCP

- Local: see [`mcp/README.md`](mcp/README.md).
- `npm test` calls every MCP tool through a real MCP client.
- The MCP tools don't read `GEMINI_API_KEY`; it is used only by the website's AI tools.
- Public: connect your AI app to `https://YOUR-SITE/api/mcp` and upload files at `/share.html`.

## Privacy

- Most PDF processing stays on your device.
- AI tools send document text, and for scans page images, to Google.
- Files uploaded for the public MCP server are stored in Vercel Blob. Access ends after an hour and a daily job deletes them.
- OCR and Office to PDF download their engines from third-party CDNs.

## Project structure

See [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Licence

[GNU AGPL-3.0](LICENSE). Copyright © 2026 Muhammad Shayan Ahmed.

Third-party components keep their own licences, including MuPDF (AGPL-3.0), zetajs (MIT, in `public/office/`) and the Liberation fonts (SIL OFL, in `public/fonts/`).

## Author

Muhammad Shayan Ahmed: [GitHub](https://github.com/MuhammadShayan8401) · [LinkedIn](https://www.linkedin.com/in/muhammad-shayan-ahmed8401)

## Privacy policy

See [PRIVACY.md](PRIVACY.md).
