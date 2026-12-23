# 《中国博物舆图志》交互声音艺术与共创叙事升级研究

> 角色定位：博物馆交互声音艺术与共创叙事设计师  
> 适用项目：《中国博物舆图志（Atlas des Musées de Chine）》——全中国 34 省区 906 座博物馆三维铜版舆图与共创志  
> 技术约束：**零外部音频文件（0 KB 音轨加载）**，100% 原生 **Web Audio API** 程序化实时合成，可直接演化替代现有 [src/utils/audio.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/utils/audio.ts)。

---

## 一、执行摘要与项目现状审计

### 1.1 研究结论速览
1. **声景范式跃迁**：从当前“单轨粉噪风声 + 通用双振荡器钟声 + 单次白噪刷纸”升级为**「东方五声律制 × 六大物理/模态合成器 × 三重建筑空间混响 × 七色矿彩区域声态」**的零依赖程序化声景引擎。
2. **交互范式跃迁**：借鉴 Chrome Music Lab 的**零摩擦五声保护与画笔联觉**、大英博物馆 *Museum of the World* 的**三维时空耳语分层**、Tate Draw 的**游戏化创作约束与即时上墙仪式**、故宫名画记的**印章考据与私人藏画层次**、以及香港 M+ 的**空间氛围锚点**，将「随处题跋」「共创长卷」「剧情探索」三项已跑通的功能，重构为具有**身体感、空间感、时间残响与策展尊严**的数字艺术装置。

### 1.2 现有代码审计（基线诊断）

| 模块 | 当前实现文件 | 既有亮点 | 距“艺术装置级”的核心缺口 |
| :--- | :--- | :--- | :--- |
| 声景引擎 | [src/utils/audio.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/utils/audio.ts) | 已实现首次点击激活、`masterGain` 淡入淡出、基础粉红噪声风声（LP 340 Hz）、双音敲钟、0.14s 纸刷声。 | 无五声音阶调式体系；无古琴泛音/编钟双音/青铜磬/洞箫气声；无程序化混响 `ConvolverNode`；无笔速映射；无声部并发上限、限幅器及切后台降噪；区域切换无声态差异。 |
| 随处题跋 | [src/components/SpatialGuestbookLayer.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/SpatialGuestbookLayer.tsx) | 全站任意 `(x%, y%)` 落点、5 种传统墨色、显隐开关、SQLite 持久化和「同赏」点赞。 | 仍为普通圆点图钉 + 弹窗表单，缺少**宣纸题签形制、落墨晕开动效、落印音效**；题跋坐标绑定视口而非地图/馆舍语义层；切换页面后历史题跋缺乏“微光呼吸/时空回响”的集体记忆感。 |
| 共创长卷 | [src/components/CoCreateView.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CoCreateView.tsx) | 多人横向接龙长卷 + 个人铜版藏书票工坊 + 朱砂印 + 真实馆影贴图 + PNG 导出。 | `lineTo` 等宽线条缺乏毛笔提按枯润感；画布无实时笔锋声效联觉；长卷卷段为硬切矩形，缺少**传统手卷裱褙接缝（隔水绫、引首、拖尾）**；缺少 Tate Draw 式低门槛创意约束与前人笔迹回放；`stampSeal` 与 `stampMuseumPhoto` 为随机坐标落点，缺乏用户拖拽落印仪式感；区域墨韵选项目前仅列港澳台 4 项，尚未覆盖全中国七色矿彩。 |
| 剧情探索 | [src/components/QuestStoryDrawer.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/QuestStoryDrawer.tsx)、[src/data/questsAndStory.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/data/questsAndStory.ts) | 4 回分支剧情《山海图谱修复师》+ 4 种观览流派 + 6 枚朱砂印信 + 3 条跨全国导览路线。 | 仍为抽屉式卡片阅读，缺乏**书卷展开的视听节拍与角色专属器乐签名**；“盖印领取”缺少印泥压纸物理动效与声效；**数据口径不一致**：`STORY_CHAPTERS` 文中仍写“三百五十七座”（港澳台早期版本口径），`README.md` 与数据集已扩至全中国 **906 座**，且 `seal-explorer` 仍只校验港澳台三地，需要同步升级以保证策展级严谨。 |

---

## 二、全球顶级交互文化网站对标研究

| 案例 | 主创/机构 | 核心声音设计机制 | 核心交互/共创/导览 UX 亮点 | 可迁移至本项目的关键启发 |
| :--- | :--- | :--- | :--- | :--- |
| **Chrome Music Lab**（*Kandinsky* / *Song Maker*） | Google Creative Lab | 原生 Web Audio API 实时程序化合成；采用**五声音阶约束（Pentatonic Constraint）**与量化保护，确保任意随机输入始终悦耳和谐。 | **零摩擦（Zero Friction）**：无登录墙、3 秒内产生感官反馈；**视听联觉**：线条位置/颜色/形态直接映射音高、音色与波纹动画。 | 将共创画布与题跋落点强制锁定至**宫商角徵羽**，无论普通观众如何涂抹或点按，都不会产生刺耳杂音，反而像合奏古曲。 |
| **The Museum of the World** | 大英博物馆 × Google Cultural Institute（Weir+Wong 制作） | 进场即触发随时代深度变化的**低存在感环境声景（Ambient Soundscape）**，并与**策展人音频注解**分层混音，避免语音与环境打架。 | WebGL 构建三维“乐谱五线式（Stave）”跨文明时间轴，节点以光点悬浮；支持按地域/主题/年代横纵向穿梭，呈现“同时代世界横截面”。 | 在本项目的 3D 舆图上叠加**“声态维度”与“时代脉络切换”**：北/南/西/东/港澳台各有底噪微景观，打开馆舍档案时环境声自动闪避（ducking）并轻敲铜磬引出内容。 |
| **Tate Draw** | 英国泰特美术馆 Tate Kids × The Workers | 实体画板与数字墙面结合，强调轻快即时的手势反馈音。 | 摒弃令普通人畏惧的“空白画布”，改用**趣味约束挑战**（*One Long Line* 一笔连成、*Mirror Draw* 镜像对称、*Memory Draw* 限时记忆临摹、*Word Prompt* 题词挑战），并将个人作品**实时投射至公共数字展墙**。 | 为共创长卷加入**「一笔山水（One Long Line）」「青铜对称（Mirror Draw）」「借古开今（临摹残卷线稿）」「题签接龙（随机古诗意象词）」**四种东方版约束模式，大幅降低创作羞怯感。 |
| **故宫名画记** | 故宫博物院（`minghuaji.dpm.org.cn`） | 结合学术讲座与音视频多媒体导览，强调静谧典雅的鉴赏心流。 | 数十亿像素级**无极缩放**，纤毫毕现纸绢纹理与历代玺印；画作上嵌入**精确考古标注点**（典故、人物、递藏印记）；提供**私人藏画馆**与收藏批注沉淀。 | 让「随处题跋」拥有**「展卷观微」式朱批层级**：区分“策展人考据签（金线）”与“观众题跋签（宣纸）”，支持缩放显隐与“私人藏图谱”回看。 |
| **M+ 博物馆** | 香港西九文化区（Anton & Irene 网站 / Studio Earth PWA） | 在影像装置与混合导览中，将声音视为**空间与建筑的锚点（Spatial Anchor）**而非单纯的“读稿配音”。 | 打破千篇一律的“白底黑字”博物馆模板，用**高识别度网格、色彩系统与多语流畅排版**映射物理建筑的工业与都市张力；PWA 导览零阻力切换主题路线与展品编号。 | 沿用本项目既有的七色传统矿彩网格与双细线装帧，使声场也具备“建筑空间感”——故宫/国博是木构大堂混响，敦煌/三星堆是石窟铜厅混响，书斋/藏书票工坊是近场纸匣混响。 |

