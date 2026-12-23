import * as THREE from 'three';

/**
 * Attaches an anti-aliased fwidth() 3-tier copperplate cross-hatching pass
 * to any MeshStandardMaterial via `onBeforeCompile` anchored at `#include <opaque_fragment>`
 * (verified for Three.js r172 WebGL2 linear workflow — preserves real PCFSoftShadowMap shadows!).
 */
export function attachCopperplateHatchingShader(
  mat: THREE.MeshStandardMaterial,
  inkHex = 0x3b2c20,
  strength = 0.24
) {
  const inkCol = new THREE.Color(inkHex);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHatchInk = { value: inkCol };
    shader.uniforms.uHatchStrength = { value: strength };
    shader.fragmentShader =
      `uniform vec3 uHatchInk;\nuniform float uHatchStrength;\n` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        {
          float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          vec2 p = gl_FragCoord.xy;
          float d1 = (p.x + p.y) * 0.26;
          float d2 = (p.x - p.y) * 0.26;
          float d3 = p.y * 0.34;
          float w1 = max(fwidth(d1), 0.04);
          float w2 = max(fwidth(d2), 0.04);
          float w3 = max(fwidth(d3), 0.04);

          float l1 = 1.0 - smoothstep(0.08, 0.08 + w1, abs(fract(d1) - 0.5));
          float l2 = 1.0 - smoothstep(0.07, 0.07 + w2, abs(fract(d2) - 0.5));
          float l3 = 1.0 - smoothstep(0.06, 0.06 + w3, abs(fract(d3) - 0.5));

          float hatch = 0.0;
          if (luma < 0.72) hatch += l1 * (1.0 - smoothstep(0.45, 0.72, luma)) * 0.52;
          if (luma < 0.48) hatch += l2 * (1.0 - smoothstep(0.22, 0.48, luma)) * 0.45;
          if (luma < 0.26) hatch += l3 * (1.0 - smoothstep(0.06, 0.26, luma)) * 0.36;

          outgoingLight = mix(outgoingLight, uHatchInk, clamp(hatch * uHatchStrength, 0.0, 0.58));
        }
        #include <opaque_fragment>
        `
      );
  };
  mat.customProgramCacheKey = () => `copperplate-hatch-${inkHex.toString(16)}-${strength.toFixed(2)}`;
  mat.needsUpdate = true;
  return mat;
}

/**
 * Lightweight 3-octave FBM drifting Chinese shan-shui ink mist sheet (zero raymarching, silky 60fps).
 */
export function createShanShuiMistPlane(width = 32, depth = 18, colorHex = 0xf8f3e6): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
} {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.34 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float edgeFade = smoothstep(0.0, 0.25, uv.x) * smoothstep(1.0, 0.75, uv.x)
                       * smoothstep(0.0, 0.3, uv.y) * smoothstep(1.0, 0.7, uv.y);
        float n = fbm(uv * vec2(4.2, 2.4) + vec2(uTime * 0.035, uTime * 0.012));
        float cloud = smoothstep(0.38, 0.78, n) * edgeFade;
        gl_FragColor = vec4(uColor, cloud * uOpacity);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, material: mat };
}

/**
 * Generates a soft warm radial ink contact shadow canvas texture placed once beneath model plinths.
 */
export function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(59, 44, 32, 0.28)');
  g.addColorStop(0.55, 'rgba(59, 44, 32, 0.11)');
  g.addColorStop(1, 'rgba(59, 44, 32, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deeply disposes all unique geometries, materials, and texture maps inside a Three.js scene
 * to prevent WebGL memory leaks on filter/region/model switches.
 */
export function disposeSceneResources(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  const texKeys = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap',
    'bumpMap', 'emissiveMap', 'alphaMap', 'envMap', 'lightMap',
  ] as const;

  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh;
    if (anyObj.geometry) geos.add(anyObj.geometry);
    if (anyObj.material) {
      const arr = Array.isArray(anyObj.material) ? anyObj.material : [anyObj.material];
      for (const m of arr) {
        mats.add(m);
        const rec = m as unknown as Record<string, unknown>;
        for (const k of texKeys) {
          const t = rec[k];
          if (t instanceof THREE.Texture) texs.add(t);
        }
      }
    }
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose();
    }
  });

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}
