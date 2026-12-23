# WebGL 着色器与水墨铜版视觉升级技术指南（Three.js r172）

> 适用工程：`three@^0.172.0` + `TypeScript 5.7` + `Vite 6`  
> 目标美学：**Chartogne-Taillet（Immersive Garden / Bruno Simon）15 世纪手绘铜版图录 × 宋元青绿山水与矿物水彩**  
> 对应现有文件：[CartographicAtlas3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CartographicAtlas3D.tsx)、[ModelViewer3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/ModelViewer3D.tsx)、[MuseumModels.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/three/MuseumModels.ts)、[etchingTexture.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/utils/etchingTexture.ts)、[tokens.css](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/styles/tokens.css)

---

## 0. Three.js r172 实测避坑清单

编写前已直接校验本仓库 `node_modules/three`（`REVISION: 172`）与 `@types/three` 类型定义：

1. **禁止写 `extensions: { derivatives: true }`**：r163+ 已强制 WebGL 2 并移除了该 TS 属性（`ShaderMaterialParameters.extensions` 仅剩 `clipCullDistance` / `multiDraw`），`dFdx`、`dFdy`、`fwidth` 可直接调用。
2. **`onBeforeCompile` 勿挂 `#include <color_fragment>` 读光照**：r172 中 `totalDiffuse` / `outgoingLight` 直到 `#include <opaque_fragment>` 之前才生成；必须锚定 `#include <opaque_fragment>`，且手动传递自定义 `varying vec3 vHatchNormal`（`vUv` 仅在 `USE_UV` 启用时存在）。
3. **补全 `SRGBColorSpace` 防止纸本发灰发白**：当前 [CartographicAtlas3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CartographicAtlas3D.tsx#L294) 的 `topMats` 与 [MuseumModels.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/three/MuseumModels.ts#L26) 的 `getParchmentTex` 均未设置 `tex.colorSpace = THREE.SRGBColorSpace`（仅 `seaTex` 设置了）。在 r172 线性工作流下会造成铜版纸色和矿物色偏浅漂白。
4. **独立 `ShaderMaterial` 结尾顺序**：先 `#include <tonemapping_fragment>`，再 `#include <colorspace_fragment>`（勿倒置，否则色调映射失真）。传入 `new THREE.Color('#fcfaf5')` 会自动从 sRGB 转线性空间。

---

## 1. Chartogne-Taillet / 铜版蚀刻排线（Cross-Hatching & TAM）

### 1.1 业界最佳实践拆解

- **Chartogne-Taillet（Immersive Garden / Bruno Simon）**：核心技巧是**多通道数据打包**——单张贴图中 `R` 存透明度/区域遮罩、`G` 存钢笔排线纹理、`B` 存高程/深度，结合低多边形地形与水彩粒子（GPU 纹理驱动 Perlin 噪声漂移）做出会呼吸的手绘古地图。
- **Praun et al. (2001) Real-Time Hatching（Tonal Art Maps, TAM）**：将 6 级由疏到密的排线打包进 **2 张 RGB 纹理**（`tHatch0`: 0/1/2，`tHatch1`: 3/4/5），仅用 **2 次纹理采样** + 向量权重 `weights0`/`weights1` 平滑过渡，避免分支跳变与“纱窗伪影（shower-door effect）”。
- **Jaume Sánchez / Maxime Heckel（Moebius NPR）**：利用 `gl_FragCoord` 屏幕空间锁死画纸质感，或用 **Triplanar（三平面）/ 混合屏幕空间坐标** 解决陡峭山体/屋檐 UV 拉伸；配合 `fwidth()` 动态抗锯齿，解决远景排线闪烁摩尔纹。

### 1.2 方案 A：零贴图 `fwidth` 程序化钢笔交叉排线 `ShaderMaterial`（首选，轻量）

无需额外下载 6 张 TAM 图，直接适配建筑模型与地形山脊；自带**三层阶梯排线（45° 单线 → -45° 交叉 → 水平密排）+ 纸面微纤维抖动**。

```ts
// 可直接用于 Three.js r172
export function createCopperplateHatchMaterial(options: {
  paperColor?: string;
  inkColor?: string;
  tintColor?: string;
  lightDir?: THREE.Vector3;
  hatchDensity?: number;
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPaperColor: { value: new THREE.Color(options.paperColor ?? '#f6eed9') },
      uInkColor: { value: new THREE.Color(options.inkColor ?? '#3b2c20') },
      uTintColor: { value: new THREE.Color(options.tintColor ?? '#ede0c4') },
      uLightDir: { value: (options.lightDir ?? new THREE.Vector3(7.5, 11, 6.5)).clone().normalize() },
      uDensity: { value: options.hatchDensity ?? 0.24 }, // 屏幕像素频率
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uPaperColor;
      uniform vec3 uInkColor;
      uniform vec3 uTintColor;
      uniform vec3 uLightDir;
      uniform float uDensity;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(233.34, 851.73));
        p += dot(p, p + 23.45);
        return fract(p.x * p.y);
      }

      // 基于 fwidth 的抗锯齿单向排线（1.0 = 纸, 0.0 = 墨）
      float hatchLine(vec2 p, float angle, float freq, float thickness) {
        float s = sin(angle), c = cos(angle);
        vec2 rp = mat2(c, -s, s, c) * p;
        // 微量手绘钢笔抖动
        float wobble = sin(rp.y * 0.17) * 0.12 + (hash21(floor(rp * 0.12)) - 0.5) * 0.08;
        float coord = fract((rp.x + wobble) * freq) - 0.5;
        float aa = max(fwidth(coord), 0.015);
        float halfW = thickness * 0.5;
        float stroke = 1.0 - smoothstep(halfW - aa, halfW + aa, abs(coord));
        return stroke;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        // Half-Lambert 柔化暗部，贴合纸本插画光感
        float ndl = dot(N, normalize(uLightDir)) * 0.5 + 0.5;
        // 顶部柔和天光补偿，避免建筑底檐全黑
        float hemi = 0.5 + 0.5 * N.y;
        float lum = clamp(mix(ndl, hemi, 0.32), 0.0, 1.0);

        // 屏幕空间为主（防几何拉伸，稳如铜版画），微混世界坐标减少“滑动感”
        vec2 screenCoord = gl_FragCoord.xy * uDensity;
        vec2 triCoord = mix(vWorldPos.xz, vWorldPos.xy, abs(N.z)) * 18.0;
        vec2 p = mix(screenCoord, triCoord, 0.25);

        // 阶梯排线：亮部留白纸，中调单排线，暗部双交叉，极暗三排线
        float ink = 0.0;
        float w1 = 1.0 - smoothstep(0.45, 0.78, lum);
        float w2 = 1.0 - smoothstep(0.26, 0.52, lum);
        float w3 = 1.0 - smoothstep(0.10, 0.30, lum);

        ink = max(ink, hatchLine(p,  0.785, 0.85, 0.16) * w1 * 0.42);
        ink = max(ink, hatchLine(p, -0.785, 0.90, 0.16) * w2 * 0.52);
        ink = max(ink, hatchLine(p,  0.080, 1.15, 0.18) * w3 * 0.62);

        // 柔和菲涅尔铜版边晕（不画死黑边）
        float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
        ink = clamp(ink + rim * 0.22, 0.0, 0.78);

        // 纸面颗粒
        float grain = (hash21(gl_FragCoord.xy * 0.65) - 0.5) * 0.035;
        vec3 base = mix(uTintColor, uPaperColor, smoothstep(0.25, 0.85, lum)) + grain;
        vec3 col = mix(base, uInkColor, ink);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
```

### 1.3 方案 B：`onBeforeCompile` 注入现有 `MeshStandardMaterial`（保留 Three.js 阴影）

适合直接增强 [MuseumModels.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/three/MuseumModels.ts) 的 `engraving` 材质或省级 `topMats`，保留 `PCFSoftShadowMap` 真实投影：

```ts
mat.onBeforeCompile = (shader) => {
  shader.uniforms.uHatchInk = { value: new THREE.Color('#3b2c20') };
  shader.uniforms.uHatchFreq = { value: 0.21 };
  shader.fragmentShader =
    `uniform vec3 uHatchInk; uniform float uHatchFreq;\n` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      float _lum = dot(totalDiffuse, vec3(0.299, 0.587, 0.114));
      vec2 _hp = gl_FragCoord.xy * uHatchFreq;
      float _c1 = fract((_hp.x * 0.707 + _hp.y * 0.707) * 0.85) - 0.5;
      float _c2 = fract((_hp.x * 0.707 - _hp.y * 0.707) * 0.90) - 0.5;
      float _aa = max(fwidth(_c1), 0.02);
      float _s1 = (1.0 - smoothstep(0.06 - _aa, 0.06 + _aa, abs(_c1))) * (1.0 - smoothstep(0.28, 0.62, _lum));
      float _s2 = (1.0 - smoothstep(0.06 - _aa, 0.06 + _aa, abs(_c2))) * (1.0 - smoothstep(0.10, 0.34, _lum));
      outgoingLight = mix(outgoingLight, uHatchInk * 0.65, clamp(max(_s1 * 0.28, _s2 * 0.42), 0.0, 0.5));
      #include <opaque_fragment>
      `
    );
};
```

> 若未来引入 Praun 6 级真实钢笔扫描 TAM（2 张 RGB 纹理 `tHatch0`/`tHatch1`），将上述排线替换成经典无分支权重公式（确保纹理开启 `RepeatWrapping` + `anisotropy = renderer.capabilities.getMaxAnisotropy()`）：
> ```glsl
> float i = clamp(_lum, 0.0, 1.0) * 6.0;
> vec3 w0 = vec3(i) - vec3(0.0, 1.0, 2.0);
> vec3 w1 = vec3(i) - vec3(3.0, 4.0, 5.0);
> w0.xy -= w0.yz; w0.z -= w1.x; w1.xy -= w1.yz;
> w0 = clamp(w0, 0.0, 1.0); w1 = clamp(w1, 0.0, 1.0);
> vec3 h0 = texture2D(tHatch0, uv).rgb;
> vec3 h1 = texture2D(tHatch1, uv).rgb;
> float tam = dot(h0, w0) + dot(h1, w1);
> ```

---

## 2. 水彩晕染（Aquarelle）与边缘色素沉积（Pigment Pooling）

### 2.1 物理机制的实时 GLSL 近似（源自 Curtis et al., SIGGRAPH 1997）

| 水彩真实物理现象 | 轻量实时近似公式 |
|---|---|
| **颜料毛细扩散 / 不规则边界** | 两层 **Domain Warping FBM** 扰动采样坐标 |
| **边缘色素沉积（咖啡圈 / Pigment Ringing）** | 对 FBM 密度场或高度/边缘距离求 **梯度幅值**（`length(vec2(dFdx(d), dFdy(d)))` 或 **Fresnel** 轮廓项），在边界处提高浓度 |
| **叠色通透感（简化 Kubelka-Munk / Beer-Lambert）** | 用 `pow(pigmentColor, vec3(density))` 替代发灰的线性 `mix`（避免浑浊塑料感） |
| **矿物颗粒沉淀（Granulation）** | 高频宣纸纤维噪声控制局部凹坑色素吸附率 |
| **湿边 RGB 微色散** | R/G/B 通道微偏移 `±0.002` 采样噪声，模拟矿物粒子沉降速度差 |

### 2.2 东方矿物水彩 `ShaderMaterial` 核心片段（Three.js r172）

适合替换省级顶面 `topMats` 或区域晕染底板（支持叠加 `uPaperTex` 宣纸贴图，也可纯程序化运行）：

```glsl
// Fragment Shader（需传入 uBaseColor, uPaperColor, uDensity, uEdgePool, uPaperTex）
uniform vec3 uBaseColor;     // 矿物主色（如天青 #537473）
uniform vec3 uPaperColor;    // 宣纸底色（#f9f4dc 或 #fcfaf5）
uniform float uWashStrength; // 染彩浓度 0.35 ~ 0.9
uniform float uEdgePool;     // 边缘积墨强度 0.25 ~ 0.65
uniform sampler2D uPaperTex; // 可选：平铺宣纸纤维灰度图（1.0=纸峰, 0.0=纸谷）
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  // 1. Domain Warping：模拟水渍渗透扩散
  vec2 uv = vWorldPos.xz * 0.22;
  vec2 warp = vec2(fbm(uv + vec2(1.7, 9.2)), fbm(uv + vec2(8.3, 2.8)));
  float washR = fbm(uv * 1.4 + warp * 0.85 + vec2(0.012, 0.0));
  float washG = fbm(uv * 1.4 + warp * 0.85);
  float washB = fbm(uv * 1.4 + warp * 0.85 - vec2(0.010, 0.008));
  float wash = (washR + washG + washB) * 0.3333;

  // 2. 宣纸纤维肌理 & 矿物颗粒沉淀（Granulation）
  float paperTex = texture2D(uPaperTex, vWorldPos.xz * 0.35).r;
  float fiber = mix(0.82, 1.06, paperTex);
  // 谷底（paperTex 偏低）重矿粉吸附更多
  float granulation = smoothstep(0.65, 0.15, paperTex) * 0.22;

  // 3. 边缘色素沉积（Pigment Pooling / Coffee Ring）
  // 方式一：噪声水渍等值线梯度（模拟干湿水痕圈）
  float stainRing = 1.0 - smoothstep(0.0, 0.08, abs(wash - 0.52));
  // 方式二：屏幕导数/Sobel 近似，捕获高对比边界
  float grad = clamp(length(vec2(dFdx(wash), dFdy(wash))) * 18.0, 0.0, 1.0);
  // 方式三：3D 模型 Fresnel 轮廓加墨（省边界贴图时极其有效）
  float fresnel = pow(1.0 - clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0), 2.6);
  float pool = clamp((stainRing * 0.55 + grad * 0.25 + fresnel * 0.65) * uEdgePool, 0.0, 0.85);

  // 4. 简化 Beer-Lambert 叠色吸收：浓度越高越饱和且暗沉，绝不发灰
  float density = clamp(uWashStrength * (0.65 + 0.7 * washG) + granulation + pool, 0.05, 1.85);
  // RGB 微色散表现水彩冷暖沉淀分离
  vec3 pigmentRatio = clamp(uBaseColor / max(uPaperColor, vec3(0.001)), 0.08, 1.0);
  vec3 absorp = pow(pigmentRatio, vec3(density * (0.95 + 0.15 * washR),
                                       density * (0.95 + 0.15 * washG),
                                       density * (0.95 + 0.15 * washB)));
  vec3 col = uPaperColor * absorp * fiber;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

