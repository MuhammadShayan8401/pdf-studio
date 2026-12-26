import * as mupdf from 'mupdf'
import { open, save } from './ops.js'
const M = mupdf.Matrix

export function render(bytes, index) {
  const doc = open(bytes)
  const png = doc.loadPage(index).toPixmap(M.scale(1.5, 1.5), mupdf.ColorSpace.DeviceRGB, false).asPNG().slice()
  return { png, count: doc.countPages() }
}

// items use fractions of the page as the reader sees it: {page,type,x,y,w,h,text,image}
export function apply(bytes, items) {
  const doc = open(bytes)
  const font = doc.addSimpleFont(new mupdf.Font('Helvetica'))
  for (const index of new Set(items.map(i => i.page))) {
    const page = doc.loadPage(index), obj = page.getObject()
    const [x0, y0, x1, y1] = page.getBounds(), inv = M.invert(page.getTransform())
    let res = obj.getInheritable('Resources')
    if (!res.isDictionary()) res = doc.newDictionary()
    obj.put('Resources', res)
    const add = (kind, name, value) => {
      if (!res.get(kind).isDictionary()) res.put(kind, doc.newDictionary())
      res.get(kind).put(name, value)
    }
    add('Font', 'EdF', font)
    add('ExtGState', 'EdH', { BM: doc.newName('Multiply') })
    const ops = items.filter(i => i.page === index).map((it, n) => {
      const x = x0 + it.x * (x1 - x0), y = y0 + it.y * (y1 - y0), w = it.w * (x1 - x0), h = it.h * (y1 - y0)
      const cm = m => M.concat(m, inv).join(' ')
      if (it.type === 'image') {
        const image = new mupdf.Image(it.image)
        add('XObject', `EdI${n}`, doc.addImage(image))
        const k = Math.min(w / image.getWidth(), h / image.getHeight())
        const iw = image.getWidth() * k, ih = image.getHeight() * k
        return `q ${cm([iw, 0, 0, -ih, x, y + ih])} cm /EdI${n} Do Q`
      }
      if (it.type === 'text') {
        if (!/^[\x20-\x7e]*$/.test(it.text)) throw new Error('Added text must use English letters, numbers and basic symbols.')
        const hex = [...it.text].map(c => c.charCodeAt(0).toString(16)).join('')
        const size = Math.max(6, h * 0.7)
        return `q 0 g BT /EdF ${size} Tf ${cm([1, 0, 0, -1, x, y + size])} Tm <${hex}> Tj ET Q`
      }
      const colour = it.type === 'highlight' ? '/EdH gs 1 1 0 rg' : '1 g'
      return `q ${cm([1, 0, 0, 1, 0, 0])} cm ${colour} ${x} ${y} ${w} ${h} re f Q`
    })
    const old = obj.get('Contents'), list = doc.newArray()
    list.push(doc.addStream('q', {}))
    if (old.isArray()) old.forEach(o => list.push(o))
    else if (!old.isNull()) list.push(old)
    list.push(doc.addStream(`Q ${ops.join(' ')}`, {}))
    obj.put('Contents', list)
  }
  return save(doc)
}
