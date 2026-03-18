import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import { generateFilename, generateAltText } from './naming';
import { ASPECT_RATIOS } from './constants';
import type {
  SourceImage,
  OptimizationConfig,
  ProcessedImage,
  ImageSet,
  SEOManifest,
  OutputFormat,
  NamingConfig,
  ImageVariant,
} from './types';

const SETS_DIR = path.join(process.cwd(), 'data', 'sets');

interface ProcessOptions {
  width: number;
  height: number;
  fit: 'contain' | 'cover' | 'fill';
  format: OutputFormat;
  quality: number;
  stripMetadata: boolean;
}

export async function processImage(
  inputPath: string,
  outputPath: string,
  options: ProcessOptions,
): Promise<{ sizeBytes: number; width: number; height: number }> {
  let pipeline = sharp(inputPath).resize(options.width, options.height, {
    fit: options.fit,
    background: { r: 255, g: 255, b: 255, alpha: 1 },
  });

  if (options.stripMetadata) {
    pipeline = pipeline.rotate(); // auto-rotate based on EXIF, then strip
  }

  const formatOptions = { quality: options.quality };
  switch (options.format) {
    case 'webp':
      pipeline = pipeline.webp(formatOptions);
      break;
    case 'avif':
      pipeline = pipeline.avif(formatOptions);
      break;
    case 'png':
      pipeline = pipeline.png({ compressionLevel: 9 });
      break;
    case 'jpeg':
      pipeline = pipeline.jpeg(formatOptions);
      break;
  }

  if (options.stripMetadata) {
    pipeline = pipeline.withMetadata({});
  }

  const info = await pipeline.toFile(outputPath);
  return { sizeBytes: info.size, width: info.width, height: info.height };
}

function computeDimensions(
  targetSize: number,
  aspectRatio: string,
): { width: number; height: number } {
  const ratio = ASPECT_RATIOS[aspectRatio as keyof typeof ASPECT_RATIOS] || ASPECT_RATIOS['1:1'];
  if (ratio.w >= ratio.h) {
    return { width: targetSize, height: Math.round(targetSize * (ratio.h / ratio.w)) };
  }
  return { width: Math.round(targetSize * (ratio.w / ratio.h)), height: targetSize };
}

export type ProgressCallback = (progress: {
  totalImages: number;
  completedImages: number;
  currentImage: string;
  stage: 'resizing' | 'converting' | 'compressing' | 'writing';
  percent: number;
}) => void;

export async function processBatch(
  config: OptimizationConfig,
  onProgress?: ProgressCallback,
): Promise<ImageSet> {
  const setId = uuidv4();
  const setDir = path.join(SETS_DIR, setId);
  await fs.mkdir(setDir, { recursive: true });

  const processedImages: ProcessedImage[] = [];
  const { variants, formats, dimensions, compression, naming } = config;
  const totalOps = variants.length * dimensions.targetSizes.length * formats.length;
  let completed = 0;

  for (const variant of variants) {
    for (const size of dimensions.targetSizes) {
      const { width, height } = computeDimensions(size, dimensions.aspectRatio);

      for (const format of formats) {
        const filename = generateFilename(naming, variant.variantSuffix, size, format);
        const outputPath = path.join(setDir, filename);

        onProgress?.({
          totalImages: totalOps,
          completedImages: completed,
          currentImage: filename,
          stage: 'converting',
          percent: Math.round((completed / totalOps) * 100),
        });

        const result = await processImage(variant.sourceImage.originalPath, outputPath, {
          width,
          height,
          fit: dimensions.resizeMode,
          format,
          quality: compression.quality,
          stripMetadata: compression.stripMetadata,
        });

        const altText =
          variant.altTextOverride || generateAltText(naming, variant.variantSuffix);

        processedImages.push({
          filename,
          format,
          width: result.width,
          height: result.height,
          sizeBytes: result.sizeBytes,
          altText,
          variantSuffix: variant.variantSuffix,
        });

        completed++;
      }
    }
  }

  onProgress?.({
    totalImages: totalOps,
    completedImages: totalOps,
    currentImage: '',
    stage: 'writing',
    percent: 100,
  });

  const manifest = generateManifest(naming, processedImages, dimensions.generateSrcset);

  const imageSet: ImageSet = {
    id: setId,
    createdAt: new Date().toISOString(),
    naming,
    images: processedImages,
    manifest,
  };

  await fs.writeFile(path.join(setDir, 'manifest.json'), JSON.stringify(imageSet, null, 2));

  return imageSet;
}

function generateManifest(
  naming: NamingConfig,
  images: ProcessedImage[],
  generateSrcset: boolean,
): SEOManifest {
  const filenames = images.map(img => img.filename);
  const altTexts: Record<string, string> = {};
  const dims: Record<string, { width: number; height: number }> = {};
  const fileSizes: Record<string, number> = {};
  const srcsetValues: Record<string, string> = {};

  for (const img of images) {
    altTexts[img.filename] = img.altText;
    dims[img.filename] = { width: img.width, height: img.height };
    fileSizes[img.filename] = img.sizeBytes;
  }

  if (generateSrcset) {
    // Group by variant + format, then build srcset string
    const groups = new Map<string, ProcessedImage[]>();
    for (const img of images) {
      const key = `${img.variantSuffix}-${img.format}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(img);
    }
    for (const [, group] of groups) {
      const srcset = group.map(img => `${img.filename} ${img.width}w`).join(', ');
      for (const img of group) {
        srcsetValues[img.filename] = srcset;
      }
    }
  }

  const schemaOrgSnippet = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: [naming.brand, naming.productName].filter(Boolean).join(' '),
    brand: naming.brand ? { '@type': 'Brand', name: naming.brand } : undefined,
    image: filenames.filter(f => f.includes('front')).slice(0, 1),
  };

  return {
    filenames,
    altTexts,
    dimensions: dims,
    fileSizes,
    schemaOrgSnippet,
    srcsetValues,
    lazyLoading: true,
  };
}
