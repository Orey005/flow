import { MAX_ALT_TEXT_LENGTH } from './constants';

export function sanitizeForFilename(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function validateAltText(text: string): { valid: boolean; length: number; message?: string } {
  const length = text.length;
  if (length === 0) return { valid: false, length, message: 'Alt text is required' };
  if (length > MAX_ALT_TEXT_LENGTH) return { valid: false, length, message: `Alt text exceeds ${MAX_ALT_TEXT_LENGTH} characters` };
  return { valid: true, length };
}

export function validateFolderPath(path: string): { valid: boolean; message?: string } {
  if (!path.trim()) return { valid: false, message: 'Folder path is required' };
  return { valid: true };
}

export function validateOptimizationConfig(config: {
  naming: { productName: string };
  formats: string[];
  dimensions: { targetSizes: number[] };
}): { valid: boolean; message?: string } {
  if (!config.naming.productName.trim()) {
    return { valid: false, message: 'Product name is required' };
  }
  if (config.formats.length === 0) {
    return { valid: false, message: 'Select at least one output format' };
  }
  if (config.dimensions.targetSizes.length === 0) {
    return { valid: false, message: 'Select at least one target size' };
  }
  return { valid: true };
}
