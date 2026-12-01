# 全片音效编排。时间点只从 film.json 取，这样改时间轴时音效会跟着走
# python film/cues.py  ->  out/sfx.wav
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
from synth import *

C = TL['cut']
O = TL['offset']
adult, bm, thudT = TL['adultStart'], TL['boom'], TL['thud']
cmp_, rev = TL['compare'], TL['reveal']

# 环境层：蝉鸣=童年，嗡鸣=重复的日子。只在关键处切换
ci, br, of = cicadas(DUR), breeze(DUR), office(DUR)
ambient(ci, 0, C['lastYear'] + .05, .9, .05, .05, True)
ambient(br, 0, C['lastYear'] + .05, .9, .05, .009)
ambient(of, C['lastYear'], C['clock'] + .1, .05, .15, .018)
ambient(br, C['clock'], C['core'], .4, .3, .0055)
ambient(ci, C['core'], adult + .08, .35, .16, .05, True)
ambient(br, C['core'], adult + .08, .35, .2, .009)
e3 = fade(N, adult, bm - .02, .35, .02) * (1 + 1.1 * np.clip((np.arange(N) / SR - (O + 10)) / 4.2, 0, 1) ** 2)
ambient_shaped(of, e3, .03)
ambient(br, bm + 1.0, C['trip'], .8, .3, .004)
ambient(ci, C['trip'], C['compare'], .3, .5, .04, True)
ambient(br, C['trip'], C['compare'], .3, .5, .008)
ambient(br, C['compare'], TL['end']['fade'] + .6, .6, .9, .004)
ambient(ci, TL['end']['shutter'], TL['end']['fade'] + .3, 1.2, .8, .024, True)

# ---- 开场 ----
t, i = .375, 0
while t < C['lastYear'] - .2:
    put(t, tick(1.0 if i % 2 == 0 else .82), pan=-.22 if i % 2 == 0 else .22, g=.15, send=.25)
    t += .75; i += 1
for t in (6.0, 7.5, 9.0):
    put(t, lp(tick(.86), 3200), g=.1, send=.9)
# 加速的钟
for i, t in enumerate(TL['accel']):
    put(t, tick(1.0 + i * .012 if i % 2 == 0 else .82 + i * .012), pan=-.2 if i % 2 == 0 else .2, g=.16 + i * .006, send=.25)
rs = riser(14.25 - .03 - 11.2)
put(11.2, rs, g=.2, send=.2)
# 片名：一块块砸下
for i, t in enumerate(TL['title']['t']):
    last = i == len(TL['title']['t']) - 1
    put(t, stamp(1.5 - i * .03), pan=(i - 4) * .09, g=.5, send=.2)
    if last:
        put(t, boom()[:int(1.8 * SR)] * np.exp(-sec(1.8) / .5), g=.5, send=.3)
# 比例
B = TL['bar']
put(C['bar'] - .2, whoosh(.55, 300, 3400, .95), g=.15, send=.35)
for i in range(0, 50, 2):
    put(B['in'] + i * .009, paper_flick(.7), pan=(i - 25) / 30, g=.13)
put(B['in'] + .47, lp(thud(), 800), g=.13, send=.2)
put(B['five'], shutter(.8), g=.28, send=.3)
put(B['five'], snap_pop(1.0), g=.34, send=.35)
for i in range(10):
    put(B['fifty'] + i * .036, lp(tick(1.2), 5000), pan=-.6 + i * .13, g=.13)
put(B['fifty'] + .1, snap_pop(1.5), pan=-.7, g=.16, send=.4)
put(B['crack'], crack(), g=.56, send=.35)
for i in range(16):
    put(B['crack'] + .1 + rng.uniform(0, .55), paper_flick(.8), pan=rng.uniform(-.8, .8), g=.09, send=.3)
# 反例：反转
V = TL['versus']
put(C['versus'] - .2, whoosh(.5, 300, 3400, .95), g=.14, send=.35)
put(V['left'], lp(thud(), 1000), pan=-.4, g=.2, send=.25)
put(V['right'], thud(), pan=.4, g=.42, send=.25)
put(V['flip'] - .14, whoosh(.3, 500, 4200, .7), g=.15, send=.2)
put(V['flip'], thud(), pan=-.2, g=.55, send=.4)
put(V['flip'], chime()[:int(1.9 * SR)] * np.exp(-sec(1.9) / .5), g=.3, send=.6)
for dt in (.1, .17, .25):
    put(V['flip'] + dt, paper_flick(.9), pan=.4, g=.12)
