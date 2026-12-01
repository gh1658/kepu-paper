// 纸页世界：真实 3D 桌面渲染器。每帧多次子采样 = 软阴影 + 环境光遮蔽 + 景深 + 运动模糊 + 抗锯齿
// 这里是通用引擎，换选题时不用改。每部片子的内容都在 film/scenes.js 的 setup(w) 里
import { program, target, depthTarget, bind, fsq, makePost, W, H, noiseTex, FSQ_VS, mat, vec, halton, prog, lerp, ease, outCubic, outExpo, inCubic, ioCubic, inExpo, outBack, clamp01 } from './gl.js'
import { drawLayers } from './paint.js'
import { makeCaptions } from './caption.js'
import { setup } from '/film/scenes.js'

export const lin = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return v.map(x => x ** 2.2) }
export const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

// ---------- 网格 ----------
function chamferBox(r) { // 单位盒（-1..1），倒角 r。top 面带 uv
  const v = [], push = (p, n, uv) => v.push(...p, ...n, ...uv)
  const q = (a, b, c, d, n, uvs) => { const u = uvs || [[-1, -1], [-1, -1], [-1, -1], [-1, -1]]; for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) push(p, n(p), u[i]) }
  const s = 1 - r, fl = n => () => n
  const axes = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]
  for (const [a, b, c] of axes) for (const sgn of [1, -1]) {
    const P = (x, y) => { const p = [0, 0, 0]; p[a] = sgn; p[b] = x; p[c] = y; return p }
    const n = [0, 0, 0]; n[a] = sgn
    const isTop = a === 1 && sgn === 1
    // y 轴时 b=2(z) c=0(x)
    const uv = isTop ? [[0, 1], [1, 1], [1, 0], [0, 0]].map(e => e) : null
    if (sgn > 0) q(P(-s, -s), P(s, -s), P(s, s), P(-s, s), fl(n), isTop ? [[0, 0], [0, 1], [1, 1], [1, 0]] : null)
    else q(P(-s, -s), P(-s, s), P(s, s), P(s, -s), fl(n))
  }
  // 12 条棱
  const dirs = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
  for (const [a, b, c] of axes) for (const [sb, sc] of dirs) {
    const P = (ta, wb, wc) => { const p = [0, 0, 0]; p[a] = ta; p[b] = wb; p[c] = wc; return p }
    const n1 = [0, 0, 0], n2 = [0, 0, 0]; n1[b] = sb; n2[c] = sc
    const A = P(-s, sb, sc * s), B = P(s, sb, sc * s), C = P(s, sb * s, sc), D = P(-s, sb * s, sc)
    const tri = sb * sc > 0
    const add = (p, n) => push(p, n, [-1, -1])
    if (tri) { add(A, n1); add(B, n1); add(C, n2); add(A, n1); add(C, n2); add(D, n2) } else { add(A, n1); add(C, n2); add(B, n1); add(A, n1); add(D, n2); add(C, n2) }
  }
  return new Float32Array(v)
}
function lathe(raw, seg = 64) { // profile: [半径, y]，-1..1
  const profile = []
  for (let i = 0; i + 1 < raw.length; i++) { // Catmull-Rom 细分
    const p0 = raw[Math.max(i - 1, 0)], p1 = raw[i], p2 = raw[i + 1], p3 = raw[Math.min(i + 2, raw.length - 1)]
    for (let k = 0; k < 6; k++) {
      const u = k / 6, u2 = u * u, u3 = u2 * u
      profile.push([0, 1].map(d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * u3)))
    }
  }
  profile.push(raw[raw.length - 1])
  const v = [], n2 = []
  for (let i = 0; i < profile.length; i++) {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    n2.push([dy / l, -dx / l])
  }
  for (let i = 0; i < seg; i++) for (let k = 0; k + 1 < profile.length; k++) {
    const th0 = i / seg * 6.2832, th1 = (i + 1) / seg * 6.2832
    const P = (r, y, th) => [r * Math.cos(th), y, r * Math.sin(th)], N = (m, th) => [m[0] * Math.cos(th), m[1], m[0] * Math.sin(th)]
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1]
    for (const [r, y, th, m] of [[r0, y0, th0, n2[k]], [r0, y0, th1, n2[k]], [r1, y1, th1, n2[k + 1]], [r0, y0, th0, n2[k]], [r1, y1, th1, n2[k + 1]], [r1, y1, th0, n2[k + 1]]])
      v.push(...P(r, y, th), ...N(m, th), -1, -1)
  }
  return new Float32Array(v)
}

