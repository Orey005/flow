import { sanitizeForFilename } from './validation';
import type { NamingConfig, OutputFormat } from './types';

export function generateFilename(
  naming: NamingConfig,
  variantSuffix: string,
  size: number,
  format: OutputFormat,
): string {
  const parts = [
    naming.brand,
    naming.productName,
    naming.color,
    naming.keyFeature,
    variantSuffix,
    String(size),
  ]
    .map(sanitizeForFilename)
    .filter(Boolean);

  const ext = format === 'jpeg' ? 'jpg' : format;
  return `${parts.join('-')}.${ext}`;
}

export function generateAltText(naming: NamingConfig, variantSuffix: string): string {
  return [naming.brand, naming.productName, naming.color, naming.keyFeature, variantSuffix]
    .map(s => s.trim())
    .filter(Boolean)
    .join(' ');
}

export function generateFilenamePreview(naming: NamingConfig, format: OutputFormat): string {
  return generateFilename(naming, '{variant}', 1500, format)
    .replace('1500', '{size}');
}
