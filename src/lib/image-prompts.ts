import { STYLES } from './constants';
import type { Character, Scene, VisualStyle } from './types';

const styleSuffix = (style: VisualStyle) => STYLES.find((s) => s.id === style)?.promptSuffix ?? STYLES[0].promptSuffix;

/** Personagens que aparecem na cena: quem fala ou é citado no texto/prompt da cena. */
export function charactersInScene(scene: Scene, characters: Character[]): Character[] {
  const haystack = `${scene.imagePrompt} ${scene.summary} ${scene.narration}`.toLowerCase();
  return characters.filter((c) => {
    const name = c.name.trim().toLowerCase();
    if (!name) return false;
    return scene.dialogues.some((d) => d.character.trim().toLowerCase() === name) || haystack.includes(name);
  });
}

/**
 * Prompt final de imagem da cena.
 * A consistência visual vem de injetar a descrição fixa (visualPrompt) de cada personagem
 * presente na cena — a mesma em todas as imagens — mais o mesmo estilo e formato.
 */
export function buildScenePrompt(scene: Scene, characters: Character[], style: VisualStyle): string {
  const present = charactersInScene(scene, characters);
  const bible = present
    .map((c) => `- ${c.name}: ${c.visualPrompt || [c.appearance, c.clothes].filter(Boolean).join('; ')}`)
    .join('\n');
  const setting = [scene.location, scene.timeOfDay].filter(Boolean).join(', ');

  return [
    'Vertical 9:16 full-frame composition for a short-form video, subject centered with safe margins for captions.',
    scene.imagePrompt,
    setting ? `Setting: ${setting}.` : '',
    present.length ? `Characters (keep their appearance EXACTLY identical in every image):\n${bible}` : '',
    `Art style: ${styleSuffix(style)}.`,
    'No text, no letters, no watermark, no captions.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Ficha visual do personagem (character sheet) para gerar a imagem de referência. */
export function buildCharacterSheetPrompt(c: Character, style: VisualStyle): string {
  const description = c.visualPrompt || [c.appearance, c.clothes].filter(Boolean).join('; ');
  return [
    'Character design reference sheet, full body, neutral standing pose, plain light background, centered, vertical composition.',
    `Character: ${description}`,
    c.personality ? `Expression and attitude that reflect: ${c.personality}` : '',
    `Art style: ${styleSuffix(style)}.`,
    'No text, no letters, no watermark.',
  ]
    .filter(Boolean)
    .join('\n');
}
