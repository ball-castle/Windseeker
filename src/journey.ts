import { HOME, VALLEY, type Anchor } from './land'
import { clamp } from './math'
import type { Quality } from './renderer'

export const realms = ['云海仙山', '灵溪幽谷'] as const
export type Realm = 0 | 1
export type Site = Anchor & {
  id: string
  name: string
  region: Realm
  note: string
  range: number
}
function point(id: string, name: string, region: Realm, a: Anchor, note: string, range = 15): Site {
  return { ...a, id, name, region, note, range }
}
export const sites = [
  point('home', '望阙台', 0, HOME, '背倚长廊，眼前一桥横过云海。向北入山门，向南循石阶下山。'),
  point(
    'gate',
    '太清仙门',
    0,
    { x: 0, y: 118, z: -38, yaw: 0, pitch: -0.19 },
    '六帘飞瀑从玉阶下奔流而出。风过檐铃，数里可闻。'
  ),
  point(
    'hall',
    '上清宝殿',
    0,
    { x: 0, y: 130, z: -88, yaw: 0, pitch: -0.21 },
    '登过白石长阶，殿中星轨流转。穿殿北行可抵九霄台。',
    21
  ),
  point(
    'heights',
    '九霄台',
    0,
    { x: 0, y: 152, z: -159, yaw: Math.PI, pitch: 0.18 },
    '立在群殿之上回望来路，云隙里偶尔能看见第一座长桥。',
    19
  ),
  point(
    'east',
    '摘星阁',
    0,
    { x: 101, y: 132, z: -67, yaw: -0.23, pitch: -0.38 },
    '东峰楼阁入云。候到月升时，檐角仿佛挑着一颗星。',
    20
  ),
  point(
    'west',
    '藏云殿',
    0,
    { x: -103, y: 109, z: -66, yaw: 0.1, pitch: -0.19 },
    '山风在西峰打了个旋，将一团白云留在殿前。',
    18
  ),
  point(
    'isle',
    '观澜亭',
    0,
    { x: -106, y: 103, z: 26, yaw: 1.15, pitch: 0.055 },
    '两座索桥相会在这座小亭。云海涨落，亭子如一叶舟。'
  ),
  point(
    'path',
    '松风径',
    1,
    { x: 83, y: 40, z: 142, yaw: 2.29, pitch: 0.34 },
    '石阶在松林间几次折返。山风渐暖，前面已听得见流水。',
    14
  ),
  point('valley', '碧荷汀', 1, VALLEY, '莲花临水，竹影浮波。沿东侧石阶下行，左手栈桥边系着一叶乌篷。'),
  point(
    'bridge',
    '卧虹桥',
    1,
    { x: 212, y: 11.1, z: 166, yaw: 0.13, pitch: -0.05 },
    '一弯石桥跨过出谷的水。站在桥心，正好望见湖那头的飞瀑。'
  ),
  point(
    'stream',
    '听泉亭',
    1,
    { x: 263, y: 9, z: 96, yaw: -0.74, pitch: -0.13 },
    '湖东一座小亭，半边檐角伸向水面。坐看山色落进倒影。'
  ),
  point(
    'falls',
    '飞雪瀑',
    1,
    { x: 231, y: 4, z: 62, yaw: Math.PI - 0.1, pitch: 0.06 },
    '瀑布从高崖飞落，溅起一湖细雪。踏水回身，便见整座幽谷。',
    20
  ),
]
export const first = sites[0],
  valleyStart = sites.find((s) => s.id === 'valley')!
export const hiddenPool = point(
  'lotus',
  '照心潭',
  0,
  { x: 0, y: 6.24, z: -14.76, yaw: 0, pitch: -0.417 },
  '云桥之下，六道飞泉之间。玉台升出碧潭，人近，莲开。',
  7
)
const allSites = [...sites, hiddenPool]
export const times = ['晨曦', '晴昼', '晚霞', '月夜']
export const levels: Record<Quality, string> = { low: '轻盈', balanced: '均衡', high: '精致', ultra: '极致' }
export type Point3 = { x: number; y: number; z: number }
export const distance = (u: Point3, v: Point3) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z)
export function closest(pos: Point3, list = sites) {
  let nearest = sites[0],
    gap = Infinity
  for (const s of list) {
    const d = distance(pos, s)
    if (d < gap) {
      nearest = s
      gap = d
    }
  }
  return { nearest, gap }
}

