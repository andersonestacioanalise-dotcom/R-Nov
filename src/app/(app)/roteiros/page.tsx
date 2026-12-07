'use client';

import { ScrollText } from 'lucide-react';
import { ScriptPanel } from '@/components/features/script-panel';
import { PageHeader } from '@/components/ui';
import { ProjectGate } from '@/components/project-gate';

export default function Page() {
  return (
    <>
      <PageHeader icon={ScrollText} title="Gerador de roteiros" subtitle="Transforme cada episódio em cenas, falas, narração e emoções." />
      <ProjectGate>{(project) => <ScriptPanel project={project} />}</ProjectGate>
    </>
  );
}
