// 矢量绘图助手：插画写在 film/art.js，这里只放工具。坐标系 800x600
export const shape = fn => c => { c.beginPath(); fn(c); c.fill() }
export const line = (w, fn) => c => { c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); fn(c); c.stroke() }
export const all = c => c.rect(-20, -20, 840, 640)
export const disc = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832) }
export const curve = pts => c => {
  c.moveTo(-20, 640); c.lineTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2
    c.bezierCurveTo(mx, y0, mx, y1, x1, y1)
  }
  c.lineTo(820, 640); c.closePath()
}
export const scallop = (y, w, h, ph = 0) => c => {
  c.moveTo(-40, 640); c.lineTo(-40 + ph, y)
  for (let x = -40 + ph; x < 860; x += w) c.quadraticCurveTo(x + w / 2, y - h, x + w, y)
  c.lineTo(860, 640); c.closePath()
}


// layers: [[颜色, 绘制函数], ...]。绘制函数里 fillStyle/strokeStyle 已设成该层颜色
export function drawLayers(c, layers, { filter } = {}) {
  for (const [col, fn] of layers) {
    const v = filter ? filter(col) : col
    c.fillStyle = v; c.strokeStyle = v
    fn(c)
  }
}
