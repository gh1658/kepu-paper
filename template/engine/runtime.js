// 页面端：按时间逐帧渲染，把像素 POST 回本地服务
import { createGL, W, H } from './gl.js'

const q = new URLSearchParams(location.search)
const post = (p, b) => fetch(p, { method: 'POST', body: b })
window.addEventListener('error', e => post('/fail', e.message + ' @' + e.filename + ':' + e.lineno))
window.addEventListener('unhandledrejection', e => post('/fail', String(e.reason?.stack || e.reason)))

async function main() {
  const gl = createGL()
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  await post('/log', 'GPU: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)))
  // 系统没装思源字体时，用 engine/fonts/ 里的字体文件兜底（scripts/check_env.py --fonts 会下载到技能的 template/engine/fonts/）
  for (const [family, file] of [['Noto Serif SC', 'NotoSerifSC.ttf'], ['Noto Sans SC', 'NotoSansSC.ttf']]) {
    try {
      const f = new FontFace(family, `url(/engine/fonts/${file})`, { weight: '100 900' })
      document.fonts.add(await f.load())
      await post('/log', 'font: ' + file)
    } catch {}
  }
  await document.fonts.ready
  const mod = await import('/engine/world.js')
  const render = await mod.create(gl, null, { sub: q.get('sub') })
  const fps = +q.get('fps'), stills = q.get('stills')
  const px = new Uint8Array(W * H * 4)
  if (stills) {
    for (const t of stills.split(',').map(Number)) {
      render(t, Math.round(t * fps), fps)
      gl.finish()
      const blob = await new Promise(r => gl.canvas.toBlob(r, 'image/png'))
      await post(`/still?name=t${t.toFixed(3).padStart(7, '0')}.png`, blob)
    }
    return post('/done', '')
  }
  const f0 = Math.round(+q.get('from') * fps), f1 = Math.round(+q.get('to') * fps)
  for (let f = f0; f < f1; f++) {
    render(f / fps, f, fps)
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px)
    await post('/frame', px)
  }
  post('/done', '')
}
main().catch(e => post('/fail', String(e.stack || e)))
