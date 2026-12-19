# 御风问仙 · WINDSEEKER

单人第三人称仙侠探索游戏。云海仙山和灵溪幽谷共用一张连续地形。出门走过悬桥可以一直登到九霄台，转身沿古道下山可以徒步抵达谷底。随时可以起飞、悬停、俯冲、落地。玩家还能登楼、观星、看画、踏水、留影。

## 本地构建与试玩

在项目根目录运行 `npm.cmd ci` 和 `npm.cmd run build`。构建完成后，双击 [WINDSEEKER.html](release/WINDSEEKER.html) 可以离线启动。建议使用开启图形加速的 Chrome 或 Edge，浏览器需要支持 WebGL 2。第一次进入时会生成山体、建筑、植被和纹理，并编译着色器。设备负担较大时，在设置中切换到均衡或轻盈。

静态网站文件输出到 `dist/`，可以将其内容部署到网站根目录或单独的子目录。完整操作见 [试玩说明](PLAY.txt)。`release/`、`dist/` 和截图等构建产物保留在本地，不包含在源码仓库中。

| 操作 | 键位 |
| --- | --- |
| 行走、奔跑、缓行 | WASD 移动，按住 Shift 加速，X 缓行 |
| 环视、拉近、锁定 | 拖动鼠标或按方向键，滚轮缩放，L 锁定 |
| 跳跃、起飞、降落 | 空格跳跃，空中再按空格起飞，F 起飞或自动降落 |
| 空中升降 | 空格或 E 上升，Q 或 C 下降，松开方向键悬停 |
| 回到两处起点 | 1 或 R 返回望阙台，2 前往碧荷汀 |
| 舆图、逐风试炼 | M 打开地图，G 进入或退出原有试炼 |
| 时辰、留影 | T 切换光照，P 留影，H 隐藏界面或人物，Enter 保存 PNG |
| 声音、画质 | V 静音，Esc 打开设置 |

触屏界面提供虚拟摇杆、转向和升降按键，也可以使用浏览器标准映射的手柄。浏览器通常需要一次按键或点击才能播放声音。

### 建议路线

1. 在望阙台面朝太清仙门，穿过迎风幡与索桥，听水声从桥下传来。
2. 山门两侧分别是晨钟楼、暮鼓楼。由正门进楼后向左，沿盘旋木梯上楼。每一圈都设有接入环廊的平台，内侧保留贯通的中庭。
3. 从上清宝殿穿过悬空星仪，两侧有百草斋、听弦堂。向后登上九霄台，向东去摘星阁，向西去藏云殿。
4. 回望阙台，背向悬桥，沿阶下行。穿过竹林抵达湖边，顺栈桥可以上乌篷船，走过卧虹桥可以从对岸回看飞瀑。
5. 晨曦时看云海，晴昼时看谷内水色，晚霞时看屋脊，月夜时看窗灯与倒影。试着飞到悬桥下方的云中寻找照心潭。

## 本地开发

使用 Node.js 22.12 或更高的受支持版本。依赖由 `package-lock.json` 固定。Windows PowerShell 可直接运行下面的命令。

```powershell
npm.cmd ci
npm.cmd run dev
```

默认开发入口为 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。若端口被占用，以 Vite 输出为准。

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

- `release/WINDSEEKER.html` 和 `artifacts/WINDSEEKER.html` 是内容相同的离线文件。构建脚本把渲染库、着色器与样式一起内联。
- `dist/` 是独立的静态网站目录，支持部署到子路径，带有 Three.js 许可。
- `release/试玩说明.txt` 用于与游戏文件一起发送。
- `artifacts/` 存放开发期间的浏览器截图和验证报告。`release/` 存放整理后的交付文件和实机截图。
- `npm.cmd run format` 使用 Prettier 格式化当前工程的 TypeScript、样式与工具脚本。

## 实现概览

运行时依赖只有 Three.js。建筑、人物、山体、云层、树木、花草、家具、器物、画卷和纹样由代码生成。没有加载现成模型、游戏素材包、外部图片或录音。中文牌匾和题签使用系统字体栅格化，字体缺失时不同系统会显示不同的字形。

