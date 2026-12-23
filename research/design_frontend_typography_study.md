# 高定编辑部字体排印、微交互质感与 Three.js 900+ 点位性能优化研究

> 适用项目：**中国博物舆图志**（`React 19` + `Vite 6` + `TypeScript 5.7` + `Three.js ^0.172.0`）  
> 设计语境：十五世纪铜版舆图 × 宋刻古籍题签 × 当代美术馆画册（Chartogne-Taillet / Fondation Cartier 气质）  
> 文档日期：2026-12-23  
> 调研依据：Google Fonts 变量字体规格、W3C CLREQ（中文排版需求）、MDN / Can I Use 兼容性数据、OpenType 特征规范、WCAG 1.4.4（Adrian Roselli / Max Barvian / Utopia）、Three.js r172 渲染管线规范，并结合当前仓库 `index.html`、`src/styles/tokens.css`、`src/styles/base.css`、`src/styles/luxury.css`、`src/components/CartographicAtlas3D.tsx`、`src/components/ModelViewer3D.tsx` 实况审计。

---

## 0. 当前仓库现状速览（审计发现）

在展开规范前，先标注本仓库中可立即对齐或修正的真实差异：

| 模块 | 当前现状 | 建议改动 |
| --- | --- | --- |
| `index.html` | 已引入 `Cormorant Garamond`、`EB Garamond`、`JetBrains Mono`、`Noto Serif SC`、`Pinyon Script` | **缺少 `Cinzel`**，且 `Noto Serif SC` / `Cormorant Garamond` / `EB Garamond` / `JetBrains Mono` 可改用变量字体范围请求以减少冗余字重文件 |
| `src/styles/tokens.css` | 已定义 `--paper-ivory`、`--ink-espresso`、`--cinnabar`、`--gold-leaf`、`--ease-editorial: cubic-bezier(0.22, 1, 0.36, 1)` | 补充 `--font-display-en`（Cinzel）、`clamp()` 流体字号阶梯、多语义物理缓动曲线与 z-index 层级 Token |
| `src/styles/base.css` | 暂无 `line-break: strict`、`text-spacing-trim`、`hanging-punctuation`、`text-autospace` 与 `@media (prefers-reduced-motion: reduce)` | 接入 W3C CLREQ 排版规则与无障碍动效降级 |
| `src/styles/luxury.css` | `.portal-vertical-colophon` 已有 `writing-mode: vertical-rl`；`.hm-item strong` 已有 `tabular-nums` | 补全 `text-orientation`、`text-combine-upright`（纵中横）、`font-feature-settings: "vrt2" 1, "vpal" 1, "chws" 1` |
| `CartographicAtlas3D.tsx` | 每次 `searchQuery`/`focus`/`activeCategory`/`gradeFilter` 变化都触发整个 `useEffect` 重建 WebGL 场景（第 636 行）；`peaks` 循环内逐峰新建 `ConeGeometry` 与 `EdgesGeometry`（第 122–133 行）；卸载仅调用 `controls.dispose()` 与 `renderer.dispose()`（第 633–634 行）；无 `InstancedMesh`、无 `IntersectionObserver`、无 `visibilitychange` | 拆分为「一次建场 + 增量更新显隐/矩阵/色彩」；900+ 点位改用 `InstancedMesh`；复用山峰几何与线框；补全深层 `dispose()` 与离屏暂停 |
| `ModelViewer3D.tsx` | 第 162 行逐网格 `new THREE.EdgesGeometry(c.geometry, 26)`；卸载仅调用 `controls.dispose()` 与 `renderer.dispose()` | 递归释放模型树内所有几何体、材质、纹理及边缘线缓冲；增加离屏暂停与自适应 DPR |

---

## 一、中英文高定编辑部字体排印系统

### 1.1 六款核心字体：变量轴与加载策略

| 字体 | 角色定位 | Google Fonts 变量轴 (`wght`) | 静态/其他特性 | 加载建议 |
| --- | --- | --- | --- | --- |
| **Noto Serif SC** | 中文正文、标题、竖排题签、展陈叙事 | `200–900`（单轴可变字体） | 无其他轴；简体中文全量字符集庞大，Google Fonts 默认按 `unicode-range` 分片 | 仅按需请求 `300..700` 或可变轴 `200..700`，配合 `font-display: swap` 与指标对齐 fallback |
| **Cormorant Garamond** | 英文展示标题、展品大数字、斜体策展副题 | `300–700`（Roman + Italic 各自独立可变文件） | 细衬线对比度高，小字号易发虚 | 建议 ≥ `18px` 使用；重点加载 `400;500;600` 正斜体 |
| **EB Garamond** | 英文长文、图录注解、历史引文、斜体页脚 | `400–800`（Roman + Italic 各自独立可变文件） | 16 世纪 Garamont 复刻，小字号易读性优于 Cormorant | 用于 `13px–19px` 英文叙事段落与馆史注释 |
| **Pinyon Script** | 极少量花体签记、章回首字装饰、舆图海域注记 | **非可变字体**（仅 Static Regular `400`） | 无 Bold / Italic，禁止浏览器伪粗体 | 设置 `font-weight: 400; font-synthesis: none;`；仅作点缀，勿用于正文或全大写 |
| **Cinzel** | 碑铭式全大写英文栏目标题、馆藏编号前缀、展厅门楣 | `400–900`（单轴可变字体） | 源自罗马一世纪石刻大写体，**小写输入会映射为小型大写（Small Caps）** | 强制 `text-transform: uppercase;` + 宽字距（`0.15em–0.36em`），勿用于长段正文 |
| **JetBrains Mono** | 经纬度坐标、年份区间、馆藏索引号、数据表数字 | `100–800`（Roman + Italic 可变字体） | 天生等宽，支持 `zero`（斜杠零）、`ss01`（经典简化字形） | `400;500` 即可，配合 `tabular-nums` 与 `slashed-zero` |

#### `index.html` 推荐字体加载片段（补入 `Cinzel`）

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<!-- 使用 Google Fonts CSS2 可变轴语法，同时避免给 Pinyon Script 申请不存在的字重 -->
<link
  href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400..700&family=Cormorant+Garamond:ital,wght@0,400..600;1,400..500&family=EB+Garamond:ital,wght@0,400..500;1,400&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@300..700&family=Pinyon+Script&display=swap"
  rel="stylesheet"
