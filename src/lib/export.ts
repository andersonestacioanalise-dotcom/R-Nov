import { buildScenePrompt } from './image-prompts';
import { imageKey, loadImage } from './media';
import type { Character, Project, ViralPack } from './types';
import { formatDuration, slugify } from './utils';

const line = (s = '') => s;

export function charactersToText(project: Project): string {
  if (!project.characters.length) return 'Nenhum personagem criado.';
  return project.characters
    .map((c: Character) =>
      [
        `${c.name.toUpperCase()} — ${c.role}`,
        `Idade: ${c.age || '-'}`,
        `Aparência: ${c.appearance || '-'}`,
        `Roupas: ${c.clothes || '-'}`,
        `Personalidade: ${c.personality || '-'}`,
        `Características: ${c.traits || '-'}`,
        `Voz: ${c.voiceGender}${c.voiceStyle ? ` — ${c.voiceStyle}` : ''}`,
        `Prompt visual fixo (EN): ${c.visualPrompt || '-'}`,
      ].join('\n'),
    )
    .join('\n\n---\n\n');
}

export function storyToText(project: Project): string {
  const s = project.story;
  if (!s) return 'Nenhuma história criada.';
  return [
    s.title.toUpperCase(),
    '',
    `Logline: ${s.logline}`,
    `Gancho: ${s.openingHook}`,
    '',
    `Sinopse: ${s.synopsis}`,
    '',
    `Começo: ${s.beginning}`,
    `Meio: ${s.middle}`,
    `Fim: ${s.end}`,
    '',
    'EPISÓDIOS',
    ...s.episodes.map(
      (e) => `\n${e.number}. ${e.title}\n   ${e.summary}\n   Gancho: ${e.hook}\n   Cliffhanger: ${e.cliffhanger}`,
    ),
    '',
    'TÍTULOS VIRAIS',
    ...s.viralTitles.map((t) => `- ${t}`),
  ].join('\n');
}

export function scriptToText(project: Project, episode: number): string {
  const script = project.scripts[episode];
  if (!script) return 'Roteiro ainda não gerado para este episódio.';
  const plan = project.episodes[episode];
  const out: string[] = [`${project.name} — EPISÓDIO ${episode}: ${script.title}`, ''];
  if (plan?.opening) out.push('[ABERTURA]', plan.opening, '');
  for (const sc of script.scenes) {
    out.push(
      `CENA ${sc.number} — ${sc.location || 'Local'}${sc.timeOfDay ? ` (${sc.timeOfDay})` : ''} [~${sc.durationSec}s]`,
    );
    if (sc.summary) out.push(`Ação: ${sc.summary}`);
    if (sc.narration) out.push(`NARRADOR: ${sc.narration}`);
    for (const d of sc.dialogues) {
      const meta = [d.emotion, d.expression].filter(Boolean).join(' | ');
      out.push(`${d.character.toUpperCase()}${meta ? ` (${meta})` : ''}: ${d.text}`);
    }
    out.push('');
  }
  if (plan?.cliffhanger) out.push('[CLIFFHANGER]', plan.cliffhanger, '');
  if (plan?.closing) out.push('[ENCERRAMENTO]', plan.closing, '');
  if (plan?.nextTeaser) out.push('[PRÓXIMO EPISÓDIO]', plan.nextTeaser);
  return out.join('\n');
}

export function imagePromptsToText(project: Project, episode: number): string {
  const script = project.scripts[episode];
  if (!script) return 'Roteiro ainda não gerado para este episódio.';
  return script.scenes
    .map((sc) => `CENA ${sc.number}\n${buildScenePrompt(sc, project.characters, project.style)}`)
    .join('\n\n---\n\n');
}

