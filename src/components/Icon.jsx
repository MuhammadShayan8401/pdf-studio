// Hand-drawn on a 24px grid. DOC is the shared page outline.
const DOC = 'M6 3h8l4 4v14H6z'
const P = {
  menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6 6 18',
  workflow: 'M4 4h6v5H4zM14 15h6v5h-6zM7 9v8h7m-3-3 3 3-3 3', qrcode: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6', star: 'M12 3l2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z',
  'ai-connect': 'M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3',
  bulkfill: 'M4 4h10v6H4zM4 14h10v6H4zM17 7h3v10h-3m0 0 2-2m-2 2 2 2',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', flatten: 'M4 17h16M4 21h16M12 3v10m0 0-4-4m4 4 4-4', letterhead: DOC + 'M9 10h6M9 17h6',
  merge: 'M4 4h7v7H4zM13 13h7v7h-7zM11 8h5v5', split: 'M4 4h6v16H4zM14 4h6v16h-6zM12 2v3m0 4v3m0 4v3',
  organise: 'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3', delete: DOC + 'M9 14h6', blank: DOC + 'M12 11v6M9 14h6',
  rotate: 'M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5', crop: 'M7 2v15h15M2 7h15v15', autocrop: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z',
  resize: 'M4 20 20 4M13 4h7v7M11 20H4v-7', editor: 'M4 20l1-4L16 5l3 3L8 19zM13 20h7', replace: 'M4 8h13l-3-3M20 16H7l3 3',
  watermark: DOC + 'M9 17l6-6', number: DOC + 'M11 12l1.5-1v7', forms: 'M4 5h16v5H4zM4 14h16v5H4zM7 7.5h5M7 16.5h8', metadata: 'M3 4h9l9 9-8 8-10-10zM7.5 8.5h.01',
  protect: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', unlock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.5-2', redact: DOC + 'M9 11h6M9 14h6v3H9z',
  compress: 'M12 3v7m0 0L9 7m3 3 3-3M12 21v-7m0 0-3 3m3-3 3 3M4 12h16', compare: 'M3 4h7v16H3zM14 4h7v16h-7zM5 9h3M16 15h3',
  img2pdf: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', jpg: DOC + 'M8 18l3-4 2 2 1-1 2 3', images: 'M7 3h14v14H7zM3 7v14h14M7 14l4-4 6 7',
  text: DOC + 'M9 11h6M9 14h6M9 17h4', md: 'M3 6h18v12H3zM6 15V9l3 3 3-3v6M17 9v6m0 0-2-2m2 2 2-2', html: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14',
  docx: DOC + 'M8.5 11l1.5 6 2-4 2 4 1.5-6', xlsx: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16', pptx: 'M3 4h18v12H3zM12 16v5M8 21h8M8 12V9m4 3V7m4 5v-2',
  ocr: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 10h8M8 14h6', ocrxlsx: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h8v8H8zM8 12h8M12 8v8',
  summarise: 'M4 6h16M4 11h11M4 16h7', translate: 'M3 6h9M7.5 4v2c0 4-2 7-4.500 8M5 9c1 3 3 4 6 5M12 20l4.500-10L21 20M14 17h5',
  ask: 'M4 5h16v11H11l-5 4v-4H4zM10 9a2 2 0 1 1 2 2v1m0 2h.01', quiz: 'M4 6l2 2 3-4M4 16l2 2 3-4M12 7h8M12 17h8',
  extract: 'M4 4h10v16H4zM9 12h12m0 0-3-3m3 3-3 3', tables: 'M3 5h18v14H3zM3 10h18M9 10v9M15 10v9', report: 'M4 20V4M4 20h16M8 17v-5M12 17V8M16 17v-7',
  rewrite: 'M4 7h10M4 12h7M4 17h5M13 18l1-3 5-5 2 2-5 5z', office: DOC + 'M9 12h6v6H9zM9 15h6', upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.500 15.500 21 21', logo: DOC + 'M14 3v4h4M9 15h6'
}
Object.assign(P, { word2pdf: P.docx, excel2pdf: P.xlsx, ppt2pdf: P.pptx })

export default function Icon({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
}
