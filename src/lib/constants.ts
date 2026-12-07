import type { CharacterRole, Genre, VisualStyle, VoiceGender } from './types';

export const GENRES: Array<{ id: Genre; label: string; emoji: string; desc: string }> = [
  { id: 'romance', label: 'Romance', emoji: '💕', desc: 'Paixões, triângulos e reviravoltas' },
  { id: 'drama', label: 'Drama', emoji: '🎭', desc: 'Conflitos fortes e segredos' },
  { id: 'comedia', label: 'Comédia', emoji: '😂', desc: 'Situações engraçadas e leves' },
  { id: 'suspense', label: 'Suspense', emoji: '🕵️', desc: 'Mistério e tensão crescente' },
  { id: 'terror-leve', label: 'Terror leve', emoji: '👻', desc: 'Arrepio sem exagero' },
  { id: 'infantil', label: 'Infantil', emoji: '🧸', desc: 'Aventuras para toda a família' },
  { id: 'fantasia', label: 'Fantasia', emoji: '🧙', desc: 'Magia, reinos e criaturas' },
];

export const AUDIENCES = ['Jovens (13–24)', 'Adultos (25+)', 'Família', 'Crianças (até 12)'];

export const STYLES: Array<{ id: VisualStyle; label: string; desc: string; promptSuffix: string }> = [
  {
    id: '2d',
    label: '2D',
    desc: 'Vetorial, cores chapadas e contornos limpos',
    promptSuffix:
      'flat 2D vector cartoon illustration, clean bold outlines, vibrant colors, cel shading, modern animated series look',
  },
  {
    id: '3d',
    label: '3D',
    desc: 'Estilo filme de animação com luz cinematográfica',
    promptSuffix:
      '3D animated movie style, soft cinematic lighting, expressive stylized characters, smooth shading, high-quality render',
  },
  {
    id: 'cartoon',
    label: 'Cartoon',
    desc: 'Expressões exageradas e visual divertido',
    promptSuffix:
      'classic cartoon style, exaggerated expressions, thick outlines, playful bright colors, hand-drawn feel',
  },
  {
    id: 'anime',
    label: 'Animação (anime)',
    desc: 'Olhos expressivos e fundos detalhados',
    promptSuffix:
      'anime-style animation, detailed painted backgrounds, expressive eyes, dynamic cel-shaded lighting, key visual quality',
  },
];

export const ROLES: Array<{ id: CharacterRole; label: string }> = [
  { id: 'protagonista', label: 'Protagonista' },
  { id: 'antagonista', label: 'Antagonista' },
  { id: 'secundario', label: 'Secundário' },
];

export const VOICE_GENDERS: Array<{ id: VoiceGender; label: string }> = [
  { id: 'feminina', label: 'Voz feminina' },
  { id: 'masculina', label: 'Voz masculina' },
  { id: 'neutra', label: 'Voz neutra' },
];

export const DURATION_MIN = 30;
export const DURATION_MAX = 180;
export const DEFAULT_DURATION = 60;

export const DEFAULT_PROJECT_NAME = 'Minha novelinha';
