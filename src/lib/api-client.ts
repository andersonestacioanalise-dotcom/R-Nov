import { getAccessCode } from './storage';
import type { AiStatus, TextTask, VoiceGender } from './types';

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(message: string, code = 'ERROR', status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  const code = getAccessCode();
  if (code) headers.set('x-access-code', code);

  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError('Sem conexão com o servidor. Verifique sua internet e tente de novo.', 'NETWORK');
  }
  if (!res.ok) {
    let body: { error?: string; code?: string } = {};
    try {
      body = await res.json();
    } catch {
      /* resposta sem JSON */
    }
    throw new ApiError(body.error ?? `Erro ${res.status} no servidor.`, body.code ?? 'ERROR', res.status);
  }
  return res;
}

/** Chamada de texto. O servidor monta o prompt a partir de `task` + `input`. */
export async function aiText(task: TextTask, input: unknown): Promise<unknown> {
  const res = await request('/api/ai/text', { method: 'POST', body: JSON.stringify({ task, input }) });
  const data = (await res.json()) as { result: unknown };
  return data.result;
}

/** Retorna a imagem como data URL (PNG/JPEG em base64). */
export async function aiImage(prompt: string): Promise<string> {
  const res = await request('/api/ai/image', { method: 'POST', body: JSON.stringify({ prompt }) });
  const data = (await res.json()) as { image: string };
  return data.image;
}

export async function aiAudio(params: {
  text: string;
  gender: VoiceGender;
  instructions?: string;
}): Promise<Blob> {
  const res = await request('/api/ai/audio', { method: 'POST', body: JSON.stringify(params) });
  return res.blob();
}

export async function getAiStatus(): Promise<AiStatus> {
  const res = await request('/api/ai/status', { method: 'GET' });
  return (await res.json()) as AiStatus;
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'NOT_CONFIGURED') return `${e.message} Abra Configurações para ver como ativar.`;
    return e.message;
  }
  if (e instanceof Error) return e.message;
  return 'Algo deu errado. Tente novamente.';
}
