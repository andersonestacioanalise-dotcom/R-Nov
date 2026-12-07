export type Genre =
  | 'romance'
  | 'drama'
  | 'comedia'
  | 'suspense'
  | 'terror-leve'
  | 'infantil'
  | 'fantasia';

export type VisualStyle = '2d' | '3d' | 'cartoon' | 'anime';
export type CharacterRole = 'protagonista' | 'antagonista' | 'secundario';
export type VoiceGender = 'feminina' | 'masculina' | 'neutra';

export interface Brief {
  idea: string;
  genre: Genre;
  episodeCount: number;
  tone: string;
  audience: string;
}

export interface EpisodeOutline {
  number: number;
  title: string;
  summary: string;
  hook: string;
  cliffhanger: string;
}

export interface Story {
  title: string;
  viralTitles: string[];
  logline: string;
  synopsis: string;
  beginning: string;
  middle: string;
  end: string;
  openingHook: string;
  episodes: EpisodeOutline[];
}

export interface Character {
  id: string;
  name: string;
  age: string;
  role: CharacterRole;
  appearance: string;
  clothes: string;
  personality: string;
  traits: string;
  voiceGender: VoiceGender;
  voiceStyle: string;
  /** Descrição visual fixa (em inglês) reaproveitada em TODA imagem para manter a consistência. */
  visualPrompt: string;
}

export interface DialogueLine {
  id: string;
  character: string;
  text: string;
  emotion: string;
  expression: string;
  delivery: string;
}

export interface Scene {
  id: string;
  number: number;
  location: string;
  timeOfDay: string;
  summary: string;
  narration: string;
  dialogues: DialogueLine[];
  /** Descrição da cena para a IA de imagem (em inglês, sem aparência dos personagens). */
  imagePrompt: string;
  durationSec: number;
}

export interface EpisodeScript {
  episode: number;
  title: string;
  scenes: Scene[];
}

export interface EpisodePlan {
  episode: number;
  targetDurationSec: number;
  opening: string;
  closing: string;
  cliffhanger: string;
  nextTeaser: string;
}

export interface ViralPack {
  episode: number;
  titles: string[];
  captionTikTok: string;
  captionInstagram: string;
  hashtags: string[];
  youtubeTitle: string;
  youtubeDescription: string;
  nextEpisodeCtas: string[];
}

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  brief: Brief;
  style: VisualStyle;
  narratorGender: VoiceGender;
  story: Story | null;
  characters: Character[];
  scripts: Record<number, EpisodeScript>;
  episodes: Record<number, EpisodePlan>;
  viral: Record<number, ViralPack>;
  wizardStep: number;
}

export interface HistoryEntry {
  id: string;
  at: string;
  projectId: string;
  projectName: string;
  action: string;
}

export interface AiStatus {
  accessCodeRequired: boolean;
  authorized: boolean;
  text: { configured: boolean; provider: string | null; model: string | null };
  image: { configured: boolean; provider: string | null; model: string | null };
  audio: { configured: boolean; provider: string | null; model: string | null };
}

export type TextTask =
  | 'story'
  | 'titles'
  | 'continue'
  | 'characters'
  | 'character-sheet'
  | 'script'
  | 'scene-prompts'
  | 'voices'
  | 'episode'
  | 'viral';
