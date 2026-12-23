# 全球顶级数字博物馆与文化机构官网体验研究（2024–2026）
### ——面向「中国博物舆图志」的策展级 UI、版式与动效改造规范

> 研究视角：全球博物馆数字体验策展人  
> 基准样本时间窗：2024–2026（含历久弥新的奠基标杆 Chartogne-Taillet / 故宫名画记 / M+）  
> 目标落地项目：`中国博物舆图志`（`/Users/mekzenx2/Documents/ChatGPT/博物馆网站`）  
> 现状基线：React 19 + TypeScript + Three.js + Vite，已具备 34 省区 906 座真实核验博物馆、22 座 3D 地标复刻、7 大矿彩 + 港澳台色系、铜版交叉蚀刻纸板与 `node:sqlite` 持久化后端。

---

## 0. 全球核心标杆案例速览（2024–2026 经核验）

| 机构 / 案例 | 合作团队 / 奖项与节点 | 核心数字策展与体验突破 | 对本项目的直接启发 |
| --- | --- | --- | --- |
| **Fondation Cartier**（巴黎） | **AREA 17**（数字生态）+ **DeValence**（视觉与定制字体），配合 2025 年 10 月迁址巴黎皇家宫殿广场 2 号（Jean Nouvel 改造，5 组可升降移动楼板） | 网站网格与空间尺幅呼应建筑“可变高度移动楼板”；剥离传统藏品孤岛，页面加载与展厅切换追求“无重力画廊感”，同步融入建筑 WebAR 与多语种长卷叙事 | 打破固定 1:1 网格与僵硬切换；让“空间尺幅随内容呼吸” |
| **Rijksmuseum · Collection Online**（阿姆斯特丹） | **Fabrique + Q42**；2024 年 11 月上线「Infinite Rijksmuseum」，2025 年持续迭代 AI 视觉搜索，获 **European Design Awards 信息网站类金奖** | **Image-First 极简隐藏元数据**（平时隐去控件，悬停才浮现）；从过去“向内无限放大”（Micrio/IIIF）拓展到用 **Linked Open Data 向外无限关联**；推出 *Art Explorer* 问答导览、*Visual Search* 以图寻物与 *My Gallery of Honour* 虚拟荣誉长廊 | 把 906 座馆舍变成“图像先行 + 关联漫游”，而非冰冷表格 |
| **V&A · Explore the Collections**（伦敦） | V&A Digital Media Team + Mace & Menter，2024–2025 UX 改版 | 用户研究直言旧版像“充满单调矩形的老网站、必须先懂分类才能搜”。改版基于 **User Modes** 平衡“目的型检索”与“漫游型偶遇” | 彻底革新 `ArchiveView` 的等高矩形卡片网格 |
| **Museo del Prado**（马德里） | 基于 CIDOC-CRM 本体标准的语义网架构 | 万余件作品、艺术家、讲座与文献通过语义网互联，分面检索丝滑无缝，将学术严谨与策展故事融为一体 | 用关联词（朝代/流派/建筑师/矿彩）串联馆舍与文脉 |
| **The Met**（纽约） | Wolff Olins 品牌与数字设计体系 | 定制“古典衬线 × 现代无衬线”混合字体系统，在数字可读性与千年博物馆权威感之间建立统一锚点 | 严守中西文混排秩序：宋刻衬线主标题 + 等宽/人文辅助标签 |
| **Mauritshuis**（海牙） | Second Canvas 等超高清数字化合作 | 全球早期全馆十亿像素级“微观漫游”，浏览器直看笔触、开片与红外底稿 | 打造“铜版线稿 ↔ 实景材质/照片”同台灯箱检视体验 |
| **MoMA · Virtual Views**（纽约） | MoMA 数字策展团队 | 以策展人导览、幕后档案与“闭馆后独享视角”营造私密静谧的在线看展仪式感 | 文案去工具化，强化“展卷独对”的私密策展人语气 |
| **北京故宫博物院** | **数字文物库**（2025 年 10 月突破 15 万件高清影像）、**数字多宝阁**、**故宫名画记**、**全景故宫**（2024 多语种） | 数字文物库支持多维组合检索与微距级放大；数字多宝阁做到 3D 材质拟真与复合器物拆解；名画记支持无极缩放与“私人藏画馆/笔记标注”；《紫禁城 365》（2025 焕新）将建筑构件热点化 | 将本项目 22 座 3D 地标与“随处题跋”升级为“微距赏析 + 私人舆图笔记” |
| **台北故宫 & 博物之岛** | 新版《故宫典藏资料检索》+ 文化部「博物之岛」 | 开放 11 万+ 诠释数据、CC0/CC BY 4.0 分级图档并全面接入 **IIIF 国际图像互通架构**；强调学术典藏与公共教育平衡 | 在馆舍档案与开放 3D 索引中以克制的学术编号与许可题签呈现 Open Data 精神 |
| **香港 M+** | **Anton & Irene**（网页设计）+ **Thonik**（品牌系统）+ **Torchbox**（后端） | 跳脱“白盒子”极简，提取等效 50% 黑度的香港高密度中明度色带；**英横中竖**多文字方向排版；全站每个子页都是完整沉浸的 **“Side Door（侧门入口）”** | 将本项目的七色矿彩与竖排题签制度化，让每个分享/直达视图都具首屏策展完成度 |
| **teamLab** | *Borderless / Planets / Phenomena / BioVortex Kyoto* 数字生态 | **无边界、非线性、横向漫游（Horizontal Scroll）**，以暗场/纯白极致对比让光影流动成为唯一视觉主体 | 为 `ChaptersView` 引入横卷“画卷叙事”，让浏览变成“步移景异” |
| **Chartogne-Taillet**（直接美学致敬对象） | **Immersive Garden**（Awwwards / FWA / CSSDA SOTD） | 十五世纪手绘舆图与多层着色器水彩/墨线质感；克制典雅的加载入场与环境音切换；微交互圆点过渡与丝滑地形下潜 | 强化本项目已有的“铜版 × 矿彩”基因，补齐缺失的入场仪式与镜头过渡节奏 |
| **2024–2025 Webby / Awwwards 文化获奖站** | *Nordiska Museet*（Bazooka AB，2025 Webby 文化机构类金奖）、*The Book of HOV*（Linked by Air，2024 Webby）、*Smithsonian NMAA*（2024 People's Voice）、*Maison Gainsbourg*（AREA 17）、*Museums for the 21st Century*（2024 Awwwards SOTD）、*Museum of Digital Influence*（2025 Awwwards HM） | 将物理展陈节奏转化为数字空间的呼吸、光影幕布与章节推进；高水准排版与空间微交互成为决定性评分项 | 用统一动效语言与克制留白消解“前端 Demo 拼装感” |

