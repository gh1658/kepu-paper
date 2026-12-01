// WebGL2 小工具：程序、FBO、全屏三角形、纹理、噪声、后期（bloom + 色调映射 + 颗粒）
export const W = 1920, H = 1080

export function createGL() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  document.body.appendChild(canvas)
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  if (!gl) throw new Error('no webgl2')
  for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'EXT_texture_filter_anisotropic']) gl.getExtension(e)
  return gl
}

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
precision highp sampler2DShadow;
`
export const FSQ_VS = `in vec2 _p; out vec2 uv; void main(){ uv=_p*.5+.5; gl_Position=vec4(_p,0,1); }`

export function program(gl, vs, fs) {
  const mk = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, HEADER + src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const lines = (HEADER + src).split('\n').map((l, i) => (i + 1) + ': ' + l)
      const log = gl.getShaderInfoLog(s)
      const near = (log.match(/ERROR: 0:(\d+)/g) || []).slice(0, 3).map(m => lines[+m.split(':')[2] - 1]).join('\n')
      throw new Error(log + '\n' + near)
    }
    return s
  }
  const p = gl.createProgram()
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs))
  gl.bindAttribLocation(p, 0, '_p')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
  const loc = {}
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i), name = a.name.replace('[0]', '')
    loc[name] = { l: gl.getUniformLocation(p, a.name), t: a.type }
  }
  // use({a:1, b:[1,2,3], tex:{tex, unit}})
  p.use = (u = {}) => {
    gl.useProgram(p)
    let unit = 0
    for (const k in u) {
      const e = loc[k]; if (!e) continue
      const v = u[k], l = e.l
      switch (e.t) {
        case gl.FLOAT: Array.isArray(v) || v instanceof Float32Array ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); break
        case gl.INT: case gl.BOOL: gl.uniform1i(l, v); break
        case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break
        case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break
        case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, v); break
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(l, false, v); break
        case gl.SAMPLER_2D: case gl.SAMPLER_2D_SHADOW:
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); break
        case gl.SAMPLER_2D_ARRAY:
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, v); gl.uniform1i(l, unit++); break
        default: throw new Error('uniform type ' + k)
      }
    }
    return p
  }
  return p
}

export function target(gl, w, h, { fmt = 'rgba16f', depth = false, filter = 'linear' } = {}) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  const F = { rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] }[fmt]
  gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null)
  const f = filter === 'linear' ? gl.LINEAR : gl.NEAREST
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  let rb = null
  if (depth) {
    rb = gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb)
  }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo incomplete ' + fmt)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { tex, fbo, w, h }
}

export function depthTarget(gl, s) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT32F, s, s, 0, gl.DEPTH_COMPONENT, gl.FLOAT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0)
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { tex, fbo, w: s, h: s }
}

let tri = null
export function fsq(gl) {
  if (!tri) {
    tri = gl.createVertexArray(); gl.bindVertexArray(tri)
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }
  gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3)
}

export function bind(gl, t) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null)
  gl.viewport(0, 0, t ? t.w : W, t ? t.h : H)
}

// 2D 画布 -> 纹理
export function texFrom(gl, src, { mip = true, repeat = false, flip = true } = {}) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  if (mip) gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
  const af = gl.getExtension('EXT_texture_filter_anisotropic')
  if (af && mip) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8)
  return tex
}
export function updateTex(gl, tex, src) {
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
}

// 可平铺分形噪声（FFT 太重，用多层平铺插值噪声），R=低频 G=中频 B=高频 A=纤维
export function noiseTex(gl, S = 512, seed = 7) {
  const rnd = (() => { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 })()
  const layer = (cells, oct) => {
    const out = new Float32Array(S * S)
    let amp = 1, tot = 0, c = cells
    for (let o = 0; o < oct; o++) {
      const g = new Float32Array(c * c).map(() => rnd())
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const fx = x / S * c, fy = y / S * c, ix = fx | 0, iy = fy | 0
        let tx = fx - ix, ty = fy - iy
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
        const a = g[iy * c + ix], b = g[iy * c + (ix + 1) % c], d = g[((iy + 1) % c) * c + ix], e = g[((iy + 1) % c) * c + (ix + 1) % c]
        out[y * S + x] += amp * (a + (b - a) * tx + (d - a) * ty + (a - b - d + e) * tx * ty)
      }
      tot += amp; amp *= .55; c *= 2
    }
    return out.map(v => v / tot)
  }
  const norm = a => { let lo = 1e9, hi = -1e9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v) } return a.map(v => (v - lo) / (hi - lo)) }
  const r = norm(layer(4, 6)), g = norm(layer(16, 5)), b = norm(layer(64, 3))
  const fib = new Float32Array(S * S)
  for (let i = 0; i < 900; i++) { // 纸纤维：随机短曲线
    let x = rnd() * S, y = rnd() * S, a = rnd() * 6.28
    const v = rnd() * .7 + .3
    for (let k = 0; k < 60; k++) {
      a += (rnd() - .5) * .3; x = (x + Math.cos(a) * 1.1 + S) % S; y = (y + Math.sin(a) * 1.1 + S) % S
      fib[(y | 0) * S + (x | 0)] = Math.max(fib[(y | 0) * S + (x | 0)], v)
    }
  }
  const d = new Uint8Array(S * S * 4)
  for (let i = 0; i < S * S; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = fib[i] * 255 }
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  return tex
}

// ---------- 后期 ----------
const DOWN_FS = `in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float th;
void main(){ vec3 c=vec3(0);
 c+=texture(t,uv).rgb*4.; c+=texture(t,uv+px*vec2(-1,-1)).rgb; c+=texture(t,uv+px*vec2(1,-1)).rgb; c+=texture(t,uv+px*vec2(-1,1)).rgb; c+=texture(t,uv+px*vec2(1,1)).rgb;
 c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.6,th*1.4,l);} o=vec4(c,1);}`
const UP_FS = `in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k;
void main(){ vec3 c=vec3(0);
 c+=texture(t,uv+px*vec2(-1,0)).rgb*2.; c+=texture(t,uv+px*vec2(1,0)).rgb*2.; c+=texture(t,uv+px*vec2(0,-1)).rgb*2.; c+=texture(t,uv+px*vec2(0,1)).rgb*2.;
 c+=texture(t,uv+px*vec2(-1,-1)).rgb; c+=texture(t,uv+px*vec2(1,-1)).rgb; c+=texture(t,uv+px*vec2(-1,1)).rgb; c+=texture(t,uv+px*vec2(1,1)).rgb;
 o=vec4(c/12.*k,1);}`
const FINAL_FS = `in vec2 uv; out vec4 o;
uniform sampler2D t, bloomT, overlay; uniform sampler2D noiseT;
uniform float bloom, exposure, grain, vignette, ca, frame, sat, overlayOn, contrast; uniform vec3 lift, gain;
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 d=uv-.5; float r2=dot(d,d);
  vec3 c;
  if(ca>0.){ vec2 s=d*r2*ca; c=vec3(texture(t,uv+s).r,texture(t,uv).g,texture(t,uv-s).b);} else c=texture(t,uv).rgb;
  c+=texture(bloomT,uv).rgb*bloom;
  c*=exposure;
  c*=1.-vignette*smoothstep(.12,.75,r2*1.6);
  c=aces(c);
  c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,sat);
  c=clamp((c-.5)*contrast+.5,0.,1.);
  c=c*gain+lift*(1.-c);
  if(overlayOn>.5){ vec4 ov=texture(overlay,uv); c=c*(1.-ov.a)+ov.rgb; }
  float n=hash(uv*vec2(1920.,1080.)+frame*vec2(.77,1.31))-.5;
  float n2=hash(floor(uv*vec2(960.,540.))+frame*vec2(1.7,.31))-.5;
  c+=(n*.6+n2*.6)*grain*(1.-.5*l);
  o=vec4(c,1);
}`

export function makePost(gl) {
  const down = program(gl, FSQ_VS, DOWN_FS), up = program(gl, FSQ_VS, UP_FS), fin = program(gl, FSQ_VS, FINAL_FS)
  const L = 6, chain = []
  let w = W >> 1, h = H >> 1
  for (let i = 0; i < L; i++) { chain.push(target(gl, w, h, { fmt: 'rgba16f' })); w >>= 1; h >>= 1 }
  const blank = texFrom(gl, Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), { mip: false })
  const noiseT = blank
  return (src, u = {}) => {
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST)
    let prev = src
    for (let i = 0; i < L; i++) {
      bind(gl, chain[i])
      down.use({ t: prev.tex, px: [1 / prev.w, 1 / prev.h], th: i === 0 ? (u.threshold ?? 1.0) : 0 })
      fsq(gl); prev = chain[i]
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
    for (let i = L - 1; i > 0; i--) {
      const dst = chain[i - 1], s = chain[i]
      bind(gl, dst)
      up.use({ t: s.tex, px: [1 / s.w, 1 / s.h], k: u.bloomSpread ?? .8 })
      fsq(gl)
    }
    gl.disable(gl.BLEND)
    bind(gl, u.into || null)
    fin.use({
      t: src.tex, bloomT: chain[0].tex, overlay: u.overlay || blank, noiseT, overlayOn: u.overlay ? 1 : 0,
      bloom: u.bloom ?? .1, exposure: u.exposure ?? 1, grain: u.grain ?? .02, vignette: u.vignette ?? .3,
      ca: u.ca ?? 0, frame: u.frame ?? 0, sat: u.sat ?? 1, contrast: u.contrast ?? 1,
      lift: u.lift || [0, 0, 0], gain: u.gain || [1, 1, 1],
    })
    fsq(gl)
  }
}

// ---------- 数学 ----------
export const clamp01 = x => Math.min(1, Math.max(0, x))
export const prog = (t, a, b) => clamp01((t - a) / (b - a))
export const lerp = (a, b, x) => a + (b - a) * x
export const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x) }
export const outCubic = x => 1 - (1 - clamp01(x)) ** 3
export const outExpo = x => { x = clamp01(x); return x >= 1 ? 1 : 1 - 2 ** (-10 * x) }
export const inExpo = x => { x = clamp01(x); return x <= 0 ? 0 : 2 ** (10 * x - 10) }
export const inCubic = x => clamp01(x) ** 3
export const ioCubic = x => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2 }
export const ioExpo = x => { x = clamp01(x); if (x <= 0) return 0; if (x >= 1) return 1; return x < .5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2 }
export const outBack = (x, s = 1.7) => { x = clamp01(x) - 1; return x * x * ((s + 1) * x + s) + 1 }
export const outElastic = (x, p = .35) => { x = clamp01(x); if (x <= 0 || x >= 1) return x; return 2 ** (-10 * x) * Math.sin((x - p / 4) * 6.2832 / p) + 1 }
export const spring = (x, f = 14, d = 7) => { if (x <= 0) return 0; return 1 - Math.exp(-d * x) * Math.cos(f * x) }
export function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

export const vec = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
}
export const mat = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
  look(eye, at, up = [0, 1, 0]) {
    const z = vec.norm(vec.sub(eye, at)), x = vec.norm(vec.cross(up, z)), y = vec.cross(z, x)
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -vec.dot(x, eye), -vec.dot(y, eye), -vec.dot(z, eye), 1])
  },
  persp(fovy, aspect, n, f, jx = 0, jy = 0) { // jx/jy: 投影偏移（抗锯齿/景深用），单位 NDC
    const t = 1 / Math.tan(fovy / 2)
    return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, jx, jy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0])
  },
  ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]) },
  trs(p, r = [0, 0, 0], s = [1, 1, 1]) { // r: 欧拉 XYZ
    const [cx, cy, cz] = r.map(Math.cos), [sx, sy, sz] = r.map(Math.sin)
    const m00 = cy * cz, m01 = sx * sy * cz - cx * sz, m02 = cx * sy * cz + sx * sz
    const m10 = cy * sz, m11 = sx * sy * sz + cx * cz, m12 = cx * sy * sz - sx * cz
    const m20 = -sy, m21 = sx * cy, m22 = cx * cy
    return new Float32Array([m00 * s[0], m10 * s[0], m20 * s[0], 0, m01 * s[1], m11 * s[1], m21 * s[1], 0, m02 * s[2], m12 * s[2], m22 * s[2], 0, p[0], p[1], p[2], 1])
  },
}
