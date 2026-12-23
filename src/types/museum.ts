export type RegionKey = string;
export type MacroRegion =
  | '全部'
  | '华北'
  | '东北'
  | '华东'
  | '华中'
  | '华南'
  | '西南'
  | '西北'
  | '港澳台';

export type AtlasFocusMode =
  | 'china'
  | '华北'
  | '东北'
  | '华东'
  | '华中'
  | '华南'
  | '西南'
  | '西北'
  | 'hong_kong'
  | 'macau'
  | 'taiwan';

export interface MuseumHighlight {
  name: string;
  description: string;
  year?: string;
}

export interface MuseumRecord {
  id: string;
  name_zh: string;
  name_original?: string | null;
  name_en?: string | null;
  region: RegionKey;
  province: string;
  macro_region: string;
  district: string;
  sub_region?: string | null;
  grade?: string | null;
  category: string;
  operator?: string | null;
  founded_year?: number | string | null;
  status: string;
  address?: string | null;
  coordinates: {
    lat: number;
    lng: number;
  } | null;
  opening_hours?: string | null;
  admission?: string | null;
  official_url?: string | null;
  architect?: string | null;
  building_style?: string | null;
  summary: string;
  highlights: MuseumHighlight[];
  wikimedia_query?: string | null;
  image_url?: string | null;
  image_license?: string | null;
  sources: string[];
  model_preset?: string;
  featured?: boolean;
  is_replica_landmark?: boolean;
}

export interface AtlasDataset {
  generated_at: string;
  stats: {
    total: number;
    provinces_covered: number;
    by_region: Record<string, number>;
    by_macro: Record<string, number>;
    by_province: Record<string, number>;
    by_category: Record<string, number>;
    by_tw_sub_region: Record<string, number>;
    national_first_grade: number;
    landmark_models: number;
    verified_images: number;
    open_data_3d: number;
    missing_coordinates: number;
    official_notes: Record<string, string>;
  };
  museums: MuseumRecord[];
}

export interface ChinaProvinceGeo {
  adcode: string;
  name: string;
  macro: string;
  center: [number, number] | null;
  polygons: number[][][][];
}

export interface ChinaAtlasGeoJSON {
  provinces: ChinaProvinceGeo[];
  dash_lines: number[][][];
}

export interface GeoFeature {
  name: string;
  name_zh: string;
  admin: string;
  polygons: number[][][][];
  bbox: [number, number, number, number] | null;
}

export interface AtlasGeoJSON {
  hong_kong: GeoFeature[];
  macau: GeoFeature[];
  taiwan: GeoFeature[];
  coast: GeoFeature[];
}

export interface OpenAsset3DModel {
  id: string;
  title: string;
  museum_name: string;
  region: string;
  format: string;
  license: string;
  source_url: string;
  embed_url?: string | null;
  author?: string | null;
  face_count?: number | null;
  attribution?: string | null;
  download_url?: string | null;
  local_path?: string | null;
  description: string;
  kind: 'building' | 'artifact';
}

export type AppView = 'portal' | 'atlas' | 'pavilions' | 'archive' | 'chapters' | 'cocreate' | 'admin';
