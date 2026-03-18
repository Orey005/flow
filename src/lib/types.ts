// --- Import Stage ---
export interface SourceImage {
  originalPath: string;
  filename: string;
  extension: string;
  sizeBytes: number;
  width: number;
  height: number;
}

// --- Optimize Stage ---
export interface NamingConfig {
  brand: string;
  productName: string;
  color: string;
  keyFeature: string;
}

export interface ImageVariant {
  sourceImage: SourceImage;
  variantSuffix: string;
  order: number;
  altTextOverride?: string;
}

export type OutputFormat = 'webp' | 'jpeg' | 'png' | 'avif';
export type ResizeMode = 'contain' | 'cover' | 'fill';
export type AspectRatio = '1:1' | '4:5' | '3:4';

export interface DimensionsConfig {
  targetSizes: number[];
  aspectRatio: AspectRatio;
  resizeMode: ResizeMode;
  generateSrcset: boolean;
  srcsetWidths: number[];
}

export interface CompressionConfig {
  quality: number;
  stripMetadata: boolean;
}

export interface OptimizationConfig {
  naming: NamingConfig;
  variants: ImageVariant[];
  formats: OutputFormat[];
  dimensions: DimensionsConfig;
  compression: CompressionConfig;
}

// --- Output / Shipping ---
export interface ProcessedImage {
  filename: string;
  format: OutputFormat;
  width: number;
  height: number;
  sizeBytes: number;
  altText: string;
  variantSuffix: string;
}

export interface ImageSet {
  id: string;
  createdAt: string;
  naming: NamingConfig;
  images: ProcessedImage[];
  manifest: SEOManifest;
}

export interface SEOManifest {
  filenames: string[];
  altTexts: Record<string, string>;
  dimensions: Record<string, { width: number; height: number }>;
  fileSizes: Record<string, number>;
  schemaOrgSnippet: object;
  srcsetValues: Record<string, string>;
  lazyLoading: boolean;
}

// --- Processing Progress ---
export interface ProcessingProgress {
  totalImages: number;
  completedImages: number;
  currentImage: string;
  stage: 'resizing' | 'converting' | 'compressing' | 'writing';
  percent: number;
}
