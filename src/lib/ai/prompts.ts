import 'server-only';
import type { TextTask } from '../types';
import type { TextRequest } from './text';

type Input = Record<string, unknown>;

const SYSTEM = `Você é o roteirista-chefe do "Novelinha AI Studio", especialista em novelinhas animadas verticais (9:16) para TikTok, Instagram Reels e YouTube Shorts.
Escreva sempre em português do Brasil, com linguagem natural, emocional e fácil de falar em voz alta.
Pense em retenção: gancho forte nos primeiros 3 segundos, ritmo rápido, conflito claro e final de episódio que dá vontade de ver o próximo.
Conteúdo adequado a todos os públicos: sem violência gráfica, sem conteúdo sexual explícito, sem discurso de ódio.
Responda SOMENTE com um objeto JSON válido (sem markdown, sem comentários, sem texto antes ou depois).`;

const MAX_FIELD = 4000;

function s(v: unknown, max = MAX_FIELD): string {
  if (typeof v === 'string') return v.trim().slice(0, max);
  if (typeof v === 'number') return String(v);
  return '';
}

function n(v: unknown, fallback: number, min: number, max: number): number {
  const x = Number(v);
  if (!Number.isFinite(x)) return fallback;
  return Math.min(max, Math.max(min, Math.round(x)));
}

function j(v: unknown, max = 24000): string {
  try {
    return JSON.stringify(v ?? null).slice(0, max);
  } catch {
    return 'null';
  }
}

const GENRE_LABEL: Record<string, string> = {
  romance: 'romance',
  drama: 'drama',
  comedia: 'comédia',
  suspense: 'suspense',
  'terror-leve': 'terror leve (arrepio sem exagero, sem gore)',
  infantil: 'infantil (aventura para toda a família)',
  fantasia: 'fantasia',
};

const STYLE_LABEL: Record<string, string> = {
  '2d': 'animação 2D vetorial',
  '3d': 'animação 3D estilo filme',
  cartoon: 'cartoon clássico',
  anime: 'animação estilo anime',
};

const EPISODE_SCHEMA = `{"number":1,"title":"título curto do episódio","summary":"o que acontece (2-3 frases)","hook":"gancho dos primeiros 3 segundos","cliffhanger":"como o episódio termina deixando curiosidade"}`;

function story(input: Input): TextRequest {
  const count = n(input.episodeCount, 5, 1, 20);
  const genre = GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40);
  return {
    system: SYSTEM,
    maxTokens: 6000,
    user: `Crie uma história completa de novelinha animada.

Ideia do criador: ${s(input.idea) || '(livre — surpreenda, mas mantenha forte potencial viral)'}
Gênero: ${genre}
Quantidade de episódios: ${count}
Tom desejado: ${s(input.tone, 200) || 'envolvente'}
Público: ${s(input.audience, 100) || 'jovens'}

Regras:
- A história tem começo, meio e fim distribuídos nos ${count} episódios.
- Todo episódio (menos o último) termina em cliffhanger. O último fecha a história de forma satisfatória.
- Todo episódio abre com um gancho forte nos primeiros 3 segundos.
- Crie exatamente 6 títulos virais curtos (até 60 caracteres) para a série, sem enganar o público.
- "episodes" deve ter exatamente ${count} itens.

Formato JSON:
{"title":"título principal","viralTitles":["..."],"logline":"1 frase que vende a história","synopsis":"resumo em 4-6 frases","beginning":"começo","middle":"meio","end":"fim","openingHook":"gancho geral para prender a audiência","episodes":[${EPISODE_SCHEMA}]}`,
  };
}

function titles(input: Input): TextRequest {
  return {
    system: SYSTEM,
    maxTokens: 1500,
    user: `Gere 8 títulos virais (até 60 caracteres) para esta novelinha animada. Misture curiosidade, emoção e promessa clara, sem clickbait enganoso.

Título atual: ${s(input.title, 200)}
Sinopse: ${s(input.synopsis)}
Gênero: ${GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40)}

Formato JSON: {"titles":["..."]}`,
  };
}

function continueStory(input: Input): TextRequest {
  const count = n(input.count, 3, 1, 10);
  const start = n(input.startNumber, 1, 1, 100);
  return {
    system: SYSTEM,
    maxTokens: 4000,
    user: `Continue esta novelinha criando ${count} novos episódios, numerados a partir do ${start}.

Título: ${s(input.title, 200)}
Gênero: ${GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40)}
Sinopse: ${s(input.synopsis)}
Personagens: ${j(input.characters, 4000)}
Episódios já existentes: ${j(input.episodes, 8000)}
Direção da continuação (opcional): ${s(input.direction, 600) || 'livre'}

Regras:
- O primeiro novo episódio retoma o último gancho/cliffhanger existente.
- Introduza um novo conflito (a história anterior pode ter sido encerrada) e mantenha os personagens coerentes.
- Todos terminam em cliffhanger, exceto se a direção pedir um final.
- "episodes" deve ter exatamente ${count} itens.

Formato JSON: {"episodes":[${EPISODE_SCHEMA}]}`,
  };
}

