// 《为什么时间越过越快》全片场景。新片子可以从这里抄结构和片段，不要改 engine/
import { ART, ICON } from './art.js'

export function setup(w) {
  const { tl, W, H, CW, CH, THICK, HW, HD, CARD_COLS, COL, lin, rnd, mat, vec, prog, lerp, ease, outCubic, outExpo, inCubic, ioCubic, inExpo, outBack, clamp01, SERIF, mkc, addLayer, photo, label, tile, big, FACE, FACE0, put, plate, dropY, clock, stamp } = w
  const BORDERS = ['#FFF6E5', '#FDF1DC', '#FFF3DE', '#FFF8EA', '#FEF0D9', '#FFF4E2']
  const A0 = tl.firsts.map((f, i) => photo(ART[f.id], f.label, BORDERS[i]))[0]   // 六张“第一次”照片的贴图编号从 A0 开始
  const dayCard = (stampRot, items = true) => {
    const [cv, c] = mkc()
    c.fillStyle = '#C9CDD0'; c.fillRect(0, 0, CW, CH)
    c.fillStyle = '#7C8589'; c.font = '700 54px "Noto Sans SC"'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#596268'; c.strokeStyle = '#596268'
    const L = ['alarm', 'train', 'laptop', 'bed'], N = ['起床', '通勤', '上班', '睡觉']
    L.forEach((id, i) => {
      const x = 176 + (i % 2) * 672, y = i < 2 ? 244 : 610
      const X = i < 2 ? (i ? 672 : 352) : (i === 2 ? 352 : 672)
      c.save(); c.translate(X, y - 26); c.scale(1.15, 1.15); ICON[id](c); c.restore()
      c.font = '700 50px "Noto Sans SC"'; c.fillText(N[i], X, y + 118)
    })
    if (stampRot !== undefined) {
      c.save(); c.translate(CW / 2 + 30 * Math.sin(stampRot * 40), CH / 2 + 10); c.rotate(stampRot)
      const col = '#C8281E'
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 20
      c.globalAlpha = .93
      c.beginPath(); c.roundRect(-380, -180, 760, 360, 34); c.stroke()
      c.font = '900 262px "Noto Serif SC"'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('同上', 0, 16)
      // 印泥斑驳
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 2600; i++) { c.globalAlpha = rnd(i, 1) * .7; c.beginPath(); c.arc(rnd(i, 2) * 820 - 410, rnd(i, 3) * 400 - 200, rnd(i, 4) * 3.2 + .4, 0, 6.3); c.fill() }
      c.restore()
      c.globalCompositeOperation = 'source-over'
      // destination-out 也打穿了底纸，重新铺回
      c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#C9CDD0'; c.fillRect(0, 0, CW, CH); c.globalCompositeOperation = 'source-over'
    }
    return cv
  }
  const LAY_DAY = addLayer(dayCard())
  const LAY_STAMP = addLayer(dayCard(-.09)); for (const r of [.05, -.03, .11]) addLayer(dayCard(r))
  const tag = (a, b, col) => {
    const [cv, c] = mkc()
    c.fillStyle = '#FBF2E1'; c.fillRect(0, 0, CW, CH)
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 210px "Noto Serif SC"'; c.fillText(a, CW / 2, 340)
    c.font = '500 104px "Noto Sans SC"'; c.fillStyle = '#6A5A4A'; c.fillText(b, CW / 2, 620)
    return cv
  }
  const LAY_TAG = addLayer(tag('7 岁', '这一年 · 365 天', '#C8281E')); addLayer(tag('37 岁', '这一年 · 365 天', '#3F4A52'))
  const TRIP0 = tl.trip.cards.map((f, i) => photo(ART[f.id], f.label, BORDERS[i]))[0]
  const TILE = {}
  for (const ch of '为什么时间越过回想假期悖') TILE[ch] = tile(ch)
  for (const ch of '快想论') TILE[ch + '红'] = tile(ch, true)
  TILE['快'] = TILE['快红']; TILE['论'] = TILE['论红']
  const LAB = {
    last: label([{ t: '去年', font: SERIF('900 170px'), y: -250, col: '#8B9298' }, ...[-40, 90, 220, 350].map(y => ({ t: '＿＿＿＿＿＿＿＿', font: '400 110px "Noto Sans SC"', y, col: '#B6BCC0' }))], { bg: '#D3D7DA' }),
    five: big('5 岁', '一年 = 人生的 1/5'), fifty: big('50 岁', '一年 = 人生的 1/50'),
    trip: big('3 天', '一趟旅行', '#C8281E'), month: big('30 天', '上个月', '#3F4A52'),
    now: big('当下', '正在经历时', '#3F4A52'), back: big('回望', '事后回想时', '#C8281E'),
    week: big('一周', '回望的跨度', '#3F4A52'), decade: big('十年', '回望的跨度', '#C8281E'),
    age: [20, 40, 60, 80].map(a => label([{ t: a + ' 岁', font: SERIF('900 330px'), y: 20 }])),
  }

  const SITE = 9.5, NADULT = 200, TH = .0185, NAT = 201.5 * .0185
  const NCHILD = 200
  const landAt = []
  const FL = tl.flurry, F0 = tl.firsts
  for (let i = 0; i < NCHILD; i++) {
    if (i < 6) landAt.push(F0[i].t)
    else {
      const u = (i - 6) / (NCHILD - 7)
      landAt.push(lerp(FL[0], tl.thud, Math.pow(u, .62)))
    }
  }
  landAt[NCHILD - 1] = tl.thud
  // 成年卡片：每章之前涌入一批
  const ST = tl.stamps
  const adultLand = []
  for (let i = 0; i < NADULT; i++) {
    const u = i / (NADULT - 1)
    if (i < ST.length) adultLand.push(ST[i].t)
    else adultLand.push(lerp(ST[5].t, tl.boom - .02, u))
  }
  adultLand.sort((a, b) => a - b)
  // 前几张固定落在各章的时间点上
  const O = tl.offset, X = { strip: -200, last: -160, clock: -120, bar: -80, vs: -40, clue: 40, two: 80, chart: 120, blank: 160, trip: 200, end: 240 }
  const P3 = (x, y, z) => [x, y, z]
  const CAM = [
    [0, P3(X.strip, 6.2, 9.4), P3(X.strip, 0, .3), 28], [5.249, P3(X.strip + 9, 6, 9), P3(X.strip + 9, 0, .3), 28],
    [5.25, P3(X.last, 12.4, 7.2), P3(X.last, 0, .5), 26], [9.749, P3(X.last, 11.2, 6.5), P3(X.last, 0, .5), 26],
    [9.75, P3(X.clock, 16.6, 7.2), P3(X.clock, 0, .5), 26], [14.25, P3(X.clock, 15.2, 6.6), P3(X.clock, 0, .5), 26],
    [14.26, P3(X.clock, 17.2, 7.2), P3(X.clock, 0, .1), 26], [17.0, P3(X.clock, 16.4, 6.9), P3(X.clock, 0, .1), 26],
    [17.5, P3(X.bar, 10.4, 16.2), P3(X.bar, .1, .1), 26], [31.7, P3(X.bar, 9.6, 15.2), P3(X.bar, .1, .1), 26],
    [32.05, P3(X.vs, 9.2, 16.8), P3(X.vs, .7, 1.1), 26], [39.7, P3(X.vs, 8.6, 15.8), P3(X.vs, .7, 1.1), 26],
    [40.1, P3(X.clue, 12.6, 6), P3(X.clue, 0, .5), 26], [43.7, P3(X.clue, 11.6, 5.6), P3(X.clue, 0, .5), 26],
    [44.1, P3(X.two, 15, 11.2), P3(X.two, 0, 1.1), 26], [49.7, P3(X.two, 14.2, 10.6), P3(X.two, 0, 1.1), 26],
    [50.1, P3(X.chart - 1.5, 8.8, 18), P3(X.chart, 1.2, .9), 26], [57.7, P3(X.chart + 1.5, 8.4, 17.2), P3(X.chart, 1.4, .9), 26],
    [58.1, P3(X.blank, 15.6, 7), P3(X.blank, 0, .5), 26], [61.95, P3(X.blank, 14.4, 6.5), P3(X.blank, 0, .5), 26],
    [62.25, P3(X.blank + 14, 11, 13), P3(X.blank + 14, .4, .6), 26], [66.6, P3(X.blank + 14, 10, 12), P3(X.blank + 14, .4, .6), 26],
    [67.0, P3(0, 9.6, 7), P3(0, .05, .1), 27], [O + 4.6, P3(0, 10.4, 6.9), P3(0, .15, .1), 27],
    [O + 6.75, P3(-5.4, 6.3, 12.2), P3(.15, 1.55, 0), 27], [O + 8.12, P3(-6.1, 6, 11.8), P3(.15, 1.6, 0), 27],
    [O + 8.5, P3(9.5, 12.2, 3.6), P3(9.5, 0, .2), 25], [O + 10.3, P3(9.5, 11.6, 3.9), P3(9.5, 0, .2), 25],
    [O + 12.2, P3(10.7, 9.2, 9.4), P3(9.5, 1, 0), 28], [O + 13.95, P3(14.9, 8.2, 17.6), P3(9.5, 2.9, 0), 30],
    [O + 14.42, P3(15.2, 7.6, 18), P3(9.5, 2.5, 0), 30], [O + 15.1, P3(9.5, 11.8, 4.5), P3(9.5, 0, .2), 25],
    [84.05, P3(9.5, 11, 4.8), P3(9.5, 0, .2), 25],
    [84.5, P3(X.trip, 9.6, 7), P3(X.trip, .05, .1), 27], [90.1, P3(X.trip, 10.3, 6.9), P3(X.trip, .1, .1), 27],
    [93.75, P3(X.trip - 5.2, 6.1, 11.6), P3(X.trip + .1, 1, 0), 27], [94.9, P3(X.trip - 5.6, 6, 11.6), P3(X.trip + .1, 1, 0), 27],
    [95.25, P3(X.trip - 3.4, 8.4, 15.4), P3(X.trip - 3.4, .6, 0), 27], [98.85, P3(X.trip - 3.2, 7.8, 14.4), P3(X.trip - 3.4, .6, 0), 27],
    [99.15, P3(X.trip + 20, 13.4, 6.2), P3(X.trip + 20, 0, .4), 26], [104.7, P3(X.trip + 20, 12.6, 5.8), P3(X.trip + 20, 0, .4), 26],
    [105.75, P3(4.75, 8.4, 22.5), P3(4.75, .9, .6), 27], [112.95, P3(4.75, 7.6, 20.6), P3(4.75, .9, .6), 27],
    [113.3, P3(X.end, 12.2, 6.2), P3(X.end, 0, .5), 26], [129, P3(X.end, 10.8, 5.5), P3(X.end, 0, .5), 26],
  ]

  function build(t) {
    // 童年的摞
    let top = 0
    const showCore = (t > tl.cut.core - .4 && t < tl.cut.trip + .3) || (t > tl.cut.compare + .1 && t < tl.cut.end + .1)
    if (showCore) for (let i = 0; i < NCHILD; i++) {
      const T = landAt[i]
      const lifeStart = i < 6 ? .34 : .2
      if (t < T - lifeStart) continue
      const y = i < 6 ? (i + .5) * THICK : 6 * THICK + (i - 5.5) * TH
      const ox = (rnd(i, 1) - .5) * (i < 6 ? .22 : .16), oz = (rnd(i, 2) - .5) * (i < 6 ? .2 : .14), ry = (rnd(i, 3) - .5) * (i < 6 ? .12 : .1)
      const col = CARD_COLS[Math.floor(rnd(i, 4) * CARD_COLS.length)]
      let layer = i < 6 ? A0 + i : (rnd(i, 5) < .55 ? A0 + Math.floor(rnd(i, 6) * 6) : -1)
      let p = [ox, y, oz], r = [0, ry, 0], dev = 1
      const u = (T - t) / lifeStart
      if (u > 0) { // 飞入：从镜头上方落下
        const k = u * u
        const a = rnd(i, 7) * 6.28
        p = [ox + Math.cos(a) * 2.3 * k, y + 9.5 * k, oz + 3.3 * k + Math.sin(a) * 1.4 * k]
        r = [(rnd(i, 8) - .5) * 1.6 * u, ry + (rnd(i, 9) - .5) * 1.4 * u, (rnd(i, 10) - .5) * 1.4 * u]
      } else if (i < 6) {
        const a = t - T
        // 落地后轻弹
        dev = ease(a / .2)
        p[1] += Math.max(0, Math.sin(a * 26) * .06 * Math.exp(-a * 15))
      }
      if (t >= tl.thud && i === NCHILD - 1) p[1] += .0
      put(mat.trs(p, r, [HW, (i < 6 ? THICK : TH) * .5, HD]), col, layer, 0, dev)
      if (u <= 0) top = Math.max(top, y)
    }
    // 成年的摞
    const gray = lin('#BFC3C5')
    const scaleY = t < tl.boom ? 1 : Math.max(pressY(t) / NAT, .02)
    let atop = 0
    if (showCore && t > tl.adultStart + .1) {
      // 第一张：星期一
      const a0 = ease(prog(t, tl.adultStart, tl.adultStart + .45))
      const P0 = [SITE + (1 - a0) * 9, TH, .0]
      if (t < tl.boom + .1) put(mat.trs(P0, [0, 0, 0], [HW, TH * .5, HD]), gray, LAY_DAY)
      for (let i = 0; i < NADULT; i++) {
        const T = adultLand[i]
        const dt = i < ST.length ? Math.min(.2, i < 3 ? .3 : .16) : .12
        if (t < T - dt) break
        if (t > tl.boom + .1) break
        const u = clamp01((T - t) / dt), y = ((i + 1.5) * TH) * scaleY
        const k = u * u
        const ox = (rnd(i, 21) - .5) * .05, oz = (rnd(i, 22) - .5) * .05
        const dir = i % 2 ? 1 : -1
        const lay = LAY_STAMP + (i % 4)
        const fromSide = i < 5
        put(mat.trs([SITE + ox + (fromSide ? dir * k * 9 : 0), y + (fromSide ? 0 : k * 10), oz + (fromSide ? k * 1.2 : k * 4)], [fromSide ? 0 : k * .5, (rnd(i, 23) - .5) * .03 + k * .4 * dir, 0], [HW, TH * .5 * Math.max(scaleY, .3), HD]), gray, lay)
        if (u <= 0) atop = Math.max(atop, y)
      }
      // 砸扁后的那一张
      if (t > tl.boom - .02) {
        put(mat.trs([SITE, TH * .6, 0], [0, -.02, 0], [HW, TH * .5, HD]), lin('#C9CDD0'), LAY_STAMP + 1)
      }
    }
    // 对比标签
    const ta = prog(t, tl.compare + .75, tl.compare + 1.02)
    if (ta > 0 && t < tl.cut.end + .1) {
      const y = .05 + (1 - ta * ta) * 6
      put(mat.trs([0, y, 3.72], [0, -.05, 0], [1.5, .03, 1.29]), lin('#FBF2E1'), LAY_TAG)
      const tb = prog(t, tl.compare + .9, tl.compare + 1.17)
      if (tb > 0) put(mat.trs([SITE, .05 + (1 - tb * tb) * 6, 3.72], [0, .04, 0], [1.5, .03, 1.29]), lin('#FBF2E1'), LAY_TAG + 1)
    }
    return { top, atop }
  }

  // 巨章底面高度：先自由落体砸到纸堆顶（boom 这一刻），再把整摞压穿
  function pressY(t) {
    const b = tl.boom
    if (t < b) return lerp(17, NAT, inCubic(prog(t, b - .17, b)))
    if (t < b + .17) return lerp(NAT, TH * 2.4, outExpo(prog(t, b, b + .09)))
    return TH * 2.4 + 17 * ease(prog(t, b + .2, b + 1.0)) ** 2
  }

  function stampPose(t, atop) {
    // 章的高度随每次落下的节拍变化
    let y = 6, tilt = 0, vis = t > ST[0].t - .35 && t < ST[ST.length - 1].t + .1
    let i = -1
    for (let k = 0; k < ST.length; k++) if (t >= ST[k].t - .6) i = k
    if (i < 0) return { y: 8, tilt: .1, vis }
    const next = i + 1 < ST.length ? ST[i + 1].t : tl.boom
    const T = ST[i].t, prev = i > 0 ? ST[i - 1].t : T - .75
    const gap = Math.max(next - T, .05)
    const lift = Math.min(2.8, .7 + gap * 3.4)
    const down = Math.min(.15, gap * .5)
    if (t < T) { const x = prog(t, T - down, T); y = lift * (1 - inCubic(x)) }
    else { const hold = Math.min(.07, gap * .25); const x = prog(t, T + hold, T + hold + Math.min(.3, gap * .6)); y = lift * outCubic(x) }
    tilt = y * .03 * (i % 2 ? 1 : -1)
    if (t > ST[ST.length - 1].t) y += (t - ST[ST.length - 1].t) * 90
    return { y, tilt, vis }
  }

  function addStampParts(list, t, top) {
    const S = stampPose(t, top)
    if (!S.vis) return
    stamp(list, SITE, top + TH * 1.6 + S.y, 0, [S.tilt, .06, S.tilt * .5])
  }

  function pressParts(list, t) {
    if (t < tl.boom - .18 || t > tl.boom + 1.05) return
    stamp(list, SITE, pressY(t), 0, [0, .06, 0], true)
  }

  function scraps(t) {
    // 砸下去时飞溅的纸屑；厚摞落地时也有
    const emit = (T0, n, cx, seed, spd, col) => {
      const u = t - T0
      if (u < 0 || u > 2.8) return
      for (let i = 0; i < n; i++) {
        const a = rnd(i, seed) * 6.2832, v = (.35 + rnd(i, seed + 1)) * spd
        const rr = v * (1 - Math.exp(-u * 3.2)) / 3.2 * 6
        const g = Math.max(0, 1.5 * (rnd(i, seed + 2) * .6 + .5) * (1 - Math.exp(-u * 2.2)) * 2 - u * u * 1.6) + .02
        const s = .05 + rnd(i, seed + 3) * .1
        put(mat.trs([cx + Math.cos(a) * (2.2 + rr), g + .02, Math.sin(a) * (2.0 + rr)], [u * (rnd(i, 7) * 13), u * 6 + i, u * (rnd(i, 8) * 11)], [s, .004, s * .7]), col(i), -1, 0)
      }
    }
    emit(tl.boom, 90, SITE, 31, 2.5, i => (i % 3 ? lin('#CBD0D2') : lin('#AEB4B8')))
    emit(tl.thud, 40, 0, 41, 1.0, i => CARD_COLS[i % CARD_COLS.length])
    // 被挤飞的整张纸
    const u = t - tl.boom
    if (u > 0 && u < 1.6) for (let i = 0; i < 34; i++) {
      const a = rnd(i, 51) * 6.2832, v = 7 + rnd(i, 52) * 11
      const r = 1.5 + v * (1 - Math.exp(-u * 3.4)) / 3.4 * 2.2
      put(mat.trs([SITE + Math.cos(a) * r, .06 + rnd(i, 53) * .5 * (1 - Math.exp(-u * 6)) + rnd(i, 57) * 2.2 * Math.sin(Math.min(u * 2.2, 3.14)), Math.sin(a) * r], [u * rnd(i, 54) * 9, a + u * rnd(i, 55) * 7, u * rnd(i, 56) * 9], [1.0, .006, .86]), lin('#C6CACC'), LAY_STAMP + i % 4)
    }
  }

  const tripT = []
  for (let i = 0; i < 90; i++) tripT.push(lerp(tl.trip.flurryFrom, tl.trip.flurryTo, (i / 89) ** .7))
  const tripFlurry = tripT.filter((_, i) => i % 5 === 0)
  const spin = t => 40 * prog(t, tl.cut.clock, tl.title.t[0]) ** 4 + t * .002

  function scenes(t, dyn) {
    const C = tl.cut
    // 开场：看不到尽头的暑假
    if (t < C.lastYear) for (let i = 0; i < 8; i++) {
      const x = X.strip - 7 + i * 4.75
      plate(x, 0, (rnd(i, 71) - .5) * .5, (rnd(i, 72) - .5) * .13, HW, HD, THICK, CARD_COLS[i % 12], A0 + i % 6)
    }
    // 去年：一页空白
    if (t >= C.lastYear && t < C.clock) plate(X.last, 0, 0, -.03, HW * 1.2, HD * 1.2, THICK, lin('#C9CDD0'), LAB.last)
    // 钟 + 片名
    if (t >= C.clock && t < C.bar + .4) {
      const a = spin(Math.min(t, tl.title.t[0]))
      clock(dyn, X.clock, .1, 3.6, a)
      ;[...tl.title.text].forEach((ch, i) => {
        const T = tl.title.t[i], y = dropY(t, T, 7, .16)
        if (y === null) return
        const s = i === 8 ? .8 : .68
        put(mat.trs([X.clock + (i - 4) * 1.5, y + .24, .1 + (rnd(i, 73) - .5) * .12], [0, (rnd(i, 74) - .5) * .08, 0], [s, .12, s]), i === 8 ? COL.red : COL.paper, TILE[ch])
      })
    }
    // 比例：人生长条
    if (t >= C.bar && t < C.versus + .2) {
      const B = tl.bar, N = 50, w = .205
      const gapFive = ease(prog(t, B.five, B.five + .25)) * (1 - ease(prog(t, B.fifty - .05, B.fifty + .2)))
      const gapAll = ease(prog(t, B.fifty, B.fifty + .35))
      const red5 = ease(prog(t, B.five + .02, B.five + .2)) * (1 - ease(prog(t, B.fifty, B.fifty + .22)))
      const red1 = ease(prog(t, B.fifty + .1, B.fifty + .3))
      const c = t - B.crack
      for (let i = 0; i < N; i++) {
        const y = dropY(t, B.in + i * .009, 5, .22)
        if (y === null) continue
        const g5 = Math.floor(i / 10), x0 = (i - 24.5) * w + (g5 - 2) * .24 * gapFive + (i - 24.5) * .026 * gapAll
        const r = Math.max(i < 10 ? red5 : 0, i === 0 ? red1 : 0)
        const base = g5 % 2 ? lin('#2E8571') : lin('#3E9D88')
        const col = base.map((v, k) => lerp(v, COL.red[k], r))
        let lift = r * (i === 0 && red1 > 0 ? .55 : .3), px = 0, pz = 0, ry = 0
        if (c > 0) {
          const k = outExpo(c / .3)
          px = (rnd(i, 75) - .5) * 1.4 * k + (i < 25 ? -.5 : .5) * k; pz = (rnd(i, 76) - .5) * 1.8 * k; ry = (rnd(i, 77) - .5) * 1.8 * k
          lift += Math.max(0, Math.sin(Math.min(c * 7, 3.14)) * (.3 + rnd(i, 78) * .7))
        }
        plate(X.bar + x0 + px, y + lift, pz, ry, w * .46, .85, .16 + r * .1, col, -1)
      }
      const tg = (T, end, lay) => { const y = dropY(t, T, 5, .2); if (y !== null && t < end) plate(X.bar, y, -2.9, -.02, 1.75, 1.5, .03, COL.paper, lay) }
      tg(B.five, B.fifty, LAB.five); tg(B.fifty, C.versus + .2, LAB.fifty)
    }
    // 三天 vs 三十天：回想时反转
    if (t >= C.versus && t < C.clue + .2) {
      const V = tl.versus, f = t - V.flip
      const k = f > 0 ? 1 - Math.exp(-f * 8) * Math.cos(f * 17) : 0
      const hL = lerp(.16, 3.1, k), hR = lerp(3.1, .16, k), N = 42
      const stack = (x, h, T, gray) => {
        const y0 = dropY(t, T, 7, .26); if (y0 === null) return
        for (let i = 0; i < N; i++) {
          const th = h / N
          const col = gray ? (i % 2 ? COL.gray : lin('#B7BCBF')) : CARD_COLS[Math.floor(rnd(i, 79) * 12)]
          plate(x + (rnd(i, 80) - .5) * .1, y0 + i * th, (rnd(i, 81) - .5) * .1, (rnd(i, 82) - .5) * .05, HW * .72, HD * .72, th * .94, col, i === N - 1 ? (gray ? LAY_DAY : TRIP0) : -1)
        }
      }
      stack(X.vs - 3.6, hL, V.left, false); stack(X.vs + 3.6, hR, V.right, true)
      const a = dropY(t, V.left + .1, 5, .2), b = dropY(t, V.right + .1, 5, .2)
      if (a !== null) plate(X.vs - 3.6, a, 2.9, -.03, 1.2, 1.03, .03, COL.paper, LAB.trip)
      if (b !== null) plate(X.vs + 3.6, b, 2.9, .03, 1.2, 1.03, .03, COL.paper, LAB.month)
    }
    // 回想
    if (t >= C.clue && t < C.twoTimes + .2) tl.clue.t.forEach((T, i) => {
      const y = dropY(t, T, 8, .18); if (y === null) return
      put(mat.trs([X.clue + (i - .5) * 4.3, y + .2, .1], [0, (i - .5) * .06, 0], [2.0, .2, 2.0]), i ? COL.red : COL.paper, i ? TILE['想红'] : TILE['回'])
    })
    // 两种时间
    if (t >= C.twoTimes && t < C.chart + .2) {
      const T2 = tl.twoTimes, x0 = X.two
      const a = dropY(t, T2.left, 7, .22)
      if (a !== null) { clock(dyn, x0 - 4, -.7, 2.5, t * .9, { y: a }); plate(x0 - 4, a, 3.1, -.02, 1.2, 1.03, .03, COL.paper, LAB.now) }
      const b = dropY(t, T2.right, 7, .22)
      if (b !== null) {
        const sp = outExpo(prog(t, T2.right + .05, T2.right + .6))
        for (let i = 0; i < 6; i++) { const u = i - 2.5; plate(x0 + 4 + u * .62 * sp, b + i * .05, -.7 + Math.abs(u) * .14 * sp, -u * .19 * sp, HW * .72, HD * .72, .05, CARD_COLS[i], A0 + i) }
        plate(x0 + 4, b, 3.1, .02, 1.2, 1.03, .03, COL.paper, LAB.back)
      }
    }
    // 数据柱（示意）
    if (t >= C.chart && t < C.blank + .2) {
      const H0 = 1.15, HR = [1.15, 1.7, 2.45, 3.4], Ch = tl.chart
      for (let i = 0; i < 4; i++) {
        const y = dropY(t, Ch.in[i], 6, .22); if (y === null) continue
        const r = t - Ch.rise - i * .1, k = r > 0 ? 1 - Math.exp(-r * 7) * Math.cos(r * 13) : 0
        const h = lerp(H0, HR[i], k), x = X.chart + (i - 1.5) * 2.75, M = 16
        for (let j = 0; j < M; j++) {
          const th = h / M, f = j / M
          const col = CARD_COLS[0].map((v, q) => lerp(v, COL.red[q], f * (.35 + i * .22) * (k > 0 ? 1 : .15)))
          plate(x + (rnd(j, 83 + i) - .5) * .04, y + j * th, (rnd(j, 84 + i) - .5) * .04, 0, 1.05, 1.05, th * .94, col, -1)
        }
        plate(x, 0, 2.2, 0, 1.05, .9, .03, COL.paper, LAB.age[i])
      }
    }
    // 钟面清空
    if (t >= C.blank && t < tl.blank.flipFrom + .2) {
      const D = tl.blank.drop, off = t - D
      clock(dyn, X.blank, .1, 3.3, 1.1 + t * .08, { hands: off < 0, face: off < .02 ? FACE : FACE0 })
      if (off >= 0) for (let i = 0; i < 3; i++) {
        const a = [.6, 2.4, 4.3][i], v = 6 + i * 1.5, r = v * (1 - Math.exp(-off * 2.6)) / 2.6
        const gy = Math.max(.03, .3 + 2.4 * off - 7 * off * off)
        put(mat.trs([X.blank + Math.cos(a) * r, gy, .1 + Math.sin(a) * r], [off * 3, a + off * (5 + i * 2), off * 4], [.05, .03, 1.0 - i * .22]), i === 2 ? COL.red : COL.dark, -1)
      }
    }
    // 翻记忆
    if (t >= tl.blank.flipFrom - .3 && t < C.core + .1) {
      const B = tl.blank, n = B.flips, x0 = X.blank + 14, ht = .03
      for (let i = 0; i < n; i++) {
        const T = lerp(B.flipFrom, B.flipTo, (i / (n - 1)) ** .72), d = lerp(.42, .16, i / n), u = prog(t, T, T + d)
        const th = ioCubic(u) * Math.PI
        const y = lerp((n - i) * ht, (i + 1) * ht, u)
        put(mat.trs([x0 + Math.cos(th) * HW, y + Math.sin(th) * HW + ht / 2, 0], [0, 0, th], [HW, ht * .45, HD]), CARD_COLS[i % 12], A0 + i % 6)
      }
    }
    // 旅行
    if (t >= C.trip && t < C.compare + .1) {
      const x0 = X.trip, Tc = tl.trip.cards
      Tc.forEach((f, i) => {
        const y = dropY(t, f.t, 7, .3); if (y === null) return
        const dev = t >= f.t ? ease((t - f.t) / .2) : 1
        plate(x0 + (rnd(i, 85) - .5) * .2, y + i * THICK, (rnd(i, 86) - .5) * .2, (rnd(i, 87) - .5) * .12, HW, HD, THICK, CARD_COLS[i + 3], TRIP0 + i, dev)
      })
      tripT.forEach((T, i) => {
        const y = dropY(t, T, 8, .2); if (y === null) return
        plate(x0 + (rnd(i, 88) - .5) * .16, y + 3 * THICK + i * .03, (rnd(i, 89) - .5) * .14, (rnd(i, 90) - .5) * .1, HW, HD, .028, CARD_COLS[Math.floor(rnd(i, 91) * 12)], rnd(i, 92) < .6 ? TRIP0 + i % 3 : -1)
      })
      if (t > tl.trip.spin - .4 && t < 99.3) {
        const a = 9 * Math.min(tl.trip.stop - tl.trip.spin, Math.max(t - tl.trip.spin, 0))
        clock(dyn, x0 - 6.8, 0, 2.3, a * 6 + 1)
      }
      tl.trip.term.forEach((T, i) => {
        const y = dropY(t, T, 7, .17); if (y === null) return
        put(mat.trs([x0 + 20 + (i - 1.5) * 2.75, y + .16, .1 + (rnd(i, 93) - .5) * .14], [0, (rnd(i, 94) - .5) * .09, 0], [1.26, .16, 1.26]), i === 3 ? COL.red : COL.paper, i === 3 ? TILE['论红'] : TILE['假期悖论'[i]])
      })
    }
    // 结尾：空白的一页 -> 一个新的第一次 -> 留白
    if (t >= C.end - .1) {
      const s = tl.end.shutter
      plate(X.end, 0, 0, -.02, HW * 1.15, HD * 1.15, THICK, COL.paper, A0 + 3, t < s ? 0 : ease((t - s) / .32))
      const y = dropY(t, tl.end.blankCard, 7, .28)
      if (y !== null) plate(X.end, y + THICK, 0, .025, HW * 1.15, HD * 1.15, THICK, lin('#FFF9EE'), -1)
    }
  }

  // 光线情绪：adult 0=金色暖阳 1=冷色平光；gobo 树影强度；shade 对比段的冷色阴影；sunAz 太阳方位
  function grade(t) {
    let adult = 0
    const c = tl.cut
    if (t >= c.lastYear && t < c.clock) adult = 1
    else if (t >= c.clock && t < c.bar + .2) adult = .3 * (1 - ease(prog(t, 14.25, 14.6)))
    else if (t >= tl.adultStart - .12 && t < c.trip) adult = ease(prog(t, tl.adultStart - .12, tl.adultStart + .22))
    else if (t >= c.trip && t < c.trip + .25) adult = 1 - ease(prog(t, c.trip, c.trip + .25))
    else if (t >= c.end) adult = .8 * (1 - ease(prog(t, tl.end.shutter - .02, tl.end.shutter + .45)))
    return { adult }
  }
  function mood(t) {
    const { adult } = grade(t)
    return {
      adult,
      gobo: t > tl.cut.bar && t < tl.cut.core ? .42 : .9,
      shade: ease(prog(t, tl.compare + .2, tl.compare + 1.6)) * .97 * (t < tl.cut.end - .05 ? 1 : 0),
      sunAz: 7 * 6.2832 * prog(t, tl.cut.clock, tl.title.t[0]) ** 4,
    }
  }

  function overlay(c, t) {
      let tag = null
      for (const s of tl.stamps) if (t >= s.t) tag = s.tag
      if (t < tl.stamps[0].t) tag = t > tl.adultStart + .3 ? '星期一' : null
      if (t >= tl.boom || t < tl.cut.core) tag = null
      const small = (s, a, x, y, col = '#3A2A1E') => { c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.font = '900 50px "Noto Serif SC"'; c.fillStyle = col; c.shadowColor = 'rgba(255,236,206,.8)'; c.shadowBlur = 16; c.fillText(s, x, y); c.restore() }
      const va = ease(prog(t, tl.versus.flip, tl.versus.flip + .2)) * (1 - ease(prog(t, 39.5, 39.8)))
      if (va > 0) small('回想起来', va, W / 2, 112)
      const ca = ease(prog(t, tl.chart.in[0], tl.chart.in[0] + .3)) * (1 - ease(prog(t, 57.5, 57.8)))
      if (ca > 0) { small(t < tl.chart.rise ? '回望一周：时间过得有多快' : '回望十年：时间过得有多快', ca, W / 2, 112); c.save(); c.globalAlpha = ca * .8; c.textAlign = 'right'; c.font = '500 28px "Noto Sans SC"'; c.fillStyle = '#3A2A1E'; c.fillText('示意图，非原始数据', W - 72, 106); c.restore() }
      const fn = ease(prog(t, 126.4, 126.9)) * (1 - ease(prog(t, 128.3, 128.8)))
      if (fn > 0) { c.save(); c.globalAlpha = fn; c.textAlign = 'center'; c.font = '500 34px "Noto Sans SC"'; c.fillStyle = '#D9D2C6'; c.fillText('以上是心理学目前的主要解释之一，时间感知的机制仍在研究中', W / 2, H / 2 + 12); c.restore() }
      if (tag) {
        c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
        c.font = '900 76px "Noto Serif SC"'; c.fillStyle = '#FFFFFF'
        c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 16; c.shadowOffsetY = 3
        c.fillText(tag, 88, 142)
        c.restore()
      }
  }

  return {
    camera: CAM, shadeX: [3, 5.4], fadeOut: tl.end.fade,
    shakes: [[tl.boom, .34, .16], [tl.thud, .09, .08], [tl.title.t[8], .12, .09], [tl.versus.flip, .1, .09], [tl.bar.crack, .1, .09]],
    kicks: [...ST.map(s => [s.t, .03]), ...[...tl.title.t, ...tl.clue.t, ...tl.trip.term].map(T => [T, .05])],
    flashes: [...tl.firsts.map(f => f.t), ...tl.trip.cards.map(f => f.t), tl.end.shutter],
    softFlashes: [...tl.flurry, ...tripFlurry],
    mood,
    scene(t, dyn) {
      const { atop } = build(t)
      scraps(t)
      addStampParts(dyn, t, atop)
      pressParts(dyn, t)
      scenes(t, dyn)
    },
    overlay,
  }
}
