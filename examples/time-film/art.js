// 本片插画。ART: 分层彩色插画（800x600）；ICON: 单色日常图标（-100..100）
import { shape, line, all, disc, curve, scallop } from '/engine/paint.js'

export const ART = {
  bike: [
    ['#FFE6AE', shape(all)],
    ['#FFBF5F', shape(disc(600, 170, 95))],
    ['#F7A072', shape(curve([[-20, 360], [180, 300], [420, 370], [640, 300], [820, 350]]))],
    ['#7CBF97', shape(curve([[-20, 430], [240, 380], [500, 430], [820, 390]]))],
    ['#2E8571', shape(curve([[-20, 500], [300, 470], [560, 500], [820, 480]]))],
    ['#22303C', line(13, c => {
      const wheel = (x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832) }
      wheel(285, 415, 74); wheel(525, 415, 74)
      c.moveTo(285, 415); c.lineTo(370, 300); c.lineTo(495, 300); c.lineTo(525, 415)
      c.moveTo(285, 415); c.lineTo(395, 415); c.lineTo(370, 300)
      c.moveTo(395, 415); c.lineTo(495, 300)
      c.moveTo(482, 262); c.lineTo(495, 300)
      c.moveTo(455, 262); c.lineTo(515, 256)
      c.moveTo(343, 286); c.lineTo(400, 286)
    })],
    ['#E4572E', shape(disc(395, 415, 19))],
  ],
  sea: [
    ['#BFE6E6', shape(all)],
    ['#FFD27A', shape(disc(400, 300, 120))],
    ['#FFF4D6', shape(c => { c.ellipse(170, 130, 95, 30, 0, 0, 6.3); c.ellipse(240, 105, 70, 28, 0, 0, 6.3); c.ellipse(650, 170, 80, 24, 0, 0, 6.3) })],
    ['#5FB7C9', shape(scallop(315, 150, 26))],
    ['#2F8FB0', shape(scallop(380, 180, 36, 60))],
    ['#FFFFFF', shape(c => { c.moveTo(585, 318); c.lineTo(585, 196); c.lineTo(668, 318); c.closePath(); c.moveTo(574, 300); c.lineTo(574, 222); c.lineTo(522, 300); c.closePath() })],
    ['#D1495B', shape(c => { c.moveTo(512, 326); c.lineTo(680, 326); c.quadraticCurveTo(650, 370, 548, 370); c.closePath() })],
    ['#1F6A92', shape(scallop(455, 210, 46, 20))],
    ['#144A70', shape(scallop(535, 240, 54, 110))],
  ],
  snow: [
    ['#2B3A67', shape(all)],
    ['#3D5A98', shape(curve([[-20, 330], [180, 240], [420, 340], [640, 230], [820, 320]]))],
    ['#E8EEF7', shape(curve([[-20, 430], [260, 370], [520, 440], [820, 390]]))],
    ['#C2573A', shape(c => { c.rect(470, 300, 180, 120) })],
    ['#FFFFFF', shape(c => { c.moveTo(440, 310); c.lineTo(560, 215); c.lineTo(680, 310); c.closePath() })],
    ['#FFD27A', shape(c => { c.rect(508, 335, 44, 44); c.rect(580, 335, 44, 44) })],
    ['#FFFFFF', shape(curve([[-20, 480], [300, 450], [620, 490], [820, 460]]))],
    ['#F5F7FB', shape(c => { disc(220, 440, 62)(c); disc(220, 362, 44)(c) })],
    ['#E4572E', shape(c => { c.moveTo(232, 356); c.lineTo(286, 368); c.lineTo(232, 374); c.closePath() })],
    ['#22303C', shape(c => { disc(206, 348, 6)(c); disc(232, 346, 6)(c); disc(220, 424, 6)(c); disc(220, 452, 6)(c) })],
    ['#FFFFFF', shape(c => {
      let s = 9
      for (let i = 0; i < 46; i++) { s = (s * 7919 + 13) % 10007; const x = s % 800; s = (s * 7919 + 13) % 10007; const y = s % 400; disc(x, y, 3 + s % 5)(c) }
    })],
  ],
  kite: [
    ['#A9DCF2', shape(all)],
    ['#FFFFFF', shape(c => { c.ellipse(170, 170, 110, 34, 0, 0, 6.3); c.ellipse(240, 142, 80, 34, 0, 0, 6.3); c.ellipse(660, 110, 96, 28, 0, 0, 6.3); c.ellipse(610, 92, 66, 28, 0, 0, 6.3) })],
    ['#9ED58F', shape(curve([[-20, 480], [240, 430], [520, 490], [820, 440]]))],
    ['#4FA36A', shape(curve([[-20, 540], [300, 510], [560, 550], [820, 520]]))],
    ['#22303C', line(4, c => { c.moveTo(430, 300); c.bezierCurveTo(380, 390, 340, 400, 270, 500) })],
    ['#E4572E', shape(c => { c.moveTo(480, 90); c.lineTo(580, 200); c.lineTo(430, 300); c.lineTo(370, 170); c.closePath() })],
    ['#F4B942', shape(c => { c.moveTo(480, 90); c.lineTo(580, 200); c.lineTo(475, 195); c.closePath(); c.moveTo(430, 300); c.lineTo(370, 170); c.lineTo(475, 195); c.closePath() })],
    ['#22303C', line(5, c => { c.moveTo(480, 90); c.lineTo(430, 300); c.moveTo(370, 170); c.lineTo(580, 200) })],
    ['#E4572E', shape(c => { for (const [x, y] of [[396, 346], [352, 380]]) { c.moveTo(x - 22, y - 14); c.lineTo(x, y); c.lineTo(x - 22, y + 14); c.closePath(); c.moveTo(x + 22, y - 14); c.lineTo(x, y); c.lineTo(x + 22, y + 14); c.closePath() } })],
    ['#22303C', shape(c => { disc(262, 462, 17)(c); c.rect(250, 478, 24, 44) })],
  ],
  bag: [
    ['#FFD9B3', shape(all)],
    ['#F7B267', shape(curve([[-20, 150], [200, 190], [560, 110], [820, 170]]))],
    ['#FFF0DC', shape(curve([[-20, 480], [300, 450], [620, 490], [820, 460]]))],
    ['#22303C', line(16, c => { c.moveTo(340, 190); c.bezierCurveTo(340, 110, 460, 110, 460, 190) })],
    ['#E4572E', shape(c => c.roundRect(245, 170, 310, 330, 74))],
    ['#C63E1E', shape(c => c.roundRect(245, 170, 310, 96, [74, 74, 8, 8]))],
    ['#F4B942', shape(c => c.roundRect(285, 325, 230, 140, 28))],
    ['#22303C', line(9, c => { c.moveTo(285, 385); c.lineTo(515, 385) })],
    ['#FFFFFF', shape(c => c.roundRect(382, 374, 36, 28, 7))],
    ['#2E8571', shape(c => c.roundRect(205, 300, 44, 150, 18))],
    ['#2E8571', shape(c => c.roundRect(551, 300, 44, 150, 18))],
  ],
  street: [
    ['#FBD1A2', shape(all)],
    ['#F7A072', shape(disc(240, 130, 74))],
    ['#D1495B', shape(c => { c.rect(-20, 170, 240, 330) })],
    ['#3D7EA6', shape(c => { c.rect(570, 130, 260, 370) })],
    ['#F4B942', shape(c => { c.rect(40, 220, 58, 74); c.rect(130, 220, 58, 74); c.rect(40, 330, 58, 74); c.rect(130, 330, 58, 74); c.rect(620, 190, 54, 70); c.rect(710, 190, 54, 70); c.rect(620, 300, 54, 70); c.rect(710, 300, 54, 70) })],
    ['#FFF4D6', shape(c => { c.moveTo(220, 500); c.lineTo(350, 300); c.lineTo(450, 300); c.lineTo(570, 500); c.closePath() })],
    ['#2E8571', shape(c => { c.moveTo(218, 262); c.lineTo(310, 300); c.lineTo(218, 318); c.closePath(); c.moveTo(572, 240); c.lineTo(486, 296); c.lineTo(572, 306); c.closePath() })],
    ['#22303C', line(9, c => { c.moveTo(400, 300); c.lineTo(400, 180); c.moveTo(355, 200); c.lineTo(445, 200) })],
    ['#E4572E', shape(disc(400, 165, 30))],
    ['#6F4E37', shape(curve([[-20, 500], [260, 490], [540, 505], [820, 492]]))],
  ],
  food: [
    ['#F4B942', shape(all)],
    ['#E4572E', shape(c => { for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) if ((i + k) % 2 === 0) c.rect(i * 92 - 10, k * 92 - 10, 92, 92) })],
    ['#FFF4D6', shape(c => c.ellipse(400, 330, 300, 214, 0, 0, 6.3))],
    ['#3D7EA6', shape(c => { c.moveTo(150, 280); c.lineTo(650, 280); c.quadraticCurveTo(640, 490, 400, 490); c.quadraticCurveTo(160, 490, 150, 280) })],
    ['#FFE3A3', shape(c => c.ellipse(400, 280, 250, 66, 0, 0, 6.3))],
    ['#D1495B', shape(c => { c.ellipse(320, 276, 44, 22, 0, 0, 6.3); c.ellipse(470, 288, 52, 22, 0, 0, 6.3) })],
    ['#2E8571', shape(c => { disc(390, 258, 15)(c); disc(420, 288, 13)(c); disc(370, 294, 12)(c) })],
    ['#22303C', line(13, c => { c.moveTo(585, 300); c.lineTo(720, 96); c.moveTo(620, 310); c.lineTo(765, 118) })],
    ['#FFFFFF', line(9, c => { c.moveTo(300, 200); c.bezierCurveTo(270, 170, 330, 140, 300, 100); c.moveTo(400, 190); c.bezierCurveTo(370, 150, 430, 120, 400, 70); c.moveTo(500, 200); c.bezierCurveTo(470, 170, 530, 140, 500, 100) })],
  ],
  lantern: [
    ['#1F2A52', shape(all)],
    ['#3F3D6B', shape(curve([[-20, 330], [220, 280], [520, 340], [820, 300]]))],
    ['#22232E', shape(curve([[-20, 480], [260, 460], [540, 490], [820, 470]]))],
    ['#FFD27A', line(4, c => { c.moveTo(-20, 70); c.quadraticCurveTo(400, 190, 820, 70) })],
    ['#E4572E', shape(c => { c.ellipse(190, 210, 68, 56, 0, 0, 6.3); c.ellipse(400, 262, 82, 68, 0, 0, 6.3); c.ellipse(610, 210, 68, 56, 0, 0, 6.3) })],
    ['#F4B942', shape(c => { c.rect(168, 150, 44, 14); c.rect(372, 188, 56, 14); c.rect(588, 150, 44, 14); c.rect(168, 258, 44, 12); c.rect(372, 322, 56, 12); c.rect(588, 258, 44, 12) })],
    ['#FFD27A', line(5, c => { c.moveTo(190, 270); c.lineTo(190, 312); c.moveTo(400, 334); c.lineTo(400, 390); c.moveTo(610, 270); c.lineTo(610, 312) })],
    ['#FFF4D6', shape(c => { disc(90, 92, 4)(c); disc(320, 62, 3)(c); disc(520, 88, 4)(c); disc(720, 52, 3)(c); disc(260, 120, 3)(c) })],
  ],
  cat: [
    ['#3F3D6B', shape(all)],
    ['#FFD27A', shape(disc(575, 170, 84))],
    ['#5C5A90', shape(c => { c.rect(90, 70, 12, 400); c.rect(698, 70, 12, 400); c.rect(90, 64, 620, 12) })],
    ['#6F4E37', shape(c => c.rect(-20, 470, 840, 170))],
    ['#8A6547', shape(c => c.rect(-20, 470, 840, 26))],
    ['#22232E', shape(c => {
      c.moveTo(290, 470); c.bezierCurveTo(250, 330, 305, 250, 372, 240)
      c.lineTo(362, 176); c.lineTo(420, 212); c.lineTo(476, 176); c.lineTo(470, 244)
      c.bezierCurveTo(510, 290, 520, 400, 510, 470); c.closePath()
    })],
    ['#22232E', line(26, c => { c.moveTo(495, 455); c.bezierCurveTo(590, 460, 630, 410, 585, 365) })],
    ['#FFD27A', shape(c => { c.ellipse(392, 262, 12, 16, 0, 0, 6.3); c.ellipse(450, 262, 12, 16, 0, 0, 6.3) })],
    ['#FFB3A7', shape(c => { c.moveTo(412, 288); c.lineTo(430, 288); c.lineTo(421, 299); c.closePath() })],
  ],
}

