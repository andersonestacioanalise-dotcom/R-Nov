import { clamp, uid } from './utils';
import type {
  Character,
  CharacterRole,
  DialogueLine,
  EpisodeOutline,
  EpisodePlan,
  EpisodeScript,
  Scene,
  Story,
  ViralPack,
  VoiceGender,
} from './types';

/**
 * As respostas da IA são JSON "quase sempre" no formato certo. Estes normalizadores
 * garantem tipos e campos mesmo quando o modelo omite ou troca alguma coisa.
 */

const str = (v: unknown, d = ''): string =>
  typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : d;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const strs = (v: unknown): string[] => arr(v).map((x) => str(x)).filter(Boolean);

function normalizeOutline(raw: unknown, index: number, offset = 0): EpisodeOutline {
  const o = obj(raw);
  return {
    number: offset + index + 1,
    title: str(o.title, `Episódio ${offset + index + 1}`),
    summary: str(o.summary),
    hook: str(o.hook),
    cliffhanger: str(o.cliffhanger),
  };
}

export function normalizeStory(raw: unknown): Story {
  const o = obj(raw);
  return {
    title: str(o.title, 'Nova novelinha'),
    viralTitles: strs(o.viralTitles),
    logline: str(o.logline),
    synopsis: str(o.synopsis),
    beginning: str(o.beginning),
    middle: str(o.middle),
    end: str(o.end),
    openingHook: str(o.openingHook),
    episodes: arr(o.episodes).map((e, i) => normalizeOutline(e, i)),
  };
}

export function normalizeContinuation(raw: unknown, offset: number): EpisodeOutline[] {
  const o = obj(raw);
  return arr(o.episodes).map((e, i) => normalizeOutline(e, i, offset));
}

export function normalizeTitles(raw: unknown): string[] {
  return strs(obj(raw).titles);
}

function toRole(v: unknown): CharacterRole {
  const s = str(v).toLowerCase();
  if (s.startsWith('prot')) return 'protagonista';
  if (s.startsWith('antag') || s.includes('vil')) return 'antagonista';
  return 'secundario';
}

function toGender(v: unknown): VoiceGender {
  const s = str(v).toLowerCase();
  if (s.startsWith('fem') || s === 'f' || s === 'female') return 'feminina';
  if (s.startsWith('masc') || s === 'm' || s === 'male') return 'masculina';
  return 'neutra';
}

export function normalizeCharacters(raw: unknown): Character[] {
  return arr(obj(raw).characters)
    .map((c): Character => {
      const o = obj(c);
      return {
        id: uid(),
        name: str(o.name),
        age: str(o.age),
        role: toRole(o.role),
        appearance: str(o.appearance),
        clothes: str(o.clothes),
        personality: str(o.personality),
        traits: str(o.traits),
        voiceGender: toGender(o.voiceGender),
        voiceStyle: str(o.voiceStyle),
        visualPrompt: str(o.visualPrompt),
      };
    })
    .filter((c) => c.name);
}

export function normalizeVisualPrompt(raw: unknown): string {
  return str(obj(raw).visualPrompt);
}

export function normalizeScript(raw: unknown, episode: number, fallbackTitle: string): EpisodeScript {
  const o = obj(raw);
  const scenes = arr(o.scenes).map((s, i): Scene => {
    const so = obj(s);
    const dialogues = arr(so.dialogues).map((d): DialogueLine => {
      const dobj = obj(d);
      return {
        id: uid(),
        character: str(dobj.character),
        text: str(dobj.text),
        emotion: str(dobj.emotion),
        expression: str(dobj.expression),
        delivery: str(dobj.delivery),
      };
    });
    return {
      id: uid(),
      number: i + 1,
      location: str(so.location),
      timeOfDay: str(so.timeOfDay),
      summary: str(so.summary),
      narration: str(so.narration),
      dialogues: dialogues.filter((d) => d.text),
      imagePrompt: str(so.imagePrompt),
      durationSec: clamp(Number(so.durationSec) || 8, 3, 60),
    };
  });
  return { episode, title: str(o.title, fallbackTitle), scenes };
}

export function normalizePlan(raw: unknown, episode: number, targetDurationSec: number): EpisodePlan {
  const o = obj(raw);
  return {
    episode,
    targetDurationSec,
    opening: str(o.opening),
    closing: str(o.closing),
    cliffhanger: str(o.cliffhanger),
    nextTeaser: str(o.nextTeaser),
  };
}

export function normalizeViral(raw: unknown, episode: number): ViralPack {
  const o = obj(raw);
  const tags = strs(o.hashtags).map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`));
  return {
    episode,
    titles: strs(o.titles),
    captionTikTok: str(o.captionTikTok),
    captionInstagram: str(o.captionInstagram),
    hashtags: tags,
    youtubeTitle: str(o.youtubeTitle),
    youtubeDescription: str(o.youtubeDescription),
    nextEpisodeCtas: strs(o.nextEpisodeCtas),
  };
}

/** Prompts refinados: devolve mapa número-da-cena → prompt. */
export function normalizeScenePrompts(raw: unknown): Record<number, string> {
  const out: Record<number, string> = {};
  arr(obj(raw).scenes).forEach((s, i) => {
    const so = obj(s);
    const n = Number(so.number) || i + 1;
    const p = str(so.imagePrompt);
    if (p) out[n] = p;
  });
  return out;
}

export interface VoiceResult {
  lines: Record<string, string>;
  characters: Record<string, string>;
}

export function normalizeVoices(raw: unknown): VoiceResult {
  const o = obj(raw);
  const lines: Record<string, string> = {};
  for (const l of arr(o.lines)) {
    const lo = obj(l);
    const key = str(lo.key);
    const delivery = str(lo.delivery);
    if (key && delivery) lines[key] = delivery;
  }
  const characters: Record<string, string> = {};
  for (const c of arr(o.characters)) {
    const co = obj(c);
    const name = str(co.name);
    const style = str(co.voiceStyle);
    if (name && style) characters[name.toLowerCase()] = style;
  }
  return { lines, characters };
}
