# 生成全片时间轴 film.json。画面（film/scenes.js）和音效（film/cues.py）都只读这一份，保证卡点一致。
# python film/timeline.py
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
s = json.load(open(os.path.join(HERE, 'core_timeline.json'), encoding='utf-8'))
OFF = 67.0

core = {
    'firsts': [{**f, 't': f['t'] + OFF} for f in s['firsts']],
    'flurry': [t + OFF for t in s['flurry']],
    'thud': s['thud'] + OFF,
    'adultStart': s['adultStart'] + OFF,
    'dayItems': [{**d, 't': d['t'] + OFF} for d in s['dayItems']],
    'stamps': [{**d, 't': d['t'] + OFF} for d in s['stamps']],
    'boom': s['boom'] + OFF,
}

# 钟声由慢到快
accel, t, dt = [], 9.75, .75
while t < 14.2:
    accel.append(round(t, 3))
    t += dt
    dt = max(.05, dt * .84)

film = {
    'duration': 129.0,
    'offset': OFF,
    **core,
    'compare': 105.0,
    'reveal': 109.0,
    'cut': {'lastYear': 5.25, 'clock': 9.75, 'bar': 17.25, 'versus': 32.0, 'clue': 40.0, 'twoTimes': 44.0, 'chart': 50.0,
            'blank': 58.0, 'core': 67.0, 'trip': 84.25, 'compare': 105.0, 'end': 113.25},
    'accel': accel,
    'title': {'t': [14.25 + i * .125 for i in range(8)] + [15.375], 'text': '为什么时间越过越快'},
    'bar': {'in': 17.75, 'five': 20.25, 'fifty': 24.25, 'crack': 30.75},
    'versus': {'left': 32.75, 'right': 33.5, 'flip': 36.0},
    'clue': {'t': [40.5, 40.875]},
    'twoTimes': {'left': 44.75, 'right': 46.25},
    'chart': {'in': [50.5, 50.75, 51.0, 51.25], 'rise': 54.0},
    'blank': {'drop': 58.75, 'flipFrom': 62.25, 'flipTo': 66.4, 'flips': 28},
    'trip': {'cards': [{'t': 85.5, 'id': 'street', 'label': '陌生的街道'}, {'t': 87.0, 'id': 'food', 'label': '新的味道'},
                       {'t': 88.5, 'id': 'lantern', 'label': '没见过的夜晚'}],
             'flurryFrom': 90.5, 'flurryTo': 93.75, 'spin': 95.25, 'stop': 98.25, 'term': [99.25, 99.625, 100.0, 100.375]},
    'end': {'shutter': 118.0, 'blankCard': 122.0, 'fade': 125.7},
    'captions': [
        {'a': .6, 'b': 4.95, 'text': '小时候的一个暑假，好像{永远过不完}'},
        {'a': 5.5, 'b': 9.55, 'text': '可是去年，你还记得{发生过什么}吗？'},
        {'a': 10.0, 'b': 14.0, 'text': '同样是一年，为什么越长大，{过得越快}？'},
        {'a': 17.6, 'b': 20.0, 'text': '流行的说法是{“比例”}'},
        {'a': 20.3, 'b': 24.0, 'text': '5 岁时，一年是人生的{五分之一}'},
        {'a': 24.3, 'b': 28.0, 'text': '50 岁时，只有{五十分之一}'},
        {'a': 28.25, 'b': 31.8, 'text': '听起来很有道理。可它{解释不了}一件事——'},
        {'a': 32.2, 'b': 39.7, 'text': '为什么一趟三天的旅行，回想起来比上个月的三十天{还长}？'},
        {'a': 40.3, 'b': 43.75, 'text': '线索就藏在{“回想”}这个词里'},
        {'a': 44.3, 'b': 49.75, 'text': '人对时间有两种感受：一种在{当下}，一种在事后{回望}'},
        {'a': 50.3, 'b': 53.75, 'text': '调查发现，回望一周、一个月，各年龄的感受{差别不大}'},
        {'a': 54.0, 'b': 57.75, 'text': '但回望十年，{年纪越大，越觉得快}'},
        {'a': 58.3, 'b': 61.9, 'text': '回望时，大脑{没有现成的读数}'},
        {'a': 62.2, 'b': 66.75, 'text': '它在翻记忆：里面有多少{变化}，就显得有多长'},
        {'a': s['captions'][0]['a'] + OFF, 'b': s['captions'][0]['b'] + OFF, 'text': s['captions'][0]['text']},
        {'a': s['captions'][1]['a'] + OFF, 'b': s['captions'][1]['b'] + OFF, 'text': s['captions'][1]['text']},
        {'a': s['captions'][2]['a'] + OFF, 'b': s['captions'][2]['b'] + OFF, 'text': s['captions'][2]['text']},
        {'a': s['captions'][3]['a'] + OFF, 'b': s['captions'][3]['b'] + OFF, 'text': s['captions'][3]['text']},
        {'a': s['captions'][4]['a'] + OFF, 'b': s['captions'][4]['b'] + OFF, 'text': s['captions'][4]['text']},
        {'a': 81.6, 'b': 84.0, 'text': s['captions'][5]['text']},
        {'a': 84.6, 'b': 89.9, 'text': '再看那趟旅行：陌生的街道，{新的味道}'},
        {'a': 90.2, 'b': 94.8, 'text': '三天里全是{第一次}，所以回想起来那么长'},
        {'a': 95.1, 'b': 98.9, 'text': '玩的时候飞快，事后却{很漫长}'},
        {'a': 99.2, 'b': 104.6, 'text': '心理学家叫它{“假期悖论”}'},
        {'a': 105.8, 'b': 108.8, 'text': '时间并没有变快'},
        {'a': 109.0, 'b': 112.8, 'text': '只是你的记忆，{变薄了}'},
        {'a': 113.6, 'b': 117.6, 'text': '想让一年变长，不需要{更多的时间}'},
        {'a': 118.1, 'b': 121.7, 'text': '只需要更多的{第一次}'},
        {'a': 122.2, 'b': 125.5, 'text': '今天，你的第一次是什么？'},
    ],
}
json.dump(film, open(os.path.join(HERE, '..', 'film.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('captions', len(film['captions']), 'accel', len(accel), accel[-1])