### 2.3 东方矿物水彩推荐十六进制色板（对齐本项目 `tokens.css` / `geo.ts`）

| 传统色名 | 标准矿物原色 | 图录协调主色（3D 着色） | 浅水晕底色（Wash） | 边缘积墨色（Rim Pool） | 适用分区 / 角色 |
|---|---|---|---|---|---|
| **宣纸** | `#F9F4DC` | `#FCFAF5` | `#F5ECD6` | `#E2D4B7` | 画布底纸 / 高光留白 |
| **天青** | `#6B9EB3` | `#537473`（华东） | `#E0E9E8` | `#395251` | 江南瓷韵 / 华东 / 水雾冷调 |
| **宫墙朱** | `#AD5450` | `#8C3B32`（华北） | `#EFE1DC` | `#63261F` | 紫禁城 / 华北 / 建筑重音 |
| **朱砂（印泥）** | `#FF461F` | `#9E3D30`（克制印泥） | `#F2DFD9` | `#7C2B20` | 地标锚点 / 印章 / Hover 强调 |
| **石青** | `#1685A9` / `#7BCFA6` | `#486A66`（维港/华南） | `#DEE8E5` | `#2F4946` | 华南山水 / 深远山影 / 青绿 |
| **敦煌沙** | `#D4A373` | `#B58952`（西北） | `#F3E8D4` | `#835F35` | 丝路大漠 / 夯土壁画 / 西北 |
| **赭石** | `#845A33` | `#A67B46`（华中） | `#F1E7D5` | `#73522B` | 山石骨脉 / 中原黄土 / 铜版边 |
| **松烟墨** | `#2B2118` | `#3B2C20` | `#C8BFA9` | `#231A13` | 钢笔排线 / 细线描边（忌纯黑 `#000`） |
| **泥金** | `#C8A15E` | `#B08D4F` | `#EFE3C2` | `#856834` | 一级馆徽记 / 罗盘刻线 / 高光边 |

