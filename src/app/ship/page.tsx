'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePipeline } from '@/hooks/usePipeline';
import type { ImageSet } from '@/lib/types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ShipPage() {
  const router = useRouter();
  const { setCurrentStage, currentSetId, reset } = usePipeline();
  const [sets, setSets] = useState<ImageSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setCurrentStage('ship');
  }, [setCurrentStage]);

  const fetchSets = useCallback(async () => {
    try {
      const res = await fetch('/api/sets');
      const data = await res.json();
      setSets(data.sets || []);
    } catch {
      setSets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSets();
  }, [fetchSets]);

  // Auto-expand the set that was just processed
  useEffect(() => {
    if (currentSetId && sets.some(s => s.id === currentSetId)) {
      setExpandedId(currentSetId);
    }
  }, [currentSetId, sets]);

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      await fetch(`/api/sets/${id}`, { method: 'DELETE' });
      setSets(prev => prev.filter(s => s.id !== id));
      if (expandedId === id) setExpandedId(null);
    } catch {
      // ignore
    } finally {
      setDeleting(null);
    }
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  }

  function handleNewBatch() {
    reset();
    router.push('/import');
  }

  function getBaseUrl(): string {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return '';
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-neutral-500">Loading sets...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ship</h1>
          <p className="text-neutral-400 mt-1">
            {sets.length} completed set{sets.length !== 1 ? 's' : ''} ready for the kitty app.
          </p>
        </div>
        <button
          onClick={handleNewBatch}
          className="px-6 py-3 bg-white text-black font-medium rounded-lg hover:bg-neutral-200 transition-colors"
        >
          New Batch
        </button>
      </div>

      {sets.length === 0 && (
        <div className="text-center py-16 text-neutral-500">
          No processed sets yet. Start by importing and optimizing images.
        </div>
      )}

      {/* Sets List */}
      <div className="space-y-4">
        {sets.map(set => {
          const totalSize = set.images.reduce((sum, img) => sum + img.sizeBytes, 0);
          const isExpanded = expandedId === set.id;
          const productLabel = [set.naming.brand, set.naming.productName].filter(Boolean).join(' ') || 'Unnamed Set';

          return (
            <div key={set.id} className="border border-neutral-800 rounded-lg overflow-hidden">
              {/* Set Header */}
              <button
                onClick={() => setExpandedId(isExpanded ? null : set.id)}
                className="w-full flex items-center justify-between px-4 py-4 bg-neutral-900 hover:bg-neutral-800 transition-colors text-left"
              >
                <div>
                  <p className="font-medium">{productLabel}</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    {set.images.length} file{set.images.length !== 1 ? 's' : ''} &middot;{' '}
                    {formatBytes(totalSize)} &middot; {formatDate(set.createdAt)}
                  </p>
                </div>
                <span className="text-neutral-500 text-sm">{isExpanded ? '\u25B2' : '\u25BC'}</span>
              </button>

              {/* Expanded Detail */}
              {isExpanded && (
                <div className="p-4 space-y-5">
                  {/* Image Grid */}
                  <div>
                    <p className="text-xs text-neutral-400 mb-2">Images</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                      {set.images.map(img => (
                        <div key={img.filename} className="bg-neutral-900 rounded-lg overflow-hidden border border-neutral-800">
                          <div className="aspect-square bg-neutral-800 relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/sets/${set.id}/images/${img.filename}`}
                              alt={img.altText}
                              className="w-full h-full object-contain"
                              loading="lazy"
                            />
                          </div>
                          <div className="p-2">
                            <p className="text-xs text-neutral-300 truncate">{img.filename}</p>
                            <p className="text-xs text-neutral-500">
                              {img.width}&times;{img.height} &middot; {formatBytes(img.sizeBytes)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Alt Texts */}
                  <div>
                    <p className="text-xs text-neutral-400 mb-2">Alt Texts</p>
                    <div className="space-y-1">
                      {set.images.map(img => (
                        <div key={img.filename} className="flex gap-2 text-xs">
                          <span className="text-neutral-500 font-mono w-48 truncate flex-shrink-0">{img.filename}</span>
                          <span className="text-neutral-300">{img.altText}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* API Endpoints */}
                  <div>
                    <p className="text-xs text-neutral-400 mb-2">API Endpoints (for kitty app)</p>
                    <div className="space-y-2">
                      <EndpointRow
                        label="Get set manifest"
                        url={`${getBaseUrl()}/api/sets/${set.id}`}
                        copied={copied}
                        onCopy={copyToClipboard}
                      />
                      {set.images.slice(0, 3).map(img => (
                        <EndpointRow
                          key={img.filename}
                          label={img.filename}
                          url={`${getBaseUrl()}/api/sets/${set.id}/images/${img.filename}`}
                          copied={copied}
                          onCopy={copyToClipboard}
                        />
                      ))}
                      {set.images.length > 3 && (
                        <p className="text-xs text-neutral-600 pl-2">
                          ...and {set.images.length - 3} more images
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Schema.org Snippet */}
                  {set.manifest.schemaOrgSnippet && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-neutral-400">Schema.org Snippet</p>
                        <button
                          onClick={() => copyToClipboard(JSON.stringify(set.manifest.schemaOrgSnippet, null, 2), 'schema')}
                          className="text-xs text-neutral-500 hover:text-white transition-colors"
                        >
                          {copied === 'schema' ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <pre className="text-xs text-neutral-400 bg-neutral-900 p-3 rounded-lg overflow-x-auto border border-neutral-800">
                        {JSON.stringify(set.manifest.schemaOrgSnippet, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Delete Button */}
                  <div className="flex justify-end pt-2 border-t border-neutral-800">
                    <button
                      onClick={() => handleDelete(set.id)}
                      disabled={deleting === set.id}
                      className="px-4 py-2 text-sm text-red-400 border border-red-800 rounded-lg hover:bg-red-900/30 disabled:opacity-50 transition-colors"
                    >
                      {deleting === set.id ? 'Deleting...' : 'Delete Set'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* API Reference */}
      {sets.length > 0 && (
        <div className="border border-neutral-800 rounded-lg p-4">
          <p className="text-sm font-medium mb-3">API Reference</p>
          <div className="space-y-2 text-xs font-mono text-neutral-400">
            <p><span className="text-green-400">GET</span> /api/sets — List all sets</p>
            <p><span className="text-green-400">GET</span> /api/sets/:id — Get set manifest + metadata</p>
            <p><span className="text-green-400">GET</span> /api/sets/:id/images/:filename — Serve image</p>
            <p><span className="text-red-400">DELETE</span> /api/sets/:id — Remove consumed set</p>
          </div>
        </div>
      )}
    </div>
  );
}

function EndpointRow({
  label,
  url,
  copied,
  onCopy,
}: {
  label: string;
  url: string;
  copied: string | null;
  onCopy: (text: string, label: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded px-3 py-2">
      <span className="text-xs text-neutral-500 flex-shrink-0">{label}</span>
      <code className="text-xs text-neutral-300 truncate flex-1">{url}</code>
      <button
        onClick={() => onCopy(url, label)}
        className="text-xs text-neutral-500 hover:text-white flex-shrink-0 transition-colors"
      >
        {copied === label ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
