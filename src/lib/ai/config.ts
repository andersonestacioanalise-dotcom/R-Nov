import 'server-only';

/**
 * Leitura das variáveis de ambiente. Este arquivo só roda no servidor ("server-only"):
 * se alguém tentar importá-lo num componente de cliente, o build falha — assim as chaves
 * nunca vão parar no navegador.
 */

export interface TextConfig {
  provider: 'anthropic' | 'openai';
  apiKey: string;
  model: string;
  baseUrl: string;
}

export interface ImageConfig {
  provider: 'openai' | 'replicate';
  apiKey: string;
  model: string;
  size: string;
  baseUrl: string;
}

export interface AudioConfig {
  provider: 'openai' | 'elevenlabs';
  apiKey: string;
  model: string;
  baseUrl: string;
}

const env = (name: string): string => (process.env[name] ?? '').trim();

export function getTextConfig(): TextConfig | null {
  const pref = env('TEXT_PROVIDER').toLowerCase();
  const order: Array<'anthropic' | 'openai'> =
    pref === 'openai' ? ['openai', 'anthropic'] : ['anthropic', 'openai'];

  for (const provider of order) {
    if (provider === 'anthropic' && env('ANTHROPIC_API_KEY')) {
      return {
        provider,
        apiKey: env('ANTHROPIC_API_KEY'),
        model: env('ANTHROPIC_MODEL') || 'claude-sonnet-5-5',
        baseUrl: env('ANTHROPIC_BASE_URL') || 'https://api.anthropic.com',
      };
    }
    if (provider === 'openai' && env('OPENAI_API_KEY')) {
      return {
        provider,
        apiKey: env('OPENAI_API_KEY'),
        model: env('OPENAI_TEXT_MODEL') || 'gpt-4o-mini',
        baseUrl: env('OPENAI_BASE_URL') || 'https://api.openai.com/v1',
      };
    }
  }
  return null;
}

export function getImageConfig(): ImageConfig | null {
  const pref = env('IMAGE_PROVIDER').toLowerCase();
  const order: Array<'openai' | 'replicate'> =
    pref === 'replicate' ? ['replicate', 'openai'] : ['openai', 'replicate'];

  for (const provider of order) {
    if (provider === 'openai' && env('OPENAI_API_KEY')) {
      return {
        provider,
        apiKey: env('OPENAI_API_KEY'),
        model: env('OPENAI_IMAGE_MODEL') || 'gpt-image-1',
        size: env('OPENAI_IMAGE_SIZE') || '1024x1536',
        baseUrl: env('OPENAI_BASE_URL') || 'https://api.openai.com/v1',
      };
    }
    if (provider === 'replicate' && env('REPLICATE_API_TOKEN')) {
      return {
        provider,
        apiKey: env('REPLICATE_API_TOKEN'),
        model: env('REPLICATE_IMAGE_MODEL') || 'black-forest-labs/flux-schnell',
        size: '9:16',
        baseUrl: 'https://api.replicate.com/v1',
      };
    }
  }
  return null;
}

export function getAudioConfig(): AudioConfig | null {
  const pref = env('AUDIO_PROVIDER').toLowerCase();
  const order: Array<'openai' | 'elevenlabs'> =
    pref === 'elevenlabs' ? ['elevenlabs', 'openai'] : ['openai', 'elevenlabs'];

  for (const provider of order) {
    if (provider === 'openai' && env('OPENAI_API_KEY')) {
      return {
        provider,
        apiKey: env('OPENAI_API_KEY'),
        model: env('OPENAI_TTS_MODEL') || 'gpt-4o-mini-tts',
        baseUrl: env('OPENAI_BASE_URL') || 'https://api.openai.com/v1',
      };
    }
    if (provider === 'elevenlabs' && env('ELEVENLABS_API_KEY')) {
      return {
        provider,
        apiKey: env('ELEVENLABS_API_KEY'),
        model: env('ELEVENLABS_MODEL') || 'eleven_multilingual_v2',
        baseUrl: 'https://api.elevenlabs.io/v1',
      };
    }
  }
  return null;
}

export function voiceFor(
  provider: 'openai' | 'elevenlabs',
  gender: 'feminina' | 'masculina' | 'neutra',
): string {
  if (provider === 'openai') {
    if (gender === 'feminina') return env('OPENAI_VOICE_FEMALE') || 'nova';
    if (gender === 'masculina') return env('OPENAI_VOICE_MALE') || 'onyx';
    return env('OPENAI_VOICE_NEUTRAL') || 'alloy';
  }
  const female = env('ELEVENLABS_VOICE_FEMALE');
  const male = env('ELEVENLABS_VOICE_MALE');
  if (gender === 'feminina') return female;
  if (gender === 'masculina') return male;
  return env('ELEVENLABS_VOICE_NEUTRAL') || female || male;
}

export function accessCode(): string {
  return env('APP_ACCESS_CODE');
}
