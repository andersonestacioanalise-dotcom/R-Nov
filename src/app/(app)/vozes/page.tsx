'use client';

import { Mic } from 'lucide-react';
import { VoicesPanel } from '@/components/features/voices-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={Mic} title="Gerador de vozes" subtitle="Falas separadas por personagem, interpretação e áudio." />
      <ProjectGate>{(project) => <VoicesPanel project={project} />}</ProjectGate>
    </>
  );
}
