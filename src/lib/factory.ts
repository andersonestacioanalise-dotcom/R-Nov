import { DEFAULT_DURATION, DEFAULT_PROJECT_NAME } from './constants';
import type { Character, DialogueLine, EpisodePlan, Project, Scene } from './types';
import { nowIso, uid } from './utils';

export function emptyProject(name: string = DEFAULT_PROJECT_NAME): Project {
  const now = nowIso();
  return {
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    brief: { idea: '', genre: 'romance', episodeCount: 5, tone: '', audience: 'Jovens (13–24)' },
    style: '2d',
    narratorGender: 'feminina',
    story: null,
    characters: [],
    scripts: {},
    episodes: {},
    viral: {},
    wizardStep: 0,
  };
}

export function emptyPlan(episode: number): EpisodePlan {
  return { episode, targetDurationSec: DEFAULT_DURATION, opening: '', closing: '', cliffhanger: '', nextTeaser: '' };
}

export function emptyCharacter(): Character {
  return {
    id: uid(),
    name: '',
    age: '',
    role: 'secundario',
    appearance: '',
    clothes: '',
    personality: '',
    traits: '',
    voiceGender: 'neutra',
    voiceStyle: '',
    visualPrompt: '',
  };
}

export function emptyDialogue(character = ''): DialogueLine {
  return { id: uid(), character, text: '', emotion: '', expression: '', delivery: '' };
}

export function emptyScene(number: number): Scene {
  return {
    id: uid(),
    number,
    location: '',
    timeOfDay: '',
    summary: '',
    narration: '',
    dialogues: [],
    imagePrompt: '',
    durationSec: 8,
  };
}

/** Garante que um projeto importado/antigo tenha todos os campos. */
export function normalizeProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Project>;
  if (typeof r.name !== 'string') return null;
  const base = emptyProject(r.name);
  return {
    ...base,
    ...r,
    id: typeof r.id === 'string' ? r.id : base.id,
    brief: { ...base.brief, ...(r.brief ?? {}) },
    characters: Array.isArray(r.characters) ? r.characters : [],
    scripts: r.scripts && typeof r.scripts === 'object' ? r.scripts : {},
    episodes: r.episodes && typeof r.episodes === 'object' ? r.episodes : {},
    viral: r.viral && typeof r.viral === 'object' ? r.viral : {},
    story: r.story ?? null,
  };
}
