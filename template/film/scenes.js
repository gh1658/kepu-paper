// 本片的全部内容：贴图、机位、光线、场景。engine/ 不用改
// 规则：物体的位置都写成时间 t 的纯函数（不存状态），这样才能任意取帧、做真运动模糊
// 部件和配方见 Skill 的 references/scenes.md，完整例子见 examples/time-film/scenes.js
import { ART } from './art.js'

export function setup(w) {
  const { tl, H, W, THICK, HW, HD, CARD_COLS, COL, lin, prog, ease, photo, label, tile, big, put, plate, dropY, clock, stamp, mat } = w

  // ---------- 贴图：只能在这里注册 ----------
  const CARDS = tl.cards.map(f => photo(ART[f.id], f.label))
  const TILES = [...tl.title.text].map((ch, i, a) => tile(ch, i === a.length - 1))
  const DAY = label([{ t: '又是一天', font: '700 150px "Noto Sans SC"', col: '#596268' }], { bg: '#C9CDD0' })
  const LEFT = big('厚', '记忆很多'), RIGHT = big('薄', '记忆很少', '#3F4A52')

  // 每个场景放在桌面的不同位置，机位移动时就是一次甩镜
  const X = { title: 0, cards: 40, stamp: 80, compare: 120 }

  // [时刻, 机位, 看向, 视角]。相邻两帧时刻只差 0.001 就是硬切
  const camera = [
    [0, [X.title, 14, 6.4], [X.title, 0, .3], 26], [2.3, [X.title, 13, 6], [X.title, 0, .3], 26],
    [2.7, [X.cards, 9.6, 7], [X.cards, 0, .1], 27], [5.75, [X.cards, 10.3, 6.9], [X.cards, 0, .1], 27],
    [6.1, [X.stamp, 12.2, 4.4], [X.stamp, 0, .3], 25], [10.1, [X.stamp, 11.4, 4.2], [X.stamp, 0, .3], 25],
    [10.5, [X.compare, 9, 17], [X.compare, .6, .8], 27], [15, [X.compare, 8.4, 16], [X.compare, .6, .8], 27],
  ]

  // 光线情绪。adult：0 金色暖阳，1 冷色平光
  function mood(t) {
    return { adult: t >= tl.cut && t < tl.compare ? ease(prog(t, tl.cut, tl.cut + .3)) : 0, gobo: .9 }
  }

  function scene(t, dyn) {
    // 片名方块
    if (t < 3) tl.title.t.forEach((T, i) => {
      const y = dropY(t, T, 7, .17); if (y === null) return
      put(mat.trs([X.title + (i - 1.5) * 2.3, y + .16, .1], [0, 0, 0], [1.05, .16, 1.05]), COL.paper, TILES[i])
    })
    // 卡片落成一摞
    if (t > 2.4 && t < 6.3) tl.cards.forEach((f, i) => {
      const y = dropY(t, f.t, 7, .3); if (y === null) return
      plate(X.cards, y + i * THICK, 0, (i - 1) * .05, HW, HD, THICK, CARD_COLS[i], CARDS[i], t >= f.t ? ease((t - f.t) / .2) : 1)
    })
    // 盖章
    if (t >= tl.cut && t < tl.compare) {
      plate(X.stamp, 0, 0, 0, HW, HD, THICK, lin('#C9CDD0'), DAY)
      let lift = 3.2
      for (const T of tl.stamps) { const u = t - T; if (u > -.14 && u < .36) lift = Math.min(lift, u < 0 ? 3.2 * (-u / .14) ** 3 : 3.2 * ease((u - .05) / .3)) }
      stamp(dyn, X.stamp, THICK + lift, 0, [0, .06, 0])
    }
    // 对比
    if (t >= tl.compare - .1) {
      const n = 60, a = dropY(t, tl.compare + .3, 7, .24)
      if (a !== null) for (let i = 0; i < n; i++) plate(X.compare - 3.4, a + i * .05, 0, .02 * (i % 3), HW * .8, HD * .8, .045, CARD_COLS[i % 12], -1)
      const b = dropY(t, tl.compare + .5, 7, .24)
      if (b !== null) plate(X.compare + 3.4, b, 0, -.02, HW * .8, HD * .8, THICK, lin('#C9CDD0'), -1)
      if (a !== null) plate(X.compare - 3.4, 0, 3, 0, 1.2, 1.03, .03, COL.paper, LEFT)
      if (b !== null) plate(X.compare + 3.4, 0, 3, 0, 1.2, 1.03, .03, COL.paper, RIGHT)
    }
  }

  return {
    camera, mood, scene, fadeOut: tl.fade,
    shakes: [[tl.title.t[3], .12, .09]],
    kicks: [...tl.title.t.map(T => [T, .05]), ...tl.stamps.map(T => [T, .04])],
    flashes: tl.cards.map(f => f.t),
  }
}
