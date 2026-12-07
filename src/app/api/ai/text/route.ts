import { NextRequest, NextResponse } from 'next/server';
import { getTextConfig } from '@/lib/ai/config';
import { guard, notConfigured } from '@/lib/ai/guard';
import { parseModelJson } from '@/lib/ai/json';
import { buildTextPrompt, isTextTask } from '@/lib/ai/prompts';
import { generateText, UpstreamError } from '@/lib/ai/text';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Em planos serverless com limite maior (ex.: Vercel Pro) a geração de roteiros longos fica mais segura.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const blocked = guard(req, 'text');
  if (blocked) return blocked;

  const cfg = getTextConfig();
  if (!cfg) {
    return notConfigured(
      'A IA de texto',
      'Defina ANTHROPIC_API_KEY ou OPENAI_API_KEY nas variáveis de ambiente e reinicie o servidor.',
    );
  }

  let body: { task?: unknown; input?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.', code: 'BAD_REQUEST' }, { status: 400 });
  }
  if (!isTextTask(body.task)) {
    return NextResponse.json({ error: 'Tarefa de IA desconhecida.', code: 'BAD_REQUEST' }, { status: 400 });
  }

  const prompt = buildTextPrompt(body.task, body.input);

  try {
    let raw = await generateText(cfg, prompt);
    try {
      return NextResponse.json({ result: parseModelJson(raw) });
    } catch {
      // Uma segunda tentativa pedindo JSON estrito resolve a maioria dos casos.
      raw = await generateText(cfg, {
        ...prompt,
        user: `${prompt.user}\n\nIMPORTANTE: responda APENAS com JSON válido e completo, sem nenhum texto fora do JSON.`,
      });
      return NextResponse.json({ result: parseModelJson(raw) });
    }
  } catch (e) {
    if (e instanceof UpstreamError) {
      const status = e.status === 401 || e.status === 403 ? 502 : e.status === 429 ? 429 : 502;
      const hint =
        e.status === 401 || e.status === 403
          ? 'A chave de API foi recusada pelo provedor. Confira a variável de ambiente.'
          : e.status === 429
            ? 'Limite do provedor de IA atingido. Aguarde um pouco ou verifique seu saldo/créditos.'
            : e.message;
      return NextResponse.json({ error: `IA de texto: ${hint}`, code: 'UPSTREAM_ERROR' }, { status });
    }
    return NextResponse.json(
      { error: 'A IA não retornou um resultado válido. Tente gerar novamente.', code: 'BAD_OUTPUT' },
      { status: 502 },
    );
  }
}
