'use client';

import { Settings } from 'lucide-react';
import { SettingsPanel } from '@/components/features/settings-panel';
import { PageHeader } from '@/components/ui';

export default function ConfiguracoesPage() {
  return (
    <>
      <PageHeader icon={Settings} title="Configurações" subtitle="Status das integrações de IA, código de acesso e seus dados." />
      <SettingsPanel />
    </>
  );
}