### 提炼的 5 条博物馆交互声景设计定律
1. **五声和谐定律**：凡由观众自由触发的音符（画笔、点击、题跋、印章）必须量化到五声音阶，杜绝随机不协和。
2. **留白大于填充**：环境声响度严格控制在 `-24 dBFS ~ -18 dBFS` 等效听感以下，音符之间保留呼吸间隙，避免“背景音乐循环疲劳”。
3. **材质拟真锚定**：视觉上是铜版、宣纸、朱砂印泥、青铜器与古建筑，声音上就必须能“听出”纸纤维、丝弦阻尼、合金非谐波与木石混响。
4. **空间映射逻辑**：Y 轴（海拔/纬度/画布高度）→ 音高八度；X 轴（经度/长卷进度）→ 声像（Stereo Pan）与调式色彩；滑动速度（Velocity）→ 滤波截止频率与气声/摩擦强度。
5. **静音同样尊严**：视觉反馈（水墨波纹、印泥扩散、微光脉冲）必须能独立承载全部叙事信息，保证静音、弱听或公共场所浏览依然令人惊艳。

---

## 三、东方律学声学基底：五声音阶（宫商角徵羽）精确频率矩阵

### 3.1 为什么区分三大律制？
中国传统乐理以**三分损益法**（与西方毕达哥拉斯五度相生律原理相同）生律：弦长“损一”（×2/3，频率 ×3/2 升高纯五度）或“益一”（×4/3，频率 ×3/4 降低纯四度），生成顺序为 **宫 → 徵 → 商 → 羽 → 角**。相比现代**十二平均律（ET）**，三分损益法与**纯律（Just Intonation）**在五度、三度与音分色彩上具有微妙的古朴差异：
- **三分损益法**：单旋律与拨弦泛音极明亮、古雅，推荐用于**古琴独奏、题跋落音、单线剧情触发**。
- **纯律**：大三度（5:4）极其纯净无拍频，推荐用于**编钟与洞箫双音持续和鸣（Drone/Pad）**。
- **十二平均律**：转调无偏差，便于**多区域平滑过渡及与通用电子音频接口对齐**。

### 3.2 基准对照表：C4 宫调（宫 = C4 = 261.63 Hz，以 A4 = 440 Hz 校准）

| 阶名 | 唱名/简谱 | 音名 | 三分损益比例 | 三分损益 Hz | 音分 (ΔET) | 纯律比例 | 纯律 Hz | 音分 (ΔET) | 十二平均律 Hz | 音分 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **宫 (Gong)** | Do / 1 | C4 | `1/1` | **261.63** | 0.00c (+0.00c) | `1/1` | **261.63** | 0.00c (+0.00c) | **261.63** | 0c |
| **商 (Shang)** | Re / 2 | D4 | `9/8` | **294.33** | 203.91c (+3.91c) | `9/8` | **294.33** | 203.91c (+3.91c) | **293.66** | 200c |
| **角 (Jue)** | Mi / 3 | E4 | `81/64` | **331.12** | 407.82c (+7.82c) | `5/4` | **327.03** | 386.31c (-13.69c) | **329.63** | 400c |
| **徵 (Zhi)** | Sol / 5 | G4 | `3/2` | **392.44** | 701.96c (+1.96c) | `3/2` | **392.44** | 701.96c (+1.96c) | **392.00** | 700c |
| **羽 (Yu)** | La / 6 | A4 | `27/16` | **441.49** | 905.87c (+5.87c) | `5/3` | **436.04** | 884.36c (-15.64c) | **440.00** | 900c |

> 音分计算公式：$n = 1200 \times \log_2(f_2 / f_1)$。人耳在多音叠加时对角（+7.82c vs -13.69c）与羽（+5.87c vs -15.64c）的差异尤为敏感——这正是古琴单音“清亮峭拔”而纯律合奏“静谧醇厚”的物理根源。

### 3.3 备选雅乐调式：D4 宫调（宫 = D4 = 293.66 Hz，适合清冷金石/西北大漠）

| 阶名 | 音名 | 三分损益 Hz | 纯律 Hz | 十二平均律 Hz |
| :--- | :---: | :---: | :---: | :---: |
| **宫** | D4 | **293.66** | **293.66** | **293.66** |
| **商** | E4 | **330.37** | **330.37** | **329.63** |
| **角** | F♯4 | **371.67** | **367.08** | **369.99** |
| **徵** | A4 | **440.50** | **440.50** | **440.00** |
| **羽** | B4 | **495.56** | **489.44** | **493.88** |

### 3.4 全音域多八度映射表（C2–A6，括号内为三分损益法精确值）

| 八度 | 宫 (C) | 商 (D) | 角 (E) | 徵 (G) | 羽 (A) | 推荐交互用途 |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **第 2 八度** | 65.41 (65.41) | 73.42 (73.58) | 82.41 (82.78) | 98.00 (98.11) | 110.00 (110.37) | 编钟低音基底、朱砂印泥压桌闷响、远山底噪 |
| **第 3 八度** | 130.81 (130.81) | 146.83 (147.16) | 164.81 (165.56) | 196.00 (196.22) | 220.00 (220.75) | 古琴散音低弦、洞箫深沉长音 |
| **第 4 八度** | 261.63 (261.63) | 293.66 (294.33) | 329.63 (331.12) | 392.00 (392.44) | 440.00 (441.49) | **主叙事音区**：编钟主音、题跋落点、洞箫主音、共创画笔中段 |
| **第 5 八度** | 523.25 (523.25) | 587.33 (588.66) | 659.26 (662.24) | 783.99 (784.88) | 880.00 (882.99) | 古琴七徽/五徽泛音、青铜磬、一级博物馆聚焦点 |
| **第 6 八度** | 1046.50 (1046.50) | 1174.66 (1177.32) | 1318.51 (1324.48) | 1567.98 (1569.75) | 1760.00 (1765.97) | 极清亮古琴一徽/四徽泛音、同赏点赞星芒、印信完成 shimmer |

### 3.5 七色传统矿彩 × 区域声态映射表

| 地理片区 | 专属矿彩 | 五声调式重心 | 主导合成器配比 | 空间混响 IR | 环境底噪特征 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 华北 | 宫墙朱 | **C 宫调式**（堂皇庄重） | 编钟正鼓 + 青铜磬 | 太和殿木构（2.3s） | 极低沉木构堂风（LP 240Hz） |
| 东北 | 松烟青 | **A 羽调式**（苍凉清远） | 洞箫长音 + 玉磬 | 石窟/远谷（3.4s） | 松风微吟（BP 320Hz，慢 LFO） |
| 华东 | 天青釉 | **G 徵调式**（明润灵秀） | 古琴泛音 + 宣纸水韵 | 书斋纸匣（0.85s） | 柔和细雨/水面微噪（BP 950Hz） |
| 华中 | 中原赭 | **D 商调式**（雄浑古朴） | 编钟双音 + 散音古琴 | 太和殿木构（2.3s） | 浑厚风沙低频（LP 280Hz） |
| 华南 / 香港 | 维港青 | **E 角调式**（开阔现代） | 泛音琴 + 高通空气感磬 | 木构混响（1.8s） | 柔和潮汐呼吸（0.12Hz LFO 控 LP） |
| 西南 | 青铜翠 | **D 羽调式**（神秘幽古） | 古蜀青铜磬 + 编钟侧鼓 | 石窟青铜厅（3.4s） | 低频青铜共鸣余音 |
| 西北 | 敦煌沙 | **D 商/羽交错**（苍茫丝路） | 洞箫气声 + 远钟泛音 | 石窟青铜厅（3.4s） | 沙风高空微啸（BP 520Hz, Q=2.4） |
| 澳门 / 台湾 | 印泥朱 / 赭石 / 黛绿 | **C 徵/羽调式**（海岛抒情） | 古琴散音 + 海风洞箫 | 书斋/海廊（1.5s） | 黑潮低涌（LP 300Hz，慢呼吸调制） |

