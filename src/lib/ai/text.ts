import 'server-only';
import type { TextConfig } from './config';

export interface TextRequest {
  system: string;
  user: string;
  maxTokens: number;
}

export class UpstreamError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } | string; message?: string };
    if (typeof body.error === 'string') return body.error;
    return body.error?.message ?? body.message ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

async function callAnthropic(cfg: TextConfig, req: TextRequest): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'x-api-key': cfg.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: req.maxTokens,
      system: req.system,
      messages: [{ role: 'user', content: req.user }],
    }),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  const text = (data.content ?? [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text ?? '')
    .join('');
  if (!text) throw new UpstreamError('A IA retornou uma resposta vazia.', 502);
  return text;
}

async function callOpenAI(cfg: TextConfig, req: TextRequest): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: 'system', content: req.system },
        { role: 'user', content: req.user },
      ],
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = data.choices?.[0]?.message?.content ?? '';
  if (!text) throw new UpstreamError('A IA retornou uma resposta vazia.', 502);
  return text;
}

export function generateText(cfg: TextConfig, req: TextRequest): Promise<string> {
  return cfg.provider === 'anthropic' ? callAnthropic(cfg, req) : callOpenAI(cfg, req);
}
