import { NextRequest, NextResponse } from 'next/server';
import { getAudioConfig } from '@/lib/ai/config';
import { generateSpeech, type Gender } from '@/lib/ai/audio';
import { guard, notConfigured } from '@/lib/ai/guard';
import { UpstreamError } from '@/lib/ai/text';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const GENDERS: Gender[] = ['feminina', 'masculina', 'neutra'];

export async function POST(req: NextRequest) {
  const blocked = guard(req, 'audio');
  if (blocked) return blocked;

  const cfg = getAudioConfig();
  if (!cfg) {
    return notConfigured(
      'A IA de voz',
      'Defina OPENAI_API_KEY (TTS) ou ELEVENLABS_API_KEY nas variáveis de ambiente e reinicie o servidor.',
    );
  }

  let body: { text?: unknown; gender?: unknown; instructions?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
  if (!text) {
    return NextResponse.json({ error: 'Texto da fala vazio.', code: 'BAD_REQUEST' }, { status: 400 });
  }
  const gender: Gender = GENDERS.includes(body.gender as Gender) ? (body.gender as Gender) : 'neutra';
  const instructions = typeof body.instructions === 'string' ? body.instructions.trim().slice(0, 500) : undefined;

  try {
    const audio = await generateSpeech(cfg, text, gender, instructions);
    return new NextResponse(audio, {
      status: 200,
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    if (e instanceof UpstreamError) {
      const hint =
        e.status === 401 || e.status === 403
          ? 'A chave de API foi recusada pelo provedor de voz.'
          : e.status === 429
            ? 'Limite do provedor atingido. Aguarde um pouco ou verifique seu saldo.'
            : e.message;
      return NextResponse.json(
        { error: `IA de voz: ${hint}`, code: 'UPSTREAM_ERROR' },
        { status: e.status === 429 ? 429 : e.status === 503 ? 503 : 502 },
      );
    }
    return NextResponse.json({ error: 'Falha ao gerar o áudio. Tente de novo.', code: 'UPSTREAM_ERROR' }, { status: 502 });
  }
}