---

## 四、零外部音频文件：原生 Web Audio API 声景合成架构

### 4.1 整体 DSP 信号流拓扑

```mermaid
flowchart LR
    subgraph Voices["六大程序化声源（零音频文件）"]
        GQ["古琴泛音/散音<br/>(KS 丝弦 + 泛音节点)"]
        BZ["曾侯乙编钟双音<br/>(Modal + FM)"]
        QG["青铜磬/石磬<br/>(L 型薄板非谐波)"]
        XO["洞箫气声<br/>(粉噪带通 + 正弦)"]
        XP["宣纸/笔锋摩擦<br/>(速度映射颗粒噪声)"]
        SL["朱砂落印 Foley<br/>(低频闷响 + 吸墨分离)"]
    end

    subgraph Spatial["声场塑形层"]
        PAN["StereoPannerNode<br/>(经度/画布 X 坐标)"]
        DRY["Dry Bus (干声)"]
        IR["ConvolverNode<br/>(程序化指数衰减 IR)"]
        WET["Wet Bus (LP 阻尼湿声)"]
    end

    subgraph Master["母线保护与输出"]
        AMB["区域环境底噪总线<br/>(自动闪避 Ducking)"]
        COMP["DynamicsCompressorNode<br/>(柔和防破音限幅)"]
        GAIN["masterGain<br/>(静音/失焦渐隐)"]
        OUT["AudioContext.destination"]
    end

    GQ & BZ & QG & XO & XP & SL --> PAN
    PAN --> DRY --> COMP
    PAN --> IR --> WET --> COMP
    AMB --> COMP
    COMP --> GAIN --> OUT
```

### 4.2 六大东方乐器与材质合成参数全表

#### （1）古琴泛音与散音（Guqin Harmonics & Silk-String Karplus-Strong）
- **声学机理**：古琴面板**十三徽**严格对应琴弦有效长度的简单分数泛音节点（以岳山至龙龈计）：
  - 七徽 `1/2`（第 2 谐波，高八度）；五/九徽 `1/3, 2/3`（第 3 谐波，八度+纯五度）；四/十徽 `1/4, 3/4`（第 4 谐波）；三/六/八/十一徽 `1/5, 2/5, 3/5, 4/5`（第 5 谐波）；二/十二徽 `1/6, 5/6`（第 6 谐波）；一/十三徽 `1/8, 7/8`（第 8 谐波），有意避开不协和的第 7 谐波。
- **泛音合成（清越如珠，用于悬停、微交互、题跋气泡）**：
  - 叠加基频泛音正弦（`ratio = huiHarmonic`, 如 2/3/4）+ 极轻微丝弦擦音瞬态（20ms 带通白噪，中心 `f×1.8, Q=2.5`）+ 轻微木箱“龙池凤沼”共鸣（`peaking 180Hz, Q=3.0, +5dB` + `lowshelf 80Hz, +3dB`）。
  - **包络（ADSR / 指数曲线）**：
    - `Attack`: `0.008 s`（线性至峰值，还原指甲轻挑瞬态）
    - `Decay/Release`: 指数衰减至 `0.0001`，**七徽 `2.8 s` / 五徽 `2.4 s` / 四徽 `1.9 s`**（高频泛音衰变更快）
    - 可选「吟（Yin）」微颤：延迟 `0.25 s` 后叠加 `3.8 Hz`、`±4 cents` 的柔和 LFO。
- **散音/按音拨弦（Karplus-Strong 改良回路，用于剧情切换、大区潜入）**：
  - `DelayNode(delayTime = 1/f)` → `allpass`（丝弦刚度色散：`freq = min(f*3.5, 4200), Q=2.0`）→ `lowpass`（阻尼：`freq = min(f*5, 4000), Q=0.5`）→ `feedbackGain (0.985~0.992)` → 回环 `DelayNode`。
  - 激励源：长度等于 `floor(sampleRate / f)` 的短缓冲，**70% 滤波白噪 + 30% 二次谐波正弦**，配合 `exp(-i / (bufferSize * 0.2))` 包络模拟柔韧丝弦。
  - 绰/注滑音：通过 `delayNode.delayTime.exponentialRampToValueAtTime()` 实现 `0.28 s` 微滑音。

#### （2）曾侯乙编钟双音（Bianzhong Dual-Tone Modal + FM）
- **声学机理**：椭圆/合瓦形截面造就**“一钟双音”**——敲击正面**隧音（正鼓部 `center`）**与侧面**鼓音（侧鼓部 `side`）**激发出两个正交振动模态，音程精确控制在**小三度（`×1.189`）或大三度（`×1.260`）**，通用演示常取 `×1.20`。
- **模态泛音列（Additive Inharmonic Partials）**：
  - `partialRatios = [0.56, 1.00, 1.19, 1.37, 2.75, 4.20]`
  - `partialGains  = [0.50, 1.00, 0.70, 0.40, 0.20, 0.10]`
  - `decaySeconds  = [3.00, 2.50, 2.00, 1.25, 0.75, 0.50]`（高频更快消散，低频“嗡”余韵最长）
- **FM 金属敲击瞬态**：
  - `carrier`: `sine` @ `baseFreq * 2.0`；`modulator`: `triangle` @ `baseFreq * 1.414`（$\sqrt{2}$ 无理比产生青铜粗糙侧带）
  - 调制指数（Mod Index）包络：`baseFreq * 3.5`（0s）→ `0.01`（0.4s 指数衰减）
  - FM 总线包络：`0.22` → `0.0001`（0.8s）
  - 叠加 `4 ms` 木槌撞击滤波噪声（BP `1200 Hz, Q=1.2`）
- **主包络**：`Attack = 0.005 s`，主衰减 `3.5 s`（指数至 `0.0001`）。

#### （3）青铜磬 / 玉石磬（Bronze & Stone Qing Modal Synthesis）
- **声学机理**：L 形自由悬挂薄板打击乐器，非谐波共振峰典型近似为 **`[1.00, 2.76, 5.40]`**（可选添加轻微偏心分叉模态 `1.006` 产生极缓拍频）。
- **材质对比参数**：

| 材质 | 泛音比例 | 初始权重 `A_i` | 衰减时长 `τ_i` | Attack | 听觉气质 | 适用场景 |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **青铜磬** | `[1.0, 2.76, 5.40]` | `[1.0, 0.48, 0.22]` | `[3.2s, 1.1s, 0.42s]` | `0.004s` | 清越凛冽、余音绵长 | 一级博物馆打开、3D 实景切换 |
| **玉石磬** | `[1.0, 2.72, 5.18]` | `[1.0, 0.28, 0.08]` | `[1.4s, 0.45s, 0.16s]` | `0.006s` | 温润古朴、阻尼干净 | 常规馆舍浏览、题跋展开、导览切站 |

#### （4）洞箫气声（Xiao Bamboo Flute + Breath Turbulence）
- **声学机理**：管乐吹口湍流摩擦（`chiff`）叠加温润低谐波正弦管音。
- **节点配置**：
  - 管音层：`sine` 基频（`0.65`）+ `sine` 二次泛音（`0.12`）+ 极弱三次泛音（`0.04`）。
  - 气声层：预生成 2s **粉红噪声**（Paul Kellet 滤波近似，远比白噪声柔和）→ `bandpass`（中心频率锁定在 `f * 1.0 ~ f * 1.5`，`Q = 6.0 ~ 8.5`）。
  - 呼吸起伏：`4.2 Hz` 正弦 LFO 微调基频 `±6 cents` 与气声滤波频率 `±35 Hz`。
