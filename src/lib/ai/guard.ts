import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { accessCode } from './config';

type Kind = 'text' | 'image' | 'audio';

/** Limite por IP por minuto. Em memória: protege contra abuso simples (em serverless, por instância). */
const LIMITS: Record<Kind, number> = { text: 30, image: 12, audio: 40 };
const buckets = new Map<string, { count: number; resetAt: number }>();

const sha = (s: string) => createHash('sha256').update(s).digest();

export function isAuthorized(req: NextRequest): boolean {
  const required = accessCode();
  if (!required) return true;
  const sent = req.headers.get('x-access-code') ?? '';
  return timingSafeEqual(sha(sent), sha(required));
}

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip') ?? 'local').trim();
}

/** Retorna uma resposta de erro se a chamada deve ser bloqueada; `null` se pode seguir. */
export function guard(req: NextRequest, kind: Kind): NextResponse | null {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: 'Código de acesso ausente ou inválido. Informe-o em Configurações.', code: 'UNAUTHORIZED' },
      { status: 401 },
    );
  }

  const now = Date.now();
  const key = `${kind}:${clientIp(req)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + 60_000 });
  } else {
    bucket.count += 1;
    if (bucket.count > LIMITS[kind]) {
      return NextResponse.json(
        { error: 'Muitas solicitações em pouco tempo. Aguarde um minuto e tente de novo.', code: 'RATE_LIMIT' },
        { status: 429 },
      );
    }
  }

  // Limpeza ocasional para não crescer sem limite.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  return null;
}

export function notConfigured(what: string, hint: string): NextResponse {
  return NextResponse.json(
    { error: `${what} não está configurada neste servidor. ${hint}`, code: 'NOT_CONFIGURED' },
    { status: 503 },
  );
}