> **配色法则**：传统原色如朱砂 `#FF461F`、石青 `#1685A9` 在 WebGL 屏幕光下易过艳失真；本表「图录协调主色」均已降饱和约 25–40%，与 [tokens.css](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/styles/tokens.css) 和 [geo.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/utils/geo.ts) 无缝衔接。

---

## 3. 中国山水画烟岚云气与丝绸感水面涟漪（轻量 60fps）

### 3.1 低多边形地形上的烟岚云气（Atmospheric Ink Mist）

- **性能策略**：**禁止使用 Volumetric Raymarching**。在山腰高度（如中国版图 `y = 0.55 ~ 1.1`）铺设 **2 层透明扁平云带网格**（`PlaneGeometry(90, 70, 1, 1)`，`depthWrite: false`），配合 3-octave 单向平流 FBM + 椭圆留白遮罩，总片元指令极少，移动端稳跑 60fps。
- **美术关键**：利用 `abs(vUv - 0.5)` 与 `smoothstep` 在地图四周留白（化入宣纸背景 `#f6eed9`），在青藏高原/秦岭周围做局部浓雾带（传 `uFogCenter` 或靠顶点高度属性衰减）。

```glsl
// 烟岚云气 Fragment Shader（transparent: true, depthWrite: false）
uniform float uTime;
uniform vec3 uMistColor; // #f3efe4 略带天青的宣纸雾
uniform float uOpacity;  // 推荐 0.28 ~ 0.42
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm3(vec2 p) {
  return 0.55 * noise(p) + 0.30 * noise(p * 2.07 + 1.3) + 0.15 * noise(p * 4.13 - 2.1);
}

void main() {
  // 横向拉伸形成“宋画横云”质感，双层极缓反向漂移
  vec2 uv1 = vUv * vec2(2.6, 5.2) + vec2(uTime * 0.018, sin(uTime * 0.05) * 0.04);
  vec2 uv2 = vUv * vec2(4.0, 7.5) - vec2(uTime * 0.011, 0.0);
  float cloud = mix(fbm3(uv1), fbm3(uv2), 0.45);
  float wisps = smoothstep(0.42, 0.78, cloud);

  // 四周柔边留白，避免矩形切边
  float edge = smoothstep(0.50, 0.24, length((vUv - 0.5) * vec2(1.0, 1.15)));
  float alpha = wisps * edge * uOpacity;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(uMistColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

### 3.2 丝绸感水面涟漪（替换现有静态 `seaMesh`）

将 [CartographicAtlas3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CartographicAtlas3D.tsx#L276) 中的静态 `seaMesh` 叠加或替换为**丝绸潮纹 + 铜版经纬光泽** `ShaderMaterial`：保留原海图底纹 `uChartTex`（需设 `SRGBColorSpace`），用极低频流动波纹（`sin` + `fbm3`）与 `fwidth` 描绘宋代《江帆楼阁图》式的纤细水纹线。

```glsl
uniform float uTime;
uniform sampler2D uChartTex; // 既有 createSeaChartCanvasTexture(1024)
uniform vec3 uSeaShallow;    // #dfdcca 浅宣纸灰青
uniform vec3 uSeaDeep;       // #c5c9bc 淡石青绿
uniform vec3 uLineInk;       // #6a7d79 浅水墨青
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vViewDir;