- **包络参数**：
  - 气声先起：`Attack = 0.05 s`（形成明显“嘘/chiff”起音），峰值 `0.14` → 维持 `0.05` → `Release = 0.45 s`
  - 管音随入：`Attack = 0.16 s`（柔和涌现）→ `Sustain = 0.72` → `Release = 0.65 s`
- **适用场景**：敦煌/西北/东北/台湾东海岸进入时的远景呼应、剧情新篇章启幕。

#### （5）宣纸翻页与毛笔书写摩擦（Xuan Paper Rustle & Velocity-Mapped Brush）
- **宣纸翻页（Page/Scroll Turn）**：
  - 粉红噪声缓冲 → 双段扫频带通滤波：`1100 Hz → 2400 Hz`（展开纸面）或 `2200 Hz → 900 Hz`（合拢卷页），`Q = 1.1`。
  - 双峰不对称包络：`Attack = 0.04s` → 小峰回落 → `0.18s` 次峰 → `0.38s` 归零（还原手腕捻纸再拂平的两段动作）。
- **毛笔实时摩擦（Co-Create Canvas 持续发声）**：
  - 指针按下即开启循环粉红噪声门限，按实时笔速 $v = \text{clamp}(\text{speed} / 28, 0, 1)$ 映射：
    - `bandpass.frequency = 600 + v * 2200`（慢笔涩滞低沉，疾书飒飒清脆）
    - `bandpass.Q = 1.8 - v * 0.9`
    - `gain = 0.015 + v * 0.09`（笔刷越粗，`freq` 越低沉厚重）
  - 抬笔瞬时以 `0.05s` 释放，并依据收笔点 `y` 坐标轻触发一粒高音区**古琴泛音**作为“飞白余音”。

#### （6）朱砂落印低频闷响（Cinnabar Seal Stamp Foley）
- **三段式物理拟真**：
  1. **案桌压印闷响（0–140ms）**：`sine` 频率 `115 Hz → 52 Hz` 指数下滑，`Attack = 0.003s`，`Decay = 0.14s`。
  2. **印泥纤维微粘剥离（95–155ms）**：极短带通噪声（`2600 Hz, Q = 1.6`），峰值仅 `0.035`，模拟方章离开宣纸时的细微吸附感。
  3. **金石余韵认证（120–1600ms）**：柔和触发一枚 `C5/G5` 纯五度**玉石磬**双音，完成“落定即永恒”的心理奖赏。

### 4.3 零依赖程序化空间混响（ConvolverNode IR）

无需加载任何 `.wav` 脉冲响应文件，仅在初始化时用算法生成双声道指数衰减缓冲：

$$h_c[n] = (2r_n - 1) \cdot \left(1 - \frac{n}{N}\right)^{d} \cdot e^{-\alpha_{\text{hf}}(n)}$$

在真实声学中，早期反射（0–80ms）赋予空间尺寸感，后期散射高频衰减快于低频（空气与木石吸声）。因此我们在 IR 生成时额外叠加 **3~6 条离散早期反射脉冲** 并用一阶低通平滑高频：

| 混响空间预设 | 长度 `duration` | 衰减幂次 `decay` | 高频滚降 `LP Cutoff` | 干湿比 `Wet` | 适用场景 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`study`（书斋纸匣）** | `0.85 s` | `3.2` | `2600 Hz` | `0.18` | 首页、随处题跋、共创画坊近场 |
| **`hall`（太和殿木构）** | `2.30 s` | `2.4` | `2100 Hz` | `0.30` | 全国/华北/华中/维港大堂总览 |
| **`cavern`（石窟青铜厅）** | `3.40 s` | `2.0` | `1750 Hz` | `0.38` | 敦煌/西北、三星堆/西南、东北松烟 |

### 4.4 工程健壮性、性能与无障碍策略
- **浏览器自动播放合规**：严格延迟创建或 `resume()` 至用户第一次交互手势（点击右上角声景按钮或进入按钮），提供“静音开启 / 有声开启”零压迫选择。
- **并发声部上限（Polyphony Cap = 12）**：高频悬停、连续涂抹时使用 `60ms` 节流（throttle）与活跃声部计数器；超出上限时忽略最轻的泛音触发，杜绝音频线程过载爆音。
- **母线限幅（Safety Limiter）**：`DynamicsCompressorNode` 设为 `threshold: -10, knee: 18, ratio: 6, attack: 0.005, release: 0.15`，绝不允许叠加破音。
- **标签页休眠与资源回收**：监听 `document.visibilitychange`，切出标签页时 `masterGain` 0.3s 淡出至 `0`；所有一次性 `OscillatorNode`/`BufferSourceNode` 在 `onended` 回调中主动 `disconnect()` 防止内存泄漏。
- **无障碍与低干扰**：遵循 `prefers-reduced-motion` 并独立保留音效开关；所有关键声音事件（落印、共鸣、新题跋、切换章回）均同步配有纯视觉波纹/微光指示器，确保静音环境下完整叙事。

---

## 五、可直接落地的 TypeScript 核心架构蓝图（零外部依赖）

以下为演化升级 [src/utils/audio.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/utils/audio.ts) 的核心代码骨架（保留原有 `atlasAudio` 单例接口向后兼容，可零痛点渐进接入）：

