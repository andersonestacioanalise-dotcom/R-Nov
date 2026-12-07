'use client';

import { BookOpen } from 'lucide-react';
import { StoryPanel } from '@/components/features/story-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={BookOpen} title="Gerador de histórias" subtitle="Crie histórias com começo, meio e fim, ganchos e títulos virais." />
      <ProjectGate>{(project) => <StoryPanel project={project} />}</ProjectGate>
    </>
  );
}
