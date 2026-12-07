import { NextRequest, NextResponse } from 'next/server';
import { getImageConfig } from '@/lib/ai/config';
import { guard, notConfigured } from '@/lib/ai/guard';
import { generateImage } from '@/lib/ai/image';
import { UpstreamError } from '@/lib/ai/text';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const blocked = guard(req, 'image');
  if (blocked) return blocked;

  const cfg = getImageConfig();
  if (!cfg) {
    return notConfigured(
      'A IA de imagem',
      'Defina OPENAI_API_KEY (gpt-image-1) ou REPLICATE_API_TOKEN nas variáveis de ambiente e reinicie o servidor.',
    );
  }

  let body: { prompt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.', code: 'BAD_REQUEST' }, { status: 400 });
  }
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 4000) : '';
  if (prompt.length < 5) {
    return NextResponse.json({ error: 'Prompt de imagem vazio.', code: 'BAD_REQUEST' }, { status: 400 });
  }

  try {
    const image = await generateImage(cfg, prompt);
    return NextResponse.json({ image });
  } catch (e) {
    if (e instanceof UpstreamError) {
      const hint =
        e.status === 401 || e.status === 403
          ? 'A chave de API foi recusada (ou a organização não tem acesso a este modelo de imagem).'
          : e.status === 429
            ? 'Limite do provedor atingido. Aguarde um pouco ou verifique seu saldo.'
            : e.message;
      return NextResponse.json(
        { error: `IA de imagem: ${hint}`, code: 'UPSTREAM_ERROR' },
        { status: e.status === 429 ? 429 : 502 },
      );
    }
    return NextResponse.json({ error: 'Falha ao gerar a imagem. Tente de novo.', code: 'UPSTREAM_ERROR' }, { status: 502 });
  }
}
