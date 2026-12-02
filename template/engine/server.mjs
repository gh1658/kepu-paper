// 离线渲染服务：拉起无头 Chrome（走 GPU），逐帧收 RGBA 原始像素，送进 ffmpeg，最后混入 out/sfx.wav。
// 校对片：node engine/server.mjs --to 129 --fps 30 --sub 6 --out out/proof.mp4
// 成片：  node engine/server.mjs --to 129 --fps 60 --sub 24 --out out/成片.mp4
// 静帧：  node engine/server.mjs --sub 12 --stills 1.0,6.9,14.3
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawn, execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const W = 1920, H = 1080
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2' }

// Git Bash 下 Node 调起的 cmd.exe 可能找不到 python，所以环境变量、多个解释器、直接搜目录都要试
function findFFmpeg() {
  if (process.env.FFMPEG && fs.existsSync(process.env.FFMPEG)) return process.env.FFMPEG
  for (const py of ['python', 'python3', 'py']) {
    try { return execSync(`${py} -c "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  }
  const pk = path.join(process.env.LOCALAPPDATA || '', 'Packages')
  if (fs.existsSync(pk)) for (const d of fs.readdirSync(pk).filter(n => n.startsWith('PythonSoftwareFoundation'))) {
    const site = path.join(pk, d, 'LocalCache', 'local-packages')
    if (!fs.existsSync(site)) continue
    for (const v of fs.readdirSync(site)) {
      const bin = path.join(site, v, 'site-packages', 'imageio_ffmpeg', 'binaries')
      if (fs.existsSync(bin)) { const e = fs.readdirSync(bin).find(n => n.startsWith('ffmpeg')); if (e) return path.join(bin, e) }
    }
  }
  throw new Error('找不到 ffmpeg：请 pip install imageio-ffmpeg，或设置环境变量 FFMPEG')
}
function findChrome() {
  const home = os.homedir()
  const P = {
    win32: ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'), 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'],
    darwin: ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Chromium.app/Contents/MacOS/Chromium']
      .flatMap(a => ['/Applications/' + a, path.join(home, 'Applications', a)]),
  }[process.platform] || []
  const hit = [process.env.CHROME, ...P].find(p => p && fs.existsSync(p))
  if (hit) return hit
  if (process.platform !== 'win32') for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable']) {
    try { return execSync(`command -v ${n}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch {}
  }
  throw new Error('找不到 Chrome 或 Edge：请安装其中一个，或把可执行文件路径设到环境变量 CHROME')
}
// 各系统让 WebGL 走真显卡的 ANGLE 后端；Linux 用 Chrome 默认值。用环境变量 KEPU_ANGLE 覆盖（如 vulkan、gl），设为 none 则不加这个参数
const ANGLE = process.env.KEPU_ANGLE || { win32: 'd3d11', darwin: 'metal' }[process.platform] || 'none'
const FFMPEG = findFFmpeg(), CHROME = findChrome()
if (process.argv.includes('--probe')) { console.log(JSON.stringify({ chrome: CHROME, ffmpeg: FFMPEG, angle: ANGLE })); process.exit(0) }

const filmJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'film.json'), 'utf8'))
const fps = +arg('fps', 60), from = +arg('from', 0), to = +arg('to', filmJson.duration)
const stills = arg('stills', ''), sub = arg('sub', '24')
const out = path.resolve(ROOT, arg('out', 'out/film.mp4'))

let ff = null, chrome = null, nframes = 0, t0 = Date.now()
const profile = path.join(os.tmpdir(), 'kepu_paper_chrome_' + process.pid)
function startFF() {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-',
    '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.silent.mp4'],
    { stdio: ['pipe', 'inherit', 'inherit'] })
}
const body = req => new Promise(res => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => res(Buffer.concat(c))) })
let finishing = false
function finish(code = 0) {
  if (finishing) return
  finishing = true
  const done = () => {
    try { chrome?.kill() } catch {}
    setTimeout(() => {
      try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
      const wav = path.join(ROOT, 'out', 'sfx.wav')
      if (code !== 0) { if (ff) try { fs.unlinkSync(out + '.silent.mp4') } catch {} }
      else if (ff && fs.existsSync(wav)) {
        execSync(`"${FFMPEG}" -y -loglevel error -i "${out}.silent.mp4" -ss ${from} -t ${to - from} -i "${wav}" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart "${out}"`)
        fs.unlinkSync(out + '.silent.mp4')
      } else if (ff) { fs.renameSync(out + '.silent.mp4', out); console.log('注意：没有 out/sfx.wav，成片无声') }
      console.log(`done ${nframes} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`)
      process.exit(code)
    }, 400)
  }
  if (ff) { ff.on('close', done); ff.stdin.end() } else done()
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x')
  if (req.method === 'POST') {
    lastSeen = Date.now()
    const b = await body(req)
    if (u.pathname === '/frame') {
      if (!ff) startFF()
      if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r))
      if (++nframes % 120 === 0) console.log(`frame ${nframes}  ${((Date.now() - t0) / 1000).toFixed(0)}s  ${(nframes / ((Date.now() - t0) / 1000)).toFixed(1)} fps`)
    } else if (u.pathname === '/still') {
      const p = path.join(ROOT, 'stills', u.searchParams.get('name'))
      fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b)
      console.log('still', path.basename(p))
    } else if (u.pathname === '/log') console.log('[page]', b.toString())
    else if (u.pathname === '/done') { res.end('ok'); return finish(0) }
    else if (u.pathname === '/fail') { console.error('[page error]', b.toString()); res.end('ok'); return finish(1) }
    return res.end('ok')
  }
  const p = path.join(ROOT, decodeURIComponent(u.pathname))
  if (u.pathname === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><script type=module src=/engine/runtime.js></script>') }
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.statusCode = 404; return res.end() }
  res.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream')
  res.setHeader('cache-control', 'no-store')
  fs.createReadStream(p).pipe(res)
})

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port
  const q = new URLSearchParams({ fps, from, to, stills, sub })
  chrome = spawn(CHROME, ['--headless=new', ...(ANGLE === 'none' ? [] : [`--use-angle=${ANGLE}`]), '--force_high_performance_gpu', '--ignore-gpu-blocklist',
    '--disable-gpu-vsync', '--disable-frame-rate-limit', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--no-first-run', '--no-default-browser-check',
    '--mute-audio', `--window-size=${W},${H}`, `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/?${q}`], { stdio: 'ignore' })
  chrome.on('exit', code => { if (!finishing) { console.error(`浏览器意外退出（代码 ${code}）。可以试试换浏览器（环境变量 CHROME）或换 ANGLE 后端（环境变量 KEPU_ANGLE）`); finish(1) } })
  console.log('chrome started', port)
})

// 浏览器卡住时不要让渲染无限等下去：页面长时间没有任何回传就报错退出。KEPU_TIMEOUT 单位为秒
let lastSeen = Date.now()
const TIMEOUT = +(process.env.KEPU_TIMEOUT || 180) * 1000
setInterval(() => {
  if (!finishing && Date.now() - lastSeen > TIMEOUT) {
    console.error(`${TIMEOUT / 1000} 秒没有收到页面的任何回传，可能是 WebGL2 不可用或显卡驱动有问题。先运行 python <技能目录>/scripts/check_env.py 排查`)
    finish(1)
  }
}, 5000).unref()