---

## 一、如何营造“屏息感”与博物馆静谧气场

顶级数字博物馆之所以让人在打开的前 3 秒放慢呼吸、下意识调低音量，核心不是堆砌 WebGL 炫技，而是**用物理建筑的“空间序列（前厅 → 序厅 → 展厅）”控制视觉密度、入场时间轴与留白比例**。

### 1.1 首屏构图比例与视觉锚点（Above-the-Fold Discipline）

- **黄金单焦点原则**：顶级文化站在 `1440×900` 首屏里只允许 **1 个绝对视觉主角 + 1 句核心题旨 + 1 个克制行动入口**。Fondation Cartier 与 Chartogne-Taillet 都拒绝把分类矩阵、统计仪表盘或 10+ 导航链接塞进首屏第一眼。
- **不对称双栏画幅比例**：
  - 本项目 `PortalView` 当前采用 `36% 蚀刻纸板 : 64% 象牙棉纸`，比例非常经典（接近黄金分割 `1 : 1.77`），但右栏信息过密——同时堆积了眉题、大标题、副标、三行宣言、**4 组大号统计数字栏**、**入口按钮 + 竖线**、**10 个大区胶囊按钮**、以及 **5 个底部二级文本链接**（超过 20 个可交互/阅读锚点，瞬间破坏静谧感）。
  - **顶级标准**：首屏右侧应保留 **≥ 48%–55% 的纯粹纸面留白**。只保留：题签（眉题 + 刊名 + 篆/朱红花押）→ 一句克制的卷首题词 → 唯一朱砂入口「展卷 · Entrer」（下方细垂线随悬停缓缓垂落）。大区快捷跳转与 4 项统计指标应退至**轻度滚动后的第二屏“目录扉页”**，或折叠在底栏/展开抽屉中。
- **微比例与坐标锚点**：在边角以 `10px` 等宽字与 `1px` 极细朱砂刻度线标示经纬度（`N 18°09′ — 53°33′`）、版本印记与竖排题签，制造“博物志善本内页”的肃穆感，而非“互联网产品落地页”。

### 1.2 进入过渡仪式（Preloader / Curtain / Ink-Reveal）

物理博物馆不会让观众一推门就撞见核心展柜，而会经历**玄关降温、光线变暗、声音渐静**。数字端同理：

1. **三段式序幕（总时长严控 `1.6s–2.2s`，支持点击跳过与 `sessionStorage` 同会话降级为 `0.45s` 快转）**：
   - **第 0–0.6s（压印定神）**：暖宣纸/深墨色幕布铺满视口，中央浮现一枚细线朱砂印框或单行古籍书影（如「校勘三十四省区舆图……」），绝不使用冰冷的 `Loading 45%` 百分比进度条或旋转 Spinner。
   - **第 0.6–1.3s（揭幕 / 墨迹透显 Ink-Reveal）**：推荐采用 **双联宣纸折屏（Double-Leaf Curtain）** 或 **柔和水平遮罩擦除（`clip-path: inset(0 0 100% 0)` → `inset(0 0 0% 0)`）**，搭配 `scale(1.035) → scale(1)` 的极其缓慢微落定（类似重磅宣纸徐徐铺平在展台上）。
   - **第 1.3–2.0s（落款与微音）**：铜版左栏纸板先落位，随后右栏题名以 `12px` 微位移错落浮现（`stagger: 90ms`），朱砂印信/细垂线最后如落笔般绘出。若用户曾开启声景，环境纸张摩擦微音随揭幕同步淡入。
