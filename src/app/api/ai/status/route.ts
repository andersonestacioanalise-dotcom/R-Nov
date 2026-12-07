import { NextRequest, NextResponse } from 'next/server';
import { accessCode, getAudioConfig, getImageConfig, getTextConfig } from '@/lib/ai/config';
import { isAuthorized } from '@/lib/ai/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Informa o que está configurado, SEM expor chaves.
 * Se houver código de acesso e ele não for enviado, só revela que o código é necessário.
 */
export async function GET(req: NextRequest) {
  const required = Boolean(accessCode());
  const authorized = isAuthorized(req);

  if (!authorized) {
    const off = { configured: false, provider: null, model: null };
    return NextResponse.json({ accessCodeRequired: required, authorized, text: off, image: off, audio: off });
  }

  const t = getTextConfig();
  const i = getImageConfig();
  const a = getAudioConfig();
  return NextResponse.json({
    accessCodeRequired: required,
    authorized,
    text: { configured: !!t, provider: t?.provider ?? null, model: t?.model ?? null },
    image: { configured: !!i, provider: i?.provider ?? null, model: i?.model ?? null },
    audio: { configured: !!a, provider: a?.provider ?? null, model: a?.model ?? null },
  });
}