/** Falas agrupadas por personagem, prontas para colar em ferramentas de voz IA. */
export function voiceLinesToText(project: Project, episode: number, withDirection = true): string {
  const script = project.scripts[episode];
  if (!script) return 'Roteiro ainda não gerado para este episódio.';

  const groups = new Map<string, { header: string; lines: string[] }>();
  const add = (name: string, header: string, text: string) => {
    const key = name.toLowerCase();
    if (!groups.has(key)) groups.set(key, { header, lines: [] });
    groups.get(key)!.lines.push(text);
  };

  for (const sc of script.scenes) {
    if (sc.narration) {
      add('narrador', `NARRADOR — voz ${project.narratorGender}`, withDirection ? `(cena ${sc.number}) ${sc.narration}` : sc.narration);
    }
    for (const d of sc.dialogues) {
      const ch = project.characters.find((c) => c.name.toLowerCase() === d.character.toLowerCase());
      const header = `${d.character.toUpperCase()} — voz ${ch?.voiceGender ?? 'neutra'}${ch?.voiceStyle ? ` (${ch.voiceStyle})` : ''}`;
      const dir = [d.emotion, d.delivery].filter(Boolean).join(' — ');
      add(d.character, header, withDirection ? `(cena ${sc.number}${dir ? `; ${dir}` : ''}) ${d.text}` : d.text);
    }
  }
  return [...groups.values()].map((g) => `${g.header}\n${g.lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`).join('\n\n');
}

export function viralToText(pack: ViralPack | undefined): string {
  if (!pack) return 'Pacote viral ainda não gerado para este episódio.';
  return [
    'TÍTULOS',
    ...pack.titles.map((t) => `- ${t}`),
    '',
    'LEGENDA TIKTOK',
    pack.captionTikTok,
    '',
    'LEGENDA INSTAGRAM',
    pack.captionInstagram,
    '',
    'HASHTAGS',
    pack.hashtags.join(' '),
    '',
    'YOUTUBE — TÍTULO',
    pack.youtubeTitle,
    '',
    'YOUTUBE — DESCRIÇÃO',
    pack.youtubeDescription,
    '',
    'CHAMADAS PARA O PRÓXIMO EPISÓDIO',
    ...pack.nextEpisodeCtas.map((t) => `- ${t}`),
  ].join('\n');
}

export function projectToJson(project: Project): string {
  return JSON.stringify(project, null, 2);
}

export function episodeDurationLabel(project: Project, episode: number): string {
  const sum = project.scripts[episode]?.scenes.reduce((a, s) => a + s.durationSec, 0) ?? 0;
  return formatDuration(sum);
}

/** Pacote ZIP do episódio: textos + imagens geradas (se houver). */
export async function buildEpisodeZip(project: Project, episode: number): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const folder = zip.folder(`${slugify(project.name)}-ep${episode}`)!;

  folder.file('01-historia.txt', storyToText(project));
  folder.file('02-personagens.txt', charactersToText(project));
  folder.file('03-roteiro.txt', scriptToText(project, episode));
  folder.file('04-prompts-de-imagem.txt', imagePromptsToText(project, episode));
  folder.file('05-falas-por-personagem.txt', voiceLinesToText(project, episode, true));
  folder.file('05b-falas-so-texto.txt', voiceLinesToText(project, episode, false));
  folder.file('06-conteudo-viral.txt', viralToText(project.viral[episode]));
  folder.file('projeto.json', projectToJson(project));

  const images = folder.folder('imagens')!;
  const script = project.scripts[episode];
  const jobs: Array<Promise<void>> = [];
  const addImage = (name: string, key: string) =>
    jobs.push(
      loadImage(key).then(async (dataUrl) => {
        if (!dataUrl) return;
        const blob = await (await fetch(dataUrl)).blob();
        const ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
        images.file(`${name}.${ext}`, blob);
      }),
    );

  if (script) {
    for (const sc of script.scenes) {
      addImage(`cena-${String(sc.number).padStart(2, '0')}`, imageKey(project.id, sc.id));
    }
  }
  for (const c of project.characters) addImage(`personagem-${slugify(c.name)}`, imageKey(project.id, c.id));
  await Promise.all(jobs);

  return zip.generateAsync({ type: 'blob' });
}
