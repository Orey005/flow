'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { SourceImage, OptimizationConfig, NamingConfig, ImageVariant, OutputFormat, DimensionsConfig, CompressionConfig } from '@/lib/types';
import { DEFAULT_QUALITY, DEFAULT_SIZES, DEFAULT_SRCSET_WIDTHS } from '@/lib/constants';

export type PipelineStage = 'import' | 'optimize' | 'ship';

interface PipelineState {
  sourceImages: SourceImage[];
  optimizationConfig: OptimizationConfig;
  currentSetId: string | null;
  currentStage: PipelineStage;
}

interface PipelineContextValue extends PipelineState {
  setSourceImages: (images: SourceImage[]) => void;
  setOptimizationConfig: (config: OptimizationConfig) => void;
  updateNaming: (naming: NamingConfig) => void;
  updateVariants: (variants: ImageVariant[]) => void;
  updateFormats: (formats: OutputFormat[]) => void;
  updateDimensions: (dimensions: DimensionsConfig) => void;
  updateCompression: (compression: CompressionConfig) => void;
  setCurrentSetId: (id: string | null) => void;
  setCurrentStage: (stage: PipelineStage) => void;
  reset: () => void;
}

const defaultConfig: OptimizationConfig = {
  naming: { brand: '', productName: '', color: '', keyFeature: '' },
  variants: [],
  formats: ['webp'],
  dimensions: {
    targetSizes: [DEFAULT_SIZES[1]],
    aspectRatio: '1:1',
    resizeMode: 'contain',
    generateSrcset: false,
    srcsetWidths: DEFAULT_SRCSET_WIDTHS,
  },
  compression: {
    quality: DEFAULT_QUALITY,
    stripMetadata: true,
  },
};

const PipelineContext = createContext<PipelineContextValue | null>(null);

export function PipelineProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PipelineState>({
    sourceImages: [],
    optimizationConfig: { ...defaultConfig },
    currentSetId: null,
    currentStage: 'import',
  });

  const setSourceImages = useCallback((images: SourceImage[]) => {
    setState(prev => ({
      ...prev,
      sourceImages: images,
      optimizationConfig: {
        ...prev.optimizationConfig,
        variants: images.map((img, i) => ({
          sourceImage: img,
          variantSuffix: `image-${i + 1}`,
          order: i,
        })),
      },
    }));
  }, []);

  const setOptimizationConfig = useCallback((config: OptimizationConfig) => {
    setState(prev => ({ ...prev, optimizationConfig: config }));
  }, []);

  const updateNaming = useCallback((naming: NamingConfig) => {
    setState(prev => ({
      ...prev,
      optimizationConfig: { ...prev.optimizationConfig, naming },
    }));
  }, []);

  const updateVariants = useCallback((variants: ImageVariant[]) => {
    setState(prev => ({
      ...prev,
      optimizationConfig: { ...prev.optimizationConfig, variants },
    }));
  }, []);

  const updateFormats = useCallback((formats: OutputFormat[]) => {
    setState(prev => ({
      ...prev,
      optimizationConfig: { ...prev.optimizationConfig, formats },
    }));
  }, []);

  const updateDimensions = useCallback((dimensions: DimensionsConfig) => {
    setState(prev => ({
      ...prev,
      optimizationConfig: { ...prev.optimizationConfig, dimensions },
    }));
  }, []);

  const updateCompression = useCallback((compression: CompressionConfig) => {
    setState(prev => ({
      ...prev,
      optimizationConfig: { ...prev.optimizationConfig, compression },
    }));
  }, []);

  const setCurrentSetId = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, currentSetId: id }));
  }, []);

  const setCurrentStage = useCallback((stage: PipelineStage) => {
    setState(prev => ({ ...prev, currentStage: stage }));
  }, []);

  const reset = useCallback(() => {
    setState({
      sourceImages: [],
      optimizationConfig: { ...defaultConfig },
      currentSetId: null,
      currentStage: 'import',
    });
  }, []);

  return (
    <PipelineContext.Provider
      value={{
        ...state,
        setSourceImages,
        setOptimizationConfig,
        updateNaming,
        updateVariants,
        updateFormats,
        updateDimensions,
        updateCompression,
        setCurrentSetId,
        setCurrentStage,
        reset,
      }}
    >
      {children}
    </PipelineContext.Provider>
  );
}

export function usePipeline() {
  const ctx = useContext(PipelineContext);
  if (!ctx) throw new Error('usePipeline must be used within PipelineProvider');
  return ctx;
}
