'use client';

import { TrendingUp } from 'lucide-react';
import { ViralPanel } from '@/components/features/viral-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={TrendingUp} title="Central de conteúdo viral" subtitle="Legendas, títulos, hashtags e descrições para publicar." />
      <ProjectGate>{(project) => <ViralPanel project={project} />}</ProjectGate>
    </>
  );
}
