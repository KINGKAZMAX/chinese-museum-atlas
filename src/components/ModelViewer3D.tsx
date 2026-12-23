import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RegionKey } from '../types/museum';
import { buildMuseumArchitecturalModel, ModelRenderStyle } from '../three/MuseumModels';
import { ArtifactPreset, buildArtifactModel } from '../three/ArtifactModels';
import { createContactShadowTexture, disposeSceneResources } from '../three/InkShaders';

interface ModelViewer3DProps {
  mode: 'building' | 'artifact' | 'gltf';
  preset?: string;
  artifactPreset?: ArtifactPreset;
  gltfUrl?: string;
  region?: RegionKey;
  renderStyle: ModelRenderStyle;
  autoRotate?: boolean;
  height?: number | string;
  compact?: boolean;
}

const ACTIVE_FRAME_MS = 20; // ~50 FPS max during drag/zoom/reset
const IDLE_ROTATE_FRAME_MS = 50; // ~20 FPS (>= 48ms) for ambient auto-rotation

export const ModelViewer3D: React.FC<ModelViewer3DProps> = ({
  mode,
  preset = 'tw-npm-north',
  artifactPreset = 'bronze-ding',
  gltfUrl,
  region = 'taiwan',
  renderStyle,
  autoRotate = true,
  height = 420,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const autoRotateRef = useRef(autoRotate);
  const resetFnRef = useRef<(() => void) | null>(null);
  const syncAutoRotateRef = useRef<((val: boolean) => void) | null>(null);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 480;
    const h = el.clientHeight || (typeof height === 'number' ? height : 420);

    const scene = new THREE.Scene();
    const bgHex = renderStyle === 'engraving' ? 0xf6eed9 : 0xeae4d6;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 14, 30);

    const initPos = new THREE.Vector3(compact ? 6.2 : 6.8, compact ? 4.5 : 4.8, compact ? 6.8 : 7.4);
    const initTarget = new THREE.Vector3(0, 1.05, 0);

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.1, 100);
    camera.position.copy(initPos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = renderStyle === 'engraving' ? 1.06 : 1.0;

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 0.65;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 3.2;
    controls.maxDistance = 16;
    controls.target.copy(initTarget);

    // Museum gallery warm-cool lighting (per Shader & Ink-Wash Art Director spec)
    const hemi = new THREE.HemisphereLight(
      0xfffdf5,
      renderStyle === 'engraving' ? 0xdcc9a6 : 0xb3ab99,
      renderStyle === 'engraving' ? 1.12 : 0.98
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, renderStyle === 'engraving' ? 1.35 : 1.55);
    keyLight.position.set(7.5, 11, 6.5);
    keyLight.castShadow = true;
    const shadowRes = compact ? 512 : 1024;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.radius = compact ? 2.5 : 3.2;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    const rim = new THREE.DirectionalLight(0xbdd0cc, 0.48);
    rim.position.set(-7, 4, -6);
    scene.add(rim);

    // Baked soft radial ink contact shadow mat (zero runtime GPU cost)
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 7.6),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(256),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.315;
    scene.add(contactShadow);

    // Ground archival drafting circle & crosshairs
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(12, 48),
      new THREE.ShadowMaterial({ opacity: renderStyle === 'engraving' ? 0.12 : 0.22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.32;
    floor.receiveShadow = true;
    scene.add(floor);

    // Delicate copperplate compass rings etched beneath plinth
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x705a42,
      transparent: true,
      opacity: renderStyle === 'engraving' ? 0.24 : 0.14,
    });
    for (const r of [3.7, 4.45]) {
      const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2, false, 0);
      const pts = curve.getPoints(72).map((p) => new THREE.Vector3(p.x, -0.31, p.y));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.Line(geo, ringMat));
    }

    // Subtle floating parchment/ink dust particles
    const pCount = 70;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 10;
      pPos[i * 3 + 1] = Math.random() * 5.2;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: region === 'hong_kong' ? 0x4b6e6a : region === 'macau' ? 0xae7d47 : 0x566e4f,
      size: 0.06,
      transparent: true,
      opacity: 0.28,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Build subject model
    const holder = new THREE.Group();
    scene.add(holder);

    // Smart demand-driven + throttled render loop state
    let disposed = false;
    let rafId = 0;
    let isDocHidden = document.hidden;
    let isInViewport = true;
    let isInteracting = false;
    let needsRender = true;
    let isDamping = false;
    let resetActive = false;
    let lastRenderTime = -1000;
    let lastFrameTime = performance.now();
    let lastAzimuthDeg = 9999;

    const prevCamPos = new THREE.Vector3();
    const prevTarget = new THREE.Vector3();

    const updateCompassNeedle = () => {
      const needle = needleRef.current;
      if (!needle) return;
      const deg = (controls.getAzimuthalAngle() * 180) / Math.PI;
      if (Math.abs(deg - lastAzimuthDeg) > 0.25) {
        lastAzimuthDeg = deg;
        needle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }
    };

    const canRun = () => !disposed && !isDocHidden && isInViewport;
    const shouldKeepLooping = () =>
      canRun() && (isInteracting || isDamping || needsRender || resetActive || autoRotateRef.current);

    const scheduleIfNeeded = () => {
      if (shouldKeepLooping()) {
        if (rafId === 0) {
          lastFrameTime = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      } else if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const wakeRender = () => {
      needsRender = true;
      scheduleIfNeeded();
    };

    const animate = (t: number) => {
      rafId = 0;
      if (!canRun()) return;

      const isActive = isInteracting || isDamping || needsRender || resetActive;
      const minInterval = isActive ? ACTIVE_FRAME_MS : IDLE_ROTATE_FRAME_MS;
      const elapsedSinceRender = t - lastRenderTime;

      if (!needsRender && elapsedSinceRender < minInterval) {
        scheduleIfNeeded();
        return;
      }

      const dt = Math.min(Math.max((t - lastFrameTime) * 0.001, 0.001), 0.1);
      lastFrameTime = t;
      lastRenderTime = t;

      if (resetActive) {
        const alpha = 1 - Math.exp(-9.0 * dt);
        camera.position.lerp(initPos, alpha);
        controls.target.lerp(initTarget, alpha);
        if (
          camera.position.distanceToSquared(initPos) < 0.001 &&
          controls.target.distanceToSquared(initTarget) < 0.001
        ) {
          camera.position.copy(initPos);
          controls.target.copy(initTarget);
          resetActive = false;
        }
      }

      controls.autoRotate = autoRotateRef.current && !resetActive && !isInteracting;
      particles.rotation.y = t * 0.00004;

      prevCamPos.copy(camera.position);
      prevTarget.copy(controls.target);
      controls.update();

      const moved =
        camera.position.distanceToSquared(prevCamPos) > 1e-6 ||
        controls.target.distanceToSquared(prevTarget) > 1e-6;
      isDamping = !isInteracting && !autoRotateRef.current && moved;
      needsRender = false;

      renderer.render(scene, camera);
      updateCompassNeedle();
      scheduleIfNeeded();
    };

    const onControlStart = () => {
      resetActive = false;
      isInteracting = true;
      wakeRender();
    };
    const onControlChange = () => {
      needsRender = true;
      scheduleIfNeeded();
    };
    const onControlEnd = () => {
      isInteracting = false;
      isDamping = true;
      wakeRender();
    };

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('end', onControlEnd);

    resetFnRef.current = () => {
      resetActive = true;
      isDamping = false;
      wakeRender();
    };

    syncAutoRotateRef.current = (val: boolean) => {
      controls.autoRotate = val;
      if (val) wakeRender();
      else scheduleIfNeeded();
    };

    if (mode === 'gltf' && gltfUrl) {
      const loader = new GLTFLoader();
      loader.load(
        gltfUrl,
        (gltf) => {
          if (disposed) return;
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 3.2 / maxDim;
          obj.scale.setScalar(scale);
          const center = box.getCenter(new THREE.Vector3());
          obj.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
          if (renderStyle === 'engraving') {
            obj.traverse((c) => {
              if (c instanceof THREE.Mesh) {
                const edges = new THREE.EdgesGeometry(c.geometry, 26);
                c.add(
                  new THREE.LineSegments(
                    edges,
                    new THREE.LineBasicMaterial({ color: 0x3b2c20, transparent: true, opacity: 0.45 })
                  )
                );
              }
            });
          }
          holder.add(obj);
          wakeRender();
        },
        undefined,
        () => {
          if (disposed) return;
          holder.add(buildArtifactModel('bronze-ding', renderStyle));
          wakeRender();
        }
      );
    } else if (mode === 'artifact') {
      holder.add(buildArtifactModel(artifactPreset, renderStyle));
    } else {
      holder.add(buildMuseumArchitecturalModel(preset, renderStyle, region));
    }

    const handleResize = () => {
      if (!el || disposed) return;
      const w = el.clientWidth || 480;
      const nh = el.clientHeight || (typeof height === 'number' ? height : 420);
      camera.aspect = w / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, nh);
      wakeRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(el);

    const onVis = () => {
      isDocHidden = document.hidden;
      if (!isDocHidden) needsRender = true;
      scheduleIfNeeded();
    };
    document.addEventListener('visibilitychange', onVis);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport) needsRender = true;
        scheduleIfNeeded();
      },
      { threshold: 0.02 }
    );
    io.observe(el);

    wakeRender();

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resetFnRef.current = null;
      syncAutoRotateRef.current = null;
      document.removeEventListener('visibilitychange', onVis);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('end', onControlEnd);
      io.disconnect();
      ro.disconnect();
      disposeSceneResources(scene);
      controls.dispose();
      renderer.dispose();
    };
  }, [mode, preset, artifactPreset, gltfUrl, region, renderStyle, height, compact]);

  useEffect(() => {
    syncAutoRotateRef.current?.(autoRotate);
  }, [autoRotate]);

  const edgeInset = compact ? 12 : 18;
  const sideInset = compact ? 14 : 22;

  return (
    <div
      style={{
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        position: 'relative',
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          cursor: 'grab',
        }}
      />

      {/* Minimal engraved cardinal indicator & Reset View button (bottom-left, clear of caller controls) */}
      <div
        style={{
          position: 'absolute',
          bottom: edgeInset,
          left: sideInset,
          zIndex: 5,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 7px',
          background: 'rgba(252, 250, 245, 0.82)',
          backdropFilter: 'blur(4px)',
          border: '1px solid rgba(65, 48, 33, 0.2)',
          color: '#4e3c2c',
          fontSize: 10,
          letterSpacing: '0.12em',
          fontFamily: 'var(--font-serif-en, Georgia, serif)',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          aria-hidden="true"
          style={{ display: 'block', flexShrink: 0 }}
        >
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="rgba(78,60,44,0.35)" strokeWidth="0.8" />
          <g ref={needleRef} style={{ transformOrigin: '8px 8px' }}>
            <polygon points="8,2 9.7,8 8,7.2 6.3,8" fill="#9e3d30" />
            <polygon points="8,14 9.7,8 8,8.8 6.3,8" fill="rgba(78,60,44,0.42)" />
          </g>
        </svg>
        <span style={{ opacity: 0.82, whiteSpace: 'nowrap' }}>N · E · S · W</span>
        <span
          style={{
            width: 1,
            height: 10,
            background: 'rgba(65, 48, 33, 0.22)',
          }}
        />
        <button
          type="button"
          onClick={() => resetFnRef.current?.()}
          title="重置视角"
          aria-label="重置视角"
          style={{
            pointerEvents: 'auto',
            border: 'none',
            background: 'transparent',
            color: '#2b2118',
            fontSize: 12,
            lineHeight: 1,
            padding: '1px 2px',
            cursor: 'pointer',
          }}
        >
          ↺
        </button>
      </div>
    </div>
  );
};