# 回想
put(C['clue'] - .2, whoosh(.45, 300, 3200, .9), g=.14, send=.35)
for i, t in enumerate(TL['clue']['t']):
    put(t, stamp(1.15 + i * .1), pan=-.25 + i * .5, g=.56, send=.3)
# 两种时间
T2 = TL['twoTimes']
put(C['twoTimes'] - .2, whoosh(.45, 300, 3200, .9), g=.14, send=.35)
put(T2['left'], lp(thud(), 1400), pan=-.4, g=.26, send=.25)
t = T2['left'] + .5
while t < C['chart'] - .3:
    put(t, tick(1.0), pan=-.4, g=.1, send=.3)
    t += 1.0
put(T2['right'], lp(thud(), 1400), pan=.4, g=.26, send=.25)
for i in range(6):
    put(T2['right'] + .06 + i * .05, paper_flick(.9), pan=.2 + i * .1, g=.14, send=.3)
# 数据柱
Ch = TL['chart']
put(C['chart'] - .2, whoosh(.45, 300, 3200, .9), g=.14, send=.35)
for i, t in enumerate(Ch['in']):
    put(t, lp(thud(), 1100), pan=-.45 + i * .3, g=.24, send=.25)
for i in range(4):
    put(Ch['rise'] + i * .1, snap_pop(1 + i * .28), pan=-.45 + i * .3, g=.34, send=.45)
# 钟面清空
Bl = TL['blank']
put(C['blank'] - .2, whoosh(.45, 300, 3200, .9), g=.14, send=.35)
put(C['blank'] + .05, tick(1.0), g=.13, send=.4)
put(Bl['drop'], crack()[:int(.3 * SR)], g=.2, send=.35)
for dt, k, g, p in [(.03, 1.0, .22, -.2), (.2, 1.14, .13, .3), (.31, .9, .09, -.5), (.46, 1.22, .08, .6), (.6, 1.05, .05, .1)]:
    put(Bl['drop'] + dt, tink(k), pan=p, g=g, send=.7)
# 翻记忆
put(Bl['flipFrom'] - .2, whoosh(.4, 300, 3000, .9), g=.12, send=.3)
n = Bl['flips']
for i in range(n):
    T = Bl['flipFrom'] + (Bl['flipTo'] - Bl['flipFrom']) * (i / (n - 1)) ** .72
    put(T + .1, whoosh(.17, 900, 5200, 1.0), pan=rng.uniform(-.3, .3), g=.1, send=.1)
    put(T + .16, paper_flick(.9), pan=-.25, g=.15)
put(C['core'] - .22, whoosh(.5, 280, 3200, .95), g=.15, send=.35)

# ---- 核心段（与样片一致） ----
t, i = O + .375, 0
while t < O + 6.7:
    put(t, tick(1.0 if i % 2 == 0 else .82), pan=-.22 if i % 2 == 0 else .22, g=.17, send=.25)
    t += .75; i += 1
for i, f in enumerate(TL['firsts']):
    put(f['t'] - .018, shutter(1 + i * .015), pan=(-.3 + i * .12), g=.5, send=.28)
    put(f['t'], snap_pop(1 + i * .13), pan=(-.3 + i * .12), g=.34, send=.4)
fl = TL['flurry']
for i, t in enumerate(fl):
    g = .34 * (1 - i / len(fl) * .35)
    put(t, shutter(1.03 + i * .012), pan=rng.uniform(-.7, .7), g=g, send=.3)
    put(t, paper_flick(.7), pan=rng.uniform(-.8, .8), g=.25)