const CHARACTER_SCHEMA = `{"name":"nome","age":"idade fictícia (ex: 17 anos)","role":"protagonista|antagonista|secundario","appearance":"aparência em português (cabelo, olhos, pele, altura, marcas)","clothes":"roupas e acessórios característicos","personality":"personalidade em 1-2 frases","traits":"3-5 características marcantes separadas por vírgula","voiceGender":"feminina|masculina|neutra","voiceStyle":"como a voz soa (ex: doce e animada, grave e debochada)","visualPrompt":"EM INGLÊS: descrição visual fixa e ultra específica (idade aparente, tom de pele, formato e cor do cabelo, cor dos olhos, roupa e acessórios com cores exatas) para reutilizar em TODA imagem"}`;

function characters(input: Input): TextRequest {
  const count = n(input.count, 3, 1, 8);
  return {
    system: SYSTEM,
    maxTokens: 4500,
    user: `Crie ${count} personagem(ns) para esta novelinha animada.

Título: ${s(input.title, 200)}
Ideia/Sinopse: ${s(input.synopsis) || s(input.idea)}
Gênero: ${GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40)}
Estilo visual: ${STYLE_LABEL[s(input.style)] ?? '2D'}
Personagens que já existem (não repita nomes nem papéis iguais): ${j(input.existing, 3000)}
Pedido do criador: ${s(input.hint, 600) || 'o que a história precisar (inclua um protagonista se ainda não existir)'}

Regras:
- Nomes brasileiros fáceis de falar e de lembrar.
- Cada personagem precisa ser visualmente inconfundível (cores e silhueta distintas).
- visualPrompt SEMPRE em inglês e sem citar o nome do personagem.

Formato JSON: {"characters":[${CHARACTER_SCHEMA}]}`,
  };
}

function characterSheet(input: Input): TextRequest {
  return {
    system: SYSTEM,
    maxTokens: 800,
    user: `Escreva a descrição visual fixa (em inglês) deste personagem para manter consistência em todas as imagens. Seja ultra específico: idade aparente, tom de pele, cabelo (cor, comprimento, penteado), cor dos olhos, roupa e acessórios com cores exatas, traços marcantes. Sem citar o nome. 40 a 70 palavras.

Estilo visual: ${STYLE_LABEL[s(input.style)] ?? '2D'}
Idade: ${s(input.age, 60)}
Aparência: ${s(input.appearance)}
Roupas: ${s(input.clothes)}
Personalidade: ${s(input.personality, 600)}
Características: ${s(input.traits, 600)}

Formato JSON: {"visualPrompt":"..."}`,
  };
}

function script(input: Input): TextRequest {
  const duration = n(input.targetDurationSec, 60, 30, 180);
  const sceneCount = Math.max(3, Math.min(20, Math.round(duration / 10)));
  const episode = n(input.episode, 1, 1, 100);
  return {
    system: SYSTEM,
    maxTokens: 8000,
    user: `Transforme o episódio abaixo em um roteiro completo, dividido em cenas, para vídeo vertical de ${duration} segundos.

Série: ${s(input.title, 200)} (${GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40)})
Sinopse geral: ${s(input.synopsis)}
Estilo visual: ${STYLE_LABEL[s(input.style)] ?? '2D'}
Personagens (use os nomes EXATOS nas falas): ${j(input.characters, 6000)}
Episódio ${episode}: ${j(input.outline, 3000)}
${input.nextOutline ? `Próximo episódio (para preparar o final): ${j(input.nextOutline, 1500)}` : 'Este é o último episódio: feche a história com emoção e satisfação.'}
${input.previousSummary ? `Resumo do episódio anterior: ${s(input.previousSummary, 1200)}` : ''}

Regras:
- Aproximadamente ${sceneCount} cenas; a soma de durationSec deve ficar perto de ${duration}.
- A primeira cena entra direto no gancho (nada de introdução lenta). A última cena entrega o cliffhanger (ou o final, se for o último episódio).
- Falas curtas (máx. 18 palavras), naturais, com conflito. Use "narration" para a voz do narrador (pode ficar vazio).
- Para cada fala: "emotion" (uma palavra), "expression" (expressão facial/corporal) e "delivery" (como interpretar: ritmo, volume, pausas).
- "imagePrompt": EM INGLÊS, descreve ambiente, ação, enquadramento, ângulo de câmera e iluminação para imagem vertical 9:16. Cite os personagens apenas pelo nome — a aparência deles é inserida automaticamente depois. Não escreva texto na imagem.

Formato JSON:
{"title":"título do episódio","scenes":[{"location":"local","timeOfDay":"momento do dia","summary":"o que acontece","narration":"narração (ou vazio)","durationSec":8,"dialogues":[{"character":"Nome exato","text":"fala","emotion":"emoção","expression":"expressão","delivery":"interpretação"}],"imagePrompt":"..."}]}`,
  };
}

