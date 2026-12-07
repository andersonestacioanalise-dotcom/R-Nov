import 'server-only';
import { voiceFor, type AudioConfig } from './config';
import { UpstreamError } from './text';

export type Gender = 'feminina' | 'masculina' | 'neutra';

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as {
      error?: { message?: string } | string;
      detail?: { message?: string } | string;
    };
    if (typeof body.error === 'string') return body.error;
    if (body.error?.message) return body.error.message;
    if (typeof body.detail === 'string') return body.detail;
    return body.detail?.message ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

async function openaiSpeech(
  cfg: AudioConfig,
  text: string,
  gender: Gender,
  instructions?: string,
): Promise<ArrayBuffer> {
  const body: Record<string, unknown> = {
    model: cfg.model,
    voice: voiceFor('openai', gender),
    input: text,
    response_format: 'mp3',
  };
  // "instructions" (direção de interpretação) é suportado pelos modelos gpt-4o-*-tts.
  if (instructions && cfg.model.includes('gpt-4o')) body.instructions = instructions;

  const res = await fetch(`${cfg.baseUrl}/audio/speech`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  return res.arrayBuffer();
}

async function elevenLabsSpeech(cfg: AudioConfig, text: string, gender: Gender): Promise<ArrayBuffer> {
  const voiceId = voiceFor('elevenlabs', gender);
  if (!voiceId) {
    throw new UpstreamError(
      'Defina ELEVENLABS_VOICE_FEMALE / ELEVENLABS_VOICE_MALE com os Voice IDs do seu painel ElevenLabs.',
      503,
    );
  }
  const res = await fetch(`${cfg.baseUrl}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': cfg.apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: cfg.model }),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  return res.arrayBuffer();
}

export function generateSpeech(
  cfg: AudioConfig,
  text: string,
  gender: Gender,
  instructions?: string,
): Promise<ArrayBuffer> {
  return cfg.provider === 'openai'
    ? openaiSpeech(cfg, text, gender, instructions)
    : elevenLabsSpeech(cfg, text, gender);
}
