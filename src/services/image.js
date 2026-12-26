// Both work on RGBA pixel arrays
export function clearBackground(data) {
  for (let i = 0; i < data.length; i += 4) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3
    if (light > 180) data[i + 3] = light > 220 ? 0 : Math.round(data[i + 3] * (220 - light) / 40)
  }
}

// Paint long unbroken dark runs (table borders) white
export function removeLines(data, width, height, min = 80) {
  const dark = new Uint8Array(width * height)
  for (let i = 0; i < dark.length; i++) dark[i] = data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 480
  const scan = (outer, inner, at) => {
    for (let a = 0; a < outer; a++) {
      let start = 0
      for (let b = 0; b <= inner; b++) {
        if (b < inner && dark[at(a, b)]) continue
        if (b - start >= min) for (let c = start; c < b; c++) data.fill(255, at(a, c) * 4, at(a, c) * 4 + 3)
        start = b + 1
      }
    }
  }
  scan(height, width, (y, x) => y * width + x)
  scan(width, height, (x, y) => y * width + x)
}

export async function editImage(bytes, change) {
  const bitmap = await createImageBitmap(new Blob([bytes]))
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  const g = canvas.getContext('2d')
  g.drawImage(bitmap, 0, 0)
  const pixels = g.getImageData(0, 0, canvas.width, canvas.height)
  change(pixels.data, canvas.width, canvas.height)
  g.putImageData(pixels, 0, 0)
  const blob = await new Promise(done => canvas.toBlob(done, 'image/png'))
  return new Uint8Array(await blob.arrayBuffer())
}