// 日常图标：单色，刻意乏味。坐标 -100..100
export const ICON = {
  alarm: c => {
    c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.arc(0, 8, 66, 0, 6.2832); c.stroke()
    c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -32); c.moveTo(0, 8); c.lineTo(28, 24); c.stroke()
    c.beginPath(); c.arc(-62, -58, 24, 3.4, 6.1); c.closePath(); c.fill(); c.beginPath(); c.arc(62, -58, 24, 3.3, 6.0); c.closePath(); c.fill()
    c.beginPath(); c.moveTo(-44, 66); c.lineTo(-60, 88); c.moveTo(44, 66); c.lineTo(60, 88); c.stroke()
  },
  train: c => {
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.roundRect(-66, -78, 132, 132, 24); c.stroke()
    c.beginPath(); c.rect(-44, -52, 88, 44); c.fill()
    c.beginPath(); c.arc(-34, 26, 10, 0, 6.3); c.fill(); c.beginPath(); c.arc(34, 26, 10, 0, 6.3); c.fill()
    c.beginPath(); c.moveTo(-40, 62); c.lineTo(-64, 92); c.moveTo(40, 62); c.lineTo(64, 92); c.stroke()
  },
  laptop: c => {
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.roundRect(-70, -66, 140, 100, 12); c.stroke()
    c.beginPath(); c.moveTo(-96, 62); c.lineTo(96, 62); c.lineWidth = 17; c.stroke()
  },
  bed: c => {
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(-92, -54); c.lineTo(-92, 74); c.moveTo(92, 74); c.lineTo(92, 16); c.lineTo(-92, 16); c.stroke()
    c.beginPath(); c.roundRect(-74, -22, 56, 32, 13); c.fill()
    c.beginPath(); c.moveTo(-8, 10); c.lineTo(-8, -28); c.quadraticCurveTo(84, -28, 84, 10); c.closePath(); c.fill()
  },
}
