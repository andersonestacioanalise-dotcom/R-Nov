'use client';

import { Film } from 'lucide-react';
import { EpisodePanel } from '@/components/features/episode-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={Film} title="Criador de episódios" subtitle="Monte episódios de 30 segundos a 3 minutos com abertura e cliffhanger." />
      <ProjectGate>{(project) => <EpisodePanel project={project} />}</ProjectGate>
    </>
  );
}