2. **尊重无障碍与复访速度**：必须响应 `@media (prefers-reduced-motion: reduce)` 直接淡出呈现；复访用户或直接点击 URL 直达子页（M+ 提出的 *Side Door* 原则）时，跳过冗长开场，仅执行 `420ms` 静谧幕布淡入。
3. **关键贝塞尔曲线（替代单一线性/弹簧感）**：
   - 揭幕/转场厚重缓动：`cubic-bezier(0.76, 0, 0.24, 1)`（沉稳、无回弹，像推开博物馆厚重木门/铜门）
   - 展品/文字浮现缓动：`cubic-bezier(0.22, 1, 0.36, 1)`（本项目已有的 `--ease-editorial`，收尾极长且静谧）
   - 镜头/放大阻尼：严禁弹性过冲（No `bounce` / No `spring overshoot`），一切物体仿佛置身微空气阻力之中。

### 1.3 大留白、光影与视觉降噪规范

- **去“SaaS 卡片阴影”**：顶级博物馆官网极少使用 `box-shadow`（尤其禁止悬停上浮 `-4px` 加重黑阴影的电商卡片反馈）。层次感仅依赖：**色温极其微弱的纸阶差（如 `#FCFAF5` vs `#F4EFE4`）** + **`1px` 极细墨线（`opacity: 0.14–0.28`）** + **空间留白**。
- **单色克制原则**：同一视口内只允许 **1 种纸底色阶 + 1 种墨色层级 + 1 处朱砂点睛**；七色矿彩严格作为“所在地域/展厅的徽记与地景”，不与朱砂按钮混打架。
- **导航栏“隐形化”**：参考 Rijksmuseum 与 Fondation Cartier，顶部导航控制在 **≤ 5 个核心主入口**（并收起冗余图标，让文字间距呼吸）。本项目目前 `top-nav` 塞了 6 个带图标的主链接 + `探索·剧情 (0/6)` 按钮 + `声景` 按钮（共 8 个顶栏控件，外加 `bottom-bar` 重复导航），显著削弱了静谧气场。建议将「足迹后台」与次级工具收拢到底栏或策展菜单中。

---

## 二、典藏展陈（Artwork / Museum Card）的艺术化排版

V&A 2024–2025 的用户研究尖锐指出了传统数字馆藏的通病：**“充满单调矩形的老网站”**。一旦把博物馆藏品塞进等高、圆角/阴影、底部贴满按钮与摘要的三列/四列网格，它立刻就会沦为“电商商品列表”或“民宿预订页”。

### 2.1 从“卡片网格”转向“画册图版版式（Catalogue Raisonné Plate Layout）”

1. **打破等高矩形：不对称画册韵律（Editorial Spread / Staggered Plate Rhythm）**
   - 抛弃 `grid-template-columns: repeat(auto-fill, minmax(290px, 1fr))` 的死板均分。改为**每 6–7 件为一组“典藏跨页（Folio Spread）”**，混合以下三种尺幅比例：
     - **主图版（Hero Plate，跨 7 列 / 横向宽幅 `16:10` 或竖幅 `4:5`）**：留给地标建筑 3D 复刻与国家一级馆；
     - **伴生图版（Pair Plates，错落 4 列 + 4 列，带 `48px–72px` 垂直偏移）**：模拟画册左右页的呼吸与节奏；
     - **无图/考据条目（Index Row / Typographic Slip）**：对暂无核验实景照片的馆舍，**绝不使用劣质占位底色块撑成统一高度**！而是化为典雅的“活字索引签条”，以宋刻编号 + 馆名 + 建馆年代 + 极简建筑轮廓剪影/矿彩圆点呈现，诚实且极富学术格调。
2. **保护作品原始比例（Zero Destructive Cropping）**
   - 实景照片或建筑立面图应避免一刀切 `height: 170px; object-fit: cover` 削去屋檐/飞檐/穹顶。采用**固定外框“装裱槽（Passe-Partout Mat Frame）”**（内衬 `12px–20px` 暖米白卡纸留边），内部图片 `object-fit: contain` 或按 `4:3` / `3:2` / `3:4` 真实比例自动贴合。

### 2.2 馆藏“题签（Tombstone）”与微编号排版规范

国际博物馆编目学（及 Rijksmuseum / The Met / 台北故宫标准）严格将**硬性档案元数据（Tombstone）**与**策展导读（Interpretive Copy）**分离，让观众在 **2 秒内**完成专业扫读：