function scenePrompts(input: Input): TextRequest {
  return {
    system: SYSTEM,
    maxTokens: 5000,
    user: `Refine os prompts de imagem das cenas abaixo para ficarem profissionais, cinematográficos e variados (alterne planos: aberto, médio, close, over-the-shoulder; varie ângulos e luz). Vertical 9:16, sem texto na imagem.

Estilo visual: ${STYLE_LABEL[s(input.style)] ?? '2D'}
Personagens (cite SOMENTE pelo nome; a aparência é inserida automaticamente): ${j(input.characterNames, 1500)}
Cenas: ${j(input.scenes, 14000)}

Regras: prompts EM INGLÊS, 40 a 90 palavras, descrevendo ambiente, ação, emoção, enquadramento, câmera e iluminação. Mantenha a continuidade entre cenas (mesmos locais, mesmo figurino).

Formato JSON: {"scenes":[{"number":1,"imagePrompt":"..."}]}`,
  };
}

function voices(input: Input): TextRequest {
  return {
    system: SYSTEM,
    maxTokens: 5000,
    user: `Crie sugestões de interpretação de voz para as falas abaixo (dublagem de novelinha animada em português do Brasil).

Personagens: ${j(input.characters, 3000)}
Falas (cada uma tem uma "key"): ${j(input.lines, 16000)}

Para cada fala, descreva em UMA frase curta como interpretar: tom, ritmo, volume, pausas, respiração, intenção. Para cada personagem, descreva o perfil geral da voz em voiceStyle.

Formato JSON: {"characters":[{"name":"Nome","voiceStyle":"perfil da voz"}],"lines":[{"key":"s1d1","delivery":"interpretação"}]}`,
  };
}

function episode(input: Input): TextRequest {
  const isLast = input.isLast === true;
  return {
    system: SYSTEM,
    maxTokens: 2000,
    user: `Escreva a abertura e o encerramento deste episódio de novelinha animada vertical de ${n(input.targetDurationSec, 60, 30, 180)} segundos.

Série: ${s(input.title, 200)}
Episódio ${n(input.episode, 1, 1, 100)}: ${j(input.outline, 2500)}
Cenas do episódio: ${j(input.scenes, 8000)}
${input.nextOutline ? `Próximo episódio: ${j(input.nextOutline, 1500)}` : ''}
${isLast ? 'Este é o ÚLTIMO episódio: o encerramento fecha a série e convida a assistir outras histórias.' : 'O episódio termina em cliffhanger.'}

Regras:
- "opening": abertura de 3 a 5 segundos (vinheta + texto na tela + frase do narrador; pode incluir "Anteriormente..." se fizer sentido).
- "closing": encerramento curto com chamada para curtir/seguir/comentar.
- "cliffhanger": a última imagem/frase que deixa o público ansioso${isLast ? ' (use um gancho de despedida emocionante)' : ''}.
- "nextTeaser": frase de 1 linha anunciando o próximo episódio${isLast ? ' (ou a próxima história)' : ''}.

Formato JSON: {"opening":"...","closing":"...","cliffhanger":"...","nextTeaser":"..."}`,
  };
}

function viral(input: Input): TextRequest {
  return {
    system: SYSTEM,
    maxTokens: 3500,
    user: `Crie o pacote de publicação viral para o episódio abaixo (TikTok, Instagram Reels e YouTube Shorts).

Série: ${s(input.title, 200)} (${GENRE_LABEL[s(input.genre)] ?? s(input.genre, 40)})
Episódio ${n(input.episode, 1, 1, 100)}: ${j(input.outline, 2500)}
Cenas: ${j(input.scenes, 5000)}
${input.hasNext ? `Próximo episódio: ${j(input.nextOutline, 1500)}` : 'Este é o último episódio da série.'}

Regras:
- 5 títulos chamativos (até 60 caracteres), sem enganar.
- captionTikTok: até 150 caracteres, com emojis e gancho.
- captionInstagram: até 300 caracteres, pode usar quebras de linha, termina com pergunta para gerar comentários.
- 15 hashtags (misture amplas e de nicho, em português e inglês), cada uma começando com #.
- youtubeTitle: até 70 caracteres. youtubeDescription: 2-3 parágrafos curtos + hashtags no final.
- 4 chamadas (nextEpisodeCtas) para o próximo episódio${input.hasNext ? '' : ' (ou para a próxima série)'}.

Formato JSON: {"titles":["..."],"captionTikTok":"...","captionInstagram":"...","hashtags":["#..."],"youtubeTitle":"...","youtubeDescription":"...","nextEpisodeCtas":["..."]}`,
  };
}

const BUILDERS: Record<TextTask, (input: Input) => TextRequest> = {
  story,
  titles,
  continue: continueStory,
  characters,
  'character-sheet': characterSheet,
  script,
  'scene-prompts': scenePrompts,
  voices,
  episode,
  viral,
};

export function isTextTask(v: unknown): v is TextTask {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(BUILDERS, v);
}

export function buildTextPrompt(task: TextTask, input: unknown): TextRequest {
  const safe: Input = input && typeof input === 'object' && !Array.isArray(input) ? (input as Input) : {};
  return BUILDERS[task](safe);
}
