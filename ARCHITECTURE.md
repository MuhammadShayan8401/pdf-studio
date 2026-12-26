# Architecture
Client-only single-page app. Dependencies point downwards.

    app/        shell and hash routing
    features/   ToolPage (UI flow), useTool (state), Editor
    components/ presentational pieces
    config/     tool registry
    services/   runners (one strategy per kind of job), AI, OCR, worker client
    engine/     MuPDF work, run inside a Web Worker

Flow: add files → set options → run → result.

To add a tool: register it in config/tools.js, add an icon, and implement its operation in engine/.
Only tools that need extra steps get their own runner in services/runners.js.
`public/office/` is a separate page because it needs its own security headers.
