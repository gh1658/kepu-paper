# 全片时间轴。画面（film/scenes.js）和音效（film/cues.py）都只读生成的 film.json，保证卡点一致。
# python film/timeline.py  ->  film.json
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
film = {
    'duration': 15.0,
    'title': {'t': [.75 + i * .15 for i in range(4)], 'text': '示例片名'},
    'cards': [{'t': 3.0, 'id': 'sun', 'label': '第一张卡片'}, {'t': 3.75, 'id': 'sun', 'label': '第二张卡片'}, {'t': 4.5, 'id': 'sun', 'label': '第三张卡片'}],
    'cut': 6.0,
    'stamps': [7.5, 8.25, 9.0],
    'compare': 10.5,
    'fade': 13.8,
    'captions': [
        {'a': 3.1, 'b': 5.7, 'text': '{快门}一响，一张卡片落下'},
        {'a': 6.3, 'b': 10.1, 'text': '光线变冷，{盖章}卡点'},
        {'a': 10.9, 'b': 13.5, 'text': '换掉 film/ 里的内容，就是一部{新片}'},
    ],
}
json.dump(film, open(os.path.join(HERE, '..', 'film.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('film.json', film['duration'], 's')
