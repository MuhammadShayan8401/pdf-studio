const CHOICES = {
  codeKind: [['qr', 'QR code'], ['barcode', 'Barcode (Code 128)']],
  look: [['colour', 'Colour'], ['grey', 'Grey'], ['bw', 'Black and white (clean text)']],
  preset: [['custom', 'Custom'], ['light', 'Light'], ['balanced', 'Balanced'], ['strong', 'Strong']],
  pageSize: [['image', 'Same as picture'], ['A4', 'A4']],
  pptMode: [['picture', 'Page pictures (keeps the look)'], ['editable', 'Editable text over original graphics']],
  model: [['gemini-flash-latest', 'Gemini Flash'], ['gemini-flash-lite-latest', 'Gemini Flash-Lite'], ['gemini-pro-latest', 'Gemini Pro']],
  template: ['Custom', 'Invoice', 'Receipt', 'Resume', 'Contract'].map(v => [v, v]),
  mode: ['grammar', 'shorten', 'formal', 'rephrase'].map(v => [v, v]),
  target: ['English', 'Urdu', 'Arabic', 'Hindi', 'Persian', 'Turkish', 'French', 'German', 'Spanish', 'Portuguese', 'Italian', 'Russian', 'Chinese (Simplified)', 'Japanese', 'Korean', 'Indonesian', 'Bengali'].map(v => [v, v]),
  lang: [['eng', 'English'], ['urd', 'Urdu'], ['ara', 'Arabic'], ['eng+urd', 'English and Urdu']],
  size: ['A3', 'A4', 'A5', 'Letter', 'Legal', 'Tabloid'].map(v => [v, v]),
  fit: [['fit', 'Fit (keep proportions)'], ['fill', 'Fill (may crop edges)'], ['stretch', 'Stretch']],
  position: ['bottom-center', 'bottom-left', 'bottom-right', 'top-center', 'top-left', 'top-right'].map(v => [v, v.replace('-', ' ')]),
  style: ['Short paragraph', 'Bullet points', 'Executive summary', 'Detailed with sections'].map(v => [v, v]),
  difficulty: ['Easy', 'Medium', 'Hard'].map(v => [v, v]),
  angle: [90, 180, 270].map(v => [v, v])
}

export default function Field({ label, type = 'text', value, choices, onChange }) {
  const list = choices ?? CHOICES[type]
  return <label className="field">{label}
    {type === 'position' ? <span className="places" role="group">{['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'].map(v =>
      <button key={v} type="button" aria-label={v.replace('-', ' ')} aria-pressed={value === v} onClick={e => { e.preventDefault(); onChange(v) }}><i /></button>)}</span>
      : type === 'check' ? <input type="checkbox" className="check" checked={!!value} onChange={e => onChange(e.target.checked)} />
      : list ? <select value={value} onChange={e => onChange(e.target.value)}>{list.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
      : type === 'area' ? <textarea rows="4" value={value ?? ''} onChange={e => onChange(e.target.value)} />
      : <input type={type} value={value ?? ''} onChange={e => onChange(e.target.value)} />}
  </label>
}
