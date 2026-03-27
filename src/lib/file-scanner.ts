import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { ALLOWED_EXTENSIONS } from './constants';
import type { SourceImage } from './types';

export async function scanExportFolder(folderPath: string): Promise<{
  images: SourceImage[];
  exportPath: string;
}> {
  // Normalize path separators
  const normalized = folderPath.replace(/\\/g, '/');

  // Check if the folder itself is named "export" or look for an export subfolder
  let exportPath: string;
  const baseName = path.basename(normalized).toLowerCase();

  if (baseName === 'export') {
    exportPath = normalized;
  } else {
    exportPath = path.join(normalized, 'export');
  }

  // Verify export folder exists
  try {
    const stat = await fs.stat(exportPath);
    if (!stat.isDirectory()) {
      throw new Error(`"${exportPath}" is not a directory`);
    }
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      throw new Error(`Export folder not found. Looked for: ${exportPath}`);
    }
    throw err;
  }

  const entries = await fs.readdir(exportPath, { withFileTypes: true });
  const imageFiles = entries.filter(entry => {
    if (!entry.isFile()) return false;
    const ext = path.extname(entry.name).toLowerCase();
    return ALLOWED_EXTENSIONS.includes(ext);
  });

  if (imageFiles.length === 0) {
    throw new Error('No image files found in export folder');
  }

  const images: SourceImage[] = [];

  for (const file of imageFiles) {
    const filePath = path.join(exportPath, file.name);
    const stat = await fs.stat(filePath);

    let width = 0;
    let height = 0;
    try {
      const metadata = await sharp(filePath).metadata();
      width = metadata.width ?? 0;
      height = metadata.height ?? 0;
    } catch {
      // Skip files that Sharp can't read
      continue;
    }

    images.push({
      originalPath: filePath,
      filename: file.name,
      extension: path.extname(file.name).toLowerCase(),
      sizeBytes: stat.size,
      width,
      height,
    });
  }

  // Sort by filename
  images.sort((a, b) => a.filename.localeCompare(b.filename));

  return { images, exportPath };
}