/>
```

> **性能与 CLS 防抖提示（Noto Serif SC 分片与 fallback 指标对齐）**  
> 1. Google Fonts 已自动把 `Noto Serif SC` 按常用字频拆分为数十至上百个 `unicode-range` 的 `.woff2` 分片，浏览器只拉取当前页面实际出现的汉字分片。  
> 2. 若后续改为**自托管**（推荐用于国内访问稳定性），务必用 `fonttools` / `cn-font-split` 切片并保留 `unicode-range` + `font-display: swap`，避免单包数 MB 阻塞 LCP。  
> 3. 使用 `size-adjust` + `ascent-override` / `descent-override` / `line-gap-override` 构建零抖动本地 fallback（数值建议用 [Fontaine](https://github.com/unjs/fontaine) 根据最终 WOFF2 度量自动生成并实测微调）：

```css
@font-face {
  font-family: 'Noto Serif SC Fallback';
  src: local('Songti SC'), local('STSong'), local('SimSun'), local('宋体');
  size-adjust: 100%;
  ascent-override: 95%;
  descent-override: 32%;
  line-gap-override: 0%;
}

@font-face {
  font-family: 'Cormorant Garamond Fallback';
  src: local('Georgia'), local('Times New Roman');
  size-adjust: 92%;
  ascent-override: 96%;
  descent-override: 26%;
  line-gap-override: 0%;
}
```

---

### 1.2 最佳字重、字距（Tracking）、行高（Leading）与 OpenType 矩阵

| 排印层级 | 推荐字体栈 | 字重 | 字距 (`letter-spacing`) | 行高 (`line-height`) | OpenType / CSS 细节 |
| --- | --- | --- | --- | --- | --- |
| **主卷封题（中文 H1 / Hero）** | `Noto Serif SC` | `500`（中细显宋刻骨力，忌 `700` 笨重） | `0.10em – 0.16em` | `1.18 – 1.26` | `text-wrap: balance; font-kerning: normal;` |
| **节章标题（中文 H2 / H3）** | `Noto Serif SC` | `500 – 600` | `0.06em – 0.10em` | `1.28 – 1.38` | `line-break: strict;` |
| **中文长文叙事（Body）** | `Noto Serif SC` | `400`（大屏深墨可 `300–400`，小字保 `400` 防发虚） | `0.02em – 0.04em` | `1.72 – 1.85`（每行建议 `28–38` 汉字） | `line-break: strict; text-spacing-trim: space-first;` |
| **中文眉批 / 印签 / 导航** | `Noto Serif SC` | `400 – 500` | `0.18em – 0.28em` | `1.35` | 配合 `1px` 朱砂/古墨细线 |
| **竖排题签（Colophon）** | `Noto Serif SC` | `400` | `0.32em – 0.44em` | `1.65` | `writing-mode: vertical-rl;` 见 1.4 节 |
| **碑铭大写（英文 Eyebrow / 门楣）** | `Cinzel` | `500 – 600`（大图可 `700`） | 大字 `0.15em–0.24em`；小标（11–14px）`0.28em–0.38em` | `1.12 – 1.25` | `text-transform: uppercase; font-variant-numeric: lining-nums;`（`ss01` 可选石刻异体，`ss02` 将小型大写切换为等高大写） |
| **英文画册大标题 / 指标数字** | `Cormorant Garamond` | `400 – 500`（斜体 `400`） | 正体 `-0.01em – 0.02em`；数字 `0`；全大写 `0.12em` | `1.00 – 1.15` | 标题数字用 `lining-nums tabular-nums`；`ss01` 可启用历史展示异体 |
| **英文策展正文 / 图录注释** | `EB Garamond` | `400`（斜体 `400`） | `0.005em – 0.015em` | `1.55 – 1.70`（60–72ch） | 散文年份可用 `oldstyle-nums proportional-nums`；表格用 `lining-nums tabular-nums` |
| **花体签记 / 海域注记** | `Pinyon Script` | `400`（严禁加粗） | `0.01em – 0.03em` | `1.15 – 1.30` | `font-synthesis: none;`；字号建议 ≥ `28px` 以保游丝笔画 |
| **坐标 / 年表 / 索引编号** | `JetBrains Mono` | `400 – 500` | `0.04em – 0.08em` | `1.45` | `font-variant-numeric: tabular-nums slashed-zero;`；若需极简经典零/字形可开 `font-feature-settings: "ss01" 1;` |

> **关键 OpenType 防坑规则**  
> - **优先使用高层属性** `font-variant-numeric` 与 `font-variant-east-asian`，仅在高层属性无法表达（如 `ss01`、`vrt2`、`vpal`、`chws`）时才使用 `font-feature-settings`——因为 `font-feature-settings` 会**覆盖**而非叠加祖先元素设置的特征标签。  
> - `tabular-nums`（`tnum`）配合 `lining-nums`（`lnum`）用于**动态计数、KPI 指标、经纬度、筛选数量**，防止数字跳动造成水平排版抖动；在**文学性散文**（EB Garamond / Cormorant Garamond 段落）中则可用 `oldstyle-nums`（`onum`）融入小写基线。  
> - 在 `Cinzel` 中勿直接靠大小写混排预期，始终显式 `text-transform: uppercase;` 或利用其原生 Small Caps 特性做主次落差。

---

### 1.3 中文标点避头尾、挤压与中西混排（W3C CLREQ + 浏览器兼容性）

根据 W3C 中文排版需求（CLREQ）与 2025–2026 MDN / Can I Use 实况：

| CSS 属性 | 作用 | Chrome / Edge | Safari | Firefox | 策略 |
| --- | --- | --- | --- | --- | --- |
| `line-break: strict` | 严格避头尾禁则（行首禁止 `，。、；：！？）》】」』`，行尾禁止 `（《【「『` 等） | 25+ / 79+ | 8+ | 69+ | **全量启用**（已跨浏览器普及） |
| `overflow-wrap: break-word` | 防止超长英文馆名、URL 撑破双栏画册容器 | 全支持 | 全支持 | 全支持 | 全量启用 |
| `hanging-punctuation: allow-end last` | 行尾标点悬挂至版心之外，使右侧版边笔直如刻本 | **不支持** | **17.4+ 支持** | **不支持** | **渐进增强**（Safari 自动生效，其他浏览器无副作用） |
| `text-spacing-trim: space-first` / `normal` | 压缩连续全角标点与行首/行尾空白（如 `”`，`）`），接近印刷级挤压 | **123+** | **不支持** | **不支持** | **渐进增强**（用 `@supports` 包裹，避免未来引擎差异） |
| `text-autospace: normal` | 中西文、汉字与数字之间自动插入约 `1/4em`（1/8–1/6 视字体度量）呼吸间隙 | **140+**（主要支持基础值 `normal`/`no-autospace`） | **18.4+**（支持扩展关键字） | **145+**（支持扩展关键字） | **渐进增强**；对关键静态标题仍保留手工盘古空距/细空格审校（注：不同资料对 Safari 扩展值支持版本存在差异，实装时以 `@supports (text-autospace: normal)` 探测为准） |

#### 可直接写入 `base.css` 的 CLREQ 核心规范

```css
/* 中文排版基础（编辑部正文 / 档案详单 / 展签） */
.editorial-prose,
[lang='zh-CN'] p {
  font-family: var(--font-serif-cn);
  line-break: strict;
  word-break: normal;
  overflow-wrap: break-word;
  text-wrap: pretty;
  font-kerning: normal;
  text-rendering: optimizeLegibility;
}

