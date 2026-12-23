import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RegionKey } from '../types/museum';
import { buildMuseumArchitecturalModel, ModelRenderStyle } from '../three/MuseumModels';
import { ArtifactPreset, buildArtifactModel } from '../three/ArtifactModels';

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
  const autoRotateRef = useRef(autoRotate);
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

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.1, 100);
    camera.position.set(compact ? 6.2 : 6.8, compact ? 4.5 : 4.8, compact ? 6.8 : 7.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
    controls.target.set(0, 1.05, 0);

    // Drafting-table museum lighting
    const hemi = new THREE.HemisphereLight(
      0xfffbf0,
      renderStyle === 'engraving' ? 0xd8c6a6 : 0xb3ab99,
      renderStyle === 'engraving' ? 1.08 : 0.95
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e0, renderStyle === 'engraving' ? 1.15 : 1.55);
    keyLight.position.set(7.5, 11, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rim = new THREE.DirectionalLight(0xc2d1cc, 0.55);
    rim.position.set(-7, 4, -6);
    scene.add(rim);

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

    let disposed = false;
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
        },
        undefined,
        () => {
          if (disposed) return;
          holder.add(buildArtifactModel('bronze-ding', renderStyle));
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
      renderer.setSize(w, nh);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(el);

    let rafId = 0;
    const animate = (t: number) => {
      rafId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotateRef.current;
      particles.rotation.y = t * 0.00004;
      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, [mode, preset, artifactPreset, gltfUrl, region, renderStyle, height, compact]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        position: 'relative',
        cursor: 'grab',
      }}
    />
  );
};
