'use client';

import Link from 'next/link';
import { usePipeline, type PipelineStage } from '@/hooks/usePipeline';

const steps: { stage: PipelineStage; label: string; href: string }[] = [
  { stage: 'import', label: 'Import', href: '/import' },
  { stage: 'optimize', label: 'Optimize', href: '/optimize' },
  { stage: 'ship', label: 'Ship', href: '/ship' },
];

export default function PipelineStepper() {
  const { currentStage, sourceImages, currentSetId } = usePipeline();

  const stageIndex = steps.findIndex(s => s.stage === currentStage);

  function canNavigate(stage: PipelineStage): boolean {
    if (stage === 'import') return true;
    if (stage === 'optimize') return sourceImages.length > 0;
    if (stage === 'ship') return currentSetId !== null || true; // always allow viewing shipped sets
    return false;
  }

  return (
    <nav className="flex items-center justify-center gap-2 py-4 px-6 border-b border-neutral-800">
      {steps.map((step, i) => {
        const isActive = step.stage === currentStage;
        const isCompleted = i < stageIndex;
        const navigable = canNavigate(step.stage);

        return (
          <div key={step.stage} className="flex items-center gap-2">
            {i > 0 && (
              <div className={`w-12 h-px ${isCompleted || isActive ? 'bg-white' : 'bg-neutral-700'}`} />
            )}
            {navigable ? (
              <Link
                href={step.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-black'
                    : isCompleted
                      ? 'bg-neutral-800 text-white hover:bg-neutral-700'
                      : 'bg-neutral-900 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300'
                }`}
              >
                <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                  isActive ? 'bg-black text-white' : isCompleted ? 'bg-white text-black' : 'bg-neutral-700 text-neutral-400'
                }`}>
                  {isCompleted ? '✓' : i + 1}
                </span>
                {step.label}
              </Link>
            ) : (
              <span className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-neutral-900 text-neutral-600 cursor-not-allowed">
                <span className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold bg-neutral-700 text-neutral-500">
                  {i + 1}
                </span>
                {step.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