const VS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv;
layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 m3;
layout(location=7) in vec3 aCol; layout(location=8) in vec3 aMat; // layer, kind, develop
uniform mat4 VP, LVP;
out vec3 vP, vN, vCol; out vec2 vUv; out vec4 vLS; flat out vec3 vMat;
void main(){
  mat4 M=mat4(m0,m1,m2,m3);
  vec4 w=M*vec4(aP,1.); vP=w.xyz;
  mat3 A=mat3(M); vN=normalize(transpose(inverse(A))*aN);
  vCol=aCol; vUv=aUv; vMat=aMat; vLS=LVP*vec4(vP+vN*.012,1.);
  gl_Position=VP*w;
}`
const DEPTH_VS = `
layout(location=0) in vec3 aP;
layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 m3;
uniform mat4 LVP; void main(){ gl_Position=LVP*mat4(m0,m1,m2,m3)*vec4(aP,1.); }`
const FS = `
in vec3 vP, vN, vCol; in vec2 vUv; in vec4 vLS; flat in vec3 vMat; out vec4 o;
uniform sampler2DShadow sh; uniform sampler2DArray art; uniform sampler2D nz;
uniform vec3 eye, L, Lc, amb, fogC; uniform float gobo, t, isSun, fogK, fogD;
uniform float shI, shade; uniform vec2 shadeX;
uniform sampler2D nest;
void main(){
  vec3 alb=vCol; float kind=vMat.y; vec3 N=normalize(vN); vec3 P=vP;
  float rough=.8, spec=.03;
  if(kind>4.5){ // 递归屏幕：直接取离屏累积的线性光
    o=vec4(texture(nest,vec2(vUv.x,1.-vUv.y)).rgb*vCol,1); return;
  }
  if(kind>3.5){ // 自发光。layer<0 是纯色；否则是贴图，vMat.z 是模糊半径（uv 单位），用一圈采样近似镜头的弥散圆
    if(vMat.x<0.){ o=vec4(vCol,1); return; }
    vec3 s=vec3(0); float R=vMat.z;
    for(int i=0;i<16;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/16.)*R; vec2 d=vec2(cos(a),sin(a)*1.1636)*r; s+=textureLod(art,vec3(vUv+d,vMat.x),log2(max(R*1024./5.,1.))).rgb; }
    o=vec4(pow(s/16.,vec3(1.))*vCol,1); return;
  }
  // 纸张：纤维 + 细颗粒的微凹凸
  vec2 q=abs(N.y)>.5?P.xz:(abs(N.x)>.5?P.zy:P.xy);
  float fib=texture(nz,q*.11).a, fine=texture(nz,q*.37).b, low=texture(nz,q*.031).g;
  if(kind<.5||kind>2.5){ // 纸和桌面。4、5 号材质在上面已返回
    vec2 e=vec2(.006,0);
    float h0=texture(nz,q*.42).b+texture(nz,q*.11).a*.5;
    float hx=texture(nz,(q+e.xy)*.42).b+texture(nz,(q+e.xy)*.11).a*.5, hy=texture(nz,(q+e.yx)*.42).b+texture(nz,(q+e.yx)*.11).a*.5;
    vec3 T=normalize(cross(N,vec3(.3,.2,.9))), B=cross(N,T);
    N=normalize(N+(T*(h0-hx)+B*(h0-hy))*(kind>2.5?.16:.3));
    alb*=.965+.07*fine+.03*fib-.03;
    if(kind>2.5) alb*=.97+.05*low;
  }
  if(kind>.5&&kind<1.5){ // 木头
    float g=texture(nz,vec2(P.x*.035,P.z*.5+P.y*.5)).g*.6+texture(nz,vec2(P.x*.1,P.z*1.4+P.y*1.4)).b*.4; alb*=.62+.72*g; rough=.5; spec=.05;
  }
  if(kind>1.5&&kind<2.5){ rough=.34; spec=.16; alb*=.86+.2*texture(nz,q*.5).g; }
  if(vMat.x>=0.&&vUv.x>=0.){
    vec4 a=texture(art,vec3(vUv,vMat.x));
    alb=mix(alb,a.rgb*(.975+.05*fine),a.a);
    float dev=vMat.z; alb=mix(vec3(1.),alb,dev);
  }
  vec3 V=normalize(eye-P), H=normalize(L+V);
  float nl=max(dot(N,L),0.);
  vec3 ls=vLS.xyz/vLS.w*.5+.5;
  float s=0.;
  if(ls.x<0.||ls.x>1.||ls.y<0.||ls.y>1.) s=1.;
  else { float r=shI; s=.25*(texture(sh,vec3(ls.xy+vec2(r,r*.4),ls.z))+texture(sh,vec3(ls.xy+vec2(-r*.4,r),ls.z))+texture(sh,vec3(ls.xy+vec2(-r,-r*.4),ls.z))+texture(sh,vec3(ls.xy+vec2(r*.4,-r),ls.z))); }
  float g=1.;
  if(isSun>.5&&gobo>0.){ // 透过树叶的光斑：在阳光平面上取噪声
    vec3 tu=normalize(cross(L,vec3(0,1,0))), tv=cross(tu,L);
    vec2 w=vec2(dot(P,tu),dot(P,tv));
    float a=texture(nz,w*.021+vec2(t*.006,t*.003)).r+.55*texture(nz,w*.052-vec2(t*.009,-t*.004)).g;
    g=mix(1.,smoothstep(.72,.98,a)*1.0+.13,gobo);
  }
  float shd=shade*smoothstep(shadeX.x,shadeX.y,P.x+P.z*.25);
  if(isSun>.5) g*=1.-shd;
  float sp=pow(max(dot(N,H),0.),mix(220.,14.,rough))*spec*(1.+6.*(1.-rough));
  float fres=pow(1.-max(dot(N,V),0.),5.);
  vec3 c=alb*Lc*nl*s*g + Lc*sp*s*g*nl + alb*amb*(.75+.25*N.y) + amb*fres*.06;
  // 贴地的暖色反弹，让阴影里有血色
  c+=alb*alb*amb*.5*max(-N.y*.6+.25,0.)*vec3(1.,.8,.62);
  c*=mix(vec3(1.),vec3(.34,.5,.92),shd);
  float d=length(eye-P);
  c=mix(c,fogC,1.-exp(-max(d-fogD,0.)*fogK));
  o=vec4(c,1);
}`
export async function create(gl, _tl, opts) {
  const tl = await (await fetch('/film.json')).json()
  const SUB = +(opts.sub || 24)
  const prog3d = program(gl, VS, FS), depthP = program(gl, DEPTH_VS, `void main(){}`)
  const add = program(gl, FSQ_VS, `in vec2 uv; out vec4 o; uniform sampler2D t; uniform float k; void main(){ o=vec4(texture(t,uv).rgb*k,1); }`)
  const hdr = target(gl, W, H, { fmt: 'rgba16f', depth: true }), acc = target(gl, W, H, { fmt: 'rgba32f' })
  const acc2 = target(gl, W, H, { fmt: 'rgba32f' }), acc3 = target(gl, W, H, { fmt: 'rgba32f' })
  const nestA = target(gl, W, H, { fmt: 'rgba32f' }), nestB = target(gl, W, H, { fmt: 'rgba32f' })
  const comp = program(gl, FSQ_VS, `in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform vec4 L[2]; uniform float mag;
