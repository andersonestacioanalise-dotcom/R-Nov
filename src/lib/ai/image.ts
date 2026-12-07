import 'server-only';
import type { ImageConfig } from './config';
import { UpstreamError } from './text';

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } | string; detail?: string; message?: string };
    if (typeof body.error === 'string') return body.error;
    return body.error?.message ?? body.detail ?? body.message ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new UpstreamError('Não foi possível baixar a imagem gerada.', 502);
  const type = res.headers.get('content-type') ?? 'image/png';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

async function openaiImage(cfg: ImageConfig, prompt: string): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: cfg.model, prompt, size: cfg.size, n: 1 }),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  const data = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
  const item = data.data?.[0];
  if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item?.url) return urlToDataUrl(item.url);
  throw new UpstreamError('A IA de imagem não retornou nenhuma imagem.', 502);
}

interface ReplicatePrediction {
  status: string;
  output?: string | string[];
  error?: string | null;
  urls?: { get?: string };
}

async function replicateImage(cfg: ImageConfig, prompt: string): Promise<string> {
  const headers = { Authorization: `Bearer ${cfg.apiKey}`, 'content-type': 'application/json' };
  const res = await fetch(`${cfg.baseUrl}/models/${cfg.model}/predictions`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'wait' },
    body: JSON.stringify({ input: { prompt, aspect_ratio: '9:16', output_format: 'png', num_outputs: 1 } }),
  });
  if (!res.ok) throw new UpstreamError(await readError(res), res.status);
  let pred = (await res.json()) as ReplicatePrediction;

  // Se ainda estiver processando, consulta até ~45s.
  for (let i = 0; i < 30 && (pred.status === 'starting' || pred.status === 'processing'); i++) {
    if (!pred.urls?.get) break;
    await new Promise((r) => setTimeout(r, 1500));
    const poll = await fetch(pred.urls.get, { headers });
    if (!poll.ok) throw new UpstreamError(await readError(poll), poll.status);
    pred = (await poll.json()) as ReplicatePrediction;
  }

  if (pred.status !== 'succeeded') {
    throw new UpstreamError(pred.error || 'A geração de imagem não terminou a tempo.', 502);
  }
  const out = Array.isArray(pred.output) ? pred.output[0] : pred.output;
  if (!out) throw new UpstreamError('A IA de imagem não retornou nenhuma imagem.', 502);
  return urlToDataUrl(out);
}

export function generateImage(cfg: ImageConfig, prompt: string): Promise<string> {
  return cfg.provider === 'openai' ? openaiImage(cfg, prompt) : replicateImage(cfg, prompt);
}
