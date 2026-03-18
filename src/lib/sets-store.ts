import path from 'path';
import fs from 'fs/promises';
import type { ImageSet } from './types';

const SETS_DIR = path.join(process.cwd(), 'data', 'sets');

export async function listSets(): Promise<ImageSet[]> {
  try {
    const entries = await fs.readdir(SETS_DIR, { withFileTypes: true });
    const sets: ImageSet[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(SETS_DIR, entry.name, 'manifest.json');
      try {
        const raw = await fs.readFile(manifestPath, 'utf-8');
        sets.push(JSON.parse(raw));
      } catch {
        // skip directories without valid manifest
      }
    }

    return sets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

export async function getSet(id: string): Promise<ImageSet | null> {
  const manifestPath = path.join(SETS_DIR, id, 'manifest.json');
  try {
    const raw = await fs.readFile(manifestPath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function deleteSet(id: string): Promise<void> {
  const setDir = path.join(SETS_DIR, id);
  await fs.rm(setDir, { recursive: true, force: true });
}

export function getImagePath(setId: string, filename: string): string {
  return path.join(SETS_DIR, setId, filename);
}
