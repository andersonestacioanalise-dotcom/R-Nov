'use client';

import React from 'react';
import { FolderPlus } from 'lucide-react';
import { useApp } from '@/lib/store';
import type { Project } from '@/lib/types';
import { Button, EmptyState, Spinner } from './ui';

/**
 * Garante que existe um projeto aberto antes de renderizar o conteúdo.
 * Sem projeto, oferece criar um em um clique.
 */
export function ProjectGate({ children }: { children: (project: Project) => React.ReactNode }) {
  const { hydrated, current, createProject } = useApp();

  if (!hydrated) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!current) {
    return (
      <EmptyState
        icon={FolderPlus}
        title="Comece criando um projeto"
        text="Cada novelinha é um projeto: história, personagens, roteiros e episódios ficam juntos e salvos automaticamente neste navegador."
        action={
          <Button icon={<FolderPlus className="h-4 w-4" />} onClick={() => createProject()}>
            Criar projeto agora
          </Button>
        }
      />
    );
  }

  return <>{children(current)}</>;
}