```typescript
// src/utils/audio.ts — 零依赖原生 Web Audio API 东方博物馆声景引擎蓝图

export type ScaleMode = 'gong' | 'shang' | 'jue' | 'zhi' | 'yu';
export type ReverbRoom = 'study' | 'hall' | 'cavern';
export type TuningSystem = 'pythagorean' | 'just' | 'equal';

// 三大律制相对 C 宫的比例定义（五声音阶：宫 商 角 徵 羽）
const TUNING_RATIOS: Record<TuningSystem, readonly number[]> = {
  pythagorean: [1, 9 / 8, 81 / 64, 3 / 2, 27 / 16], // 三分损益法
  just:        [1, 9 / 8, 5 / 4,   3 / 2, 5 / 3],   // 纯律
  equal:       [1, 2 ** (2 / 12), 2 ** (4 / 12), 2 ** (7 / 12), 2 ** (9 / 12)],
};

const C4 = 261.6256;

export function pentatonicFreq(
  degree: number, // 0=宫, 1=商, 2=角, 3=徵, 4=羽（可跨八度任意整数）
  baseFreq = C4,
  tuning: TuningSystem = 'pythagorean',
): number {
  const octave = Math.floor(degree / 5);
  const step = ((degree % 5) + 5) % 5;
  return baseFreq * TUNING_RATIOS[tuning][step] * Math.pow(2, octave);
}

// 区域调式与空间混响映射（覆盖全国 7 大片区 + 港澳台）
const REGION_ACOUSTIC_MAP: Record<string, { base: number; room: ReverbRoom; rootOffset: number; noiseFreq: number }> = {
  china:        { base: 261.63, room: 'hall',   rootOffset: 0, noiseFreq: 260 },
  north:        { base: 261.63, room: 'hall',   rootOffset: 0, noiseFreq: 240 }, // 宫墙朱 · C宫
  northeast:    { base: 220.00, room: 'cavern', rootOffset: 4, noiseFreq: 320 }, // 松烟青 · A羽
  east:         { base: 261.63, room: 'study',  rootOffset: 3, noiseFreq: 950 }, // 天青釉 · G徵
  central_south:{ base: 293.66, room: 'hall',   rootOffset: 1, noiseFreq: 280 }, // 中原赭 · D商
  south:        { base: 261.63, room: 'hall',   rootOffset: 2, noiseFreq: 420 }, // 维港青 · E角
  southwest:    { base: 293.66, room: 'cavern', rootOffset: 4, noiseFreq: 230 }, // 青铜翠 · D羽
  northwest:    { base: 293.66, room: 'cavern', rootOffset: 1, noiseFreq: 520 }, // 敦煌沙 · D商
  hong_kong:    { base: 261.63, room: 'hall',   rootOffset: 2, noiseFreq: 440 },
  macau:        { base: 261.63, room: 'study',  rootOffset: 3, noiseFreq: 340 },
  taiwan:       { base: 261.63, room: 'study',  rootOffset: 4, noiseFreq: 300 },
};

// 生成 2 秒温暖粉红噪声缓冲（Paul Kellet 滤波近似）
function createPinkNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
  }
  return buf;
}

// 零外部文件程序化混响 IR（含早期反射与低通阻尼）
function createImpulseResponse(ctx: AudioContext, room: ReverbRoom): AudioBuffer {
  const spec = {
    study:  { duration: 0.85, decay: 3.2, lp: 2600 },
    hall:   { duration: 2.30, decay: 2.4, lp: 2100 },
    cavern: { duration: 3.40, decay: 2.0, lp: 1750 },
  }[room];
  const len = Math.floor(ctx.sampleRate * spec.duration);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  const alpha = Math.min(1, (2 * Math.PI * spec.lp) / ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lpState = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, spec.decay);
      const raw = (Math.random() * 2 - 1) * env;
      lpState += alpha * (raw - lpState);
      d[i] = lpState;
    }
    // 早期反射脉冲增强真实建筑尺度感
    const earlyMs = [14, 29, 43, 61, 78];
    earlyMs.forEach((ms, idx) => {
      const pos = Math.floor(((ms + ch * 3.5) / 1000) * ctx.sampleRate);
      if (pos < len) d[pos] += (ch === 0 ? 0.35 : 0.3) * Math.pow(0.72, idx);
    });
  }
  return ir;
}

export class MuseumSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private irCache = new Map<ReverbRoom, AudioBuffer>();
  private enabled = false;
  private activeVoices = 0;
  private currentRegion = 'china';
  private lastBrushTime = 0;

  // 实时毛笔摩擦节点
  private brushSrc: AudioBufferSourceNode | null = null;
  private brushBP: BiquadFilterNode | null = null;
  private brushGain: GainNode | null = null;

  public isEnabled() {
    return this.enabled;
  }

  private ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 18;
    this.limiter.ratio.value = 6;
    this.limiter.attack.value = 0.005;
    this.limiter.release.value = 0.15;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0;

    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 0.85;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.getIR('hall');

    this.wetBus = ctx.createGain();
    this.wetBus.gain.value = 0.30;

    this.dryBus.connect(this.limiter);
    this.convolver.connect(this.wetBus);
    this.wetBus.connect(this.limiter);
    this.limiter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.pinkBuffer = createPinkNoiseBuffer(ctx, 3.0);
    this.startAmbient();

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx || !this.masterGain || !this.enabled) return;
      const target = document.hidden ? 0.0 : 0.34;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
    });
  }

  private getIR(room: ReverbRoom): AudioBuffer {
    if (!this.irCache.has(room) && this.ctx) {
      this.irCache.set(room, createImpulseResponse(this.ctx, room));
    }
    return this.irCache.get(room)!;
  }

  private startAmbient() {
    if (!this.ctx || !this.pinkBuffer || !this.limiter) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 0.7;

    // 极缓慢潮汐呼吸 LFO（0.11 Hz）
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const ambGain = this.ctx.createGain();
    ambGain.gain.value = 0.24;

    src.connect(filter);
    filter.connect(ambGain);
    ambGain.connect(this.limiter);
    src.start();
    lfo.start();
    this.ambientFilter = filter;
  }

  public toggle(): boolean {
    this.ensureContext();
    this.enabled = !this.enabled;
    if (!this.ctx || !this.masterGain) return this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.34 : 0, now, this.enabled ? 0.45 : 0.25);
    if (this.enabled) {
      this.playGuqinHarmonic(pentatonicFreq(5), 0.14, 0); // 轻挑 C5 泛音迎客
    }
    return this.enabled;
  }

  /** 切换地理片区或混响空间 */
  public setRegion(regionKey: string) {
    this.currentRegion = REGION_ACOUSTIC_MAP[regionKey] ? regionKey : 'china';
    if (!this.ctx || !this.convolver || !this.wetBus || !this.ambientFilter) return;
    const cfg = REGION_ACOUSTIC_MAP[this.currentRegion];
    const wetMap: Record<ReverbRoom, number> = { study: 0.18, hall: 0.30, cavern: 0.38 };
    this.convolver.buffer = this.getIR(cfg.room);
    this.wetBus.gain.setTargetAtTime(wetMap[cfg.room], this.ctx.currentTime, 0.5);
    this.ambientFilter.frequency.setTargetAtTime(cfg.noiseFreq, this.ctx.currentTime, 0.6);
  }

  private route(node: AudioNode, pan = 0) {
    if (!this.ctx || !this.dryBus || !this.convolver) return;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    node.connect(panner);
    panner.connect(this.dryBus);
    panner.connect(this.convolver);
    return panner;
  }

  private acquireVoice(durationSec: number): boolean {
    if (!this.enabled || !this.ctx || this.activeVoices >= 12) return false;
    this.activeVoices++;
    setTimeout(() => { this.activeVoices = Math.max(0, this.activeVoices - 1); }, Math.ceil(durationSec * 1000) + 120);
    return true;
  }

  /** 1. 古琴泛音（清越珠圆，适合悬停/题跋气泡/微交互） */
  public playGuqinHarmonic(freq: number, vol = 0.11, pan = 0) {
    if (!this.acquireVoice(2.8) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const body = this.ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 180;
    body.Q.value = 3.0;
    body.gain.value = 5.0;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

    osc.connect(body);
    body.connect(env);
    const panner = this.route(env, pan);
    osc.onended = () => { osc.disconnect(); body.disconnect(); env.disconnect(); panner?.disconnect(); };
    osc.start(now);
    osc.stop(now + 2.7);
  }

  /** 2. 曾侯乙编钟双音（正鼓/侧鼓 + 非谐波模态 + FM 敲击瞬态） */
  public playBianzhong(freq: number, strike: 'center' | 'side' = 'center', vol = 0.14, pan = 0) {
    if (!this.acquireVoice(3.7) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = freq * (strike === 'side' ? 1.2 : 1.0);
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(vol, now + 0.005);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    const panner = this.route(bus, pan);

    const ratios = [0.56, 1.0, 1.19, 1.37, 2.75, 4.2];
    const gains  = [0.50, 1.0, 0.70, 0.40, 0.20, 0.10];
    const decays = [3.00, 2.5, 2.00, 1.25, 0.75, 0.50];

    ratios.forEach((r, i) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * r, now);
      g.gain.setValueAtTime(gains[i] * 0.45, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
      o.connect(g); g.connect(bus);
      o.onended = () => { o.disconnect(); g.disconnect(); };
      o.start(now); o.stop(now + decays[i] + 0.05);
    });

    // FM 青铜冲击侧带
    const car = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const fmG = this.ctx.createGain();
    car.frequency.value = base * 2.0;
    mod.type = 'triangle';
    mod.frequency.value = base * 1.414;
    modG.gain.setValueAtTime(base * 3.2, now);
    modG.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    fmG.gain.setValueAtTime(0.20, now);
    fmG.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    mod.connect(modG); modG.connect(car.frequency); car.connect(fmG); fmG.connect(bus);
    car.onended = () => { car.disconnect(); mod.disconnect(); modG.disconnect(); fmG.disconnect(); bus.disconnect(); panner?.disconnect(); };
    mod.start(now); car.start(now);
    mod.stop(now + 0.85); car.stop(now + 0.85);
  }

  /** 3. 青铜磬 / 玉石磬（L 型薄板非谐波共振） */
  public playQing(freq: number, material: 'bronze' | 'stone' = 'bronze', vol = 0.12, pan = 0) {
    const dur = material === 'bronze' ? 3.2 : 1.5;
    if (!this.acquireVoice(dur + 0.2) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const cfg = material === 'bronze'
      ? { r: [1.0, 2.76, 5.40], a: [1.0, 0.45, 0.20], d: [3.1, 1.1, 0.40], atk: 0.004 }
      : { r: [1.0, 2.72, 5.18], a: [1.0, 0.28, 0.08], d: [1.4, 0.45, 0.16], atk: 0.006 };
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(vol, now);
    const panner = this.route(bus, pan);
    cfg.r.forEach((ratio, i) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.frequency.value = freq * ratio;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(cfg.a[i] * 0.55, now + cfg.atk);
      g.gain.exponentialRampToValueAtTime(0.0001, now + cfg.d[i]);
      o.connect(g); g.connect(bus);
      o.onended = () => { o.disconnect(); g.disconnect(); if (i === 0) { bus.disconnect(); panner?.disconnect(); } };
      o.start(now); o.stop(now + cfg.d[i] + 0.05);
    });
  }

  /** 4. 洞箫气声（粉红噪声吹口湍流 + 温润管音 + 呼吸微颤） */
  public playXiaoNote(freq: number, duration = 2.0, vol = 0.12, pan = 0) {
    if (!this.acquireVoice(duration + 0.8) || !this.ctx || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    const panner = this.route(bus, pan);

    const tone = this.ctx.createOscillator();
    const toneG = this.ctx.createGain();
    tone.type = 'sine';
    tone.frequency.value = freq;
    toneG.gain.setValueAtTime(0.0001, now);
    toneG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.18);
    toneG.gain.setValueAtTime(vol * 0.65, now + duration * 0.7);
    toneG.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 4.2;
    lfoG.gain.value = 1.6;
    lfo.connect(lfoG); lfoG.connect(tone.frequency);

    const breath = this.ctx.createBufferSource();
    breath.buffer = this.pinkBuffer;
    breath.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(freq * 1.45, 2200);
    bp.Q.value = 6.5;
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.0001, now);
    bG.gain.linearRampToValueAtTime(vol * 0.42, now + 0.055); // chiff 起音
    bG.gain.exponentialRampToValueAtTime(vol * 0.14, now + 0.3);
    bG.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    tone.connect(toneG); toneG.connect(bus);
    breath.connect(bp); bp.connect(bG); bG.connect(bus);
    tone.onended = () => { tone.disconnect(); lfo.disconnect(); breath.disconnect(); bp.disconnect(); bus.disconnect(); panner?.disconnect(); };
    tone.start(now); lfo.start(now); breath.start(now);
    tone.stop(now + duration + 0.05); lfo.stop(now + duration + 0.05); breath.stop(now + duration + 0.05);
  }

  /** 5. 宣纸翻页摩擦（向后兼容原 playPaperBrush()） */
  public playPaperTurn(direction: 'open' | 'close' = 'open') {
    if (!this.acquireVoice(0.5) || !this.ctx || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(direction === 'open' ? 1100 : 2200, now);
    bp.frequency.exponentialRampToValueAtTime(direction === 'open' ? 2400 : 900, now + 0.34);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.045);
    env.gain.linearRampToValueAtTime(0.06, now + 0.14);
    env.gain.linearRampToValueAtTime(0.13, now + 0.21);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    src.connect(bp); bp.connect(env);
    const panner = this.route(env, direction === 'open' ? -0.15 : 0.15);
    src.onended = () => { src.disconnect(); bp.disconnect(); env.disconnect(); panner?.disconnect(); };
    src.start(now, Math.random() * 1.5, 0.42);
  }

  /** 6. 朱砂落印（木印闷响 + 印泥分离 + 玉石磬认证） */
  public playSealStamp(pan = 0) {
    if (!this.acquireVoice(1.8) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    const tG = this.ctx.createGain();
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    tG.gain.setValueAtTime(0.0001, now);
    tG.gain.linearRampToValueAtTime(0.26, now + 0.003);
    tG.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    thud.connect(tG);
    const p = this.route(tG, pan);
    thud.onended = () => { thud.disconnect(); tG.disconnect(); p?.disconnect(); };
    thud.start(now); thud.stop(now + 0.18);

    setTimeout(() => this.playQing(pentatonicFreq(5), 'stone', 0.09, pan), 115);
    setTimeout(() => this.playQing(pentatonicFreq(8), 'stone', 0.06, pan * 0.6), 210);
  }

  /** 7. 实时毛笔摩擦（供 CoCreateView pointermove 调用，笔速映射到带通频点与响度） */
  public startBrush() {
    if (!this.enabled || !this.ctx || !this.pinkBuffer) return;
    if (this.brushSrc) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer; src.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.6;
    const g = this.ctx.createGain(); g.gain.value = 0.0;
    src.connect(bp); bp.connect(g); this.route(g, 0);
    src.start();
    this.brushSrc = src; this.brushBP = bp; this.brushGain = g;
  }

  public updateBrush(velocity: number, brushSize: number, canvasYNorm: number) {
    if (!this.ctx || !this.brushBP || !this.brushGain) return;
    const v = Math.max(0, Math.min(1, velocity / 28));
    const sizeFactor = Math.max(0.65, Math.min(1.4, 1.3 - brushSize / 26));
    const now = this.ctx.currentTime;
    this.brushBP.frequency.setTargetAtTime((600 + v * 2100) * sizeFactor, now, 0.03);
    this.brushBP.Q.setTargetAtTime(1.8 - v * 0.85, now, 0.03);
    this.brushGain.gain.setTargetAtTime(0.015 + v * 0.09, now, 0.025);

    // 每隔 180ms 依据画布 Y 坐标轻点一粒古琴泛音，实现 Kandinsky 式东方画音联觉
    if (v > 0.25 && now - this.lastBrushTime > 0.18) {
      this.lastBrushTime = now;
      const deg = Math.round((1 - canvasYNorm) * 9) + 2;
      this.playGuqinHarmonic(pentatonicFreq(deg, REGION_ACOUSTIC_MAP[this.currentRegion].base), 0.035 + v * 0.03, 0);
    }
  }

  public stopBrush(endYNorm = 0.5) {
    if (!this.ctx || !this.brushSrc || !this.brushGain) return;
    const now = this.ctx.currentTime;
    this.brushGain.gain.setTargetAtTime(0, now, 0.04);
    const oldSrc = this.brushSrc;
    setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch {} }, 120);
    this.brushSrc = null; this.brushBP = null; this.brushGain = null;
    const deg = Math.round((1 - endYNorm) * 9) + 3;
    this.playGuqinHarmonic(pentatonicFreq(deg), 0.06, 0); // 收笔“飞白余音”
  }

  // 向后兼容旧接口
  public playChime(freq = 440, vol = 0.07) { this.playQing(freq, 'bronze', vol); }
  public playPaperBrush() { this.playPaperTurn('open'); }
}

export const atlasAudio = new MuseumSoundscape();
```

