# 音效轨：全部程序合成，时间点读 timeline.json，卡点精确到采样。
# 音效合成库：全部程序生成，不用素材。film/cues.py 负责编排，这里不用改
import json, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, '..', 'film.json'), encoding='utf-8'))
DUR = TL['duration'] + .5
N = int(DUR * SR)
rng = np.random.default_rng(1104)

dry = np.zeros((N, 2))      # 干声总线
wet = np.zeros((N, 2))      # 送混响


def sec(s): return np.arange(int(s * SR)) / SR
def noise(s): return rng.standard_normal(int(s * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(t, a, d): return (1 - np.exp(-t / max(a, 1e-5))) * np.exp(-t / d)


def put(t, x, pan=0.0, g=1.0, send=0.0):
    i = int(round(t * SR))
    if i >= N: return
    x = np.asarray(x)[:N - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    for bus, k in ((dry, g), (wet, g * send)):
        bus[i:i + len(x), 0] += x * l * k
        bus[i:i + len(x), 1] += x * r * k


def modes(freqs, decays, gains, s):
    t = sec(s)
    return sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d, g in zip(freqs, decays, gains))


# ---------------- 单个音效 ----------------
def tick(tone=1.0, bright=1.0):
    """机械钟的 tick：极短的击打声 + 金属腔体共鸣"""
    t = sec(.09)
    click = bp(noise(.09), 1800 * tone, 7500) * np.exp(-t / .0016)
    body = modes([2350 * tone, 3720 * tone, 5230 * tone, 1180 * tone], [.009, .007, .004, .016], [.7, .5, .3 * bright, .5], .09)
    return click * .8 + body * .55


def shutter(k=1.0):
    """单反快门：反光板抬起 + 帘幕 + 反光板回落，“咔-嚓”"""
    s = .19
    t = sec(s)
    a = bp(noise(s), 900, 9000) * np.exp(-t / .004) + modes([1900 * k, 3400 * k, 760 * k], [.008, .006, .014], [.6, .4, .5], s)
    t2 = sec(s)
    b = bp(noise(s), 1500, 11000) * np.exp(-t2 / .007) * .95 + modes([2600 * k, 4300 * k, 980 * k], [.012, .007, .02], [.5, .35, .6], s)
    out = np.zeros(int(.3 * SR))
    out[:len(a)] += a
    out[int(.052 * SR):int(.052 * SR) + len(b)] += b
    return out


def snap_pop(pitch):
    """每个“第一次”亮起时的空气感：低频轻推 + 上扬的亮点"""
    s = .55
    t = sec(s)
    f = 160 * pitch * (1 + 1.1 * np.exp(-t / .05))
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .002, .09) * .55
    air = bp(noise(s), 600 * pitch, 3200 * pitch) * env(t, .006, .08) * .1
    sparkle = sum(np.sin(2 * np.pi * pitch * ff * t + p) * np.exp(-t / d) * g
                  for ff, d, g, p in [(1730, .18, .05, 0), (2610, .13, .04, 1), (3970, .09, .03, 2)])
    return thump + air + sparkle


def paper_flick(g=1.0):
    s = .09
    t = sec(s)
    return bp(noise(s), 1400, 8000) * env(t, .002, .016) * g


def thud():
    """厚厚一摞纸落地：低频闷响 + 纸张拍打"""
    s = 1.0
    t = sec(s)
    f = 44 + 62 * np.exp(-t / .035)
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .0015, .2)
    slap = lp(noise(s), 1500) * env(t, .001, .03) * .8
    flut = bp(noise(s), 500, 4000) * env(t, .02, .12) * .22 * (1 + .6 * np.sin(2 * np.pi * 33 * t))
    return low + slap + flut


def whoosh(s, lo=250, hi=3200, curve=1.6):
    t = np.linspace(0, 1, int(s * SR))
    x = noise(s)
    # 频率随时间扫动：分帧切换带通，交叉叠加
    out = np.zeros_like(x)
    for fa, fb, w in [(lo, lo * 3, (1 - t) ** 2), (lo * 2, hi * .6, 4 * t * (1 - t)), (hi * .5, hi, t ** 2)]:
        out += bp(x, fa, fb) * w
    amp = np.sin(np.pi * t ** curve) ** 1.5
    return out * amp


def stamp(k=1.0):
    """盖章：胶皮砸在纸上，闷而短促。k 越大音高越高、越轻"""
    s = .5
    t = sec(s)
    f = (52 * k) + (118 * k) * np.exp(-t / (.022 / k))
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .0008, .10 / k)
    clack = bp(noise(s), 320 * k, 1900 * k) * env(t, .0006, .022)
    wood = modes([680 * k, 1130 * k, 2080 * k], [.018, .012, .006], [.5, .35, .2], s)
    return low * 1.15 + clack * 1.1 + wood * .55


def boom():
    s = 4.2
    t = sec(s)
    f = 26 + 74 * np.exp(-t / .1)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .002, .95)
    body = lp(noise(s), 420) * env(t, .002, .32) * 1.2
    crack = bp(noise(s), 700, 6500) * env(t, .0008, .05) * .75
    tail = lp(noise(s), 180) * env(t, .1, 1.2) * .3
    return sub * 1.2 + body + crack + tail


def riser(s):
    t = np.linspace(0, 1, int(s * SR))
    x = noise(s)
    a = bp(x, 900, 2400) * (1 - t) ** 2 + bp(x, 2000, 6000) * 4 * t * (1 - t) + bp(x, 5000, 13000) * t ** 2
    tone = sum(np.sin(2 * np.pi * np.cumsum(ff * (1 + 3.2 * t ** 2.4)) / SR) * g for ff, g in [(82, .45), (123.5, .25), (247, .1)])
    return (a * .55 + tone * .55) * t ** 2.2