put(fl[6] - .2, whoosh(thudT - fl[6] + .25, 400, 5000, .7), g=.11, send=.3)
put(thudT, thud(), g=.62, send=.35)
put(thudT + .16, paper_flick(1), pan=-.2, g=.2, send=.2)
put(thudT + .23, paper_flick(.8), pan=.3, g=.14, send=.2)
put(adult - .24, whoosh(.5, 180, 2200, 1.0), g=.17, send=.45)
for it in TL['dayItems']:
    put(it['t'], lp(tick(.72, .3), 2200), g=.48, send=.08)
S = TL['stamps']
for i, q in enumerate(S):
    k = 1 + max(0, i - 3) * .045
    g = .72 * (1 - i / len(S) * .42)
    put(q['t'], stamp(k), pan=(.12 if i % 2 else -.12) * min(1, i / 4), g=g, send=.1 if i > 5 else .24)
    if i < 6:
        put(q['t'] + .13, bp(noise(.04), 700, 2600) * np.exp(-sec(.04) / .007), g=.09)
rs = riser(bm - .03 - (O + 12.0))
rs[-int(.035 * SR):] *= np.linspace(1, 0, int(.035 * SR))
put(O + 12.0, rs, g=.27, send=.2)
put(bm, boom(), g=.92, send=.3)
for dt, g, p in [(.42, .13, -.3), (.53, .1, .2), (.66, .08, -.1), (.84, .05, .4)]:
    put(bm + dt, paper_flick(.8), pan=p, g=g, send=.5)
t = bm + 1.5
while t < C['trip'] - .3:
    put(t, tick(1), g=.11, send=.8)
    t += 1.5

# ---- 旅行 ----
Tr = TL['trip']
put(C['trip'] - .2, whoosh(.5, 300, 3400, .95), g=.15, send=.35)
for i, f in enumerate(Tr['cards']):
    put(f['t'] - .018, shutter(1 + i * .02), pan=-.2 + i * .2, g=.46, send=.28)
    put(f['t'], snap_pop(1.05 + i * .17), pan=-.2 + i * .2, g=.32, send=.4)
ft = Tr['flurryFrom']
for i in range(90):
    T = Tr['flurryFrom'] + (Tr['flurryTo'] - Tr['flurryFrom']) * (i / 89) ** .7
    if i % 5 == 0:
        put(T, shutter(1.03 + i * .002), pan=rng.uniform(-.7, .7), g=.28 - i * .0012, send=.3)
    put(T, paper_flick(.6), pan=rng.uniform(-.8, .8), g=.1)
put(Tr['flurryTo'], thud(), g=.5, send=.35)
put(Tr['spin'] - .2, whoosh(.4, 300, 3000, .9), g=.12, send=.3)
t = Tr['spin']
while t < Tr['stop']:
    put(t, tick(1.1), pan=-.4, g=.09, send=.15)
    t += .094
put(Tr['stop'], stamp(1.6), pan=-.4, g=.26, send=.5)
put(C['trip'] + 14.6, whoosh(.45, 300, 3200, .9), g=.13, send=.35)
for i, t in enumerate(Tr['term']):
    put(t, stamp(1.2 + i * .07), pan=-.3 + i * .2, g=.52, send=.25)

# ---- 对比 ----
put(cmp_ - .1, whoosh(.86, 260, 3600, .95), g=.16, send=.4)
put(cmp_ + .78, paper_flick(1), pan=-.4, g=.15, send=.5)
put(cmp_ + .93, paper_flick(1), pan=.4, g=.13, send=.5)
put(105.8, tick(1.0), g=.17, send=.9)
put(107.3, tick(.82), g=.13, send=.9)
put(rev, chime(), g=.42, send=.9)
put(111.5, tick(1.0), g=.13, send=1.0)

# ---- 结尾 ----
E = TL['end']
put(C['end'] - .1, whoosh(.42, 240, 2400, .9), g=.1, send=.5)
for t in (114.0, 115.5, 117.0):
    put(t, lp(tick(.86), 3600), g=.1, send=1.0)
put(E['shutter'] - .018, shutter(1.0), g=.56, send=.5)
put(E['shutter'], snap_pop(1.25), g=.4, send=.6)
put(E['blankCard'], lp(thud(), 1100), g=.2, send=.5)
put(E['blankCard'] + .18, paper_flick(.8), g=.1, send=.6)
put(E['fade'], tick(1.0), g=.18, send=1.0)

master()