---

## 六、「随处题跋 + 共创长卷 + 剧情探索」艺术装置级交互升级清单

### 6.1 五项最具艺术感染力的“王牌升级点”（从可用跃升为惊艳）

#### 升级点 1：【听画 · 五声墨韵】画笔与长卷实时视听联觉（Co-Create Synesthesia）
- **借鉴原型**：Chrome Music Lab *Kandinsky*。
- **体验画面**：当观览者在「共创画坊」宣纸上拖笔时，随笔速响起真实的**宣纸纤维沙沙摩擦声**（快疾清脆、慢按涩滞）；同时 Y 轴位置实时驱动**宫商角徵羽古琴泛音**在耳畔轻落，停笔抬腕一瞬荡出一圈水墨晕开的同心微澜与“飞白余音”。展卷浏览前人画段时，左右滑动自带水平声像扫描与对应区域矿彩调式和弦。
- **关键参数**：笔速节流 180ms 触发泛音、`pan = xNorm * 1.4 - 0.7`、`brushSize` 控制带通中心频点偏移、收笔触发 3~5 徽泛音。

#### 升级点 2：【展卷有声 · 裱褙接缝】手卷物理叙事与“鬼笔回放”（Living Handscroll Replay）
- **借鉴原型**：故宫名画记长卷展开感 + Tate Draw 公共上墙仪式感。
- **体验画面**：把当前硬切的矩形 `scroll-tile` 列表改造成**完整传统手卷形制**——卷首配锦缎**引首（Title Silk）**、每两位作者之间自动织入浅青**隔水绫（Silk Spacer）**与细金线、卷尾配**拖尾跋文区**。点开任意前人卷段时，不是看一张冷冰冰的静态 PNG，而是能轻点「**观前人落笔**」，以 2.5 倍速实时重放对方当时的笔画轨迹（前端仅需额外存一份轻量 JSON stroke array，几 KB 即可！）并同步奏出当时的五声泛音序列——**仿佛穿越时空站在前一位旅人肩后看他写完山水。**
- **关键升级**：`scroll_tiles` 表增加可选 `strokes_json` 字段；支持「一笔山水（One Long Line）」「青铜镜像（Mirror Draw）」「古画补白（半透明文物线稿垫底）」三大 Tate Draw 式低门槛约束模式。