| 位置 | 职责 |
| --- | --- |
| `src/main.ts`、`src/renderer.ts`、`src/glsl/` | 启动、镜头、光照、分区阴影、镜面反射、体积云、色调映射 |
| `src/land.ts`、`src/earth.ts`、`src/geology.ts` | 连续高度场、远近网格、岩柱与物理接触面 |
| `src/layout.ts`、`src/space.ts`、`src/motion.ts` | 共享道路与建筑参数、分区碰撞、相机避障、运动状态与子步积分 |
| `src/city.ts`、`src/roofs.ts`、`src/stone.ts`、`src/ornament.ts` | 柱网、曲面瓦顶、斗拱、龙柱、栏杆、桥梁、高台 |
| `src/chambers.ts`、`src/spiral.ts`、`src/joinery.ts` | 楼层标高、门洞、环形挑空、螺旋梯和回廊 |
| `src/furniture.ts`、`src/treasures.ts`、`src/interiors.ts`、`src/drapes.ts` | 家具与器物几何、分室摆放、织物 |
| `src/scrolls.ts`、`src/relief.ts`、`src/shelter.ts`、`src/contact.ts` | 程序化画卷和雕纹、檐下遮蔽、室内软阴影 |
| `src/trees.ts`、`src/bamboo.ts`、`src/banks.ts`、`src/meadow.ts` | 分枝树形、竹林、水岸花草、实例化与远近细节 |
| `src/water.ts`、`src/jetty.ts`、`src/grotto.ts` | 瀑布、上下水面、波纹与反射、舟船和秘境 |
| `src/hero.ts`、`src/figure.ts`、`src/tailor.ts`、`src/wind.ts` | 人物骨架运动、服饰、发带、御风特效 |
| `src/journey.ts`、`src/hud.ts`、`src/atlas.ts`、`src/sound.ts` | 地点、进度、地图、操作界面、Web Audio 合成音景 |

### 尺度与登楼

角色骨架按米制作，`src/scale.ts` 负责把它换算到统一地形网格。日用器物按人物身高单独校准。山门、殿宇、高台和钟鼓楼的尺寸单独定义在 `layout.ts`。各层净空由同一份屋檐和楼层参数计算，阶板按半径和方位角排列，角色沿平滑的螺旋面行走，相机不会逐级跳动。总计 11 座塔楼，另有 4 栋有完整内室的侧殿与书斋，共 47 个分层室内空间。上清宝殿、门楼、廊和亭另有独立陈设。殿堂与门楼屋顶上的封檐空间属于建筑结构。

### 验证

`npm.cmd test` 执行确定性测试，覆盖行走、跳跃、飞行、自动着陆、台阶、桥上和桥下通行、各塔全程上下楼、入口、地图、秘境和几何合法性。浏览器工具使用本机安装的 Chrome 和项目内的 Playwright Core。设置 `CHANNEL=msedge` 可改用 Edge。除离线测试外，请先在默认端口启动开发服务器。

```powershell
node tools/routes.mjs routes
node tools/ride.mjs movement
node tools/look.mjs views home gate bells study herbs valley dock falls
npm.cmd run build
npm.cmd run test:offline
```

开发时可在网址后加 `?q=balanced`、`?view=valley` 或 `?clean`。正式包不提供开发环境的场景调试对象。

### 重新输出实机画面与分享包

在开发服务器运行时，用另一个 PowerShell 7 终端在项目根目录执行下列命令。每组截图都从当前游戏渲染。截图仅用于图集，更新游戏时可跳过截图步骤，直接构建和打包。

```powershell
$env:WIDTH = '1680'
$env:HEIGHT = '945'
$env:Q = 'high'
$env:SUN = '0'
node tools/look.mjs exhibition home air gate armillary study herbs musicroom valley bamboo dock teahouse
node tools/look.mjs bronze staircase spiral
$env:SUN = '3'
node tools/look.mjs bluehour temple stonearch
Remove-Item Env:SUN
node tools/showcase.mjs
npm.cmd run build
& .\tools\package.ps1
```

打包会对两个 ZIP 中的每个条目重新读取并比对 SHA-256。只更新游戏时，离线包会沿用已有图集。若项目中没有图集，离线包只包含游戏和操作说明。

### 各塔楼的螺旋梯尺寸

| 位置 | 层数 | 螺旋梯踏板内外缘间距 |
| --- | --- | --- |
| 晨钟楼、暮鼓楼 | 3 | 约 2.73 米 |
| 砚雨楼、静心阁 | 3 | 约 2.51 米 |
| 鸣琴阁 | 3 | 约 3.12 米 |
| 青囊阁、抱朴楼、望辰台 | 4 | 约 2.97 至 2.99 米 |
| 天枢阁、摘星阁 | 5 | 分别约 3.13 和 3.69 米 |
| 九霄台 | 6 | 约 3.72 米 |

上表使用游戏中的比例尺，踏板宽度包含两侧扶手所占空间。

## 试玩范围

- 游戏以探索为主。日用器物及乐器为场景陈设，水面可以踏行，乌篷船可以登上。
- 自由区域有边界和高度上限，远方山脉有一部分是背景。塔楼螺旋梯可步行上下，也可以利用中央空井飞升。
- 本地存储可用时记住已到访地点、试炼成绩和设置。浏览器私密模式、文件路径变化或清除网站数据可能导致进度无法保留。
- 本版以桌面浏览器为主要目标。体积云、反射、密集植被和大型建筑对显卡有较高要求，集成显卡或移动设备请优先降低画质。