def chime():
    """“变薄了”的落点：不成调的金属余韵，只是一声，不是旋律"""
    s = 3.2
    t = sec(s)
    ratios = [(212, 2.3, .35), (397, 1.6, .22), (611, 1.3, .15), (1034, .9, .09), (1587, .6, .06), (2519, .4, .04)]
    x = sum(g * np.sin(2 * np.pi * f * t + i) * (1 - np.exp(-t / .004)) * np.exp(-t / d) for i, (f, d, g) in enumerate(ratios))
    f2 = 58 + 18 * np.exp(-t / .2)
    sub = np.sin(2 * np.pi * np.cumsum(f2) / SR) * env(t, .05, .8) * .6
    return x + sub


# ---------------- 环境声 ----------------
def cicadas(s):
    """夏日蝉鸣：多只蝉的窄带噪声 + 高速振幅调制 + 缓慢涨落"""
    t = np.arange(int(s * SR)) / SR
    out = np.zeros((len(t), 2))
    for i, (fc, rate, pan, g) in enumerate([(4300, 47, -.7, 1), (5200, 61, .6, .85), (6100, 53, -.2, .7), (3700, 39, .85, .6), (7000, 71, .1, .35)]):
        x = bp(noise(s), fc * .9, fc * 1.12, 3)
        am = (.5 + .5 * np.sin(2 * np.pi * rate * t + i)) ** 2.5
        sw = .55 + .45 * np.sin(2 * np.pi * (.17 + .04 * i) * t + i * 2.1)
        y = x * am * sw * g
        out[:, 0] += y * np.cos((pan + 1) * np.pi / 4)
        out[:, 1] += y * np.sin((pan + 1) * np.pi / 4)
    return out


def breeze(s):
    t = np.arange(int(s * SR)) / SR
    x = lp(noise(s), 900) + lp(noise(s), 300) * 2
    lfo = .6 + .4 * np.sin(2 * np.pi * .23 * t + 1) * np.sin(2 * np.pi * .071 * t)
    return x * lfo


def office(s):
    """空调气流 + 日光灯 100Hz 交流哼鸣：压抑的单调感"""
    t = np.arange(int(s * SR)) / SR
    hum = sum(np.sin(2 * np.pi * f * t) * g for f, g in [(100, 1), (200, .5), (300, .28), (400, .12), (1200, .03)])
    air = bp(noise(s), 180, 1200)
    return hum * .35 + air * .3


def fade(n, a, b, fa, fb):
    """0..n 的包络：a~a+fa 淡入，b-fb~b 淡出（采样点）"""
    e = np.ones(n)
    a, b, fa, fb = [int(v * SR) for v in (a, b, fa, fb)]
    e[:a] = 0
    e[a:a + fa] = np.sin(np.linspace(0, np.pi / 2, fa)) ** 2
    e[b - fb:b] = np.cos(np.linspace(0, np.pi / 2, fb)) ** 2
    e[b:] = 0
    return e


def crack():
    s = .7
    t = sec(s)
    a = bp(noise(s), 900, 7000) * np.exp(-t / .012)
    b = sum(bp(noise(s), 1200, 6000) * np.exp(-np.maximum(t - d, 0) / .006) * (t > d) * g for d, g in [(.03, .6), (.07, .45), (.13, .25)])
    f = 40 + 70 * np.exp(-t / .04)
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .001, .14)
    return a + b + low * .9


def tink(k=1.0):
    return modes([3120 * k, 4870 * k, 6930 * k, 1980 * k], [.09, .06, .04, .12], [.5, .35, .2, .3], .4)


def ambient(fn, a, b, fa, fb, g, stereo=False, shift=700):
    e = fade(N, a, min(b, DUR - .02), fa, fb)
    if stereo:
        dry[:, 0] += fn[:, 0] * e * g
        dry[:, 1] += fn[:, 1] * e * g
    else:
        dry[:, 0] += fn * e * g
        dry[:, 1] += np.roll(fn, shift) * e * g



def ambient_shaped(fn, shape, g, shift=311):
    """包络自定义的环境声：shape 是长度为 N 的数组"""
    dry[:, 0] += fn * shape * g
    dry[:, 1] += np.roll(fn, shift) * shape * g


def master(path=None):
    """混响、柔性限制，写出 out/sfx.wav。峰值留足余量，AAC 编码后也不会削波"""
    ir_len = int(2.6 * SR)
    irt = np.arange(ir_len) / SR
    ir = np.stack([lp(hp(rng.standard_normal(ir_len), 170), 5200) * np.exp(-irt / .52) for _ in range(2)], 1)
    ir[:int(.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(0)).max()
    rev_bus = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], 1)
    mix = dry + rev_bus * .55
    mix = np.stack([hp(mix[:, c], 22) for c in range(2)], 1)
    mix = mix / np.abs(mix).max() * 3.4        # 推高整体响度，峰值由 tanh 柔和限制
    mix = np.tanh(mix)
    mix *= .71 / np.abs(mix).max()
    fo = int(.5 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
    path = path or os.path.join(HERE, '..', 'out', 'sfx.wav')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    wavfile.write(path, SR, (mix * 32767).astype(np.int16))
    rms = 20 * np.log10(np.sqrt((mix ** 2).mean()) + 1e-9)
    print(f'ok {DUR:.2f}s  rms {rms:.1f} dBFS  peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS  -> {os.path.normpath(path)}')