/* 渐进增强：Safari 悬挂标点 */
@supports (hanging-punctuation: allow-end) {
  .editorial-prose,
  [lang='zh-CN'] p {
    hanging-punctuation: allow-end last;
  }
}

/* 渐进增强：Chromium 123+ 全角标点挤压 */
@supports (text-spacing-trim: normal) {
  .editorial-prose,
  .tracked-cn {
    text-spacing-trim: space-first; /* 行首开引号/括号左半空压缩 */
  }
}

/* 渐进增强：中西文与数字自动呼吸间距 */
@supports (text-autospace: normal) {
  .editorial-prose {
    text-autospace: normal;
  }
}

/* 避开 <pre>/<code>/等宽数据表内的自动间距与挤压 */
code,
pre,
.mono-data {
  text-autospace: no-autospace;
  text-spacing-trim: space-all;
}
```

---

### 1.4 竖排题签（`writing-mode: vertical-rl`）高定规范

竖排题签是本网站「宋刻古籍 × 铜版画册」辨识度极高的签名元素（对应 `luxury.css` 中的 `.portal-vertical-colophon`）。

**四条铁律：**
1. 使用 **CSS 逻辑属性**（`margin-block-start`、`padding-inline`、`border-block-start`、`inline-size`），切忌把竖排宽度写死为 `width` / `margin-left`。
2. `text-orientation` 选型：
   - 纯汉字 + 少量英文缩写 → `text-orientation: mixed`（汉字直立、英文顺时针 90° 侧卧，符合现代出版规范）；
   - 单字母编号 / 印玺铭文 / 需强制直立 → `text-orientation: upright`；
   - 2–4 位年份、馆号、卷次（如 `15`、`04`、`卷三` 中的阿拉伯数字）→ 用 `<span class="tcy">24</span>` 开启 `text-combine-upright: all`（**纵中横**，仅限 ≤2–3 个半角字符，4 位年份如 `2026` 建议拆成 `二〇二六` 或保持侧卧 `mixed`）。
3. **OpenType 竖排标签冲突警告**：`vert`（竖排字形替换）与 `vrt2`（竖排替换 + 旋转）**不可同时启用**（OpenType 规范明令禁止）。现代浏览器在 `writing-mode: vertical-rl` 下会自动启用 `vert`，仅在需要更紧凑古籍标点节奏时手动叠加 `vpal`（比例竖排度量）与 `chws`（上下文半角挤压）。
4. 移动端降级：小于 `900px` 或高度受限时，切换回 `writing-mode: horizontal-tb`（或如现状隐藏装饰副签），绝不造成竖向溢出裁切。

```css
/* 竖排古籍题签（可直接增强 luxury.css 的 .portal-vertical-colophon） */
.vertical-colophon {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-family: var(--font-serif-cn);
  font-weight: 400;
  font-size: var(--text-label);
  line-height: 1.7;
  letter-spacing: 0.34em;
  line-break: strict;
  color: rgba(65, 48, 33, 0.62);
  padding-inline: 14px;   /* 竖排下 inline = 上下方向 */
  padding-block: 8px;     /* 竖排下 block = 左右方向 */
  border-block-start: 1px solid rgba(158, 61, 48, 0.45); /* 竖排 vertical-rl 下 block-start = 右侧朱线 */
  /* 注意：不要同时写 "vert" 与 "vrt2" */
  font-feature-settings: "vrt2" 1, "vpal" 1, "chws" 1;
}

/* 纯直立碑文 / 单字印签变体 */
.vertical-colophon--upright {
  text-orientation: upright;
  letter-spacing: 0.24em;
}

