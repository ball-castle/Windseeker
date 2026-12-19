import { copyFile, mkdir, writeFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

// Raw frames from tools/look.mjs. The gallery uses local relative paths,
// so the project remains playable without a web server or network access.
const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'release')
const sections = [
  [
    '云海仙山',
    '从望阙台出发，沿悬桥穿过太清仙门。试着在桥心起飞，越过屋脊向北望。',
    [
      ['home', '望阙台 · 过桥入山'],
      ['air', '御风 · 云上楼台'],
      ['gate', '太清仙门 · 檐下'],
      ['temple', '上清宝殿 · 夜登白石阶', 'bluehour'],
      ['armillary', '殿中 · 星仪'],
    ],
  ],
  [
    '灯下登楼',
    '在山门左侧进入晨钟楼。沿着灯火绕过铜钟，走完一圈便可踏进上层回廊。',
    [
      ['staircase', '晨钟楼 · 盘云梯', 'bronze'],
      ['spiral', '中庭 · 悬停俯瞰', 'bronze'],
      ['study', '藏云殿 · 云壑听松'],
      ['herbs', '百草斋 · 药柜'],
      ['musicroom', '听弦堂 · 琴案'],
    ],
  ],
  [
    '灵溪幽谷',
    '沿山路穿过竹林，走到碧荷汀。也可以按 2 直达湖边，再循水声去找飞雪瀑。',
    [
      ['valley', '碧荷汀 · 对岸飞瀑'],
      ['bamboo', '竹林 · 山径'],
      ['dock', '栈桥 · 乌篷船'],
      ['stonearch', '卧虹桥 · 夜灯', 'bluehour'],
      ['teahouse', '听泉亭 · 远眺'],
    ],
  ],
]
await mkdir(join(out, 'shots'), { recursive: true })
let id = 0,
  panels = ''
for (const [chapter, text, photos] of sections) {
  panels += `<section><h2>${chapter}</h2><p>${text}</p><div class="grid">`
  for (const [key, caption, folder = 'exhibition'] of photos) {
    const file = key + '.jpg'
    const source = join(root, 'artifacts', folder, file)
    if ((await stat(source)).size < 15000) throw new Error('Missing frame ' + file)
    await copyFile(source, join(out, 'shots', file))
    const num = String(++id).padStart(2, '0')
    panels += `<a class="frame" href="shots/${file}"><img src="shots/${file}" alt="${caption}" width="1680" height="945" ${id === 1 ? '' : 'loading="lazy"'}><span><b>${num}</b>${caption}</span></a>`
  }
  panels += '</div></section>'
}
const page = `<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>山河留影 · 御风问仙</title>
<style>
:root{color-scheme:dark;--gold:#e5c493;--jade:#a8c8bf}
*{box-sizing:border-box}
body{margin:0;background:linear-gradient(158deg,#152b2e,transparent 620px),#0e181a;color:#f2ebd9;font-family:"Songti SC",SimSun,serif}
main{width:min(90%,1280px);margin:auto;padding:clamp(28px,5vw,76px) 0}
header,footer,nav,figcaption{display:flex;justify-content:space-between;align-items:center;gap:1rem}
header,footer{padding:0 0 1.8rem;border-bottom:1px solid #ccae763d}
h1,h2{margin:0;letter-spacing:.16em;font-weight:500}
h1{font-size:clamp(32px,4vw,58px)}
small,b{font:500 12px system-ui,sans-serif;color:var(--gold);letter-spacing:.24em}
small{display:block;margin-top:.6rem}
h2{font-size:clamp(24px,2.4vw,35px);color:var(--gold)}
h2::before{content:"◇";font-size:18px;vertical-align:.18em;margin-right:.6em}
a,button{font:inherit;color:inherit;text-decoration:none;background:none;cursor:pointer}
a:hover,button:hover{color:#fff1bc}
.play,button{padding:.72em 1.15em;border:1px solid #d8b77c88;color:var(--gold);white-space:nowrap}
.play:hover,button:hover{background:#cb9e5218;border-color:var(--gold)}
section{margin:clamp(32px,4vw,60px) 0 0}
p,footer{font:15px/1.9 system-ui,sans-serif;color:var(--jade)}
p{margin:.8rem 0 1.3rem}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px clamp(14px,2.1vw,32px)}
.frame:first-child{grid-column:1/-1}
.frame{display:block;cursor:zoom-in}
.frame span{display:block;font-size:18px;letter-spacing:.08em;padding:.75em 0}
.frame b{padding-right:.75rem}
.frame img{display:block;width:100%;height:auto;outline:1px solid #dab47742;outline-offset:-1px}
.frame:hover img{outline-color:var(--gold)}
footer{border-top:1px solid #ccae763d;border-bottom:0;margin:3rem 0 0;padding:1.4rem 0;flex-wrap:wrap}
dialog{background:transparent;border:0;padding:0;max-width:97vw;max-height:98vh;max-height:98dvh;color:inherit}
dialog::backdrop{background:#050a0bee}
body:has(dialog[open]){overflow:hidden}
dialog img{display:block;max-width:96vw;max-height:82vh;max-height:82dvh;object-fit:contain;margin:auto}
figcaption{margin:12px 0;font-size:16px}
nav{gap:.5rem}button{padding:.58em 1em}
@media(max-width:680px){.grid{grid-template-columns:1fr}small{letter-spacing:.12em;font-size:10px}.play{font-size:14px;padding:.7em}.frame span{font-size:16px}figcaption{font-size:14px}button{padding:.6em .75em}nav{gap:.25em}}
</style></head><body><main>
<header><div><h1>御风问仙</h1><small>WINDSEEKER　/　山河留影</small></div><a class="play" href="./WINDSEEKER.html">进入游戏　↗</a></header>
${panels}
<footer><span>第一卷　·　${id} 张游戏实机截图　/　点击放大，左右键翻页</span><a href="./试玩说明.txt">查看操作说明　↗</a></footer>
</main>
<dialog aria-label="实机画面"><img alt=""><figcaption><span aria-live="polite"></span><nav><button aria-label="上一张">←</button><button aria-label="下一张">→</button><button>关闭</button></nav></figcaption></dialog>
<script>
const photos=Array.from(document.querySelectorAll('.frame')), modal=document.querySelector('dialog'), photo=modal.querySelector('img'), caption=modal.querySelector('span')
let current=0
function openAt(n){
  current=(n+photos.length)%photos.length
  const el=photos[current]
  photo.src=el.href
  photo.alt=el.querySelector('img').alt
  caption.textContent=photo.alt
  if(!modal.open)modal.showModal()
}
photos.forEach((a,i)=>a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();openAt(i)})
const [prev,next,closeBtn]=modal.querySelectorAll('button')
prev.onclick=()=>openAt(current-1)
next.onclick=photo.onclick=()=>openAt(current+1)
closeBtn.onclick=()=>modal.close()
modal.onkeydown=e=>{if(e.key==='ArrowLeft')prev.click();if(e.key==='ArrowRight')next.click()}
modal.onclick=e=>{if(e.target===modal)modal.close()}
</script></body></html>`
await writeFile(join(out, '实机画面.html'), page)
console.log(id, 'game frames in', out)