const journalKey = 'windseeker.travel.v1'
export type Preferences = {
  quality: Quality
  sun: number
  volume: number
  music: boolean
  sensitivity: number
  hints: boolean
  muted: boolean
}
const defaults = (): Preferences => ({
  quality: typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 'balanced' : 'high',
  sun: 0,
  volume: 0.53,
  music: true,
  sensitivity: 1,
  hints: true,
  muted: false,
})
// All state is local and optional. Safari private windows and file:// origins
// may deny storage, so a full session is always possible in memory.
export class Journey {
  readonly settings = defaults()
  readonly seen = new Set<string>(['home'])
  target?: Site
  best = 0
  canSave = false
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(journalKey) || '{}')
      if (Array.isArray(data.visits)) {
        for (const s of allSites) if (data.visits.includes(s.id)) this.seen.add(s.id)
      }
      if (Number.isFinite(data.best) && data.best > 0) this.best = data.best
      const s = data.settings,
        d = this.settings
      if (s && typeof s === 'object') {
        if (Object.hasOwn(levels, s.quality)) d.quality = s.quality
        if (Number.isInteger(s.sun) && times[s.sun]) d.sun = s.sun
        if (Number.isFinite(s.volume)) d.volume = clamp(s.volume)
        if (Number.isFinite(s.sensitivity)) d.sensitivity = clamp(s.sensitivity, 0.3, 2)
        for (const k of ['music', 'muted', 'hints'] as const) if (typeof s[k] === 'boolean') d[k] = s[k]
      }
    } catch {}
    this.save()
  }
  save() {
    try {
      localStorage.setItem(
        journalKey,
        JSON.stringify({ visits: [...this.seen], settings: this.settings, best: this.best })
      )
      this.canSave = true
    } catch {
      this.canSave = false
    }
  }
  get mapSites() {
    return this.seen.has(hiddenPool.id) ? allSites : sites
  }
  get count() {
    return this.seen.size - Number(this.seen.has(hiddenPool.id))
  }
  canTravel(s: Site) {
    return s === valleyStart || s === first || this.seen.has(s.id)
  }
  visit(s: Site) {
    if (this.target === s) this.target = undefined
    if (this.seen.has(s.id)) return false
    this.seen.add(s.id)
    this.save()
    return true
  }
  locate(pos: Point3) {
    const { nearest, gap } = closest(pos, allSites)
    const region: Realm = (pos.x > 100 && pos.z > 2) || (pos.x > 49 && pos.z > 111) ? 1 : 0
    const precise = gap < nearest.range * 1.45
    const name = precise
      ? nearest.name
      : pos.y > 204
        ? '天外云巅'
        : pos.z < 18 && pos.z > -34 && Math.abs(pos.x) < 7 && pos.y > 98
          ? '凌云桥'
          : pos.y < 48 && Math.hypot(pos.x, pos.z + 16) < 32
            ? '照心潭'
            : Math.hypot(pos.x - 231, pos.z - 13) < 26 && pos.y > 69 && pos.y < 114
              ? '飞雪瀑源'
              : region === 1
                ? pos.z > 154
                  ? '溪畔竹林'
                  : pos.y > 43
                    ? '湖上长空'
                    : '灵溪湖'
                : pos.z > 71 && pos.x >= -8 && pos.x < 80
                  ? '下山古道'
                  : pos.y > 96
                    ? '群峰之间'
                    : '云下深涧'
    return { region: precise ? nearest.region : region, name, arrived: gap <= nearest.range ? nearest : undefined }
  }
}