```text
[图版编号]  PL. 014 · NO. BJ-001          （JetBrains Mono, 10px, tabular-nums, letter-spacing: 0.16em）
[地域矿彩]  ● 华北 · 北京市东城区          （11px 细字，色点仅 6px，不抢画面）
[主 题 名]  故宫博物院                    （Noto Serif SC 500, 18–20px, 主黑墨）
[外文/原名] The Palace Museum             （Cormorant Garamond Italic, 14px, 副墨）
[年表/材质] 创馆于 1925 · 古建筑群 · 国家一级  （11.5px, 细分隔符 `·`，Tabular 数字对齐）
-------------------------------------------------------------------------（1px hairline 极细分割）
[图注/出处] 摄于午门至太和殿中轴 · CC BY-SA 4.0（9.5–10px, 弱化色 #706253, 严格保证 ≥4.5:1 对比度）
```

- **语义化 HTML 结构**：每个展品图版使用 `<article>` + `<figure>` + `<figcaption>`，元数据采用 `<dl><dt><dd>`，兼顾屏幕阅读器无障碍性与学术语义。
- **字号与行长控制**：策展长文 `max-width: 34em–38em`（中文约 28–36 字/行，英文约 65–75 字符/行），行高 `1.85–1.95`，避免宽屏下“一眼望不到头”的疲劳阅读。
- **数据诚实美学**：对于 `founded_year === null` 或 `coordinates === null` 的馆舍，不隐藏也绝不编造，优雅标注 `年代待考` / `坐标校勘中`，呼应项目“零编造原则”的博物学严谨气质。

### 2.3 微比例尺（Micro Scale Bar）与装帧记号

- 在 3D 建筑模型舞台（`ModelViewer3D`）与图版照片下方，嵌入**极细铜版比例尺与方位标**（如 `0 — 20 — 50m`、`N ↑` 细线罗盘，或“约 1/500 比例意象复刻”说明）。它几乎不占面积，却能在一瞬间把一个 3D 浏览器画布变成**建筑博物馆里的石膏/铜版剖面模型**。
- 在每个图版的左上/右上角采用极淡的**角标裁切线（Crop Marks）**或 **0.5px 十字准星**，悬停时从 `opacity: 0` 轻柔显现至 `0.55`，仿佛策展人用棉手套捧起一枚玻璃底片。

### 2.4 展品“灯箱聚焦（Spotlight Inspection）”

借鉴 **Mauritshuis（Second Canvas）、故宫《名画记》、Rijksmuseum（Micrio/IIIF）**：

- 当用户点击图版或档案中的“实景摄影”与“3D 复刻”时，不应仅仅停留在 590px 侧滑抽屉的狭小顶部窗口里（当前 `.dossier-3d-stage` 高仅 `320px`，局促且割裂）。
- **灯箱聚焦设计**：
  1. 背景瞬间压暗为**深松烟暗室幕布（`#171310`, `opacity: 0.94`，带轻微暖晕暗角 `radial-gradient`）**——这是唯一从“亮宣纸画册”切换到“暗房灯箱”的仪式时刻；
  2. 展品居中放大至 `82vh`，周围彻底无干扰（Chrome 控件全部半隐，鼠标静止 2.5s 自动淡出）；
  3. 支持 **放大镜/无极缩放**（观察实景屋脊细节或建筑纹理）、**左右双幕对比拉杆（实景摄影 ↔ 铜版线稿 3D ↔ 实景材质 3D）**、以及键盘 `← / →` 顺次翻阅同区上一座/下一座馆舍；
  4. **策展人笔记浮层**仅占右下角一张极窄半透明宣纸签条，不遮挡展品重心，并可一键收起，留出纯赏画模式。

---

## 三、丝滑的策展级微交互与叙事节奏

### 3.1 章节切换过渡（View / Chapter Transitions）

顶级文化站绝不出现 `display: none` 的“硬闪切页”。

- **统一过渡协议（View Transitions API 或 Framer/React 状态幕布）**：
  - 从 `Portal` 进入 `Atlas`：左侧铜版纸板向左侧退开并渐淡，右侧题签轻柔消散，同时 3D 全国舆图执行一段 **`1.6s` 高空俯冲落位（Zoom-In Settling + Fog Fade）**，仿佛卷轴展开时视线缓缓落入山河。
  - 在 `Atlas / Pavilions / Archive / Chapters / CoCreate` 间切换：触发一层 `0.38s` 的**“翻页薄宣纸遮罩”（Paper Veil Fade + `translateY(8px → 0)`）**，搭配 `cubic-bezier(0.76, 0, 0.24, 1)`，避免 3D Canvas 重建闪白。
  - **章节色温渐变（Chromatic Breathing）**：借鉴 M+ 的品牌色带与 V&A 特展独立色调，当用户从“华北（宫墙朱）”潜入“华东（天青釉）”或“西北（敦煌沙）”时，背景极淡的环境光晕、分割线微色调与底栏色点在 `0.9s` 内平滑过渡至该区矿彩（保持宣纸底色不变，仅以 `6%–10%` 透明晕染切换心境）。

### 3.2 横向画卷（Horizontal Scroll Handscroll）

中国书画与舆图最伟大的原生观看方式就是**自右向左、徐徐展卷的手卷（Handscroll）**——这恰与 teamLab 的“无边界横向探索”高度共鸣。

