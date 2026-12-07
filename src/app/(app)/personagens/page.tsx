'use client';

import { Users } from 'lucide-react';
import { CharactersPanel } from '@/components/features/characters-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={Users} title="Criador de personagens" subtitle="Elenco com ficha visual e aparência consistente em todas as cenas." />
      <ProjectGate>{(project) => <CharactersPanel project={project} />}</ProjectGate>
    </>
  );
}