void main(){ float m=0.; vec2 s=uv;
  for(int i=0;i<2;i++){ if(L[i].z<=0.) continue; vec2 d=(uv-L[i].xy)/L[i].zw; float k=1.-smoothstep(.975,1.,length(d)); if(k>m){ m=k; s=L[i].xy+(uv-L[i].xy)*mag; } }
  vec3 c=mix(texture(b,uv).rgb,texture(a,s).rgb,m);
  float gl=0.; for(int i=0;i<2;i++){ if(L[i].z<=0.) continue; vec2 d=(uv-L[i].xy)/L[i].zw; float r=length(d); gl+=smoothstep(.72,.97,r)*step(r,.98)*(.5+.5*d.y); }
  o=vec4(c*(1.-.05*m)+vec3(.26,.27,.3)*gl*.32,1.); }`)
  const sm = depthTarget(gl, 4096), post = makePost(gl), nz = noiseTex(gl, 512, 11)

  // ---------- 卡片贴图 ----------
  const CW = 1024, CH = 880
  const layers = []
  let sealed = false
  const addLayer = cv => {
    if (sealed) throw new Error('贴图要在 setup() 里注册，渲染开始后不能再添加')
    layers.push(cv); return layers.length - 1
  }
  const mkc = () => { const c = Object.assign(document.createElement('canvas'), { width: CW, height: CH }); return [c, c.getContext('2d')] }
  function drawArtShadowed(c, artLayers) {
    let i = 0
    c.shadowColor = 'rgba(40,20,10,.5)'
    const orig = c.fill.bind(c), origS = c.stroke.bind(c)
    drawLayers(c, artLayers, {
      filter: col => { c.shadowBlur = i === 0 ? 0 : 20; c.shadowOffsetY = i === 0 ? 0 : 9; c.shadowOffsetX = i === 0 ? 0 : 4; i++; return col },
    })
    c.shadowBlur = 0; c.shadowOffsetX = c.shadowOffsetY = 0
  }
  // 照片卡：分层剪纸插画 + 白边 + 底部题字
  const photo = (artLayers, text, border = '#FFF6E5') => {
    const [cv, c] = mkc()
    c.fillStyle = border; c.fillRect(0, 0, CW, CH)
    c.save(); c.beginPath(); c.rect(52, 52, 920, 690); c.clip(); c.translate(52, 52); c.scale(1.15, 1.15)
    drawArtShadowed(c, artLayers)
    c.restore()
    c.strokeStyle = 'rgba(70,40,20,.14)'; c.lineWidth = 2; c.strokeRect(52, 52, 920, 690)
    c.fillStyle = '#4A3424'; c.font = '700 66px "Noto Serif SC"'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(text, CW / 2, 812)
    return addLayer(cv)
  }
  // 任意比例的文字卡：先按实例宽高比反向压缩，贴上去后字形不变形
  const label = (rows, { aspect = 1.16, bg = '#FBF2E1' } = {}) => {
    const [cv, c] = mkc()
    c.fillStyle = bg; c.fillRect(0, 0, CW, CH)
    c.save(); c.translate(CW / 2, CH / 2); c.scale((CW / CH) / aspect, 1)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const r of rows) { c.fillStyle = r.col || '#2C2420'; c.font = r.font; c.fillText(r.t, 0, r.y || 0) }
    c.restore()
    return addLayer(cv)
  }
  const SERIF = w => `${w} "Noto Serif SC"`
  const tile = (ch, red = false) => red
    ? label([{ t: ch, font: SERIF('900 660px'), y: 28, col: '#FBF2E1' }], { aspect: 1, bg: '#C8281E' })
    : label([{ t: ch, font: SERIF('900 660px'), y: 28 }], { aspect: 1 })
  const big = (a, b, col = '#C8281E') => label([{ t: a, font: SERIF('900 300px'), y: -130, col }, { t: b, font: '500 112px "Noto Sans SC"', y: 240, col: '#6A5A4A' }])
  const clockFace = numerals => {
    const [cv, c] = mkc()
    c.fillStyle = '#FBF2E1'; c.fillRect(0, 0, CW, CH)
    c.save(); c.translate(CW / 2, CH / 2); c.scale(CW / CH, 1)
    if (numerals) {
      c.fillStyle = '#2C2420'; c.font = SERIF('900 84px'); c.textAlign = 'center'; c.textBaseline = 'middle'
      for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.2832; c.fillText(i, Math.sin(a) * 340, -Math.cos(a) * 340 + 6) }
      for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, l = i % 5 ? 12 : 24; c.lineWidth = i % 5 ? 3 : 7; c.strokeStyle = '#2C2420'; c.beginPath(); c.moveTo(Math.sin(a) * 408, -Math.cos(a) * 408); c.lineTo(Math.sin(a) * (408 + l), -Math.cos(a) * (408 + l)); c.stroke() }
    }
    c.restore()
    return addLayer(cv)
  }
  const FACE = clockFace(true), FACE0 = clockFace(false)

  // ---------- 网格与实例 ----------
  const MAXI = 9000, STR = 22
  const inst = new Float32Array(MAXI * STR), ibuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW)
  const mesh = data => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao)
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0)
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12)
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24)
    gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, STR * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1) }
    gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 3, gl.FLOAT, false, STR * 4, 64); gl.vertexAttribDivisor(7, 1)
    gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 3, gl.FLOAT, false, STR * 4, 76); gl.vertexAttribDivisor(8, 1)
    return { vao, n: data.length / 8 }
  }
  const BOX = mesh(chamferBox(.0)), RBOX = mesh(chamferBox(.09))
  const DISC = mesh((() => { // 扁圆盘：顶面带 uv
    const v = [], seg = 96
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1)
      const top = (x, z) => v.push(x, 1, z, 0, 1, 0, x * .5 + .5, z * .5 + .5)
      top(0, 0); top(c0, s0); top(c1, s1)
      for (const [x, y, z] of [[c0, 1, s0], [c0, -1, s0], [c1, -1, s1], [c0, 1, s0], [c1, -1, s1], [c1, 1, s1]]) v.push(x, y, z, x, 0, z, -1, -1)
    }
    return new Float32Array(v)
  })())
  const KNOB = mesh(lathe([[0, -1], [.42, -1], [.4, -.82], [.26, -.55], [.2, -.25], [.2, 0], [.26, .25], [.38, .42], [.46, .62], [.42, .82], [.26, .96], [0, 1]]))

  const cnt = { n: 0 }
  const put = (M, col, layer = -1, kind = 0, dev = 1) => {
    if (cnt.n >= MAXI) return
    const o = cnt.n++ * STR
    inst.set(M, o); inst[o + 16] = col[0]; inst[o + 17] = col[1]; inst[o + 18] = col[2]
    inst[o + 19] = layer; inst[o + 20] = kind; inst[o + 21] = dev
  }
  const THICK = .05, HW = 2.2, HD = 1.9
  const CARD_COLS = ['#F4B942', '#E4572E', '#2E8571', '#3D7EA6', '#F7A072', '#FFE3A3', '#D1495B', '#7CBF97', '#FFF6E5', '#6C5B9E', '#FBD1A2', '#A9DCF2'].map(lin)
  const COL = { cream: lin('#F6E6C8'), red: lin('#C8281E'), gray: lin('#C4C8CA'), paper: lin('#FBF2E1'), dark: lin('#22262A') }
  const dropY = (t, T, h = 8, d = .26) => { const u = (T - t) / d; if (u >= 1) return null; if (u > 0) return h * u * u; const a = t - T; return Math.max(0, Math.sin(a * 24) * .08 * Math.exp(-a * 14)) }
  const plate = (x, y, z, ry, w, d, th, col, layer, dev = 1) => put(mat.trs([x, y + th / 2, z], [0, ry, 0], [w, th / 2, d]), col, layer, 0, dev)
  function clock(dyn, x, z, R, minA, opts = {}) {
    const y0 = opts.y ?? 0, h = .1
    dyn.push({ m: 'disc', M: mat.trs([x, y0 + h / 2, z], [0, 0, 0], [R, h / 2, R]), col: COL.paper, k: 0, layer: opts.face ?? FACE })
    const hand = (a, l, w, col, y) => {
      const hx = Math.sin(a) * l / 2, hz = -Math.cos(a) * l / 2
      dyn.push({ m: 'rbox', M: mat.trs([x + hx, y0 + y, z + hz], [0, Math.PI - a, 0], [w, .022, l / 2]), col, k: 0 })
    }
    if (opts.hands !== false) {
      hand(minA / 12 + 1, R * .52, R * .032, COL.dark, h + .05)
      hand(minA, R * .78, R * .022, COL.dark, h + .1)
      hand(minA * 60 + .4, R * .86, R * .009, COL.red, h + .15)
      dyn.push({ m: 'disc', M: mat.trs([x, y0 + h + .1, z], [0, 0, 0], [R * .06, .1, R * .06]), col: COL.dark, k: 2 })
    }
  }

  // 橡皮章。base：章面高度；R：欧拉角；big=true 时是能压扁整摞纸的巨章
  function stamp(dyn, x, base, z, R, big = false) {
    const [w, d] = big ? [2.72, 2.42] : [1.72, .84]
    const rub = big ? .09 : .07, bh = big ? .44 : .19, bOff = big ? .62 : .32, by = big ? .12 : .06
    dyn.push({ m: 'rbox', M: mat.trs([x, base + rub, z], R, [w, rub, d]), col: lin('#A92018'), k: 0 })
    dyn.push({ m: 'rbox', M: mat.trs([x, base + bOff, z], R, [w + by, bh, d + by]), col: lin('#7A4A28'), k: 1 })
    dyn.push({ m: 'knob', M: mat.trs([x, base + (big ? 2.3 : 1.0), z], R, big ? [2.1, 1.3, 2.1] : [.82, .5, .82]), col: lin('#1F2428'), k: 2 })
  }

  const w = {
    gl, tl, W, H, CW, CH, THICK, HW, HD, CARD_COLS, COL, lin, rnd, mat, vec, SERIF,
    prog, lerp, ease, outCubic, outExpo, inCubic, ioCubic, inExpo, outBack, clamp01,
    mkc, addLayer, photo, label, tile, big, FACE, FACE0, put, plate, dropY, clock, stamp, drawArtShadowed,
  }
  const film = setup(w)
  sealed = true

  const arr = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.SRGB8_ALPHA8, CW, CH, layers.length)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  layers.forEach((cv, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, CW, CH, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv))
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const af = gl.getExtension('EXT_texture_filter_anisotropic')
  if (af) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, 16)

  // film.cam(t) 可接管机位：返回 { e, c, fov, up, roll }。不接管时返回 null，走关键帧
  function camera(t) {
    const O = film.cam?.(t)
    let e, c, fov, up = [0, 1, 0], roll = 0
    if (O) { e = [...O.e]; c = [...O.c]; fov = O.fov; up = O.up || up; roll = O.roll || 0 }
    else {
      const K = film.camera
      let i = 0
      while (i < K.length - 2 && t > K[i + 1][0]) i++
      const a = K[i], b = K[i + 1], x = ioCubic(prog(t, a[0], b[0]))
      e = vec.add(vec.mul(a[1], 1 - x), vec.mul(b[1], x)); c = vec.add(vec.mul(a[2], 1 - x), vec.mul(b[2], x))
      fov = lerp(a[3], b[3], x)
      roll = film.roll?.(t) || 0
    }
    // 冲击时的相机震动：shakes = [[时刻, 幅度, 衰减]]，kicks = [[时刻, 幅度]] 是落点上的轻微顿挫
    let amp = 0
    for (const [T, A, D] of film.shakes || []) { const u = t - T; if (u >= 0) amp += A * Math.exp(-u / D) }
    for (const [T, A] of film.kicks || []) { const u = t - T; if (u >= 0 && u < .3) e[1] += A * Math.exp(-u / .05) }
    e[0] += amp * Math.sin(t * 91); e[1] += amp * Math.sin(t * 73 + 1); c[0] += amp * .5 * Math.sin(t * 67 + 2)
    if (roll) { // 绕视线转 up
      const z0 = vec.norm(vec.sub(e, c)), x0 = vec.norm(vec.cross(up, z0)), y0 = vec.cross(z0, x0)
      up = vec.add(vec.mul(y0, Math.cos(roll)), vec.mul(x0, Math.sin(roll)))
    }
    return { e, c, fov, up }
  }

  // o.rad 光圈半径；o.focus 把焦平面拉近到距离的这个比例；o.cam 用指定机位代替当前机位
  function draw(sub, t, o = {}) {
    const { e, c: c0, fov, up } = o.cam ? o.cam : camera(t)
    const c = o.focus ? vec.add(e, vec.mul(vec.sub(c0, e), o.focus)) : c0
    // 景深：镜头在光圈内抖动，同时保持焦平面不动。用递归屏幕的片子贴近时收小光圈，否则屏幕边缘会糊
    const dist = Math.hypot(...vec.sub(e, c))
    const px = halton(sub + 1, 2) - .5, py = halton(sub + 1, 3) - .5
    const ang = halton(sub + 1, 5) * 6.2832, rad = Math.sqrt(halton(sub + 1, 7)) * (o.rad ?? .05 * (film.nest ? Math.min(1, dist / 12) : 1))
    const z = vec.norm(vec.sub(e, c)), x = vec.norm(vec.cross(up, z)), y = vec.cross(z, x)
    const dx = Math.cos(ang) * rad, dy = Math.sin(ang) * rad
    const eye = vec.add(e, vec.add(vec.mul(x, dx), vec.mul(y, dy)))
    const P = mat.persp(fov * Math.PI / 180, W / H, .5, 120, 2 * px / W + 0, 2 * py / H)
    const V = mat.look(eye, c, up)
    return { VP: mat.mul(P, V), eye }
  }


  const cap = makeCaptions(gl, tl, {
    font: '700 44px "Noto Serif SC"', hi: '#C8281E', color: '#2C2420', size: 44, y: H - 74, spacing: 3, rise: 14,
    plate: (c, x, y, wd, s, a) => {
      if (a <= 0) return
      c.save(); c.globalAlpha = a
      const px = 44, h = 84, Y = y - 58
      c.shadowColor = `rgba(30,18,8,${.42 * a * a * a})`; c.shadowBlur = 22; c.shadowOffsetY = 7
      c.fillStyle = '#FBF3E3'; c.beginPath(); c.roundRect(x - px, Y, wd + px * 2, h, 4); c.fill()
      c.restore()
    },
    xform: (c, t) => film.capXform?.(c, t),
    over: (c, t) => film.overlay?.(c, t),
  })

  gl.clearColor(0, 0, 0, 1)
  const fogW = lin('#EDCCA3'), fogC = lin('#7E8A92')

  // 累积 n 个子采样到 into。o：rad、focus、cam（见 draw），nestTex 是递归屏幕此刻显示的画面
  function accumulate(t, fps, into, n, o = {}) {
    bind(gl, into); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT)
    for (let s = 0; s < n; s++) {
      const st = t + (halton(s + 1, 2) - .5) * .55 / fps
      const M = film.mood(st), adult = M.adult
      const dyn = []
      cnt.n = 0
      film.scene(st, dyn)

      // 光：一半太阳（小面光），一半天光（半球）
      const isSun = s % 2 === 0
      let L, Lc, shI = .00022
      if (isSun) {
        const j = [(halton(s + 1, 2) - .5) * .05, (halton(s + 1, 3) - .5) * .05, (halton(s + 1, 5) - .5) * .05]
        // 时钟加速时，太阳也跟着转：光影飞快绕桌面扫过
        const az = M.sunAz || 0
        const ca = Math.cos(az), sa = Math.sin(az)
        L = vec.norm(vec.add([-.58 * ca - .42 * sa, .62, -.58 * sa + .42 * ca], j))
        const warm = lin('#FFD09A').map(v => v * 4.3), cold = lin('#DDE6EE').map(v => v * .7)
        Lc = warm.map((v, i) => lerp(v, cold[i], adult))
      } else {
        const u = halton(s + 1, 2), v = halton(s + 1, 3), a = u * 6.2832, h = .12 + v * .86, r = Math.sqrt(1 - h * h)
        L = [Math.cos(a) * r, h, Math.sin(a) * r]
        const sky = lin('#C4D6EC').map(v => v * 1.5), cold = lin('#DCE4EC').map(v => v * 2.2)
        Lc = sky.map((v, i) => lerp(v, cold[i], adult))
        shI = .0006
      }
      const camNow = o.cam || camera(st), center = [camNow.c[0], 0, camNow.c[2]]
      const LV = mat.look(vec.add(center, vec.mul(L, 24)), center, Math.abs(L[1]) > .98 ? [0, 0, 1] : [0, 1, 0])
      const LP = mat.ortho(15, 1, 52)
      const LVP = mat.mul(LP, LV)

      gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, cnt.n * STR)
      const nBox = cnt.n
      // 地面 + 动态件写入同一实例缓冲之后
      const groundCol = lin('#E6C196').map((v, i) => lerp(v, lin('#6F7B84')[i], adult))
      const restStart = cnt.n
      put(mat.trs([center[0], -.5, 0], [0, 0, 0], [80, .5, 80]), groundCol, -1, 3)
      const rbStart = cnt.n
      const rb = dyn.filter(d => d.m === 'rbox'), kb = dyn.filter(d => d.m === 'knob'), dc = dyn.filter(d => d.m === 'disc')
      for (const d of rb) put(d.M, d.col, -1, d.k)
      const kbStart = cnt.n
      for (const d of kb) put(d.M, d.col, -1, d.k)
      const dcStart = cnt.n
      for (const d of dc) put(d.M, d.col, d.layer ?? -1, d.k, d.dev ?? 1)
      const nsStart = cnt.n
      const ns = dyn.filter(d => d.m === 'ghost')      // 只出现在主通道、不投影的盒子
      for (const d of ns) put(d.M, d.col, d.layer ?? -1, d.k)
      const nAll = cnt.n
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, nAll * STR)

      const drawGhosts = () => {
        if (!ns.length) return
        gl.bindVertexArray(BOX.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
        setI(nsStart * STR * 4); gl.drawArraysInstanced(gl.TRIANGLES, 0, BOX.n, ns.length); setI(0)
      }
      const drawAll = () => {
        gl.bindVertexArray(BOX.vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, BOX.n, rbStart)
        if (rb.length) {
          const b = rbStart * STR * 4
          gl.bindVertexArray(RBOX.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
          setI(b); gl.drawArraysInstanced(gl.TRIANGLES, 0, RBOX.n, rb.length); setI(0)
        }
        if (kb.length) {
          const b = kbStart * STR * 4
          gl.bindVertexArray(KNOB.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
          setI(b); gl.drawArraysInstanced(gl.TRIANGLES, 0, KNOB.n, kb.length); setI(0)
        }
        if (dc.length) {
          const b = dcStart * STR * 4
          gl.bindVertexArray(DISC.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf)
          setI(b); gl.drawArraysInstanced(gl.TRIANGLES, 0, DISC.n, dc.length); setI(0)
        }
      }
      const setI = off => {
        for (let i = 0; i < 4; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, STR * 4, off + i * 16)
        gl.vertexAttribPointer(7, 3, gl.FLOAT, false, STR * 4, off + 64)
        gl.vertexAttribPointer(8, 3, gl.FLOAT, false, STR * 4, off + 76)
      }

      // 阴影
      gl.bindFramebuffer(gl.FRAMEBUFFER, sm.fbo); gl.viewport(0, 0, sm.w, sm.h)
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT)
      depthP.use({ LVP })
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.4, 3)
      drawAll()
      gl.disable(gl.POLYGON_OFFSET_FILL)

      // 主通道
      bind(gl, hdr)
      const fog = M.fog || fogW.map((v, i) => lerp(v, fogC[i], adult))
      gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const { VP, eye } = draw(s, st, o)
      const amb = lin('#FFD9B0').map((v, i) => lerp(v * .2, lin('#D6DEE4')[i] * .22, adult))
      prog3d.use({
        VP, LVP, sh: sm.tex, art: arr, nz, nest: o.nestTex || blankNest, eye, L, Lc, amb, fogC: fog, t: st, isSun: isSun ? 1 : 0,
        gobo: isSun ? (1 - adult) * (M.gobo ?? .9) : 0, fogK: .03, fogD: M.fogD ?? 26, shI, shade: M.shade || 0, shadeX: M.shadeX || film.shadeX || [3, 5.4],
      })
      drawAll()
      drawGhosts()
      gl.disable(gl.DEPTH_TEST)
      bind(gl, into)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
      add.use({ t: hdr.tex, k: 1 / n })
      fsq(gl)
      gl.disable(gl.BLEND)
    }
  }
  const blankNest = target(gl, 2, 2, { fmt: 'rgba16f' }).tex

  // 世界坐标 -> 屏幕 uv
  const toUv = (VP, p) => {
    const v = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[i + 4] * p[1] + VP[i + 8] * p[2] + VP[i + 12])
    return [(v[0] / v[3]) * .5 + .5, (v[1] / v[3]) * .5 + .5]
  }

  return (t, frame, fps) => {
    // 快门闪光：flashes 是大闪，softFlashes 是连拍时的小闪
    let flash = 0
    for (const T of film.flashes || []) { const u = t - T; if (u >= 0 && u < .5) flash = Math.max(flash, Math.exp(-u / .055)) }
    for (const T of film.softFlashes || []) { const u = t - T; if (u >= 0 && u < .12) flash = Math.max(flash, .35 * Math.exp(-u / .03)) }
    const fadeK = (film.noFadeIn ? 1 : ease(prog(t, 0, .5))) * (1 - ease(prog(t, film.fadeOut, film.fadeOut + .7)))

    // 递归屏幕：用基准机位由内向外渲两层，最外层交给当前帧
    const N = film.nest?.(t)
    let nestTex = null
    if (N) {
      const sub = Math.max(6, Math.round(SUB / 3))
      accumulate(t, fps, nestA, sub, { cam: N, rad: .02 })
      accumulate(t, fps, nestB, sub, { cam: N, rad: .02, nestTex: nestA.tex })
      nestTex = nestB.tex
    }
    // 局部清晰：清晰、失焦各累积一半子采样，用镜片的屏幕投影合成
    const G = film.glass?.(t)
    let src = acc
    if (G) {
      accumulate(t, fps, acc, Math.max(6, SUB >> 1), { nestTex })
      accumulate(t, fps, acc2, Math.max(20, SUB * 2), { nestTex, rad: G.rad, focus: G.focus })
      const { VP } = draw(0, t, { rad: 0 }), L = new Float32Array(8)
      G.lenses.forEach((p, i) => {
        const c = toUv(VP, p.c), a = toUv(VP, [p.c[0] + p.r, p.c[1], p.c[2]]), b = toUv(VP, [p.c[0], p.c[1], p.c[2] - p.r])
        L.set([c[0], c[1], Math.abs(a[0] - c[0]), Math.abs(b[1] - c[1])], i * 4)
      })
      bind(gl, acc3)
      comp.use({ a: acc.tex, b: acc2.tex, L, mag: G.mag ?? 1.05 })
      fsq(gl)
      src = acc3
    } else accumulate(t, fps, acc, SUB, { nestTex })

    const { adult } = film.mood(t)
    const X = film.post?.(t) || {}
    post(src, {
      bloom: X.bloom ?? .05, threshold: 1.1, exposure: (.92 + flash * 1.3) * fadeK * (X.expo ?? 1), grain: .018, vignette: X.vignette ?? .34, overlay: cap(t), frame,
      sat: X.sat ?? lerp(1.05, .72, adult), contrast: 1.1, gain: [lerp(1.02, .97, adult), 1, lerp(.97, 1.03, adult)],
    })
  }
}
