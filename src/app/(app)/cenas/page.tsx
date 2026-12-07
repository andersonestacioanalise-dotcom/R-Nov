'use client';

import { Clapperboard } from 'lucide-react';
import { ScenesPanel } from '@/components/features/scenes-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={Clapperboard} title="Gerador de cenas" subtitle="Prompts profissionais e imagens verticais 9:16 para cada cena." />
      <ProjectGate>{(project) => <ScenesPanel project={project} />}</ProjectGate>
    </>
  );
}