- **在 `ChaptersView`（华夏文脉卷册）中落地**：
  - 保留序章的居中纵向“扉页”，一旦滚入四大矿物卷册（卷一·北地宫阙 / 卷二·江南中原 / 卷三·西南西北 / 卷四·岭南港澳台），利用 **`position: sticky` + 滚动进度映射 `translateX`（无需笨重第三方库也可原生实现，或配合 Lenis 阻尼滚动）**，将纵向滚轮平滑转化为横向展卷；
  - 底部固定一条**“卷轴尺标（Scroll Progress Hairline）”**，刻有 `卷一 ─── 卷二 ─── 卷三 ─── 卷四` 与当前所在省份/朝代微标签，支持点击锚点直跳；
  - 卷册间加入**“气口留白（Interlude Space）”**——两幅密集图版之间强制留出 `22vw–30vw` 的空白纸面，配一句短小策展引言，还原宋画手卷中“计白当黑”的呼吸感。
  - *移动端/低动效回退*：在 `< 900px` 视口或 `prefers-reduced-motion` 下优雅退化为带轻微横滑吸附（`scroll-snap-type: x mandatory`）的手指展卷轨道或垂直画册流。

### 3.3 鼠标悬停视差与磁吸微交互（Micro-Parallax & Tactile Restraint）

- **纸板视差（2.5D Plate Tilt / Parallax）**：左栏蚀刻纸板与图版装裱槽内的影像，随鼠标微动产生极克制的反向位移（`max ±4px` ~ `±6px`）与极轻度放大（`scale: 1 → 1.028`, `duration: 0.9s`），绝不使用夸张的 3D 卡片翻转。
- **“墨晕悬停（Ink-Bleed Focus）”**：在 `ArchiveView` 或 `ChaptersView` 索引列表中，当鼠标停留在某一行馆名时，**其余未选中行的透明度平滑降至 `0.38`**，选中行左侧缓缓“点出”一枚 `5px` 该大区矿彩圆点，并在鼠标右侧浮现该馆 **缩微铜版/实景浮签预览（Floating Thumbnail Preview，延迟随行移动带 `0.12s` 阻尼）**。这种“聚光于一”是欧洲顶级画廊与建筑事务所网站最经典的静谧交互。
- **细线生长（Hairline Draw）**：悬停链接或标题时，使用 `transform: scaleX(0 → 1)`（从左向右落笔）或 `height: 36px → 52px` 的垂线延展（本项目入口页 `.portal-enter-rule` 已有此雏形，可推广为全站统一语法）。
- **声画共感（Micro-Acoustic Polish）**：利用本项目已内置的 `atlasAudio`，在极克制音量下为“翻卷、潜入大区、灯箱开启、落印”匹配极轻微的纸面摩擦或古磬余韵（默认静音，仅在用户主动开启声景后触发）。

### 3.4 策展文案语气（Poetic Curatorial Micro-copy）

文字是“去电商化、去后台化”成本最低却见效最快的维度。顶级博物馆的 UI 文案遵循三原则：**短促、克制、有物感（触觉/纸墨/光影隐喻），零感叹号，零营销焦虑**。

| 当前界面功能/原文 | 问题诊断 | 策展级改写建议（中文 + 极简法/英衬托） |
| --- | --- | --- |
| Preloader（目前缺失） | 无过渡仪式 | `校勘山海舆图 · 正在展卷` / `循纸墨光影，入三十四省区` |
| `共收录并核验 906 座真实博物馆` | 偏向数据库汇报口吻 | `收录三十四省区博物所在 · 凡九百零六处，皆据实考订` |
| `检索全国博物馆...` | 通用后台搜索框文案 | `循馆名、城邑或器物寻访…` |
| `加载更多` | 电商/信息流口吻 | `续展下卷 · 余 {n} 处` |
| `探索·剧情 (0/6)` | 手游任务栏口吻 | `游记印谱 · {n}/6` |
| `足迹后台` | 运维管理员口吻 | `观览志略` 或 `藏书楼志`（内部标题仍可标明数据统计） |
| `三维建筑模型室` / `全国博物馆总录` / `三地文脉` | 注：`App.tsx` 仍残留早期“三地”旧称 | `造像图室`（建筑模型室） / `博物总录` / `华夏卷册`（修复“三地文脉”不一致） |
| `点击打开馆舍档案与 3D 模型` | 操作说明书口吻 | `择一馆舍，可窥檐宇形制与旧影档案` |
| `关闭档案` / `切换自动旋转` | 功能指令 | `合卷`（配 `Esc` 小字）/ `静观` ↔ `环览` |
| 空搜索结果 | 冰冷报错 | `此卷未载所寻之处，不妨移步邻省或另择门类。` |
| `实景材质` / `铜版蚀刻` | 已经很雅致，可再凝练 | `墨线图版` / `设色实景`（或保留 `铜版蚀刻` / `实景材质`） |

> **关键一致性提醒**：代码排查发现 `App.tsx` 与 `README.md` 的导航中仍保留 **「三地文脉」**（早期港澳台版本遗留文案），而 `ChaptersView.tsx` 正文已升级为全中国 **「华夏文脉卷册」**，改造时务必统一。

