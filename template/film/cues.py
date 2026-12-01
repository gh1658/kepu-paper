# 全片音效编排。时间点只从 film.json 取，这样改时间轴时音效会跟着走
# python film/cues.py  ->  out/sfx.wav
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
from synth import *

# 环境声：用它的切换讲情绪，不用音乐
ci, br, of = cicadas(DUR), breeze(DUR), office(DUR)
ambient(ci, 0, TL['cut'] + .05, .9, .05, .05, True)
ambient(of, TL['cut'], TL['compare'], .05, .3, .03)
ambient(br, TL['compare'], TL['fade'] + .6, .5, .8, .006)

for i, t in enumerate(TL['title']['t']):
    put(t, stamp(1.5 - i * .05), pan=-.3 + i * .2, g=.5, send=.2)
put(2.45, whoosh(.5, 300, 3400, .95), g=.15, send=.35)
for i, f in enumerate(TL['cards']):
    put(f['t'] - .018, shutter(1 + i * .02), pan=-.2 + i * .2, g=.5, send=.28)
    put(f['t'], snap_pop(1 + i * .15), pan=-.2 + i * .2, g=.34, send=.4)
put(TL['cut'] - .2, whoosh(.5, 180, 2200, 1.0), g=.16, send=.45)
for i, t in enumerate(TL['stamps']):
    put(t, stamp(1 + i * .04), g=.7, send=.24)
put(TL['compare'] - .15, whoosh(.5, 300, 3400, .95), g=.15, send=.35)
put(TL['compare'] + .3, thud(), pan=-.35, g=.5, send=.35)
put(TL['compare'] + .5, paper_flick(1), pan=.4, g=.14, send=.5)
put(TL['fade'], tick(1.0), g=.16, send=1.0)

master()
