'use client';

import { useCallback } from 'react';
import { useApp } from './store';
import type { EpisodePlan, EpisodeScript, Scene } from './types';
import { emptyPlan } from './factory';

/** Atalhos para editar o roteiro/plano do episódio ativo. */
export function useEpisode() {
  const { current, activeEpisode, updateCurrent } = useApp();
  const episode = activeEpisode;
  const script = current?.scripts[episode] ?? null;
  const plan = current?.episodes[episode] ?? emptyPlan(episode);

  const updateScript = useCallback(
    (fn: (s: EpisodeScript) => EpisodeScript, action?: string) => {
      updateCurrent((p) => {
        const s = p.scripts[episode];
        return s ? { ...p, scripts: { ...p.scripts, [episode]: fn(s) } } : p;
      }, action);
    },
    [episode, updateCurrent],
  );

  const patchScene = useCallback(
    (sceneId: string, patch: Partial<Scene>) =>
      updateScript((s) => ({ ...s, scenes: s.scenes.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc)) })),
    [updateScript],
  );

  const patchPlan = useCallback(
    (patch: Partial<EpisodePlan>, action?: string) => {
      updateCurrent((p) => {
        const base = p.episodes[episode] ?? emptyPlan(episode);
        return { ...p, episodes: { ...p.episodes, [episode]: { ...base, ...patch, episode } } };
      }, action);
    },
    [episode, updateCurrent],
  );

  return { episode, script, plan, updateScript, patchScene, patchPlan };
}