/* 纵中横：仅用于 2 位以内数字（如卷号、日序） */
.tcy {
  text-combine-upright: all;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 900px) {
  .vertical-colophon--responsive {
    writing-mode: horizontal-tb;
    letter-spacing: 0.22em;
    border-block-start: none;
    border-block-end: 1px solid rgba(158, 61, 48, 0.35);
    padding-inline: 0;
    padding-block: 6px;
  }
}
```

---

### 1.5 优雅流体缩放公式（`clamp()` + WCAG 1.4.4 合规检验）

**线性插值公式**（视口从 `W_min = 375px` 平滑缩放至 `W_max = 1440px`，根字号 `1rem = 16px`，`ΔW = 1065px`）：

$$\text{slope} = \frac{S_{\max} - S_{\min}}{W_{\max} - W_{\min}}, \quad \text{preferred} = \underbrace{\frac{S_{\min} - \text{slope} \cdot W_{\min}}{16}}_{\text{rem 截距，保障用户缩放}} + \underbrace{(\text{slope} \times 100)}_{\text{vw 斜率}}$$

**WCAG 1.4.4（200% 缩放无障碍准则，Adrian Roselli / Max Barvian / Utopia 结论）**：
- 若 `vw` 斜率过大（`S_max / S_min > 2.5`），浏览器缩放到 200% 时布局视口减半，可能导致最终字号增长不足 2× 甚至停滞。
- 经验安全红线：**所有 `clamp()` 字号比值均保持 `S_max ≤ 2.5 × S_min`**，且截距必须使用 **`rem`** 而非 `px`，以尊重用户在浏览器中修改的默认字号。
- 以下全部数值已由脚本精确验算，`ratio` 均在 `1.08× – 2.00×` 安全区间内：

```css
/* 可直接合并入 src/styles/tokens.css 的流体排印 Token（375px → 1440px，全部通过 2.5x 安全比校验） */
:root {
  --font-display-en: 'Cinzel', 'Cormorant Garamond', Georgia, serif;
  --font-serif-cn: 'Noto Serif SC', 'Noto Serif SC Fallback', 'Songti SC', 'STSong', serif;
  --font-serif-en: 'Cormorant Garamond', 'Cormorant Garamond Fallback', 'EB Garamond', Georgia, serif;
  --font-reading-en: 'EB Garamond', 'Cormorant Garamond', Georgia, serif;
  --font-serif: var(--font-serif-en), var(--font-serif-cn);
  --font-script: 'Pinyon Script', 'Cormorant Garamond', Georgia, serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  /* Fluid Type Scale (WCAG 1.4.4 Safe: Max/Min <= 2.00x <= 2.50x) */
  --text-display-hero: clamp(2.1250rem, 1.3768rem + 3.1925vw, 4.2500rem); /* 34px -> 68px, 2.00x */
  --text-display-h1:   clamp(1.6250rem, 1.1408rem + 2.0657vw, 3.0000rem); /* 26px -> 48px, 1.85x */
  --text-title-h2:     clamp(1.3750rem, 1.1109rem + 1.1268vw, 2.1250rem); /* 22px -> 34px, 1.55x */
  --text-title-h3:     clamp(1.1250rem, 0.9930rem + 0.5634vw, 1.5000rem); /* 18px -> 24px, 1.33x */
  --text-lead:         clamp(1.0000rem, 0.9120rem + 0.3756vw, 1.2500rem); /* 16px -> 20px, 1.25x */
  --text-body:         clamp(0.9375rem, 0.8935rem + 0.1878vw, 1.0625rem); /* 15px -> 17px, 1.13x */
  --text-caption:      clamp(0.7812rem, 0.7592rem + 0.0939vw, 0.8438rem); /* 12.5px -> 13.5px, 1.08x */
  --text-label:        clamp(0.6562rem, 0.6342rem + 0.0939vw, 0.7188rem); /* 10.5px -> 11.5px, 1.10x */
  --text-metric-hero:  clamp(1.7500rem, 1.2218rem + 2.2535vw, 3.2500rem); /* 28px -> 52px, 1.86x */

  /* Tracking tokens */
  --track-cinzel-lg: 0.20em;
  --track-cinzel-sm: 0.32em;
  --track-cn-display: 0.12em;
  --track-cn-body: 0.03em;
  --track-cn-seal: 0.24em;
}
```

---

## 二、高级创意网站微交互与质感组件

### 2.1 物理缓动曲线系统与 `@media (prefers-reduced-motion)` 无障碍规范

避免默认 `ease` / `ease-in-out` 的机械感，为宣纸、铜版、朱砂印泥与罗盘指针建立统一物理隐喻曲线：

```css
:root {
  /* 主编辑部缓动：起笔果断、收锋修长（兼容项目现有 --ease-editorial） */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  /* 宣纸洇墨：极快初扩后长时间柔缓渗开 */
  --ease-ink-bloom: cubic-bezier(0.16, 1, 0.3, 1);
  /* 帷幕/抽屉推开：加减速对称、沉稳庄重（宣纸翻页 / 图录展开） */
  --ease-curtain-sweep: cubic-bezier(0.77, 0, 0.175, 1);
  /* 铜版落压：克制的轻阻尼回弹，适合磁性吸附 / 印章点击 */
  --ease-compass-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  /* 退场收敛：快速干脆不拖泥带水 */
  --ease-paper-exit: cubic-bezier(0.6, 0.04, 0.98, 0.34);

  /* 时长阶梯 */
  --dur-micro: 180ms;
  --dur-hover: 280ms;
  --dur-panel: 520ms;
  --dur-transition: 880ms;
  --dur-curtain: 1100ms;
}

/* 严格无障碍动效降级：尊重系统「减少动态效果」设置 */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  .ink-cursor-root {
    display: none !important;
  }

  .has-ink-cursor,
  .has-ink-cursor a,
  .has-ink-cursor button,
  .has-ink-cursor [role='button'] {
    cursor: auto !important;
  }

  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none !important;
  }
}
```

#### React 19 无障碍感知 Hook（`usePrefersReducedMotion.ts`）

```tsx
import { useEffect, useState } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
```

---

### 2.2 自定义磁性罗盘光标（Editorial Ink Reticle / Circular Compass Cursor）

**设计细节**：
- 仅在 **精细指针设备** `(hover: hover) and (pointer: fine)` 且未开启 `prefers-reduced-motion` 时激活；触控屏（手机/平板）及无鼠标设备**完全不渲染 DOM、不接管 `cursor: none`**。
- **零 React 帧级重渲染**：位置与阻尼插值完全通过 `useRef` + `requestAnimationFrame` 直接写 `style.transform = translate3d(...)`，仅在悬停标签切换时修改 `data-state` 属性。
- **磁性吸附**：任意按钮/链接挂载 `data-magnetic` 即可把外环微弱牵引向元素中心（系数 `0.22–0.32`），不破坏点击热区。
- **上下文提示签**：通过声明式 `data-cursor="explore" | "rotate" | "ink"` 自动显示中文微标 `探索 / 旋转 / 落笔`（外圈朱砂/古墨细线罗盘展开至 `68px` 并微旋 45°）。
- **输入控件兼容**：悬停在 `<input>` / `<textarea>` / `<select>` 上时自动隐退恢复原生 I-beam，保证编辑体验。

#### `InkReticleCursor.css`

```css
/* 仅精细鼠标设备隐藏原生光标；在 JS 挂上 .has-ink-cursor 后才生效，防止 JS 失败失焦 */
@media (hover: hover) and (pointer: fine) {
  .has-ink-cursor,
  .has-ink-cursor a,
  .has-ink-cursor button,
  .has-ink-cursor [data-cursor] {
    cursor: none;
  }

  .has-ink-cursor input,
  .has-ink-cursor textarea,
  .has-ink-cursor select,
  .has-ink-cursor [contenteditable='true'] {
    cursor: text;
  }
}

.ink-cursor-root {
  position: fixed;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  z-index: 9999;
  pointer-events: none;
  contain: layout style;
}

.ink-cursor-dot {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cinnabar);
  transform: translate3d(-50%, -50%, 0);
  transition: opacity var(--dur-micro) ease, transform var(--dur-micro) var(--ease-editorial);
}

.ink-cursor-ring {
  position: absolute;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(43, 33, 24, 0.42);
  background: rgba(252, 250, 245, 0.02);
  transform: translate3d(-50%, -50%, 0);
  will-change: transform;
  transition:
    width var(--dur-hover) var(--ease-editorial),
    height var(--dur-hover) var(--ease-editorial),
    border-color var(--dur-hover) ease,
    background-color var(--dur-hover) ease,
    opacity var(--dur-micro) ease;
}

/* 十字罗盘星刻度（极细古铜线） */
.ink-cursor-ring::before,
.ink-cursor-ring::after {
  content: '';
  position: absolute;
  background: rgba(158, 61, 48, 0.55);
  transition: transform var(--dur-hover) var(--ease-editorial), opacity var(--dur-micro) ease;
}
.ink-cursor-ring::before {
  width: 1px;
  height: 5px;
  top: -3px;
}
.ink-cursor-ring::after {
  width: 5px;
  height: 1px;
  right: -3px;
}

