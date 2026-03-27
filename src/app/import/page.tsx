'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePipeline } from '@/hooks/usePipeline';
import type { SourceImage } from '@/lib/types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImportPage() {
  const router = useRouter();
  const { setSourceImages, setCurrentStage } = usePipeline();
  const [folderPath, setFolderPath] = useState('');
  const [images, setImages] = useState<SourceImage[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    setCurrentStage('import');
  }, [setCurrentStage]);

  async function handleScan() {
    if (!folderPath.trim()) return;
    setLoading(true);
    setError(null);
    setScanned(false);

    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderPath: folderPath.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setImages(data.images);
      setSelected(new Set(data.images.map((_: SourceImage, i: number) => i)));
      setScanned(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to scan folder');
      setImages([]);
    } finally {
      setLoading(false);
    }
  }

  function toggleSelect(index: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === images.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(images.map((_, i) => i)));
    }
  }

  function handleProceed() {
    const selectedImages = images.filter((_, i) => selected.has(i));
    setSourceImages(selectedImages);
    setCurrentStage('optimize');
    router.push('/optimize');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import Images</h1>
        <p className="text-neutral-400 mt-1">
          Select your Capture One session folder. The app will find the &quot;export&quot; subfolder.
        </p>
      </div>

      {/* Folder Input */}
      <div className="flex gap-3">
        <input
          type="text"
          value={folderPath}
          onChange={e => setFolderPath(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleScan()}
          placeholder="Paste folder path (e.g., D:\Photos\Session01)"
          className="flex-1 px-4 py-3 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500"
        />
        <button
          onClick={handleScan}
          disabled={loading || !folderPath.trim()}
          className="px-6 py-3 bg-white text-black font-medium rounded-lg hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Scanning...' : 'Scan'}
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-900/30 border border-red-800 rounded-lg text-red-300">
          {error}
        </div>
      )}

      {/* Image Grid */}
      {scanned && images.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-neutral-400">
              Found {images.length} image{images.length !== 1 ? 's' : ''} &middot;{' '}
              <span className="text-white">{selected.size} selected</span>
            </p>
            <button
              onClick={toggleAll}
              className="text-sm text-neutral-400 hover:text-white transition-colors"
            >
              {selected.size === images.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {images.map((img, i) => (
              <div
                key={img.originalPath}
                onClick={() => toggleSelect(i)}
                className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-colors ${
                  selected.has(i) ? 'border-white' : 'border-neutral-800 opacity-50'
                }`}
              >
                <div className="aspect-square bg-neutral-900 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/thumbnails?path=${encodeURIComponent(img.originalPath)}`}
                    alt={img.filename}
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                  {selected.has(i) && (
                    <div className="absolute top-2 right-2 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <span className="text-black text-xs font-bold">&#10003;</span>
                    </div>
                  )}
                </div>
                <div className="p-2 bg-neutral-900">
                  <p className="text-xs text-neutral-300 truncate">{img.filename}</p>
                  <p className="text-xs text-neutral-500">
                    {img.width}&times;{img.height} &middot; {formatBytes(img.sizeBytes)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Proceed Button */}
          <div className="flex justify-end pt-4">
            <button
              onClick={handleProceed}
              disabled={selected.size === 0}
              className="px-8 py-3 bg-white text-black font-medium rounded-lg hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Proceed with {selected.size} image{selected.size !== 1 ? 's' : ''}
            </button>
          </div>
        </>
      )}

      {scanned && images.length === 0 && !error && (
        <div className="text-center py-12 text-neutral-500">
          No images found in the export folder.
        </div>
      )}
    </div>
  );
}
