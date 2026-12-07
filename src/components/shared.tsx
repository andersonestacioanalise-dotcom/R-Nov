'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { STYLES } from '@/lib/constants';
import { useStoredImage } from '@/lib/media';
import { useApp } from '@/lib/store';
import type { Project, VisualStyle } from '@/lib/types';
import { cn } from '@/lib/utils';
import { OptionCards } from './ui';

/** Imagem salva no IndexedDB (ou o `fallback` enquanto não existir). */
export function StoredImage({
  storageKey,
  alt,
  className,
  fallback,
}: {
  storageKey: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const src = useStoredImage(storageKey);
  if (!src) return <>{fallback ?? null}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}

export function StylePicker() {
  const { current, updateCurrent } = useApp();
  if (!current) return null;
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">Estilo visual</span>
      <OptionCards<VisualStyle>
        value={current.style}
        onChange={(style) => updateCurrent((p) => ({ ...p, style }))}
        options={STYLES.map((s) => ({ id: s.id, label: s.label, desc: s.desc }))}
        columns="grid-cols-2 lg:grid-cols-4"
      />
    </div>
  );
}

/** Seletor do episódio ativo (compartilhado por roteiro, cenas, episódio, vozes e viral). */
export function EpisodePicker({ project }: { project: Project }) {
  const { activeEpisode, setActiveEpisode } = useApp();
  const total = Math.max(project.story?.episodes.length ?? 0, project.brief.episodeCount, 1);
  const numbers = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Episódio">
      <span className="mr-1 text-sm font-semibold text-slate-600">Episódio</span>
      {numbers.map((n) => {
        const active = n === activeEpisode;
        const hasScript = !!project.scripts[n];
        return (
          <button
            key={n}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setActiveEpisode(n)}
            className={cn(
              'relative flex h-9 min-w-9 items-center justify-center rounded-xl px-3 text-sm font-bold transition',
              active
                ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-md'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-300',
            )}
          >
            {n}
            {hasScript && !active && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-2.5 w-2.5" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