.ink-cursor-label {
  font-family: var(--font-serif-cn);
  font-size: 10px;
  letter-spacing: 0.2em;
  text-indent: 0.2em; /* 补偿末尾 letter-spacing 以真居中 */
  color: var(--paper-ivory);
  opacity: 0;
  transform: scale(0.86);
  transition: opacity var(--dur-micro) ease, transform var(--dur-hover) var(--ease-editorial);
  white-space: nowrap;
}

/* 悬停态：常规链接 / 按钮 */
.ink-cursor-root[data-state='hover'] .ink-cursor-ring {
  width: 48px;
  height: 48px;
  border-color: var(--cinnabar);
  background: rgba(158, 61, 48, 0.06);
}

/* 语义态：探索 / 旋转 / 落笔 */
.ink-cursor-root[data-state='labeled'] .ink-cursor-ring {
  width: 68px;
  height: 68px;
  border-color: var(--cinnabar);
  background: rgba(43, 33, 24, 0.88);
  backdrop-filter: blur(2px);
}
.ink-cursor-root[data-state='labeled'] .ink-cursor-dot {
  opacity: 0;
}
.ink-cursor-root[data-state='labeled'] .ink-cursor-label {
  opacity: 1;
  transform: scale(1);
}
.ink-cursor-root[data-state='labeled'] .ink-cursor-ring::before,
.ink-cursor-root[data-state='labeled'] .ink-cursor-ring::after {
  opacity: 0;
}

/* 输入框 / 移出窗口 / 触控 */
.ink-cursor-root[data-hidden='true'] .ink-cursor-dot,
.ink-cursor-root[data-hidden='true'] .ink-cursor-ring {
  opacity: 0;
}

/* 按下回弹反馈（使用独立 CSS scale 属性，避免与 JS 内联 transform 冲突） */
.ink-cursor-root[data-down='true'] .ink-cursor-ring {
  scale: 0.88;
}
```

#### `InkReticleCursor.tsx`

```tsx
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const CURSOR_LABELS: Record<string, string> = {
  explore: '探索',
  rotate: '旋转',
  ink: '落笔',
  read: '展读',
};

export function InkReticleCursor() {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduced) return;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fineMq.matches) return;

    const root = rootRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!root || !dot || !ring || !label) return;

    document.documentElement.classList.add('has-ink-cursor');
    root.dataset.hidden = 'true';

    let tx = -100, ty = -100; // target
    let rx = -100, ry = -100; // lerped ring
    let rafId = 0;
    let running = false;

    const tick = () => {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      if (Math.abs(tx - rx) > 0.1 || Math.abs(ty - ry) > 0.1) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const ensureLoop = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        root.dataset.hidden = 'true';
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) {
        root.dataset.hidden = 'true';
        return;
      }
      root.dataset.hidden = 'false';

      // 原点紧贴真实鼠标，避免拖滞感
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;

      const cursorEl = target?.closest<HTMLElement>('[data-cursor]');
      const magneticEl = target?.closest<HTMLElement>('[data-magnetic]');
      const interactiveEl = target?.closest('a, button, [role="button"]');

      if (magneticEl) {
        const rect = magneticEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        tx = e.clientX + (cx - e.clientX) * 0.28;
        ty = e.clientY + (cy - e.clientY) * 0.28;
      } else {
        tx = e.clientX;
        ty = e.clientY;
      }

      if (cursorEl) {
        const key = cursorEl.dataset.cursor ?? '';
        const text = CURSOR_LABELS[key] ?? key;
        if (text) {
          label.textContent = text;
          root.dataset.state = 'labeled';
        } else {
          root.dataset.state = 'hover';
        }
      } else if (interactiveEl) {
        root.dataset.state = 'hover';
      } else {
        root.dataset.state = 'idle';
      }

      ensureLoop();
    };

    const onDown = () => { root.dataset.down = 'true'; };
    const onUp = () => { root.dataset.down = 'false'; };
    const onLeave = () => { root.dataset.hidden = 'true'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('has-ink-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <div ref={rootRef} className="ink-cursor-root" data-state="idle" aria-hidden="true">
      <div ref={dotRef} className="ink-cursor-dot" />
      <div ref={ringRef} className="ink-cursor-ring">
        <span ref={labelRef} className="ink-cursor-label" />
      </div>
    </div>
  );
}
```

> 使用示例：`<button data-magnetic data-cursor="explore">入图</button>`、3D 画布 `<div data-cursor="rotate" />`、留言卷 `<button data-cursor="ink">落笔题跋</button>`。

---

### 2.3 宣纸水墨开屏幕布（Non-blocking Progressive Ink Curtain）

**核心架构原则**：
- **绝不阻塞首屏 LCP 与爬虫/可访问性**：正文 DOM 从第 0 帧即完整挂载；幕布只是 `position: fixed; inset: 0` 的可退场覆盖层，并且设置了 `maxTimeoutMs = 1800` 兜底，即使字体/资源在弱网下超时也必须揭幕。
- **同会话防打扰**：通过 `sessionStorage` 记录首次揭幕，回退/切换路由不重复播全屏动画。
- **宣纸肌理**：用复用项目已有的低成本 SVG 分形噪点（或静态微纹理）叠合双层 `clip-path`（非实时全屏逐帧 `feDisplacementMap`，避免首帧 CPU 掉帧），以 `transform` / `clip-path` / `opacity` 仅走合成层动画。

#### `InkCurtainPreloader.tsx` + CSS

```css
.ink-curtain {
  position: fixed;
  inset: 0;
  z-index: 950;
  display: grid;
  place-items: center;
  background: var(--paper-ivory);
  clip-path: inset(0 0 0 0);
  transition: clip-path var(--dur-curtain) var(--ease-curtain-sweep), opacity 0.4s ease;
  will-change: clip-path, opacity;
}

/* 淡墨扫过后的边缘阴影线 */
.ink-curtain::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 48%, rgba(237, 224, 196, 0.55) 0%, transparent 62%);
  pointer-events: none;
}

.ink-curtain__colophon {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  color: var(--ink-espresso);
}

.ink-curtain__seal {
  writing-mode: vertical-rl;
  font-family: var(--font-serif-cn);
  font-size: var(--text-title-h3);
  letter-spacing: 0.42em;
  line-height: 1.4;
}

.ink-curtain__rule {
  width: 1px;
  height: 44px;
  background: var(--cinnabar);
  transform-origin: top;
  animation: curtainRuleDraw 0.9s var(--ease-ink-bloom) both;
}

.ink-curtain[data-phase='opening'] {
  clip-path: inset(0 0 100% 0);
  pointer-events: none;
}

@keyframes curtainRuleDraw {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}
```

```tsx
import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const SESSION_KEY = 'atlas_ink_curtain_seen';

