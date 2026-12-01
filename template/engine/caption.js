// 字幕层：逐字入场，{..} 为强调。每个风格传入自己的字体、配色和附加绘制。
import { W, H, texFrom, updateTex, prog, outCubic, ease } from './gl.js'

export function parse(s) {
  const out = []
  let hi = false
  for (const ch of s) {
    if (ch === '{') hi = true
    else if (ch === '}') hi = false
    else out.push({ ch, hi })
  }
  return out
}

export function makeCaptions(gl, tl, o) {
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const c = cv.getContext('2d', { willReadFrequently: false })
  const tex = texFrom(gl, cv, { mip: false, flip: true })
  const list = tl.captions.map(k => ({ ...k, chars: parse(k.text) }))
  const size = o.size ?? 46, y = o.y ?? H - 112
  return t => {
    c.clearRect(0, 0, W, H)
    o.under?.(c, t)
    c.save()
    o.xform?.(c, t)        // 本片：字幕可以随镜头一起翻转
    for (const k of list) {
      if (t < k.a - .02 || t > k.b + .3) continue
      const fadeOut = 1 - ease(prog(t, k.b, k.b + .22))
      c.font = o.font
      c.textBaseline = 'alphabetic'
      const widths = k.chars.map(e => c.measureText(e.ch).width + (o.spacing ?? 2))
      const total = widths.reduce((a, b) => a + b, 0)
      o.plate?.(c, W / 2 - total / 2, y, total, size, ease(prog(t, k.a - .02, k.a + .16)) * fadeOut, t - k.a)
      let x = W / 2 - total / 2
      k.chars.forEach((e, i) => {
        const p = outCubic(prog(t, k.a + i * .016, k.a + i * .016 + .26))
        const a = p * fadeOut
        if (a > .002) {
          c.save()
          c.globalAlpha = a
          c.translate(x + widths[i] / 2, y + (1 - p) * (o.rise ?? 18))
          c.fillStyle = e.hi ? o.hi : o.color
          if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.shadowBlur ?? 14; c.shadowOffsetY = o.shadowY ?? 2 }
          if (o.stroke) { c.lineWidth = o.strokeW ?? 5; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.textAlign = 'center'; c.strokeText(e.ch, 0, 0) }
          c.textAlign = 'center'
          c.font = e.hi && o.hiFont ? o.hiFont : o.font
          c.fillText(e.ch, 0, 0)
          c.restore()
        }
        x += widths[i]
      })
    }
    c.restore()
    o.over?.(c, t)
    updateTex(gl, tex, cv)
    return tex
  }
}
