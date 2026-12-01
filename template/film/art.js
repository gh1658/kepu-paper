// 本片插画。每幅是分层矢量（800x600）：[颜色, 绘制函数]，先画的在最底层，引擎会自动加剪纸阴影
import { shape, line, all, disc, curve } from '/engine/paint.js'

export const ART = {
  sun: [
    ['#FFE6AE', shape(all)],
    ['#FFBF5F', shape(disc(600, 170, 95))],
    ['#F7A072', shape(curve([[-20, 360], [180, 300], [420, 370], [640, 300], [820, 350]]))],
    ['#7CBF97', shape(curve([[-20, 430], [240, 380], [500, 430], [820, 390]]))],
    ['#2E8571', shape(curve([[-20, 500], [300, 470], [560, 500], [820, 480]]))],
    ['#22303C', line(9, c => { c.moveTo(400, 500); c.lineTo(400, 400); c.moveTo(370, 430); c.lineTo(430, 430) })],
  ],
}
