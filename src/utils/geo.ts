// Cartographic projection helpers for the full 34-province China 3D parchment atlas
// plus fine-grained regional zooms (Hong Kong, Macau, Taiwan, and 7 mainland macro-regions).

import { AtlasFocusMode } from '../types/museum';

export const CHINA_ORIGIN_LNG = 104.5;
export const CHINA_ORIGIN_LAT = 35.6;
const CHINA_COS = Math.cos((CHINA_ORIGIN_LAT * Math.PI) / 180);
export const CHINA_SCALE = 0.72;

export function chinaLngLatToWorld(lng: number, lat: number): [number, number] {
  // Subtle pseudo-conic compression for north-south balance across 18°N–53°N
  const x = (lng - CHINA_ORIGIN_LNG) * Math.cos(((lat * 0.45 + CHINA_ORIGIN_LAT * 0.55) * Math.PI) / 180) * CHINA_SCALE;
  const z = -(lat - CHINA_ORIGIN_LAT) * CHINA_SCALE * 1.08;
  return [x, z];
}

// Legacy helper kept for compatibility
export function lngLatToWorld(lng: number, lat: number): [number, number] {
  return chinaLngLatToWorld(lng, lat);
}

export function projectDistrictScaled(
  lng: number,
  lat: number,
  focus: AtlasFocusMode
): [number, number] {
  if (focus === 'macau') {
    const cx = 113.549;
    const cy = 22.162;
    return [(lng - cx) * Math.cos((cy * Math.PI) / 180) * 185, -(lat - cy) * 185];
  }
  if (focus === 'hong_kong') {
    const cx = 114.16;
    const cy = 22.33;
    return [(lng - cx) * Math.cos((cy * Math.PI) / 180) * 44, -(lat - cy) * 44];
  }
  if (focus === 'taiwan') {
    const cx = 120.92;
    const cy = 23.72;
    return [(lng - cx) * Math.cos((cy * Math.PI) / 180) * 4.5, -(lat - cy) * 4.5];
  }
  return chinaLngLatToWorld(lng, lat);
}

/** Smooth 3D camera targets for every macro-region of China.
 * Macro presets pull back ~18% and shift target slightly west/north so the
 * extruded region sits cleanly in the unoccluded center-right of 1440×900 frames. */
export const CHINA_CAMERA_PRESETS: Record<
  AtlasFocusMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  china: { pos: [-0.8, 37.5, 31.5], target: [-0.8, 0, 1.2] },
  华北: { pos: [5.6, 20.2, 15.2], target: [4.6, 0, -5.0] },
  东北: { pos: [11.1, 21.5, 13.6], target: [9.6, 0, -8.8] },
  华东: { pos: [9.4, 19.2, 18.6], target: [7.6, 0, 2.6] },
  华中: { pos: [4.8, 18.0, 18.5], target: [3.4, 0, 2.5] },
  华南: { pos: [5.0, 19.2, 23.6], target: [3.4, 0, 9.2] },
  西南: { pos: [-4.8, 22.8, 21.8], target: [-6.0, 0, 4.0] },
  西北: { pos: [-8.2, 26.2, 18.4], target: [-8.8, 0, -3.4] },
  hong_kong: { pos: [0, 18.5, 19.5], target: [0, 0, 0] },
  macau: { pos: [0, 16.5, 18.5], target: [0, 0, 0] },
  taiwan: { pos: [2.5, 19.5, 19.5], target: [0, 0, 0] },
};

export const MACRO_COLORS: Record<string, { hex: string; num: number; side: number; wash: string; label: string }> = {
  华北: { hex: '#8c3b32', num: 0x8c3b32, side: 0x733029, wash: '#efe1dc', label: '宫墙朱' },
  东北: { hex: '#4b5f6b', num: 0x4b5f6b, side: 0x3b4b55, wash: '#dfe6e9', label: '松烟青' },
  华东: { hex: '#537473', num: 0x537473, side: 0x415c5b, wash: '#e0e9e8', label: '天青釉' },
  华中: { hex: '#a67b46', num: 0xa67b46, side: 0x876236, wash: '#f1e7d5', label: '中原赭' },
  华南: { hex: '#486a66', num: 0x486a66, side: 0x395451, wash: '#dee8e5', label: '维港青' },
  西南: { hex: '#4a6b57', num: 0x4a6b57, side: 0x395443, wash: '#e0e8e1', label: '青铜翠' },
  西北: { hex: '#b58952', num: 0xb58952, side: 0x916c3e, wash: '#f3e8d4', label: '敦煌沙' },
  港澳台: { hex: '#9e3d30', num: 0x9e3d30, side: 0x7c2d23, wash: '#efe4d8', label: '印泥朱' },
};

export function ringArea(ring: number[][]): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area) * 0.5;
}

export function formatCoords(lat: number, lng: number): string {
  const latDeg = Math.floor(Math.abs(lat));
  const latMin = ((Math.abs(lat) - latDeg) * 60).toFixed(1);
  const lngDeg = Math.floor(Math.abs(lng));
  const lngMin = ((Math.abs(lng) - lngDeg) * 60).toFixed(1);
  return `${lat >= 0 ? 'N' : 'S'} ${latDeg}°${latMin}′ · ${lng >= 0 ? 'E' : 'W'} ${lngDeg}°${lngMin}′`;
}
