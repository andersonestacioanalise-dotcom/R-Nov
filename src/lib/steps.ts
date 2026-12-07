import type { Project } from './types';

export interface StepDef {
  id: 'story' | 'characters' | 'script' | 'scenes' | 'episode' | 'export';
  title: string;
  description: string;
  done: (p: Project, episode: number) => boolean;
}

/** Os 6 passos do fluxo guiado "Criar novelinha". */
export const STEPS: StepDef[] = [
  { id: 'story', title: 'História', description: 'Escolha o gênero e gere sua história', done: (p) => !!p.story },
  { id: 'characters', title: 'Personagens', description: 'Monte o elenco e a ficha visual', done: (p) => p.characters.length > 0 },
  { id: 'script', title: 'Roteiro', description: 'Transforme o episódio em cenas e falas', done: (p, ep) => !!p.scripts[ep] },
  {
    id: 'scenes',
    title: 'Cenas',
    description: 'Prompts e imagens verticais 9:16',
    done: (p, ep) => {
      const s = p.scripts[ep];
      return !!s && s.scenes.length > 0 && s.scenes.every((sc) => sc.imagePrompt.trim().length > 0);
    },
  },
  { id: 'episode', title: 'Episódio', description: 'Duração, abertura e cliffhanger', done: (p, ep) => !!p.episodes[ep]?.opening },
  { id: 'export', title: 'Exportar', description: 'Baixe roteiro, prompts, falas e legendas', done: () => false },
];

/** Progresso geral do projeto (0–100), por marcos. */
export function overallProgress(p: Project): number {
  const milestones = [
    !!p.story,
    p.characters.length > 0,
    Object.keys(p.scripts).length > 0,
    Object.values(p.episodes).some((e) => !!e.opening),
    Object.keys(p.viral).length > 0,
  ];
  return Math.round((milestones.filter(Boolean).length / milestones.length) * 100);
}

/** Índice do primeiro passo ainda não concluído (ou o último). */
export function nextStepIndex(p: Project, episode: number): number {
  const i = STEPS.findIndex((s) => !s.done(p, episode));
  return i === -1 ? STEPS.length - 1 : i;
}
