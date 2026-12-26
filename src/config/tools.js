// Single source of truth for every tool: [name, help, fields]
export const GROUPS = {
  Organise: ['workflow', 'merge', 'split', 'organise', 'delete', 'blank', 'rotate', 'crop', 'autocrop', 'resize', 'compress'],
  Edit: ['qrcode', 'bulkfill', 'flatten', 'letterhead', 'editor', 'replace', 'watermark', 'number', 'forms', 'metadata', 'compare'],
  Security: ['protect', 'unlock', 'redact'],
  Convert: ['img2pdf', 'jpg', 'images', 'text', 'md', 'html', 'docx', 'xlsx', 'pptx'],
  Scans: ['camera', 'ocr', 'ocrxlsx'],
  AI: ['summarise', 'translate', 'ask', 'rewrite', 'quiz', 'extract', 'tables', 'report']
}

const PAGES = ['pages', 'Pages (blank for all), e.g. 1,3-5']
const PASS = ['password', 'Password', 'password']
const MODEL = ['model', 'Model', 'model']
const TARGET = ['target', 'Language', 'target']
const SENDS = 'The document’s text is sent to Google’s Gemini API.'

const PATTERN_BOXES = [['email', 'Email addresses'], ['card', 'Card numbers'], ['cnic', 'Pakistani CNIC'], ['ssn', 'US SSN'], ['iban', 'IBAN'], ['phone', 'Phone numbers']].map(f => [...f, 'check'])
export const TOOLS = {
  workflow: ['Workflows', 'Run several steps in one click. Add your PDFs, then the steps in order.', []],
  qrcode: ['QR code or barcode', 'Stamp a scannable code on your pages.', [['kind', 'Type', 'codeKind'], ['text', 'Text or link'], ['corner', 'Position', 'position'], ['widthMm', 'Width (mm)', 'number'], ['pages', 'Pages (blank for all), e.g. 1,3-5']]],
  bulkfill: ['Bulk fill', 'Add one PDF form and one Excel or CSV file. Each row becomes a filled PDF.', [['nameColumn', 'Column to use for file names (optional)'], ['flat', 'Lock the filled fields', 'check']]],
  camera: ['Scan with camera', 'Take photos of pages and save them as one PDF.', [['look', 'Look', 'look']]],
  flatten: ['Flatten', 'Lock filled forms, signatures and comments into the page.', []],
  letterhead: ['Letterhead', 'Add your document first, then the letterhead. Links and fillable fields are not kept.', []],
  rewrite: ['AI rewrite', SENDS + ' The result is text; the PDF is not changed.', [MODEL, ['mode', 'Style', 'mode'], PAGES]],
  autocrop: ['Auto crop', 'Trim blank margins. Hidden content stays in the file.', [PAGES]],
  ocrxlsx: ['OCR tables to Excel', 'Read tables from scans. Columns are guessed, so check them.', [['lang', 'Language', 'lang'], PAGES, ['ocrDpi', 'Scan resolution (DPI)', 'number']]],
  replace: ['Find and replace', 'Changes text already in the PDF, ignoring capitals. Fonts are matched approximately, and long replacements are shrunk. Not for hiding secrets: use Redact.', [['find', 'Find'], ['replacement', 'Replace with (blank deletes)'], ['matchCase', 'Match capitals', 'check'], PAGES]],
  blank: ['Insert blank page', 'Add an empty page.', [['after', 'After page number (0 for the start)', 'number']]],
  editor: ['PDF editor', 'Click text to change it. Add text, images, signatures, drawings and shapes.', []],
  compare: ['Compare', 'Pick two PDFs, old first. Compares their text.', [['ignoreCase', 'Ignore capitals', 'check'], ['ignoreNumbers', 'Ignore number changes', 'check'], ['aiSummary', 'Add an AI summary (sends the changes to Google)', 'check']]],
  md: ['PDF to Markdown', 'Headings are guessed from text size.', [PAGES]],
  html: ['PDF to HTML', 'Keeps the page layout.', [PAGES]],
  tables: ['AI table extract', SENDS, [MODEL, PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  report: ['AI report', SENDS + ' Pick PDF, XLSX or CSV files.', [MODEL, ['question', 'What should the Excel report contain?', 'area']]],
  merge: ['Merge', 'Join PDFs in the order you pick them.', []],
  split: ['Split', 'Ranges make one file each. Leave blank to split every N pages.', [['pages', 'Ranges, e.g. 1-3,5,8-10'], ['every', 'Pages per file (default 1)', 'number']]],
  organise: ['Reorder', 'Type the new page order.', [['pages', 'New order, e.g. 3,1,2']]],
  delete: ['Delete pages', 'Remove pages you don’t need.', [['pages', 'Pages to delete, e.g. 2,4-6']]],
  rotate: ['Rotate', 'Turn pages clockwise.', [PAGES, ['angle', 'Degrees', 'angle']]],
  crop: ['Crop', 'Trim the same margin from every side. Hidden content stays in the file.', [PAGES, ['left', 'Left (mm)', 'number'], ['top', 'Top (mm)', 'number'], ['right', 'Right (mm)', 'number'], ['bottom', 'Bottom (mm)', 'number']]],
  watermark: ['Watermark', 'Stamp diagonal text on pages.', [['text', 'Watermark text'], ['wmSize', 'Text size', 'number'], ['opacity', 'Opacity, 0.05 to 1', 'number'], ['tilt', 'Angle in degrees', 'number'], ['color', 'Colour', 'color'], PAGES]],
  number: ['Page numbers', 'Add numbers at the bottom.', [['format', 'Format, using {n} and {total}'], ['position', 'Position', 'position'], ['numSize', 'Text size', 'number'], ['start', 'First number', 'number'], PAGES]],
  protect: ['Protect', 'Lock with AES-256. Some PDF apps ignore the limits.', [PASS, ['noPrint', 'Block printing', 'check'], ['noCopy', 'Block copying', 'check'], ['noModify', 'Block editing', 'check'], ['noAnnotate', 'Block comments and forms', 'check'], ['owner', 'Owner password (optional)', 'password']]],
  unlock: ['Unlock', 'Remove a password you know.', [PASS]],
  metadata: ['Edit details', 'Only fields you type in are changed.', [...['Title', 'Author', 'Subject', 'Keywords'].map(k => [k, k]), ['removeAll', 'Remove all details', 'check']]],
  jpg: ['PDF to JPG', 'Turn pages into images.', [PAGES, ['jpgDpi', 'Resolution (DPI)', 'number'], ['jpgQuality', 'Quality, 40 to 100', 'number']]],
  redact: ['Redact', 'AI suggestions send the text to Google. Permanently removes every match, ignoring capitals. Also removes bookmarks, attachments and document details. Check the result before sharing.', [['terms', 'Text to remove, one item per line', 'area'], ...PATTERN_BOXES, ['regex', 'Treat lines as regular expressions', 'check'], ['matchCase', 'Match capitals', 'check'], ['keepMeta', 'Keep document details', 'check'], MODEL]],
  compress: ['Compress', 'Re-saves pictures as JPEG to shrink the file.', [['preset', 'Preset', 'preset'], ['quality', 'Picture quality, 10 to 95', 'number'], ['dpi', 'Maximum picture DPI (blank keeps resolution)', 'number'], ['gray', 'Make pictures grayscale', 'check']]],
  resize: ['Resize', 'Fit every page to a paper size. Links and fillable fields are not kept.', [['size', 'Paper size', 'size'], ['fit', 'Scaling', 'fit'], ['border', 'Margin (mm)', 'number']]],
  forms: ['Fill form', 'Fill in text boxes, checkboxes and dropdowns.', []],
  img2pdf: ['Images to PDF', 'One page per image, in the order shown.', [['pageSize', 'Page size', 'pageSize']]],
  text: ['PDF to text', 'Save the text as a .txt file.', [PAGES]],
  docx: ['PDF to Word', 'Keeps paragraphs and text size, not the exact layout.', [PAGES]],
  xlsx: ['PDF to Excel', 'One sheet per page, with columns guessed from text positions.', [PAGES]],
  pptx: ['PDF to PowerPoint', 'Each page becomes a picture on a slide.', [PAGES, ['pptMode', 'Slides', 'pptMode']]],
  ocr: ['OCR', 'Make scanned pages searchable. Downloads language data the first time.', [['lang', 'Language', 'lang'], ['ocrDpi', 'Scan resolution (DPI)', 'number']]],
  summarise: ['AI summary', SENDS, [MODEL, ['style', 'Style', 'style'], TARGET, PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  translate: ['AI translate', SENDS, [MODEL, TARGET, PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  ask: ['Ask the PDF', SENDS, [MODEL, ['question', 'Question', 'area'], PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  quiz: ['AI quiz', SENDS, [MODEL, TARGET, ['questions', 'Questions (3 to 25)', 'number'], ['cards', 'Flashcards (0 to 30)', 'number'], ['difficulty', 'Difficulty', 'difficulty'], PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  extract: ['AI data extract', SENDS, [MODEL, ['template', 'Document type', 'template'], ['fields', 'Fields, e.g. invoice number, date, total'], PAGES, ['aiOcr', 'Read scanned pages with AI (sends page images to Google)', 'check']]],
  images: ['Extract images', 'Save the pictures inside a PDF.', [['min', 'Skip pictures smaller than (pixels)', 'number']]]
}

const BLURBS = {
  summarise: 'Get an overview and key points.', translate: 'Translate a document’s text.', ask: 'Ask questions, with page numbers.', rewrite: 'Fix grammar or change the tone.',
  quiz: 'Make questions and flashcards.', extract: 'Pull fields from one or many files.', tables: 'Export tables to Excel.', report: 'Build an Excel report from files.'
}

export const DEFAULTS = { angle: 90, margin: 36, quality: 70, size: 'A4', lang: 'eng', mode: 'grammar', target: 'English', model: 'gemini-flash-latest',
  wmSize: 54, opacity: 0.35, tilt: 45, color: '#808080', format: '{n} / {total}', position: 'bottom-center', numSize: 11, start: 1,
  left: 13, top: 13, right: 13, bottom: 13, fit: 'fit', border: 0, jpgDpi: 150, jpgQuality: 85, style: 'Bullet points', questions: 8, cards: 10, difficulty: 'Medium', wmX: 0.5, wmY: 0.5, kind: 'qr', corner: 'bottom-right', widthMm: 25, look: 'colour', pageSize: 'image', pptMode: 'picture', ocrDpi: 200, preset: 'custom' }
export const isAi = key => GROUPS.AI.includes(key)
// run once per file, results zipped together
export const BATCH = ['split', 'rotate', 'autocrop', 'resize', 'compress', 'watermark', 'number', 'protect', 'unlock', 'jpg', 'images', 'text', 'md', 'html', 'docx', 'xlsx', 'pptx', 'ocr']
export const takesMany = key => BATCH.includes(key) || ['workflow', 'camera', 'letterhead', 'bulkfill', 'merge', 'img2pdf', 'compare', 'report', 'extract', 'ask'].includes(key)
export const isImage = key => ['img2pdf', 'camera'].includes(key)
export const accepts = key => isImage(key) ? 'image/*' : ['report', 'bulkfill'].includes(key) ? '.pdf,.xlsx,.csv' : '.pdf'
export const fits = (key, file) => isImage(key) ? file.type.startsWith('image/') : (['report', 'bulkfill'].includes(key) ? /\.(pdf|xlsx|csv)$/i : /\.pdf$/i).test(file.name)

// converted by LibreOffice on a separate page (see public/office)
export const OFFICE = [['word', 'Word', 'doc docx odt rtf'], ['excel', 'Excel', 'xls xlsx ods spreadsheet'], ['ppt', 'PowerPoint', 'ppt pptx odp slides']]
  .map(([id, label, words]) => ({ key: `${id}2pdf`, name: `${label} to PDF`, help: `Convert ${label} files.`, words: `office ${words}`, href: `/office/index.html#${id}` }))

export const ITEMS = [{ key: 'ai-connect', name: 'Use with an AI assistant', help: 'Upload a PDF for your AI app (MCP).', words: 'mcp claude connector', href: '/share.html' }, ...Object.entries(TOOLS).map(([key, [name, help]]) => ({ key, name, help: BLURBS[key] ?? help })), ...OFFICE]

export const TEMPLATES = {
  Invoice: 'vendor, invoice_number, invoice_date, due_date, subtotal, tax, total, currency',
  Receipt: 'shop, date, items, total, payment_method',
  Resume: 'name, email, phone, skills, latest_job_title, latest_employer, education',
  Contract: 'parties, effective_date, end_date, payment_terms, termination_notice, governing_law'
}

export const PRESETS = { light: { quality: 85, dpi: 200 }, balanced: { quality: 70, dpi: 150 }, strong: { quality: 45, dpi: 100 } }

// Related tools share one menu entry and appear as tabs on the tool page
export const FAMILIES = {
  organise: ['Organise pages', [['organise', 'Reorder'], ['delete', 'Delete'], ['rotate', 'Rotate'], ['blank', 'Add blank']]],
  crop: ['Crop', [['crop', 'By margin'], ['autocrop', 'Automatic']]],
  ocr: ['OCR', [['ocr', 'Searchable PDF'], ['ocrxlsx', 'Tables to Excel']]],
  summarise: ['AI assistant', [['summarise', 'Summarise'], ['translate', 'Translate'], ['ask', 'Ask'], ['rewrite', 'Rewrite'], ['quiz', 'Quiz'], ['extract', 'Extract data'], ['tables', 'Tables'], ['report', 'Report']]]
}
export const headOf = key => Object.keys(FAMILIES).find(h => FAMILIES[h][1].some(([k]) => k === key)) ?? key
export const MENU = Object.fromEntries(Object.entries(GROUPS).map(([g, keys]) => [g, keys.filter(k => headOf(k) === k)]))
export const menuName = key => FAMILIES[key]?.[0] ?? TOOLS[key][0]

// one colour per category, so tools are recognisable at a glance
export const COLORS = { Organise: '#1f63a8', Edit: '#9a5b00', Security: '#b3261e', Convert: '#0f6b52', 'Office to PDF': '#2f6f2a', Scans: '#0b7285', AI: '#a23e6d', 'For AI apps': '#a23e6d' }
export const colorOf = key => COLORS[Object.keys(GROUPS).find(g => GROUPS[g].includes(key))] ?? COLORS['Office to PDF']

// settings shown up front; everything else sits under Advanced
export const PRIMARY = { watermark: ['text', 'opacity'], number: ['position', 'format'], crop: [], resize: ['size', 'fit'], compress: ['preset', 'gray'], protect: ['password', 'noPrint', 'noCopy'],
  qrcode: ['kind', 'text', 'corner'], redact: ['terms', 'email', 'phone', 'cnic', 'card'], metadata: ['Title', 'Author', 'removeAll'], quiz: ['questions', 'difficulty', 'target'], compare: ['ignoreCase', 'ignoreNumbers', 'aiSummary'] }
export const HINTS = { merge: 'Add two or more PDFs, then drag them into order.', compare: 'Add the old version first, then the new one.', letterhead: 'Add your document first, then the letterhead.',
  bulkfill: 'Add a PDF form and a spreadsheet whose column names match the form fields.', forms: 'Add a PDF with fillable fields.', img2pdf: 'Add photos or scans. You can reorder them.', ocr: 'Add a scanned PDF to make its text searchable.' }
