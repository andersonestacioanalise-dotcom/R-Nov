'use client';

import { useCallback, useState } from 'react';
import { errorMessage } from './api-client';
import { useToast } from '@/components/toast';

/**
 * Executa uma tarefa assíncrona com chave de "ocupado" (para mostrar spinner no botão certo)
 * e exibe o erro em um toast amigável.
 */
export function useAsync() {
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  const run = useCallback(
    async <T,>(key: string, fn: () => Promise<T>): Promise<T | undefined> => {
      setBusy(key);
      try {
        return await fn();
      } catch (e) {
        toast.error(errorMessage(e));
        return undefined;
      } finally {
        setBusy((b) => (b === key ? null : b));
      }
    },
    [toast],
  );

  return { busy, run };
}