export function InkCurtainPreloader({ maxWaitMs = 1800 }: { maxWaitMs?: number }) {
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<'closed' | 'opening' | 'gone'>(() => {
    if (typeof window === 'undefined') return 'gone';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'gone';
    return sessionStorage.getItem(SESSION_KEY) ? 'gone' : 'closed';
  });

  useEffect(() => {
    if (reduced || phase !== 'closed') return;
    let alive = true;
    const finish = () => {
      if (!alive) return;
      sessionStorage.setItem(SESSION_KEY, '1');
      setPhase('opening');
      window.setTimeout(() => alive && setPhase('gone'), 1120);
    };

    const timer = window.setTimeout(finish, maxWaitMs);
    const minPause = new Promise((r) => window.setTimeout(r, 420));
    const fontsReady = document.fonts?.ready ?? Promise.resolve();

    Promise.all([minPause, fontsReady]).then(() => {
      window.clearTimeout(timer);
      finish();
    });

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [maxWaitMs, phase, reduced]);

  if (phase === 'gone') return null;

  return (
    <div
      className="ink-curtain"
      data-phase={phase}
      role="status"
      aria-live="polite"
      aria-label="正在展开舆图"
    >
      <div className="ink-curtain__colophon">
        <div className="ink-curtain__rule" />
        <div className="ink-curtain__seal">中国博物舆图志</div>
      </div>
    </div>
  );
}
```

---

### 2.4 细腻页面切换过渡（Paper Flip / Ink Wash Cross-fade）

推荐优先采用浏览器原生 **View Transitions API**（`document.startViewTransition`），并在不支持的浏览器（或用户开启 `prefers-reduced-motion`）时优雅回退到直接状态切换或 CSS `fadeSlideUp`。

> **SVG 水墨滤镜性能提醒**：`feTurbulence` + `feDisplacementMap` 在全屏分辨率下计算开销较高，切勿常驻挂在静态正文容器上；仅在 `::view-transition-new` 的 `0.6–0.9s` 动画期间激活（或仅用于局部抽屉/章节卡片转场），动画结束即自动剥离滤镜回到清晰栅格化渲染。

```html
<!-- 置于 App 根部隐藏 SVG，仅转场瞬间引用 -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="ink-wash-edge" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
</svg>
```

```css
/* 默认退场：微弱压暗、纸张略退（Paper Cross-fade） */
::view-transition-old(root) {
  animation: paperFadeOut 0.42s var(--ease-editorial) both;
}

/* 新页进场：水墨晕染圆扩揭幕（Ink Wash Reveal） */
::view-transition-new(root) {
  animation: inkWashReveal 0.82s var(--ease-ink-bloom) both;
}

@keyframes paperFadeOut {
  from { opacity: 1; transform: translateY(0) scale(1); }
  to   { opacity: 0.15; transform: translateY(-8px) scale(0.992); }
}

@keyframes inkWashReveal {
  0% {
    opacity: 0.25;
    clip-path: circle(0% at 50% 42%);
    filter: url(#ink-wash-edge);
  }
  70% {
    opacity: 1;
    filter: url(#ink-wash-edge);
  }
  100% {
    opacity: 1;
    clip-path: circle(145% at 50% 42%);
    filter: none;
  }
}

/* 可选：单页翻卷感（Paper Flip）用于章回/档案卡切换 */
.paper-flip-stage {
  perspective: 1800px;
}
.paper-flip-enter {
  transform-origin: left center;
  animation: paperFlipIn 0.68s var(--ease-curtain-sweep) both;
}
@keyframes paperFlipIn {
  from { opacity: 0; transform: rotateY(-12deg) translateX(18px); }
  to   { opacity: 1; transform: rotateY(0deg) translateX(0); }
}
```

#### 安全封装工具（`transitionView.ts`）

```ts
export function transitionView(updateDOM: () => void): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (prefersReduced || typeof doc.startViewTransition !== 'function') {
    updateDOM();
    return;
  }

  doc.startViewTransition(() => {
    updateDOM();
  });
}
```

---

## 三、Three.js r172 渲染 900+ 博物馆点位与复杂建筑性能优化实战

针对当前仓库 `three@^0.172.0` 的 `CartographicAtlas3D.tsx` 与 `ModelViewer3D.tsx`，将 900+ 独立 `Mesh` 点位及山川铜版线框降至 **个位数 Draw Calls**、零泄漏且移动端不发烫。

### 3.1 `InstancedMesh` 渲染 900+ 点位（含筛选不重建 WebGL 上下文 + `instanceId` 拾取）

**黄金法则**：
- 按「造型类别」而非「每个博物馆」拆分 `InstancedMesh`（例如：① 普通馆点柱础/钉头、② 国家一级/地标馆宝顶、③ 选中/高亮光环），**900+ 馆点总 Draw Calls = 2～3 次**，而非 900～2700 次。
- **严禁把 `searchQuery`/`activeCategory`/`gradeFilter` 放进重建 `WebGLRenderer` 的 `useEffect` 依赖数组**！改用独立 `useEffect` 更新实例缩放（过滤隐藏的点位把 scale 设为 `0`）或色彩（`setColorAt`），并置 `instanceMatrix.needsUpdate = true` / `instanceColor.needsUpdate = true`。
- 使用 **`setColorAt` 需注意**：若创建材质时设置了 `vertexColors: true`，请勿与 `instanceColor` 混用；`InstancedMesh` 的标准材质（如 `MeshStandardMaterial` / `MeshBasicMaterial`）**无需开启 `vertexColors: true`** 即可读取 `instanceColor`。
- 修改实例位置后调用 `instancedMesh.computeBoundingSphere()`（Three.js r172 支持），保证视锥剔除（Frustum Culling）与 Raycaster 边界精准。

```ts
import * as THREE from 'three';

interface MuseumPin {
  id: string;
  x: number;
  y: number;
  z: number;
  color: number;
  scale: number;
  visible: boolean;
}

export function createInstancedPins(maxCount: number) {
  const baseGeo = new THREE.CylinderGeometry(0.06, 0.085, 0.34, 8);
  baseGeo.translate(0, 0.17, 0);

  // 注意：使用 setColorAt 时保持 baseColor 为 0xffffff，且不要设置 vertexColors: true
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.12,
  });

  const mesh = new THREE.InstancedMesh(baseGeo, baseMat, maxCount);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  function syncPins(pins: MuseumPin[]) {
    mesh.count = pins.length;
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      const s = p.visible ? p.scale : 0; // 零缩放隐藏，零重建
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHex(p.color);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }

  return { mesh, syncPins };
}

