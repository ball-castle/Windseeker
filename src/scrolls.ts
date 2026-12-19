import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { fbm, rng, TAU } from './math'
import { motifs, type Motif } from './joinery'

// All murals, calligraphy and textile repeats are drawn once at start-up.
// The individual paintings are mounted on real scrolls, screens and beams.
type Brush = CanvasRenderingContext2D
const font = '"STKaiti", "KaiTi", "Kaiti SC", "SimSun", serif'
const gold = '#e6bc6a',
  ink = '#182a29',
  paper = '#ead6aa'
function disc(c: Brush, x: number, y: number, r: number, col: string) {
  c.fillStyle = col
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
function circle(c: Brush, x: number, y: number, r: number, col: string, n = 1.5) {
  c.strokeStyle = col
  c.lineWidth = n
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.stroke()
}
function writing(c: Brush, text: string, x: number, y: number, size: number, tint = ink) {
  c.textAlign = 'center'
  c.textBaseline = 'top'
  c.fillStyle = tint
  c.font = `${size}px ${font}`
  for (const glyph of text) {
    c.fillText(glyph, x, y, size * 0.96)
    y += size * 1.15
  }
  return y
}
function stamp(c: Brush, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.rotate(0.051)
  c.fillStyle = '#973a23'
  c.fillRect(-r, 0, 2 * r, 2 * r)
  c.strokeStyle = '#f6dfab'
  c.lineWidth = 1.4
  c.strokeRect(-r + 2, 2, 2 * r - 4, 2 * r - 4)
  writing(c, '風', 0, 2, r * 1.67, '#f4cf9c')
  c.restore()
}

function lotus(c: Brush, x: number, y: number, r: number, n: number, color: string) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < n; i++) {
    c.rotate(TAU / n)
    c.beginPath()
    c.moveTo(0, -r)
    c.bezierCurveTo(r * 0.3, -r * 0.58, r * 0.24, -r * 0.31, 0, -r * 0.15)
    c.bezierCurveTo(-r * 0.24, -r * 0.31, -r * 0.3, -r * 0.58, 0, -r)
    c.fillStyle = i % 2 ? color : '#c58843'
    c.fill()
    c.strokeStyle = gold
    c.lineWidth = Math.max(1.6, r * 0.026)
    c.stroke()
  }
  disc(c, 0, 0, r * 0.23, '#142e32')
  disc(c, 0, 0, r * 0.11, gold)
  c.restore()
}
function band(c: Brush, w: number, h: number, bright: boolean) {
  c.fillStyle = bright ? '#164d57' : '#65352c'
  c.fillRect(0, 0, w, h)
  c.lineWidth = 4
  c.strokeStyle = gold
  for (const y of [5, h - 11]) c.strokeRect(0, y, w, 5)
  for (let i = 0; i < 4; i++) {
    const x = ((i + 0.5) * w) / 4
    for (const side of [-1, 1]) {
      c.save()
      c.translate(x, h * 0.5)
      c.scale(side, 1)
      c.beginPath()
      c.moveTo(39, 30)
      c.bezierCurveTo(83, 45, 124, -31, 79, -28)
      c.bezierCurveTo(42, -25, 75, 2, 87, -7)
      c.moveTo(84, 4)
      c.bezierCurveTo(112, -26, 116, -21, 128, -10)
      c.moveTo(39, -32)
      c.bezierCurveTo(61, -9, 76, 39, 127, 28)
      c.strokeStyle = '#dfb276'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = bright ? '#63a885' : '#89a295'
      c.beginPath()
      c.moveTo(62, 6)
      c.quadraticCurveTo(41, 26, 46, 35)
      c.quadraticCurveTo(71, 24, 62, 6)
      c.fill()
      c.restore()
    }
    lotus(c, x, h * 0.5, h * 0.39, 8, bright ? '#91392e' : '#17616b')
  }
}
function landscape(c: Brush, w: number, h: number) {
  const rand = rng(5380)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#dbbe8a')
  sky.addColorStop(0.38, '#f9e8ba')
  sky.addColorStop(1, '#c9bea1')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  disc(c, 675, 152, 49, '#bf6047')
  const ink = ['#a69e81', '#989a7e', '#597674', '#365957', '#142f36']
  for (let k = 0; k < 5; k++) {
    const high = 90 + k * 105
    const fade = c.createLinearGradient(0, high, 0, high + 164)
    fade.addColorStop(0, ink[k])
    fade.addColorStop(1, k === 4 ? '#123336' : '#ecd8b1')
    c.fillStyle = fade
    for (let x = 0; x <= w; x += 2) {
      const dx = x / w,
        rough = fbm(x * 0.012 + 19, 1.74 + k * 41)
      const height = rough * 175 + rough * rough * 83 + 105 * fbm(x * 0.002, k * 8.8)
      const peak = Math.cos(dx * 8 + k * 0.69) * 0.48 + 0.5
      const y = high + 163 - height * (0.68 + 0.64 * peak) + rand(-3, 3)
      c.fillStyle = fade
      c.fillRect(x, y, 2, high + 185 - y)
      if (rand() > 0.49) {
        c.fillStyle = ink[k] + '49'
        c.fillRect(x, y, 1.36, rand(4, 52))
      }
      if (k > 1 && rand() > 0.926) {
        c.fillStyle = ink[k]
        const v = rand(6, 29)
        c.fillRect(x, y - v, 2, v + 3)
        for (let i = 0; i < 6; i++) c.fillRect(x - rand(1, 12), y - v + i * v * 0.15, rand(6, 23), 2.6)
      }
    }
    if (k === 2) {
      c.strokeStyle = '#3b4845'
      c.lineWidth = 2
      for (let i = 0; i < 9; i++) {
        const x = 453 + i * 16,
          y = 164 + rand(-17, 17) - Math.min(i, 7 - i) * 9
        c.beginPath()
        c.moveTo(x - 9, y - 6)
        c.quadraticCurveTo(x - 3, y - 9, x, y)
        c.quadraticCurveTo(x + 3, y - 8, x + 10, y - 7)
        c.stroke()
      }
    }
  }
  const y = writing(c, '雲壑聽松', 922, 55, 51)
  stamp(c, 914, y + 16, 21)
}
function chart(c: Brush, w: number, h: number) {
  const rand = rng(786)
  c.fillStyle = '#102f43'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2, h / 2)
  for (let i = 0; i < 28; i++) {
    c.rotate(TAU / 28)
    c.strokeStyle = '#d8ae5b83'
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(0, -55)
    c.lineTo(0, -269)
    c.stroke()
    c.fillStyle = '#f1dc91'
    c.textAlign = 'center'
    c.font = '18px ' + font
    c.fillText('角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'[i], 0, -273)
  }
  for (const r of [11, 55, 104, 158, 212, 266, 291]) circle(c, 0, 0, r, '#cbb677')
  for (let i = 0; i < 58; i++) {
    let x = rand(-430, 430),
      y = rand(-233, 233)
    for (let j = 0; j < rand(3, 7); j++) {
      const X = x + rand(-46, 46),
        Y = y + rand(-28, 28)
      c.strokeStyle = '#8ba997'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
      disc(c, x, y, rand(1.93, 4.87), rand() > 0.32 ? '#d5d6ac' : gold)
      x = X
      y = Y
    }
  }
  c.restore()
  writing(c, '周天星圖', 949, 50, 32, '#f3dba1')
  stamp(c, 949, 214, 15)
}
function bamboo(c: Brush) {
  const rand = rng(556)
  c.strokeStyle = '#31423a'
  c.lineWidth = 4
  for (let k = 0; k < 4; k++) {
    let x = rand(27, 285),
      y = 896
    const drift = rand(-16, 32)
    for (let i = 0; i < 8; i++) {
      const h = rand(77, 143)
      c.beginPath()
      c.moveTo(x, y - 3)
      c.lineTo(x + drift, y - h)
      c.strokeStyle = k % 2 ? '#67745bae' : '#273f39cf'
      c.lineWidth = (14 - i) * 1.23
      c.stroke()
      x += drift
      y -= h
      if (i % 2 === 0) continue
      for (let l = 0; l < 7; l++) {
        const a = rand(-1.3, 1.6),
          r = rand(37, 137)
        c.save()
        c.translate(x, y)
        c.rotate(a)
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(-17, -r * 0.54, 0, -r)
        c.quadraticCurveTo(13, -r * 0.58, 0, 0)
        c.fillStyle = rand() > 0.4 ? '#28453ecd' : '#23463c5a'
        c.fill()
        c.restore()
      }
    }
  }
  const end = writing(c, '風過有聲', 324, 45, 38)
  stamp(c, 324, end + 11, 16)
}
function branch(c: Brush, plum: boolean) {
  const rand = rng(plum ? 683 : 937)
  for (let j = 0; j < 6; j++) {
    let x = j * 31 + 16,
      y = 879 - j * 27
    const phi = rand(-0.31, 0.43)
    for (let i = 0; i < 13 - j; i++) {
      const dx = rand(-26, 27) + phi * 43,
        dy = rand(36, 76)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx, y - dy)
      c.strokeStyle = plum ? '#482c29' : '#496044'
      c.lineWidth = plum ? Math.max(1, 17 - 1.3 * i - j) : 4
      c.stroke()
      x += dx
      y -= dy
      if (i < 2) continue
      const length = rand(36, 122)
      const s = rand() > 0.5 ? 1 : -1
      c.save()
      c.translate(x, y)
      c.rotate(rand(-0.51, 0.43))
      c.strokeStyle = plum ? '#542f22' : '#385034'
      c.lineWidth = 2.6
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(s * 16, -11, length * s, -36)
      c.stroke()
      for (let n = 0; n < 4; n++) {
        const rx = (0.24 + 0.23 * n) * s * length,
          ry = -9 - n * 9
        if (plum) {
          const r = rand(3.4, 7.9)
          for (let k = 0; k < 5; k++)
            disc(
              c,
              rx + r * Math.cos((k * TAU) / 5),
              ry + r * Math.sin((k * TAU) / 5),
              r,
              k % 2 ? '#af4742' : '#ce7970'
            )
          disc(c, rx, ry, r * 0.54, '#f6dfab')
        } else {
          c.save()
          c.translate(rx, ry)
          c.rotate(n % 2 ? 0.7 : 2.69)
          c.beginPath()
          c.moveTo(0, 0)
          c.quadraticCurveTo(-22, -18, 0, -39)
          c.quadraticCurveTo(12, -21, 0, 0)
          c.fillStyle = n % 2 ? '#62814d' : '#365b47'
          c.fill()
          c.restore()
        }
      }
      c.restore()
    }
  }
  const end = writing(c, plum ? '霜雪自芬芳' : '山中百草生', 319, 61, 36)
  stamp(c, 318, end + 8, 16)
}
export function scrollAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const rand = rng(108)
  for (const id of Object.keys(motifs) as Motif[]) {
    const [x, y, w, h] = motifs[id]
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    switch (id) {
      case 'lotus':
      case 'cloud':
        band(c, w, h, id === 'lotus')
        break
      case 'landscape':
        landscape(c, w, h)
        break
      case 'stars':
        chart(c, w, h)
        break
      case 'bamboo':
        bamboo(c)
        break
      case 'plum':
      case 'herbs':
        branch(c, id === 'plum')
        break
      case 'poem': {
        writing(c, '雲從深壑起', 258, 93, 76)
        const y = writing(c, '月逐一溪明', 137, 278, 76)
        stamp(c, 115, y + 18, 28)
        break
      }
      case 'silk': {
        const names =
          '茯苓 白芷 玉竹 桂枝 紫苏 山楂 白术 白芍 葛根 桔梗 半夏 当归 陈皮 甘草 白果 梔子 竹茹 白荷 莲心 连翘 桂花 青皮 杜仲 黄芪 芦根 麦冬 莲子 细辛 芍药 艾叶 远志 木香 人参 泽兰 菖蒲 薄荷 砂仁 柴胡 白菊 茵陈 雪莲 丹参 金橘 天麻 款冬 杏仁 首乌 枸杞'.split(
            ' '
          )
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '43px ' + font
        for (let k = 0; k < names.length; k++) {
          const a = (k % 4) * 128,
            b = (Math.floor(k / 4) * h) / 12
          c.strokeStyle = '#945535'
          c.lineWidth = 2
          c.strokeRect(a + 5, b + 8, 118, 59)
          c.fillStyle = '#3b251a'
          c.fillText(names[k], a + 64, b + 38, 102)
        }
        break
      }
      case 'carpet':
      case 'fret':
      case 'seal': {
        c.fillStyle = id === 'carpet' ? '#862e27' : '#265155'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 3; i++) {
          c.lineWidth = i === 1 ? 4 : 2
          c.strokeStyle = gold
          const edge = 7 + i * 9
          c.strokeRect(edge, edge, w - edge * 2, h - edge * 2)
        }
        for (let i = 0; i < 20; i++)
          for (let j = 0; j < 18; j++) {
            const px = i * 57 + 28,
              py = j * 57 + 28
            c.lineWidth = 1.4
            c.strokeStyle = '#dab97391'
            c.beginPath()
            c.moveTo(px - 27, py)
            c.lineTo(px, py - 27)
            c.lineTo(px + 27, py)
            c.lineTo(px, py + 27)
            c.closePath()
            c.stroke()
          }
        for (let k = -1; k <= 1; k++) {
          const px = w * 0.5 + (id === 'carpet' ? 306 : 134) * k,
            py = h * 0.5
          lotus(
            c,
            px,
            py,
            k === 0 ? Math.min(w, h) * 0.371 : Math.min(w, h) * 0.16,
            12,
            id === 'carpet' ? '#1f5260' : '#974532'
          )
        }
      }
    }
    for (let j = 0; j < (w * h) / 106; j++) {
      c.fillStyle = j % 2 ? '#fff4dc17' : '#44210211'
      c.fillRect(rand(0, w), rand(0, h), rand(1.5, 6), 1)
    }
    c.restore()
  }
  const tex = new CanvasTexture(canvas)
  tex.name = '云纹与丹青'
  tex.anisotropy = 4
  tex.minFilter = LinearMipmapLinearFilter
  tex.colorSpace = SRGBColorSpace
  return tex
}