#### 升级点 3：【朱批留痕 · 声场题签】随处题跋变身“可听的时空碑林”（Spatial Epigraphy）
- **借鉴原型**：故宫名画记玺印标注 + 大英博物馆 *Museum of the World* 时空光点。
- **体验画面**：告别现代社交软件感的圆点图钉！把每条题跋渲染为**竖排宣纸小签（或微型朱文方印）**，平时如萤火呼吸般半透明浮沉；鼠标掠过时响起一粒轻脆**古琴泛音**（按 X 轴声像定位、按墨色区分音高：朱砂=宫、石青=角、赭石=商、黛绿=徵、松墨=羽）。落笔时播放**先闷响、再吸墨、后玉磬**的完整朱砂盖印三段 Foley，同时纸面扩散一圈 420ms 水墨涟漪（`radial-gradient` + `scale` 动画）。更进一步：提供**「时空漫游」一键串听按钮**，把当前页所有观众留下的题跋如星河巡航般依次点亮、逐条轻奏，变成一场**由陌生观览者共同谱写的古琴即兴曲**。
- **情感峰值**：观众会突然意识到——“我留下的不只是评论，而是这幅中国博物地图上永久发声的一粒音符。”

#### 升级点 4：【四时四音 · 活体印信】《山海图谱修复师》角色声景与“亲手压印”仪式（Diegetic Stamping）
- **借鉴原型**：*Museum of the World* 策展人音频叙事 + 传统金石篆刻礼制。
- **体验画面**：剧情抽屉不再只是“阅读卡片弹窗”，改为**可缓缓展平的竖向折页（Accordion Folio）**，每打开一回自动配以**专属角色器乐签名**（林修远=古琴七徽双音，陈嘉敏=维港青铜磬+潮汐，方伯伦=濠镜低音编钟正/侧鼓，阿浪=黑潮洞箫长吟）。当某枚任务满足条件时，**取消机械的“盖印领取”按钮**，改为让观众**长按印章 0.6s 蓄力**——画面印钮微沉、纸面阴影收紧、听到微弱压纸声；松手瞬间朱砂印泥迸裂般拓印上卷，同步爆发出**低频压桌闷响 + 玉磬双音**，印迹略带真实手工微偏角（`-3° ~ +3°`）与飞白噪点遮罩。
- **数据严谨修正**：同步更新 `questsAndStory.ts` 中的馆舍数量口径（由“三百五十七座”统一至全中国 **906 座 / 34 省区**），并将 `seal-explorer` 拓展至“全国任意 3 大片区或含港澳台”，消除文案与内容割裂。

#### 升级点 5：【全图即琴 · 矿彩移调】3D 舆图“地脉声景”与导览连奏（Cartographic Instrument）
- **借鉴原型**：M+ 空间锚点 + Chartogne-Taillet 地块下潜叙事。
- **体验画面**：在 3D 舆图上穿梭中国七大地理片区时，混响空间与五声调式无缝交叉淡变（华北木构 C 宫、西北石窟 D 商、西南三星堆青铜厅 D 羽、华东书斋 G 徵、维港潮汐 E 角）。鼠标划过**国家一级博物馆**触发清亮**青铜磬**，划过普通馆触发温润**玉石磬**，点击 **★ 3D 地标复刻** 则奏响**曾侯乙编钟双音**（铜版线稿态敲正鼓“隧音”，切到实景材质态敲侧鼓“鼓音”——让“一钟双音”与“一馆双态”形成惊人的概念双关！）。开启 3 条主题导览路线时，沿途迁跃自动连奏该路线专属五声引子乐句。

---

### 6.2 三大模块完整优化清单（P0 / P1 / P2）

#### 模块 A：随处题跋（[SpatialGuestbookLayer.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/SpatialGuestbookLayer.tsx)）
| 优先级 | 编号 | 优化项 | 核心实现要点 | 对应声效/动效 |
| :---: | :---: | :--- | :--- | :--- |
| P0 | A1 | 宣纸题签与方印视觉升级 | 替代圆点图钉，按墨色渲染竖排短签/微型印章，支持悬停展开摘要。 | 悬停按墨色触发对应五声古琴泛音。 |
| P0 | A2 | 落印三段式仪式与涟漪 | 点击留存播放 `playSealStamp()`，并在落点生成 420ms 水墨扩散圆环。 | 115→52Hz 闷响 + 吸墨分离 + 玉石磬双音。 |
| P1 | A3 | 「策展考据签」与「行客题跋签」分层 | 金线框区分官方导览注解与观众留言，支持顶部一键过滤“全部/仅官方/仅同好”。 | 切换图层触发 `playPaperTurn()`。 |
| P1 | A4 | **「题跋弦歌」自动串听模式** | 按钮按时间或 X 坐标依次高亮当前页所有题跋，节奏间隔 900ms 自动播放音符与弹窗预览。 | 构成集体五声古琴即兴曲。 |
| P2 | A5 | 语义锚点增强 | 当处于 `museum_dossier` 视图时，记录 `museum_id` 并确保题跋只在该馆抽屉内精准显示（不漂浮在别馆上）。 | 打开档案时以微弱玉磬提示当前馆“有 N 则前人题跋”。 |
| P2 | A6 | 宣纸“残影”时间衰减 | 超过 30 天的题跋微微泛旧（降低朱砂饱和度 15%、增加微黄纸色），呈现真实历史包浆。 | 无（纯视觉岁月感）。 |