// Raycasting 拾取：直接从 intersection.instanceId 反查 pins[instanceId]
function pickMuseumIndex(
  raycaster: THREE.Raycaster,
  pointerNDC: THREE.Vector2,
  camera: THREE.Camera,
  instancedMesh: THREE.InstancedMesh
): number | null {
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(instancedMesh, false);
  if (hits.length === 0 || hits[0].instanceId === undefined) return null;
  return hits[0].instanceId;
}
```

---

### 3.2 `EdgesGeometry` 复用与避坑（重要纠正：`InstancedMesh` 不支持 `gl.LINES`！）

> [!WARNING]
> **常见误区**：`THREE.InstancedMesh` 继承自 `THREE.Mesh`，底层硬编码以 `gl.TRIANGLES` 渲染，**不能**把 `EdgesGeometry` + `LineBasicMaterial` 直接传给 `new THREE.InstancedMesh(...)` 期待画线！

**铜版线框正确复用方案（三选一，按场景选型）**：

1. **静态地形/山脉/底座（如 `CartographicAtlas3D.tsx` 的 `addMountainRange`）**：
   - 共享**单个单位几何体** `const unitCone = new THREE.ConeGeometry(1, 1, 5)` + **单个边缘几何体** `const unitEdges = new THREE.EdgesGeometry(unitCone, 16)`；
   - 若山峰完全静态且数量大（如百余座），在克隆后应用矩阵变换并用 `mergeGeometries`（来自 `three/examples/jsm/utils/BufferGeometryUtils.js`）合并成 **1 个 `Mesh` + 1 个 `LineSegments`**，Draw Call 降为 2。
2. **需要 900+ 个动态变换的 1px 铜版边线 → `InstancedBufferGeometry` + `LineSegments` + `ShaderMaterial`**：
   - 因 WebGL 顶点属性槽最大为 `vec4`，手动将每个实例的 `mat4` 拆成 4 个 `InstancedBufferAttribute`（`iMat0..iMat3`，`itemSize = 4`），零兼容性隐患，1 次 Draw Call 绘制 900+ 组 `EdgesGeometry`！
3. **需要 >1px 粗细可控的抗锯齿建筑轮廓线 → `LineSegments2` / `LineSegmentsGeometry` + `LineMaterial`**（位于 `three/examples/jsm/lines/`）：
   - 底层已用 `InstancedBufferGeometry` 将线条三角化，绕开 WebGL `gl.LINES` 在绝大多数 GPU 上锁定 `1px` 宽度的硬件限制（注意 `LineMaterial` 需在 resize 时同步 `resolution.set(w, h)`）。

```ts
// 方案 2：真正可用的 1 Draw Call 实例化 EdgesGeometry（gl.LINES）
export function createInstancedEdges(
  baseGeometry: THREE.BufferGeometry,
  matrices: THREE.Matrix4[],
  edgeThresholdDeg = 16,
  colorHex = 0x3f3227,
  opacity = 0.28
): THREE.LineSegments {
  const srcEdges = new THREE.EdgesGeometry(baseGeometry, edgeThresholdDeg);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', srcEdges.getAttribute('position').clone());
  srcEdges.dispose(); // 及时释放临时 EdgesGeometry

  const count = matrices.length;
  const col0 = new Float32Array(count * 4);
  const col1 = new Float32Array(count * 4);
  const col2 = new Float32Array(count * 4);
  const col3 = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const e = matrices[i].elements; // 列主序
    const o = i * 4;
    col0[o] = e[0]; col0[o + 1] = e[1]; col0[o + 2] = e[2]; col0[o + 3] = e[3];
    col1[o] = e[4]; col1[o + 1] = e[5]; col1[o + 2] = e[6]; col1[o + 3] = e[7];
    col2[o] = e[8]; col2[o + 1] = e[9]; col2[o + 2] = e[10]; col2[o + 3] = e[11];
    col3[o] = e[12]; col3[o + 1] = e[13]; col3[o + 2] = e[14]; col3[o + 3] = e[15];
  }

  geo.setAttribute('iMat0', new THREE.InstancedBufferAttribute(col0, 4));
  geo.setAttribute('iMat1', new THREE.InstancedBufferAttribute(col1, 4));
  geo.setAttribute('iMat2', new THREE.InstancedBufferAttribute(col2, 4));
  geo.setAttribute('iMat3', new THREE.InstancedBufferAttribute(col3, 4));
  geo.instanceCount = count;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      attribute vec4 iMat0;
      attribute vec4 iMat1;
      attribute vec4 iMat2;
      attribute vec4 iMat3;
      void main() {
        mat4 inst = mat4(iMat0, iMat1, iMat2, iMat3);
        vec4 worldPos = modelMatrix * inst * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false; // 或手动计算总包围球后开启
  return lines;
}
```

---

### 3.3 DPR 自适应限制（桌面高分屏 & 移动 GPU 热控）

`devicePixelRatio === 3` 时像素填充量是 `1×` 的 **9 倍**。建议：
1. 静态上限：桌面 `Math.min(window.devicePixelRatio || 1, 2)`，移动端/粗指针 `Math.min(window.devicePixelRatio || 1, 1.5)`。
2. 帧预算自适应：连续 30 帧平均帧耗时 `> 24ms` 时阶梯下调 DPR（步进 `0.25`，最低 `1.0`），稳定在 `< 14ms` 再回升（滞回防抖）。
3. `ResizeObserver` 回调内重新调用 `renderer.setPixelRatio(currentDpr)`（应对跨显示器拖拽窗口）。

```ts
export function createAdaptiveDprController(renderer: THREE.WebGLRenderer) {
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const maxDpr = Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 2);
  let currentDpr = maxDpr;
  let frames = 0;
  let accMs = 0;

  renderer.setPixelRatio(currentDpr);

  return {
    sample(deltaMs: number) {
      frames += 1;
      accMs += deltaMs;
      if (frames < 30) return;
      const avg = accMs / frames;
      frames = 0;
      accMs = 0;
      if (avg > 24 && currentDpr > 1) {
        currentDpr = Math.max(1, +(currentDpr - 0.25).toFixed(2));
        renderer.setPixelRatio(currentDpr);
      } else if (avg < 13 && currentDpr < maxDpr) {
        currentDpr = Math.min(maxDpr, +(currentDpr + 0.25).toFixed(2));
        renderer.setPixelRatio(currentDpr);
      }
    },
    syncOnResize() {
      renderer.setPixelRatio(currentDpr);
    },
  };
}
```

---

### 3.4 离屏暂停与后台标签节流（`IntersectionObserver` + `visibilitychange` + 脏标重绘）

```ts
let isInView = true;
let isTabVisible = !document.hidden;
let rafId = 0;
let lastTime = performance.now();

