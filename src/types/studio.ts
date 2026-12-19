export type PresetId = 'studio' | 'lifestyle' | 'marble' | 'nature';

export type AspectRatioId = '1:1' | '4:5' | '16:9';

export interface ScenePresetOption {
  id: PresetId;
  label: string;
  description: string;
  previewImage: string;
}

export interface AspectRatioOption {
  id: AspectRatioId;
  label: string;
  dimensions: string;
  width: number;
  height: number;
}

export interface UploadedProduct {
  fileName: string;
  previewUrl: string;
  imageBase64: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  compressedBytes: number;
}

export interface GeneratedResult {
  imageBase64: string;
  mimeType: string;
  dataUrl: string;
  preset: PresetId;
  aspectRatio: AspectRatioId;
}

export const SCENE_PRESETS: ScenePresetOption[] = [
  {
    id: 'studio',
    label: 'Studio',
    description: 'Clean seamless studio backdrop, soft shadow',
    previewImage: '/src/assets/images/preset_studio_backdrop_1797688861897.jpg',
  },
  {
    id: 'lifestyle',
    label: 'Lifestyle',
    description: 'Bright real-life setting appropriate to the product',
    previewImage: '/src/assets/images/preset_lifestyle_setting_1797688860296.jpg',
  },
  {
    id: 'marble',
    label: 'Marble',
    description: 'Elegant marble surface',
    previewImage: '/src/assets/images/preset_marble_surface_1797688860281.jpg',
  },
  {
    id: 'nature',
    label: 'Nature',
    description: 'Natural outdoor greenery/daylight',
    previewImage: '/src/assets/images/preset_nature_daylight_1797688861419.jpg',
  },
];

export const ASPECT_RATIOS: AspectRatioOption[] = [
  {
    id: '1:1',
    label: 'Square 1:1',
    dimensions: '1024 × 1024',
    width: 1024,
    height: 1024,
  },
  {
    id: '4:5',
    label: 'Portrait 4:5',
    dimensions: '1024 × 1280',
    width: 1024,
    height: 1280,
  },
  {
    id: '16:9',
    label: 'Landscape 16:9',
    dimensions: '1280 × 720',
    width: 1280,
    height: 720,
  },
];

export const PORTAL_LINKS = [
  { label: 'Contact us', href: 'https://aitoolse.com/contact/' },
  { label: 'Blog', href: 'https://aitoolse.com/blog/' },
  { label: 'Ai Tools Use Guide', href: 'https://aitoolse.com/ai-tools-use-guide/' },
  { label: 'Explorer Tools', href: 'https://aitoolse.com/explorer-tools/' },
] as const;

export const PORTAL_LOGO_URL =
  'https://aitoolse.com/wp-content/uploads/2025/12/Ai-ToolsE-Official-Website-Header-Logo-Light-Theme.png';
export const PORTAL_HOME_URL = 'https://aitoolse.com';
