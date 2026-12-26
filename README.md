# PDF Studio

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