void main() {
  vec2 p = vWorldPos.xz;
  // 双波叠加模拟“丝绸褶皱”微起伏，不引入高耗能法线贴图
  float waveA = sin(p.x * 0.55 + p.y * 0.28 + uTime * 0.42);
  float waveB = sin(p.x * -0.22 + p.y * 0.68 - uTime * 0.31 + waveA * 0.45);
  float ripple = 0.5 + 0.5 * (waveA * 0.55 + waveB * 0.45);

  // 叠加原海图底纹，微弱 UV 波动（< 0.0015 防文字/刻度发糊）
  vec3 chart = texture2D(uChartTex, vUv + vec2(waveA, waveB) * 0.0008).rgb;

  // 铜版等高水纹细线（fwidth 抗锯齿）
  float contour = fract((ripple + sin(p.y * 0.9) * 0.06) * 5.0) - 0.5;
  float aa = max(fwidth(contour), 0.02);
  float silkLine = 1.0 - smoothstep(0.03 - aa, 0.03 + aa, abs(contour));

  // 柔和低角度丝绸掠射光（模拟熟宣/绢本反光）
  float sheen = pow(1.0 - clamp(normalize(vViewDir).y, 0.0, 1.0), 3.2) * (0.4 + 0.6 * ripple);

  vec3 seaTint = mix(uSeaDeep, uSeaShallow, smoothstep(0.2, 0.85, ripple));
  vec3 col = mix(chart, chart * seaTint * 1.15, 0.45);
  col = mix(col, uLineInk, silkLine * 0.14);
  col += vec3(0.06, 0.055, 0.045) * sheen;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

---

## 4. 3D 建筑模型博物馆级打光、接地接触阴影与细线描边

### 4.1 精确灯光与渲染器参数表（对照 [ModelViewer3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/ModelViewer3D.tsx)）

| 光源 / 参数 | `engraving` 铜版图录模式 | `material` 展陈实物模式 | 视觉目的 |
|---|---|---|---|
| `scene.background` / `Fog` | `#f6eed9`（near `14`, far `32`） | `#ece6d8`（near `14`, far `32`） | 暖宣纸无穷远背景 |
| `HemisphereLight` 天光 / 地面反射 | `#fffdf5` / `#dcc9a6`, intensity **`1.12`** | `#fffbf0` / `#c2b59d`, intensity **`0.92`** | 底部灌入**温暖宣纸反射**，杜绝屋檐死黑 |
| `DirectionalLight` 主光 Key | `#fff3d6`, intensity **`1.35`**, pos `[7.5, 11.5, 6.2]` | `#fff5e2`, intensity **`1.65`**, pos `[7.5, 11.0, 6.5]` | 模拟美术馆 3200K–3800K 轨道射灯 |
| `shadow.mapSize` / `radius` / `bias` | `2048×2048`, `radius: 3.5`, `bias: -0.0005`, `normalBias: 0.02` | 同左（`PCFSoftShadowMap`） | 消除低多边形阴影条纹（shadow acne）并柔化边缘 |
| `DirectionalLight` 轮廓辅光 Rim | `#bdd0cc`（淡天青）, intensity **`0.48`**, pos `[-7.5, 4.2, -6.5]` | `#b8cbc7`, intensity **`0.58`**, pos `[-7.5, 4.2, -6.5]` | 冷暖对撞分离屋脊轮廓 |
| `toneMapping` / `exposure` | `ACESFilmicToneMapping`, **`1.04`** | `ACESFilmicToneMapping`, **`0.98`** | 高光柔滚降、宣纸不爆白 |
| `renderer.setPixelRatio` | `Math.min(window.devicePixelRatio \|\| 1, 2)` | 同左 | 保障 1px 细线在 Retina 下锐利 |

### 4.2 接地接触阴影（Contact Shadows — Vanilla Three.js r172）

**现有问题**：仅用 `ShadowMaterial(opacity: 0.12)` + 侧光方向阴影时，建筑底座贴地处仍像“悬浮”。  
**推荐双档方案**：

1. **轻量实时方案（推荐，博物馆静态模型 0 运行时开销）**：  
   借鉴官方 `webgl_shadow_contact`：在模型加载完成后，用顶部 `OrthographicCamera`（朝下）+ `MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })` 渲染 **1 次** 到 `256×256` `WebGLRenderTarget`，再经 `HorizontalBlurShader` / `VerticalBlurShader` 做 2 次 Ping-Pong 高斯模糊，贴在 `y = -0.315` 地面平面，材质使用：
   ```ts
   new THREE.MeshBasicMaterial({
     map: blurRT.texture,
     transparent: true,
     opacity: renderStyle === 'engraving' ? 0.34 : 0.45,
     blending: THREE.MultiplyBlending,
     premultipliedAlpha: true, // Three.js r172 搭配 MultiplyBlending 防边缘黑边
     depthWrite: false,
   });
   ```
   静态模型仅烘焙一次，**运行时 GPU 耗时 = 0**；只需在模型切换/GLTF 加载完成回调里调用一次 `bakeContactShadow()`。
2. **极简免 RT 替代（适合地图图钉 / 小件）**：  
   用 128×128 软椭圆 `CanvasTexture`（中心 `#3b2c20` alpha `0.28` → 边缘 alpha `0`）置于底座下方 `0.008` 处。

### 4.3 细线轮廓描边：避免锯齿与过重黑线

| 方案 | 优点 | 缺陷 | 本项目推荐度 |
|---|---|---|---|
| **`EdgesGeometry`（硬边线）** | 矢量级锐利、零后处理开销、保留 MSAA | 无外轮廓剪影线，WebGL `linewidth` 恒为 1px | ★★★★★（建筑首选，`thresholdAngle: 24–28°`） |
| **Inverted Hull（背面扩胀）** | 单 Pass 即可勾勒柔和外轮廓，无需深度缓冲 | 硬法线立方体转角会断缝，须**预先写入平滑平均法线 attribute** | ★★★★☆（文物/曲体建筑外框推荐） |
| **Sobel 后处理（Depth + Normal）** | 全场统一、交界线精准（Omar Shehata / Maxime Heckel） | 打破原生 WebGL MSAA，**必须叠加 SMAA/FXAA Pass** | ★★★☆☆（如全站统一漫画/版画风再开启） |

**避免“过重黑线”与“锯齿”的 4 条黄金参数**：
1. **绝不用纯黑 `#000000`**：建筑铜版线统一用**暖松烟墨 `#3b2c20`**（`engraving`）或**温灰褐 `#4a3d31`**（`material`），`opacity: 0.32 ~ 0.44`（原 `0.45` 略重；GLTF 高密网格降至 `0.24 ~ 0.32`）。
2. **`EdgesGeometry` 阈值**：建筑几何用 `24°–28°`（过滤弧面杂线）；曲面文物（青铜鼎、瓷器）用 `36°–42°`。
3. **Inverted Hull 防断缝与距衰**：按顶点位置哈希平均法线存入 `smoothNormal`，片元随距离淡出描边：
   ```glsl
   // Vertex: 按视野距离自适应保持视觉细线厚度
   float dist = length(cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz);
   float width = uThickness * clamp(dist * 0.14, 0.45, 1.6);
   vec3 displaced = position + smoothNormal * width;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
   ```
4. **防 Z-fighting 闪烁**：对 `EdgesGeometry` 的 `LineBasicMaterial` 开启轻微偏移或给主体 `Mesh` 设置 `polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1`，线框与墙面严丝合缝不闪烁。

---

## 5. 5 个立即可编码落地的最高 ROI 视觉升级点

1. **修复纹理 `SRGBColorSpace` 丢失**：给 [CartographicAtlas3D.tsx](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/components/CartographicAtlas3D.tsx#L294) 和 [MuseumModels.ts](file:///Users/mekzenx2/Documents/ChatGPT/博物馆网站/src/three/MuseumModels.ts#L26) 所有底纸/水彩纹理补上 `tex.colorSpace = THREE.SRGBColorSpace`——1 行代码立即找回宣纸与矿物色的温润厚重感。
2. **用 `fwidth` 抗锯齿钢笔排线替换静态贴图（`onBeforeCompile`）**：挂到 `#include <opaque_fragment>`，亮部留宣纸、中调单排线、暗部双交叉，瞬间达到 Chartogne-Taillet 铜版素描光影质感且保留真实软阴影。
3. **给省域/模型加上 Beer-Lambert 水彩边缘积墨**：用两层 FBM 扰动 + `dFdx/dFdy` 梯度与 Fresnel 轮廓浓缩 + `pow(pigment, density)` 叠色吸收，让天青/宫墙朱/石青/敦煌沙/赭石呈现真正矿物颜料渗入宣纸的边缘水痕。
4. **升级海面与山间烟岚云气 Shader**：保留现有海图贴图，叠加轻量丝绸潮纹 `ShaderMaterial` + 2 层 `depthWrite: false` 宋画横云带（`fbm3` + 留白柔边），60fps 下让静态版图“活起来”。
5. **博物馆级暖冷打光 + 一次性烘焙 Contact Shadow + 暖墨防闪描边**：`HemisphereLight` 暖纸底反射（`#dcc9a6`, `1.12`）配冷天青 Rim（`#bdd0cc`, `0.48`）、256/512 静态模糊接地接触阴影（运行时 0 开销）、以及主体 `polygonOffset: true` + `#3b2c20` 低透明度细线。

---

## 参考索引
- Praun, Hoppe, Webb, Finkelstein (2001), *Real-Time Hatching*, SIGGRAPH 2001（6-channel Tonal Art Maps）
- Curtis, Anderson, Seims, Fleischer, Salesin (1997), *Computer-Generated Watercolor*, SIGGRAPH 1997（Edge Darkening / Granulation / Kubelka-Munk）
- Immersive Garden / Bruno Simon, *Chartogne-Taillet* WebGL Case Study (Medium — multipass RGB data packing & GPU Perlin watercolor particles)
- Maxime Heckel, *Moebius-style post-processing and other stylized shaders* & *On Crafting Painterly Shaders* (maximeheckel.com)
- Omar Shehata, *Pixel-Perfect Outlines in Three.js* (Depth/Normal & Surface ID Sobel outlines)
- Three.js Official `webgl_shadow_contact` example & r172 `ShaderLib.standard` chunks