---

## 四、对「中国博物舆图志」最值得立刻复刻落地的 8 项顶级体验细节

结合本仓库真实源码结构，以下 **8 项改造**按“视觉冲击 × 改动精准度 × 落地可执行性”精选，每一项都标注了参考标杆、对应文件与前端规格。

### 细节 1｜宣纸双联揭幕仪式（Double-Leaf Curtain & Ink-Reveal Preloader）
- **借鉴标杆**：Chartogne-Taillet / Fondation Cartier / Awwwards 文化获奖站。
- **针对现状**：首屏 `PortalView` 直接裸露渲染，仅有简单 `fadeSlideUp`。
- **具体落地**：
  - 新增 `src/components/EntranceCurtain.tsx`，在 `App.tsx` 根部挂载。
  - 首访呈现暖宣纸 `#F8F4EA` 双联幕布，中央竖排极细宋刻题签「中国博物舆图志 · 展卷」与一根缓缓延展的 `1px` 朱砂竖线（`0 → 72px`），待 `museums_master.json` 与 `china_geo.json` 就绪后（保底最短 `950ms`、最长 `2400ms`），双联幕布以 `cubic-bezier(0.76, 0, 0.24, 1)` 向左右或上下轻缓退开，同时触发左侧蚀刻纸板 `scale(1.04 → 1)` 落位。
  - `sessionStorage` 记录同会话跳过；提供点击任意处快进跳过；支持 `prefers-reduced-motion`。

### 细节 2｜首屏“减重静场”重构（Portal Breath-Holding Redesign）
- **借鉴标杆**：Fondation Cartier 2025 / Chartogne-Taillet 首屏纪律。
- **针对现状**：`src/components/PortalView.tsx` 右栏同时塞进 4 组大数字指标、10 枚大区胶囊按钮与 5 个底栏链接，留白不足、重心散乱。
- **具体落地**：
  - 右栏第一屏**只保留 3 个层级的绝对焦点**：眉题+大标题+朱红花押 → 三行卷首题词 → 「展卷 · Entrer」+ 动态生长细垂线。留白面积提升至 ≥ 52%。
  - 将 4 项核心指标（`906 / 34 / 国家一级 / 22`）压成一行极克制的等宽编目小注，放在底端边缘（`10.5px`、`letter-spacing: 0.2em`、细线上下夹持），彻底取消大字号 KPI 卡片感；将 10 枚大区快捷跳跃与次级入口收束为可轻点展开的「卷目索引」薄抽屉，或下滑进入“第二扉页”呈现。
  - 保留左栏 36% 蚀刻纸板，并为其加上极微弱的鼠标视差（`±5px`）与极缓慢的纸面微光呼吸。

### 细节 3｜「博物总录」重构为“画册跨页图版 + 活字索引签条”（终结矩形卡片网格）
- **借鉴标杆**：V&A *Explore the Collections* (2024–2025) / Rijksmuseum *Image-First*。
- **针对现状**：`src/components/ArchiveView.tsx` 的 `plates-grid` 为均分 `minmax(290px, 1fr)` 等高带阴影卡片，所有图片强裁为 `170px` 高，无照片馆舍用渐变底色假图凑数。
- **具体落地**：
  - **去掉 `.plate-card` 的 `box-shadow` 与 `translateY(-4px)` 电商悬浮动画**，改用暖卡纸“装裱槽（Passe-Partout）”+ `1px` 细墨线 + 悬停角标裁切线显现。
  - 将图版视图改为**12 列不对称画册韵律（Folio Rhythm）**：每 6 项为一跨页，采用 `7 列主图版（地标/一级馆）+ 5 列竖图版`，下一行错落 `4 + 4 + 4`（中间一项下沉 `40px`），照片保护原始比例。
  - **无实景图馆舍诚实降格为“活字考据签条”**：不渲染伪封面色块，改为纯净棉纸底 + 大号淡墨 `PL.xxx` 编目号 + 馆名 + 建馆年代 + 矿彩圆点 + 细描边类别签。
  - 列表（`index`）视图启用**“墨晕悬停 + 跟随浮签缩略图”**：悬停某行时其他行淡至 `0.38`，鼠标旁轻柔跟随浮现该馆缩微图版（无照片则显示馆舍经纬印章）。

### 细节 4｜标准化“博物馆题签（Tombstone）”与微比例尺（Micro Scale Bar）
- **借鉴标杆**：The Met / Museo del Prado / 国际编目学规范。
- **针对现状**：`MuseumDossierDrawer.tsx` 元数据排版偏功能表单，缺少统一的图版编号、语义 `<dl>` 与建筑比例语境。
- **具体落地**：
  - 统一抽象 `src/components/TombstoneLabel.tsx`，规范 5 层阅读序列：`图版编号 / 地域矿彩` → `中文馆名` → `斜体外文/原名` → `年代 · 类别 · 等级（tabular-nums）` → `出处与许可（≥4.5:1 对比度）`。
  - 在 `ModelViewer3D.tsx` 底部左下角增加**极细铜版比例尺与方位标**（如 `0 — 25 — 50m`、`N ↑`、`约 1:500 轮廓意象`），让 3D 模型即刻具备“博物馆实体沙盘/建筑剖面图版”的学术分量。
  - 将「全国博物馆档案」中所有 `null` 字段统一渲染为雅致的 `年代待考` / `坐标校勘中`，杜绝空白或生硬短横线。