#### 模块 B：共创长卷（[CoCreateView.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CoCreateView.tsx)）
| 优先级 | 编号 | 优化项 | 核心实现要点 | 对应声效/动效 |
| :---: | :---: | :--- | :--- | :--- |
| P0 | B1 | 速度感应毛笔引擎 | 以点间距与时间差实时计算线宽与透明度，起笔圆锋、行笔提按、收笔飞白。 | 绑定 `startBrush / updateBrush / stopBrush` 粉噪摩擦 + 泛音。 |
| P0 | B2 | 全中国七色矿彩升级 | 将区域墨韵选项由 4 项扩展为**宫墙朱/松烟青/天青釉/中原赭/维港青/青铜翠/敦煌沙/印泥朱** 8 色。 | 切换墨色自动试奏该片区主音 + 切换混响 IR。 |
| P0 | B3 | 传统手卷裱褙形制 | 为横向 `scroll-ribbon` 增加引首、隔水绫接缝、细金线压边、卷尾拖尾跋文区。 | 滚动卷轴触发低音量纸面滑动摩擦。 |
| P1 | B4 | **Tate Draw 式创意约束模式** | 新增「一笔山水（禁止抬笔）」「青铜对称（左右镜像）」「古物补白（半透明青铜/建筑线稿垫底）」「意象题词（随机抽取古诗意象）」4 模式。 | 镜像笔触在左右声道对称触发泛音（Stereo Ping-Pong）！ |
| P1 | B5 | **拖拽落印与馆影拼贴** | 把当前 `stampSeal`/`stampMuseumPhoto` 的随机位置改为跟随鼠标/触控预览框，点击“啪”地盖下。 | 盖章触发 `playSealStamp()`，贴馆影触发 `playPaperTurn('open')`。 |
| P2 | B6 | **笔画轨迹记录与「观前人落笔」回放** | 后端 `scroll_tiles` 新增可选 `strokes_json`（坐标+时间戳+色宽），观众点击可 2.5× 速回放前人绘画过程。 | 按录制轨迹同步重播五声古琴序列。 |

#### 模块 C：剧情探索与导览（[QuestStoryDrawer.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/QuestStoryDrawer.tsx)、[questsAndStory.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/data/questsAndStory.ts)）
| 优先级 | 编号 | 优化项 | 核心实现要点 | 对应声效/动效 |
| :---: | :---: | :--- | :--- | :--- |
| P0 | C1 | 文案与数据口径对齐 | 修正 `STORY_CHAPTERS` 中“三百五十七座”旧描述为全中国 **34 省区 906 座**；拓展任务与片区提示衔接中原/西北/西南。 | 维护学术可信度与叙事沉浸感。 |
| P0 | C2 | **长按 0.6s 蓄力压印仪式** | 印信就绪态支持 `onPointerDown` 蓄力微沉缩放，0.6s 触发盖章与飞白朱砂纹理。 | 蓄力压纸低音 → 松手 `playSealStamp()`。 |
| P1 | C3 | 角色专属乐器签名 | 四回人物各自绑定音色动机（古琴/青铜磬/编钟双音/洞箫）。 | 展开章节卡片自动奏出 1.2s 人物短乐句。 |
| P1 | C4 | **导览路线「行脚连奏」转场** | 在 3 条跨全国导览路线点击下一站时，先拉远播放 `playPaperTurn('close')` → 相机飞行 → 抵达奏响 `playBianzhong` 并弹出故事卡。 | 形成“出发—航渡—抵馆—敲钟”电影级四拍。 |
| P2 | C5 | 流派印谱“个人藏图谱”导出 | 完成 4 回剧情后生成一张含流派朱印、个人笔名、已盖印信矩阵与所留题跋摘要的可下载 **PNG 典藏文牒**。 | 生成时播放五声上行琶音（宫→商→角→徵→羽→高宫）。 |
| P2 | C6 | 一钟双音 × 一馆双态彩蛋 | 在 3D 复刻建筑/器物查看器中，“铜版蚀刻线稿”切换至“实景材质”时分别敲击编钟**正鼓隧音**与**侧鼓鼓音**。 | 让文物声学智慧成为 UI 操作的隐秘彩蛋。 |

---

## 七、分阶段实施路线图与验收标准

| 阶段 | 周期建议 | 核心交付物 | 可量化验收指标 |
| :--- | :---: | :--- | :--- |
| **Phase 1：声景内核重构** | 第 1 周 | 用第五节蓝图升级 `src/utils/audio.ts`，接入 `REGION_ACOUSTIC_MAP`、3 种程序化 IR、`playBianzhong / playQing / playGuqinHarmonic / playXiaoNote / playSealStamp / startBrush`。 | 0 外部音频请求（Network 面板 `.mp3/.wav` 为 0）；连续快速点击 50 次不破音、并发严格 ≤ 12；切后台 0.5s 内静音；Chrome/Safari/Firefox 解锁正常。 |
| **Phase 2：P0 视听联觉上线** | 第 2 周 | 完成 A1/A2（宣纸题签+涟漪落印）、B1/B2/B3（提按毛笔+8 色矿彩+裱褙手卷）、C1/C2（数据口径统一+长按盖印）。 | 静音模式依然可凭视觉涟漪/印迹微偏理解全部反馈；有声模式毛笔滑动帧率 ≥ 55 fps；每 1 处剧情任务完成均带触觉式视觉压印反馈。 |
| **Phase 3：装置级灵魂打磨** | 第 3 周 | 上线 A4（题跋弦歌串听）、B4/B5/B6（Tate Draw 约束模式、拖拽落印、观前人落笔回放）、C3/C4/C5/C6（角色签名、导览四拍、典藏文牒导出、一钟双音彩蛋）。 | 随机招募 5 名未接触过本网站的体验者，在无教程引导下 3 秒内触发首个声画反馈，≥ 4 人主动完成至少 1 次题跋或画卷续绘。 |

---

## 八、参考文献与对标来源

1. **Chrome Music Lab** — Google Creative Lab / Chrome Experiments（Web Audio API 零摩擦交互与五声约束联觉）：<https://musiclab.chromeexperiments.com/>（检索来源：Chrome Experiments, Building Beats, YouTube *Kandinsky* 演示）。
2. **The Museum of the World** — The British Museum × Google Cultural Institute（Weir+Wong，WebGL 跨文明时间轴与分层声音设计）：<https://britishmuseum.withgoogle.com/>（检索来源：Google Arts & Culture, *Internet Archaeology* 专题）。
3. **Tate Draw** — Tate Kids × The Workers（*One Long Line* / *Mirror Draw* 游戏化约束与数字墙面共创）：<https://www.tate.org.uk/kids/games-quizzes/tate-draw>（检索来源：Tate, The Workers, De Pass Montgomery）。
4. **故宫名画记** — 故宫博物院（超高清无极缩放、标注点、玺印题跋与私人藏画馆）：<https://minghuaji.dpm.org.cn/>。
5. **M+ 博物馆数字体验** — 西九文化区 M+（Anton & Irene 网格体系、Studio Earth PWA 语音导览、空间音频锚点）：<https://www.mplus.org.hk/>。
6. **声学与乐律理论参考**：
   - 古琴十三徽分数节点与自然泛音（`1/8, 1/6, 1/5, 1/4, 1/3, 2/5, 1/2, 3/5, 2/3, 3/4, 4/5, 5/6, 7/8`）：维基百科「古琴」、台东/灵弦古琴声学解析。
   - 曾侯乙编钟“一钟双音”与椭圆截面振动模态分析：*MAA Journal* / Comuseum / Pavilion & Aria 编钟声学综述。
   - 三分损益法、纯律、十二平均律音分差：维基百科「三分损益法」、*Wikiversity* 律学词条。
   - Karplus-Strong 拨弦物理建模、模态合成（Modal Synthesis）与 `ConvolverNode` 程序化混响：MDN Web Audio API 文档、Chromatone物理建模指南。
