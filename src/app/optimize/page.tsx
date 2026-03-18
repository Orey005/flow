'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { usePipeline } from '@/hooks/usePipeline';
import { VARIANT_SUFFIXES, DEFAULT_SIZES, MAX_ALT_TEXT_LENGTH, FILE_SIZE_THRESHOLDS } from '@/lib/constants';
import { sanitizeForFilename, validateAltText, validateOptimizationConfig } from '@/lib/validation';
import { generateAltText } from '@/lib/naming';
import type { OutputFormat, AspectRatio, ResizeMode, ImageVariant } from '@/lib/types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ALL_FORMATS: { value: OutputFormat; label: string }[] = [
  { value: 'webp', label: 'WebP' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
  { value: 'avif', label: 'AVIF' },
];

const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: '1:1', label: '1:1 (Square)' },
  { value: '4:5', label: '4:5 (Portrait)' },
  { value: '3:4', label: '3:4 (Vertical)' },
];

const RESIZE_OPTIONS: { value: ResizeMode; label: string }[] = [
  { value: 'contain', label: 'Contain' },
  { value: 'cover', label: 'Cover' },
  { value: 'fill', label: 'Fill' },
];

export default function OptimizePage() {
  const router = useRouter();
  const {
    sourceImages,
    optimizationConfig,
    updateNaming,
    updateVariants,
    updateFormats,
    updateDimensions,
    updateCompression,
    setCurrentStage,
    setCurrentSetId,
  } = usePipeline();

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, currentImage: '' });
  const [error, setError] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(['naming', 'variants', 'format', 'compression']),
  );

  const { naming, variants, formats, dimensions, compression } = optimizationConfig;

  useEffect(() => {
    setCurrentStage('optimize');
  }, [setCurrentStage]);

  useEffect(() => {
    if (sourceImages.length === 0) {
      router.push('/import');
    }
  }, [sourceImages, router]);

  // Live filename preview
  const filenamePreview = useMemo(() => {
    const parts = [naming.brand, naming.productName, naming.color, naming.keyFeature, 'front', '1500']
      .map(sanitizeForFilename)
      .filter(Boolean);
    const ext = formats[0] === 'jpeg' ? 'jpg' : formats[0] || 'webp';
    return parts.length > 0 ? `${parts.join('-')}.${ext}` : 'product-name-variant-size.webp';
  }, [naming, formats]);

  function toggleSection(id: string) {
    setOpenSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleNamingChange(field: keyof typeof naming, value: string) {
    updateNaming({ ...naming, [field]: value });
  }

  function handleVariantSuffix(index: number, suffix: string) {
    const updated = [...variants];
    updated[index] = { ...updated[index], variantSuffix: suffix };
    updateVariants(updated);
  }

  function handleVariantAltText(index: number, text: string) {
    const updated = [...variants];
    updated[index] = { ...updated[index], altTextOverride: text };
    updateVariants(updated);
  }

  function handleAutoAltText(index: number) {
    const variant = variants[index];
    const alt = generateAltText(naming, variant.variantSuffix);
    handleVariantAltText(index, alt);
  }

  function handleAutoAllAltTexts() {
    const updated = variants.map(v => ({
      ...v,
      altTextOverride: generateAltText(naming, v.variantSuffix),
    }));
    updateVariants(updated);
  }

  function moveVariant(index: number, direction: -1 | 1) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= variants.length) return;
    const updated = [...variants];
    const temp = updated[index];
    updated[index] = { ...updated[newIndex], order: index };
    updated[newIndex] = { ...temp, order: newIndex };
    updateVariants(updated);
  }

  function toggleFormat(format: OutputFormat) {
    const updated = formats.includes(format)
      ? formats.filter(f => f !== format)
      : [...formats, format];
    updateFormats(updated);
  }

  function toggleSize(size: number) {
    const updated = dimensions.targetSizes.includes(size)
      ? dimensions.targetSizes.filter(s => s !== size)
      : [...dimensions.targetSizes, size];
    updateDimensions({ ...dimensions, targetSizes: updated });
  }

  async function handleProcess() {
    const validation = validateOptimizationConfig(optimizationConfig);
    if (!validation.valid) {
      setError(validation.message || 'Invalid configuration');
      return;
    }

    setProcessing(true);
    setError(null);
    setProgress({ percent: 0, currentImage: '' });

    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: optimizationConfig }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCurrentSetId(data.setId);
      setProgress({ percent: 100, currentImage: '' });

      setTimeout(() => {
        setCurrentStage('ship');
        router.push('/ship');
      }, 500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    } finally {
      setProcessing(false);
    }
  }

  if (sourceImages.length === 0) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Optimize Images</h1>
        <p className="text-neutral-400 mt-1">
          Configure SEO parameters for {sourceImages.length} image{sourceImages.length !== 1 ? 's' : ''}.
        </p>
      </div>

      {/* Filename Preview */}
      <div className="px-4 py-3 bg-neutral-900 border border-neutral-700 rounded-lg">
        <p className="text-xs text-neutral-500 mb-1">Filename preview</p>
        <p className="text-sm font-mono text-green-400">{filenamePreview}</p>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-900/30 border border-red-800 rounded-lg text-red-300">
          {error}
        </div>
      )}

      {/* Section A: Naming */}
      <Section title="Naming" id="naming" open={openSections.has('naming')} onToggle={toggleSection}>
        <div className="grid grid-cols-2 gap-4">
          {(['brand', 'productName', 'color', 'keyFeature'] as const).map(field => (
            <div key={field}>
              <label className="block text-xs text-neutral-400 mb-1 capitalize">
                {field === 'productName' ? 'Product Name' : field === 'keyFeature' ? 'Key Feature' : field}
              </label>
              <input
                type="text"
                value={naming[field]}
                onChange={e => handleNamingChange(field, e.target.value)}
                placeholder={field === 'brand' ? 'e.g. Nike' : field === 'productName' ? 'e.g. Air Force 1' : field === 'color' ? 'e.g. white' : 'e.g. low-top'}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-neutral-500"
              />
            </div>
          ))}
        </div>
      </Section>

      {/* Section B: Variants & Alt Text */}
      <Section title="Variants & Alt Text" id="variants" open={openSections.has('variants')} onToggle={toggleSection}>
        <div className="flex justify-end mb-3">
          <button
            onClick={handleAutoAllAltTexts}
            className="text-xs px-3 py-1 bg-neutral-800 text-neutral-300 rounded hover:bg-neutral-700 transition-colors"
          >
            Auto-generate all alt texts
          </button>
        </div>
        <div className="space-y-3">
          {variants.map((variant, i) => (
            <div key={i} className="flex gap-3 items-start p-3 bg-neutral-900 border border-neutral-800 rounded-lg">
              {/* Thumbnail */}
              <div className="w-16 h-16 flex-shrink-0 bg-neutral-800 rounded overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/thumbnails?path=${encodeURIComponent(variant.sourceImage.originalPath)}`}
                  alt={variant.sourceImage.filename}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex gap-2 items-center">
                  {/* Variant suffix select */}
                  <select
                    value={variant.variantSuffix}
                    onChange={e => handleVariantSuffix(i, e.target.value)}
                    className="px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-sm text-white focus:outline-none"
                  >
                    {VARIANT_SUFFIXES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    {!VARIANT_SUFFIXES.includes(variant.variantSuffix as typeof VARIANT_SUFFIXES[number]) && (
                      <option value={variant.variantSuffix}>{variant.variantSuffix}</option>
                    )}
                  </select>

                  {/* Reorder buttons */}
                  <button
                    onClick={() => moveVariant(i, -1)}
                    disabled={i === 0}
                    className="px-2 py-1 text-xs bg-neutral-800 rounded hover:bg-neutral-700 disabled:opacity-30 transition-colors"
                  >
                    &#9650;
                  </button>
                  <button
                    onClick={() => moveVariant(i, 1)}
                    disabled={i === variants.length - 1}
                    className="px-2 py-1 text-xs bg-neutral-800 rounded hover:bg-neutral-700 disabled:opacity-30 transition-colors"
                  >
                    &#9660;
                  </button>

                  <span className="text-xs text-neutral-500 ml-auto">
                    {variant.sourceImage.filename}
                  </span>
                </div>

                {/* Alt text */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={variant.altTextOverride || ''}
                    onChange={e => handleVariantAltText(i, e.target.value)}
                    placeholder="Alt text (auto-generated if empty)"
                    maxLength={MAX_ALT_TEXT_LENGTH}
                    className="flex-1 px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-500"
                  />
                  <button
                    onClick={() => handleAutoAltText(i)}
                    className="text-xs px-2 py-1 bg-neutral-800 text-neutral-400 rounded hover:bg-neutral-700 transition-colors"
                    title="Auto-generate"
                  >
                    Auto
                  </button>
                </div>
                {variant.altTextOverride && (
                  <AltTextCounter text={variant.altTextOverride} />
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Section C: Format & Dimensions */}
      <Section title="Format & Dimensions" id="format" open={openSections.has('format')} onToggle={toggleSection}>
        <div className="space-y-5">
          {/* Formats */}
          <div>
            <label className="block text-xs text-neutral-400 mb-2">Output Formats</label>
            <div className="flex gap-3">
              {ALL_FORMATS.map(f => (
                <label key={f.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formats.includes(f.value)}
                    onChange={() => toggleFormat(f.value)}
                    className="accent-white"
                  />
                  <span className="text-sm text-white">{f.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div>
            <label className="block text-xs text-neutral-400 mb-2">Aspect Ratio</label>
            <div className="flex gap-3">
              {ASPECT_OPTIONS.map(a => (
                <label key={a.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="aspectRatio"
                    checked={dimensions.aspectRatio === a.value}
                    onChange={() => updateDimensions({ ...dimensions, aspectRatio: a.value })}
                    className="accent-white"
                  />
                  <span className="text-sm text-white">{a.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Target Sizes */}
          <div>
            <label className="block text-xs text-neutral-400 mb-2">Target Sizes (px)</label>
            <div className="flex gap-3">
              {DEFAULT_SIZES.map(size => (
                <label key={size} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dimensions.targetSizes.includes(size)}
                    onChange={() => toggleSize(size)}
                    className="accent-white"
                  />
                  <span className="text-sm text-white">{size}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Resize Mode */}
          <div>
            <label className="block text-xs text-neutral-400 mb-2">Resize Mode</label>
            <div className="flex gap-3">
              {RESIZE_OPTIONS.map(r => (
                <label key={r.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resizeMode"
                    checked={dimensions.resizeMode === r.value}
                    onChange={() => updateDimensions({ ...dimensions, resizeMode: r.value })}
                    className="accent-white"
                  />
                  <span className="text-sm text-white">{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Srcset Toggle */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dimensions.generateSrcset}
                onChange={() => updateDimensions({ ...dimensions, generateSrcset: !dimensions.generateSrcset })}
                className="accent-white"
              />
              <span className="text-sm text-white">Generate srcset</span>
            </label>
            {dimensions.generateSrcset && (
              <span className="text-xs text-neutral-500">
                Widths: {dimensions.srcsetWidths.join(', ')}px
              </span>
            )}
          </div>
        </div>
      </Section>

      {/* Section D: Compression */}
      <Section title="Compression" id="compression" open={openSections.has('compression')} onToggle={toggleSection}>
        <div className="space-y-4">
          {/* Quality Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-neutral-400">Quality</label>
              <span className="text-sm font-mono text-white">{compression.quality}%</span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={compression.quality}
              onChange={e => updateCompression({ ...compression, quality: Number(e.target.value) })}
              className="w-full accent-white"
            />
            <div className="flex justify-between text-xs text-neutral-600 mt-1">
              <span>Smaller file</span>
              <span>Higher quality</span>
            </div>
          </div>

          {/* Strip Metadata */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={compression.stripMetadata}
              onChange={() => updateCompression({ ...compression, stripMetadata: !compression.stripMetadata })}
              className="accent-white"
            />
            <span className="text-sm text-white">Strip metadata (EXIF)</span>
          </label>

          {/* File Size Reference */}
          <div className="flex gap-4 text-xs">
            <span className="text-green-400">&#9679; &lt;{formatBytes(FILE_SIZE_THRESHOLDS.ideal)} ideal</span>
            <span className="text-yellow-400">&#9679; &lt;{formatBytes(FILE_SIZE_THRESHOLDS.acceptable)} acceptable</span>
            <span className="text-red-400">&#9679; &gt;{formatBytes(FILE_SIZE_THRESHOLDS.max)} too large</span>
          </div>
        </div>
      </Section>

      {/* Process Button */}
      <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
        <div className="text-sm text-neutral-400">
          {variants.length} image{variants.length !== 1 ? 's' : ''} &times;{' '}
          {dimensions.targetSizes.length} size{dimensions.targetSizes.length !== 1 ? 's' : ''} &times;{' '}
          {formats.length} format{formats.length !== 1 ? 's' : ''} ={' '}
          <span className="text-white font-medium">
            {variants.length * dimensions.targetSizes.length * formats.length} files
          </span>
        </div>

        <button
          onClick={handleProcess}
          disabled={processing}
          className="px-8 py-3 bg-white text-black font-medium rounded-lg hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {processing ? 'Processing...' : 'Process Images'}
        </button>
      </div>

      {/* Progress Bar */}
      {processing && (
        <div className="space-y-2">
          <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          {progress.currentImage && (
            <p className="text-xs text-neutral-500">{progress.currentImage}</p>
          )}
        </div>
      )}
    </div>
  );
}

// --- Helper Components ---

function Section({
  title,
  id,
  open,
  onToggle,
  children,
}: {
  title: string;
  id: string;
  open: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-neutral-800 rounded-lg overflow-hidden">
      <button
        onClick={() => onToggle(id)}
        className="w-full flex items-center justify-between px-4 py-3 bg-neutral-900 hover:bg-neutral-800 transition-colors"
      >
        <span className="font-medium text-sm">{title}</span>
        <span className="text-neutral-500 text-xs">{open ? '&#9650;' : '&#9660;'}</span>
      </button>
      {open && <div className="p-4 space-y-4">{children}</div>}
    </div>
  );
}

function AltTextCounter({ text }: { text: string }) {
  const result = validateAltText(text);
  return (
    <p className={`text-xs ${result.valid ? 'text-neutral-500' : 'text-red-400'}`}>
      {result.length}/{MAX_ALT_TEXT_LENGTH} characters
      {!result.valid && result.message && ` — ${result.message}`}
    </p>
  );
}
