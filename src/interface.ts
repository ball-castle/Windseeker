import { icon, seal, type Icon } from './icons'
import { sites, times, levels } from './journey'

export const bind = (key: string, label: string) => `<span class="bind"><kbd>${key}</kbd>${label}</span>`
const tool = (key: string, glyph: Icon, label: string, kbd = '') =>
  `<button type="button" class="tool" data-do="${key}" aria-label="${label}" title="${label}${kbd ? ' (' + kbd + ')' : ''}">${icon(glyph)}${kbd ? '<small>' + kbd + '</small>' : ''}</button>`
function closeButton() {
  return tool('close', 'close', '返回游戏', 'Esc')
}
const settingsRow = (label: string, content: string) =>
  `<div class="setting-row"><span>${label}</span>${content}</div>`
const choice = (group: string, value: string | number, label: string) =>
  `<button data-pick="${group}" data-value="${value}">${label}</button>`
export const groundHints = [
  bind('W A S D', '移动'),
  bind('Shift', '奔跑'),
  bind('空格', '跳跃'),
  bind('F', '御风'),
  bind(icon('mouse'), '拖动环视'),
].join('')
export const airHints = [
  bind('Shift', '疾飞'),
  bind('空格', '上升'),
  bind('Q', '下降'),
  bind('F', '落地'),
  bind('X', '慢飞'),
].join('')
const guide = [
  ['W A S D', '移动'],
  ['拖动鼠标', '环视'],
  ['滚轮', '拉近或拉远'],
  ['Shift', '奔跑或疾飞'],
  ['空格', '跳跃 / 空中上升'],
  ['F', '起飞 / 自动着陆'],
  ['Q', '下降'],
  ['X', '慢行或慢飞'],
  ['↑ ↓ ← →', '转动视角'],
  ['1 / 2', '仙山 / 幽谷'],
  ['M', '山河图'],
  ['P', '留影'],
  ['T', '切换时辰'],
  ['H', '隐去界面'],
  ['V', '静音'],
  ['G', '逐风试炼 / 退出'],
  ['L', '锁定或释放鼠标'],
  ['R', '回望阙台'],
]
export function markup() {
  return `<section id="play-ui">
    <header id="region">${seal}<div><div id="realm">云海仙山</div><div id="place">望阙台</div></div></header>
    <div id="bearing"><canvas id="compass" width="800" height="114"></canvas><div id="goal"></div></div>
    <nav class="toptools" aria-label="游戏菜单">
      ${tool('map', 'map', '山河图', 'M')}
      ${tool('photo', 'photo', '留影', 'P')}
      ${tool('menu', 'menu', '设置与操作', 'Esc')}
    </nav>
    <div id="waypoint">${icon('star')}<span></span></div>
    <div id="trial-run" hidden>
      <div>逐风试炼 <span id="gate-count"></span></div>
      <div id="trial-time"></div>
      <small id="trial-note"></small>
    </div>
    <div id="flight"><div class="wind-medallion">${icon('wind')}</div><div><div id="mode"></div><div id="altitude"></div></div></div>
    <div id="hints">${groundHints}</div>
    <div id="touch">
      <div id="stick"><i></i></div>
      <button data-key="KeyQ">${icon('down')}</button>
      <button data-key="ShiftLeft">疾</button>
      <button data-key="Space">跃</button>
      <button data-key="KeyF">飞</button>
    </div>
    <div id="toast" role="status"><div id="toast-top"></div><strong id="toast-name"></strong><div id="toast-foot"></div></div>
  </section>
  <section id="atlas" class="pane" hidden aria-label="山河图">
    <div class="atlas-frame"><canvas id="chart" aria-label="山河图，滚轮缩放，按住拖动"></canvas>
      <div class="north">北<i></i></div>
      <div class="scale-buttons">
        ${tool('nearer', 'plus', '放大') + tool('farther', 'minus', '缩小') + tool('center', 'target', '定位自己') + tool('fit', 'map', '全图')}
      </div>
      <div class="map-key"><span>◆ 已游历</span><span>◇ 待寻访</span><span>${icon('explore')} 当前方位</span></div>
    </div>
    <aside>
      <div class="maptitle"><div><div class="eyebrow">WINDSEEKER</div><h2>山河图</h2></div>${closeButton()}</div>
      <div class="progress-rule"><i id="visited-bar"></i></div>
      <div id="status-visits"></div>
      <div class="destination">
        <div class="eyebrow" id="atlas-region"></div>
        <div class="destination-name"><h3 id="atlas-site"></h3><span id="atlas-label"></span></div>
        <p id="atlas-description"></p>
        <select id="site-list" aria-label="选择地点">${sites.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select>
        <div class="pair"><button class="paper" data-do="guide">指引</button><button data-do="go" id="travel">前往</button></div>
      </div>
      <button class="trial-button" data-do="trial"><span>${icon('wind')}<b id="trial-title">逐风试炼</b><kbd>G</kbd></span>
        <small id="trial-best"></small>
      </button>
      <div class="map-foot">
        <p>${bind('1', '望阙台')} ${bind('2', '碧荷汀')}</p>
        <p id="storage">走近景点即可解锁传送</p>
      </div>
    </aside>
  </section>
  <section id="settings" class="pane" hidden aria-label="游戏设置">
    <div class="window">
      <div class="window-head">${seal}<div><div class="eyebrow">WINDSEEKER</div><h2>御风问仙</h2></div>${closeButton()}</div>
      <div class="window-content">
        ${settingsRow(
          '画质',
          `<div class="choices">${Object.entries(levels)
            .map(([k, n]) => choice('quality', k, n))
            .join('')}</div>`
        )}
        ${settingsRow('时辰', `<div class="choices">${times.map((n, i) => choice('sun', i, n)).join('')}</div>`)}
        ${settingsRow('音量', `<div class="line">${tool('mute', 'sound', '切换静音')}<input type="range" min="0" max="100" step="1" id="volume" aria-label="音量"/><span id="volume-label"></span><button id="music" data-do="music"></button></div>`)}
        ${settingsRow('视角', `<div class="line"><span>灵敏度</span><input type="range" min="30" max="200" step="5" id="sensitivity" aria-label="视角灵敏度"/><span id="sensitivity-label"></span><button data-do="reframe">重置镜头</button></div>`)}
        <div class="guide-title">操作</div>
        <div class="keynotes">${guide.map(([key, v]) => bind(key, v)).join('')}</div>
        <p class="guide-note">跳跃后再按一次空格即可御风。松开方向键悬停，着陆途中按 F 可恢复飞行。</p>
        <div class="guide-options">
          <button data-do="hints" id="hint-option"></button>
          <button data-do="fullscreen" id="fullscreen">${icon('full')}全屏</button>
          <button data-do="home" title="返回望阙台">${icon('back')}回到山门</button>
          <button class="paper" data-do="close">继续游历</button>
        </div>
      </div>
    </div>
  </section>
  <section id="photo" hidden aria-label="留影">
    <div class="photo-corners"></div>
    <div class="photo-heading">${icon('photo')} 留影</div>
    <div class="toptools">${closeButton()}</div>
    <div class="photo-tools">
      <span>拖动环视 · 滚轮缩放</span>
      <button data-do="sun">${icon('sun')}<b id="photo-time"></b></button>
      <button data-do="avatar">${icon('eye')}<b id="photo-avatar">隐去人物</b></button>
      <button data-do="out" aria-label="拉远">${icon('minus')}</button>
      <button data-do="in" aria-label="拉近">${icon('plus')}</button>
      <button class="paper" data-do="save">${icon('download')}保存图片</button>
    </div>
  </section>
  <div id="notice" role="status"></div>`
}
