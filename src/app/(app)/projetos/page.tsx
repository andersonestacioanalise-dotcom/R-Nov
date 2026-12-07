'use client';

import { FolderKanban } from 'lucide-react';
import { ProjectsPanel } from '@/components/features/projects-panel';
import { PageHeader } from '@/components/ui';

export default function ProjetosPage() {
  return (
    <>
      <PageHeader icon={FolderKanban} title="Painel de projetos" subtitle="Salve, edite, duplique e organize suas novelinhas." />
      <ProjectsPanel />
    </>
  );
}