### 细节 5｜暗房式「灯箱聚焦（Spotlight Inspection）」与“墨线 ↔ 实景”卷帘对比
- **借鉴标杆**：Mauritshuis（Second Canvas）/ 故宫《名画记》/ Rijksmuseum（Micrio）。
- **针对现状**：`MuseumDossierDrawer.tsx` 顶部 3D 区域被限高 `320px`，实景照片缩在正文插图槽内，无法获得“屏息凝视”的赏析尺幅。
- **具体落地**：
  - 新增 `src/components/SpotlightLightbox.tsx`（在 `MuseumDossierDrawer` 与 `PavilionsView` 提供一个克制的「灯箱全览」细线按钮）。
  - 激活后铺开 `#16120E` 暗松烟暖晕背景，展品放大至 `82vh`；若该馆舍同时拥有 **3D 复刻与实景核验照片**，支持**拖动中间细朱砂竖线进行“铜版蚀刻线稿 ↔ 实景摄影 / 实景材质”卷帘对比**，并附滚轮放大镜平移检视（针对照片）；
  - 键盘支持 `Esc` 合卷、`← / →` 翻阅前后馆舍；鼠标静止 `2.5s` 自动淡出顶部/底部辅助栏，达至纯观展静谧境界。

### 细节 6｜「华夏卷册」横向手卷叙事（Horizontal Handscroll + Scroll Progress Ruler）
- **借鉴标杆**：teamLab 非线性横向漫游 / 中国宋画手卷观看传统 / Awwwards *Scrollytelling*。
- **针对现状**：`src/components/ChaptersView.tsx` 为普通垂直图文堆叠，且顶栏仍写着旧称「三地文脉」。
- **具体落地**：
  - 先统一名称为「华夏卷册」。
  - 将四大矿物色彩卷册（北地宫阙 / 江南中原 / 西南西北 / 岭南港澳台）改造为**“纵向滚轮驱动的横向手卷展厅”**（desktop `sticky` 容器 + `requestAnimationFrame` 阻尼平滑插值映射 `translateX`；移动端优雅回退为 `scroll-snap-type: x mandatory` 手指滑卷）。
  - 每个卷册之间插入 `24vw` 的“宣纸气口留白”，印一句短促策展题记；视口下方固定一条细线**“卷轴尺标”**，标示当前矿物色块进度并支持点击直跳各卷。
  - 当视口停留在某一卷时，页面背景晕染极淡的该卷矿彩氛围光（`opacity: 0.06–0.09`），实现“步移景异，卷随色转”。

### 细节 7｜顶栏降噪、全站矿彩呼吸与丝滑切页转场（Global Quiet Chrome）
- **借鉴标杆**：M+ 色带与“侧门入口”哲学 / Rijksmuseum 最小化 UI  chrome。
- **针对现状**：`src/App.tsx` 顶栏同时排列 6 个导航 + 探索剧情 + 声景共 8 个带图标控件，且切页是硬切组件渲染。
- **具体落地**：
  - 顶栏精简为 **5 个核心去图标化纯文字导航**（`舆图 · 造像 · 总录 · 卷册 · 画坊`）+ 右侧极简两枚工具（`印谱 0/6` 与 `声景`）；将「足迹后台（改称 观览志略）」移入底栏右侧低调入口，彻底消除管理后台干扰观展气场。
  - 为 `App.tsx` 的主舞台切换加上 `PaperVeilTransition`（`0.36s` 薄宣纸淡入淡出 + `8px` 微浮现），3D 舆图切换大区时加入 `rgba(macroHex, 0.07)` 渐变色温呼吸。
  - 同步收口全站文案，按第三章对照表将后台/工具化语汇全面替换为雅致策展语气。
  - **关键技术守卫**：补充全局 `@media (prefers-reduced-motion: reduce)` CSS 规则，并将 `--ease-curtain: cubic-bezier(0.76, 0, 0.24, 1)`、`--ink-darkroom: #16120e`、`--hairline-crop: rgba(65, 48, 33, 0.42)` 沉淀入 `src/styles/tokens.css`。