const canRun = () => isInView && isTabVisible;

const animate = (now: number) => {
  if (!canRun()) {
    rafId = 0;
    return;
  }
  const dt = now - lastTime;
  lastTime = now;
  dprCtrl.sample(dt);

  controls.update();
  renderer.render(scene, camera);
  // HTML 标签投影优化：仅在 camera.matrixWorld 变化时写入 DOM transform
  if (hasCameraMoved()) updateProjectedLabels();

  rafId = requestAnimationFrame(animate);
};

const syncLoopState = () => {
  if (canRun() && !rafId) {
    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
  } else if (!canRun() && rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
};

const io = new IntersectionObserver(
  ([entry]) => {
    isInView = entry.isIntersecting;
    syncLoopState();
  },
  { threshold: 0.01 }
);
io.observe(containerEl);

const onVisibility = () => {
  isTabVisible = !document.hidden;
  syncLoopState();
};
document.addEventListener('visibilitychange', onVisibility);
```

> 进阶：若页面开启 `prefers-reduced-motion` 或鼠标静止且阻尼结束（`controls` 无位移），可进一步停掉闲置浮动粒子并切到 `controls.addEventListener('change', requestRender)` 按需渲染，GPU 占用可降至接近 `0%`。

---

### 3.5 深层资源 `dispose()` 与防内存泄漏（含纹理 / `InstancedMesh` / Context 回收）

仅执行 `scene.remove(obj)` + `renderer.dispose()` **不会释放** GPU 显存中的几何顶点缓冲、着色器与纹理！

```ts
const TEXTURE_KEYS = [
  'map', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap',
  'emissiveMap', 'envMap', 'lightMap', 'metalnessMap',
  'normalMap', 'roughnessMap', 'specularMap',
] as const;

export function disposeMaterial(mat: THREE.Material) {
  const anyMat = mat as unknown as Record<string, unknown>;
  for (const key of TEXTURE_KEYS) {
    const tex = anyMat[key];
    if (tex instanceof THREE.Texture) tex.dispose();
  }
  mat.dispose();
}

export function disposeSceneResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose(); // 释放 InstancedMesh 内部缓冲引用
    }
    const mesh = obj as THREE.Mesh | THREE.LineSegments | THREE.Points;
    if (mesh.geometry instanceof THREE.BufferGeometry) {
      geometries.add(mesh.geometry);
    }
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => m && materials.add(m));
    } else if (mesh.material instanceof THREE.Material) {
      materials.add(mesh.material);
    }
  });

  // Set 去重，防止共享几何/材质被重复 dispose 报错或漏释放
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => disposeMaterial(m));
}

// 组件卸载完整清单：
// 1. cancelAnimationFrame(rafId)
// 2. io.disconnect(); ro.disconnect();
// 3. document.removeEventListener('visibilitychange', onVisibility);
// 4. 移除 pointermove / pointerdown / pointerup 监听
// 5. controls.dispose();
// 6. disposeSceneResources(scene);
// 7. renderer.dispose();
// 8. 仅当页面反复创建/销毁大量 WebGL 画布接近浏览器上限（~16 个）时，再考虑 renderer.forceContextLoss();
// 9. 移除 renderer.domElement
```

> **React StrictMode 提示**：开发态 `StrictMode` 会触发 `mount → cleanup → remount`，确保 `disposeSceneResources(scene)` 使用 `Set` 去重、共享缓存几何不与组件实例误混，并在 `webglcontextlost` 上 `e.preventDefault()` 以支持上下文恢复。

---

## 四、落地验证与性能验收清单

- [ ] **字体**：`index.html` 补齐 `Cinzel` 可变轴，移除无效 `Pinyon Script` 粗体请求；验证首屏无明显 FOIT 与 CLS。
- [ ] **排印**：正文启用 `line-break: strict`、`text-wrap: pretty` 与 `@supports` 包裹的 `hanging-punctuation` / `text-spacing-trim` / `text-autospace`；竖排题签启用 `vrt2`/`vpal`/`chws` 且无 `vert` 混用；动态数字全量 `tabular-nums`。
- [ ] **无障碍**：200% 浏览器缩放下全部 `clamp()` 标题/正文可正常放大（ratio ≤ 2.00×）；开启系统 `prefers-reduced-motion` 后自定义光标隐藏、开屏直接跳过、View Transition 退化为瞬时切换。
- [ ] **微交互**：触控屏（DevTools Touch 模拟）不隐藏光标也不渲染 `.ink-cursor-root`；`data-magnetic` 与 `data-cursor="explore|rotate|ink"` 响应丝滑且 rAF 帧内零 React `setState`。
- [ ] **Three.js 渲染指标（开发态 `console.table` 监控）**：
  - `renderer.info.render.calls`：900+ 馆点全开时目标 **`< 40` 次**（当前每馆独立 Mesh + Edge 会飙至数百至数千）；
  - `renderer.info.memory.geometries` / `textures`：连续切换筛选、省份聚焦、打开/关闭 3D 详情弹窗 10 次后**不单调递增**；
  - 筛选搜索框输入时**零 WebGL 重建**（`renderer.domElement` 引用恒定）；
  - 滚出视口 / 切换浏览器标签页后 `requestAnimationFrame` 彻底停振（CPU 降至接近 0%）。

---

## 五、参考来源

- Google Fonts Variable Font Axes：`Noto Serif SC` (`200–900`)、`Cormorant Garamond` (`300–700`)、`EB Garamond` (`400–800`)、`Cinzel` (`400–900`)、`JetBrains Mono` (`100–800`)、`Pinyon Script` (Static `400`)
- W3C CLREQ（Chinese Layout Requirements）：中文行首/行尾标点禁则、标点悬挂、挤压与直排规则 — <https://www.w3.org/TR/clreq/>
- MDN Web Docs & Can I Use：`line-break`、`hanging-punctuation`、`text-spacing-trim`、`text-autospace`、`writing-mode`、`text-orientation`、`font-variant-numeric`、`prefers-reduced-motion`、View Transitions API、SVG `feTurbulence` / `feDisplacementMap`
- Web.dev：Webfont `size-adjust` 与 metric overrides（消除 CLS）— <https://web.dev/articles/font-best-practices>
- Adrian Roselli *Responsive Type and Zoom* / Utopia WCAG 1.4.4 流体字号检验 — <https://adrianroselli.com/2019/12/responsive-type-and-zoom.html>
- Three.js r172 官方文档与社区讨论：`InstancedMesh`、`InstancedBufferGeometry`、`EdgesGeometry`、`LineSegments2`、`BufferGeometryUtils.mergeGeometries`、`dispose()` 与 WebGL 上下文管理
