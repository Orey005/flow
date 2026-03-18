import type { AspectRatio } from './types';

export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.tiff', '.tif', '.webp', '.avif'];

export const DEFAULT_QUALITY = 82;

export const DEFAULT_SIZES = [800, 1500, 2000];

export const DEFAULT_SRCSET_WIDTHS = [400, 800, 1500];

export const MAX_ALT_TEXT_LENGTH = 125;

export const FILE_SIZE_THRESHOLDS = {
  ideal: 100_000,
  acceptable: 200_000,
  max: 300_000,
} as const;

export const ASPECT_RATIOS: Record<AspectRatio, { w: number; h: number }> = {
  '1:1': { w: 1, h: 1 },
  '4:5': { w: 4, h: 5 },
  '3:4': { w: 3, h: 4 },
};

export const VARIANT_SUFFIXES = [
  'front',
  'back',
  'side',
  'top',
  'detail-1',
  'detail-2',
  'lifestyle',
  'closeup',
] as const;

export const FORMAT_MIME_TYPES: Record<string, string> = {
  webp: 'image/webp',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  avif: 'image/avif',
};