### 细节 8｜策展级“私人舆图笔记 & 关联漫游”（Rijksmuseum LOD + 故宫名画记启示）
- **借鉴标杆**：Rijksmuseum *Linked Open Data*“向外无限关联” + 故宫《名画记》“私人藏画馆”。
- **针对现状**：项目已有极具创意的 `SpatialGuestbookLayer`（随处题跋）、`MuseumDossierDrawer` 与 `open_models.json`，但馆舍之间相互孤立，看完一座不知道下一步去哪。
- **具体落地**：
  - 在 `MuseumDossierDrawer.tsx` 底部新增 **“同脉关联 · 顺卷移步”** 三联推荐签条（基于现有 JSON 零成本计算：**同省份 / 同矿彩大区 / 同建馆年代 ±15 年 / 同建筑型制或同为国家一级** 的邻近馆舍，点击即平滑切换下一座档案或飞跃至舆图坐标），打造真正的语义漫游感。
  - 将「随处题跋」在 UI 呈现上升级为**极细朱砂菱形小签/宣纸角签**（默认低饱和静默隐藏文字，悬停才展纸显字），并支持在 `ArchiveView` 或 `Dossier` 中轻点“收入案头”暂存心仪馆舍，联动导出专属的《私人舆图参访单》。

---

## 五、可直接交由前端执行的 Design Tokens 与动效速查表

可直接合并进 `src/styles/tokens.css`：

```css
:root {
  /* 动效曲线（严禁弹性过冲 bounce/spring overshoot） */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);   /* 展品与文字长尾落定 */
  --ease-curtain: cubic-bezier(0.76, 0, 0.24, 1);     /* 双联幕布、灯箱、翻页 */
  --ease-ink-hover: cubic-bezier(0.33, 1, 0.68, 1);   /* 墨晕与细线生长 */

  /* 暗房灯箱专色（仅 Spotlight 模式启用，其余全站坚守暖宣纸底） */
  --darkroom-bg: #16120e;
  --darkroom-vignette: radial-gradient(circle at 50% 48%, #241d17 0%, #14100d 72%, #0e0b09 100%);
  --darkroom-ink: #f3ede1;
  --darkroom-muted: rgba(243, 237, 225, 0.66);

  /* 装裱槽与角标细线 */
  --mat-frame: #f7f3ea;
  --hairline-soft: rgba(65, 48, 33, 0.11);
  --hairline-crop: rgba(65, 48, 33, 0.42);

  /* 空间留白与时长基准 */
  --dur-curtain: 1100ms;
  --dur-view: 380ms;
  --dur-micro: 260ms;
  --dur-plate-zoom: 900ms;
  --measure-editorial: 36em; /* 中文约 30–36 字/行，英文约 65–75 字符/行 */
}

/* 必须添加的无障碍降级 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 改造优先级路线图（建议 3 个迭代批次）

| 批次 | 内容 | 预期体感提升 |
| --- | --- | --- |
| **P0（立竿见影 · 气质跃迁）** | 细节 1（双联揭幕仪式）+ 细节 2（首屏减重静场）+ 细节 7（顶栏精简与策展文案统一） | 打开前 3 秒立刻拥有“博物馆屏息感”，彻底甩掉“工具页/Demo 感” |
| **P1（核心展陈 · 画册质变）** | 细节 3（总录画册跨页版式 + 墨晕悬停）+ 细节 4（Tombstone 题签与比例尺）+ 细节 5（暗房灯箱聚焦与卷帘对比） | 逛 906 座馆舍与 22 座 3D 地标变成翻阅典藏艺术画册与驻足展柜 |
| **P2（叙事深化 · 留存口碑）** | 细节 6（华夏卷册横向手卷）+ 细节 8（同脉关联漫游与案头参访单） | 形成极具辨识度、可传播的东方数字博物策展代表作 |

---

## 六、核验参考来源

- Fondation Cartier × AREA 17（2025 Palais-Royal 迁址与数字重构）：<https://area17.com/> / <https://www.fondationcartier.com/>
- Rijksmuseum Collection Online（2024–2025 Fabrique & Q42，European Design Awards 金奖）：<https://europeandesign.org/> / <https://www.q42.nl/> / <https://www.rijksmuseum.nl/>
- V&A *Explore the Collections* UX 改版研究（2024–2025）：<https://www.vam.ac.uk/>
- Museo del Prado 语义网与数字化架构：<https://www.museodelprado.es/>
- The Met 品牌与混合字体系统：<https://www.metmuseum.org/>
- Mauritshuis 超高清数字体验：<https://www.mauritshuis.nl/>
- MoMA *Virtual Views*：<https://www.moma.org/>
- 北京故宫博物院（数字文物库 / 数字多宝阁 / 名画记 / 全景故宫 / 紫禁城 365）：<https://www.dpm.org.cn/>
- 台北故宫博物院（典藏资料检索 / Open Data / IIIF）与文化部「博物之岛」：<https://www.npm.gov.tw/> / <https://museums.moc.gov.tw/>
- 香港 M+ 博物馆设计解析（Anton & Irene / Thonik / Torchbox）：<https://www.mplus.org.hk/> / <https://www.dutchdesigndaily.com/> / <https://www.commarts.com/>
- teamLab 空间叙事数字生态：<https://www.teamlab.art/>
- Chartogne-Taillet（Immersive Garden，Awwwards / FWA / CSSDA SOTD）：<https://www.awwwards.com/> / <https://www.immersive-g.com/>
- Webby Awards 2024–2025 Cultural Institutions 与 Awwwards 文化获奖参考：<https://www.webbyawards.com/> / <https://www.awwwards.com/>
