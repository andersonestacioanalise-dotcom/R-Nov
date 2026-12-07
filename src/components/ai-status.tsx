'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Settings } from 'lucide-react';
import { getAiStatus } from '@/lib/api-client';
import type { AiStatus } from '@/lib/types';
import { Notice } from './ui';

interface AiStatusValue {
  status: AiStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AiStatusValue | null>(null);

export function AiStatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await getAiStatus());
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ status, loading, refresh }), [status, loading, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAiStatus(): AiStatusValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAiStatus precisa estar dentro de <AiStatusProvider>.');
  return ctx;
}

const LABEL = { text: 'texto', image: 'imagens', audio: 'vozes' } as const;

/** Aviso honesto quando a IA do tipo pedido ainda não foi configurada no servidor. */
export function AiSetupNotice({ kind }: { kind: keyof typeof LABEL }) {
  const { status, loading } = useAiStatus();
  if (loading || !status) return null;

  if (status.accessCodeRequired && !status.authorized) {
    return (
      <Notice tone="warn" className="mb-4">
        Este app está protegido por código de acesso.{' '}
        <Link href="/configuracoes" className="font-semibold underline">
          Informe o código em Configurações
        </Link>{' '}
        para usar a IA.
      </Notice>
    );
  }
  if (status[kind].configured) return null;

  return (
    <Notice tone="warn" className="mb-4 flex flex-wrap items-center gap-2">
      <Settings className="h-4 w-4" />
      <span>
        A IA de <strong>{LABEL[kind]}</strong> ainda não está configurada neste servidor, então os botões de geração
        vão retornar um aviso.{' '}
        <Link href="/configuracoes" className="font-semibold underline">
          Veja como ativar
        </Link>
        . Enquanto isso, você pode preencher e editar tudo manualmente.
      </span>
    </Notice>
  );
}
