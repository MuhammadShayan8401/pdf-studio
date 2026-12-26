// corners: top-left, top-right, bottom-right, bottom-left, in pixels
export function guessCorners(data, w, h) {
  let sum = 0
  for (let i = 0; i < w * h; i++) sum += data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]
  const light = sum / (w * h) + 60, best = [Infinity, -Infinity, -Infinity, Infinity], pts = [[0, 0], [w, 0], [w, h], [0, h]]
  // paper is usually lighter than the table: take its most extreme light pixels
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
    const i = (y * w + x) * 4
    if (data[i] + data[i + 1] + data[i + 2] < light) continue
    if (x + y < best[0]) { best[0] = x + y; pts[0] = [x, y] }
    if (x - y > best[1]) { best[1] = x - y; pts[1] = [x, y] }
    if (x + y > best[2]) { best[2] = x + y; pts[2] = [x, y] }
    if (x - y < best[3]) { best[3] = x - y; pts[3] = [x, y] }
  }
  return pts
}

// flatten the four-cornered area into a rectangle
export function warp(src, w, h, [p0, p1, p2, p3]) {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const W = Math.round(Math.max(dist(p0, p1), dist(p3, p2))), H = Math.round(Math.max(dist(p0, p3), dist(p1, p2)))
  if (W < 20 || H < 20) throw new Error('The selected area is too small.')
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0]
  const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1]
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + k * p3[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + k * p3[1]
  const out = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, z = g * u + k * v + 1
    const sx = Math.min(w - 1, Math.max(0, Math.round((a * u + b * v + p0[0]) / z))), sy = Math.min(h - 1, Math.max(0, Math.round((d * u + e * v + p0[1]) / z)))
    const from = (sy * w + sx) * 4, to = (y * W + x) * 4
    for (let c = 0; c < 4; c++) out[to + c] = src[from + c]
  }
  return { data: out, width: W, height: H }
}
