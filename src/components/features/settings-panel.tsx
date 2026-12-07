'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, Database, KeyRound, RefreshCw, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { useAiStatus } from '../ai-status';
import { useToast } from '../toast';
import { Badge, Button, Card, Field, Input, Notice, SectionTitle } from '../ui';
import { clearAllImages } from '@/lib/media';
import { useApp } from '@/lib/store';
import { getAccessCode, setAccessCode } from '@/lib/storage';

function Row({
  label,
  info,
  envHint,
}: {
  label: string;
  info: { configured: boolean; provider: string | null; model: string | null } | undefined;
  envHint: string;
}) {
  const ok = !!info?.configured;
  return (
    <li className="flex flex-wrap items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
      ) : (
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-extrabold text-slate-900">{label}</h3>
          <Badge tone={ok ? 'green' : 'slate'}>{ok ? 'Configurada' : 'Não configurada'}</Badge>
        </div>
        {ok ? (
          <p className="mt-1 text-sm text-slate-600">
            Provedor: <strong>{info?.provider}</strong> · modelo: <strong>{info?.model}</strong>
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-500">{envHint}</p>
        )}
      </div>
    </li>
  );
}

export function SettingsPanel() {
  const { status, loading, refresh } = useAiStatus();
  const { resetAll, projects } = useApp();
  const toast = useToast();
  const [code, setCode] = useState(() => (typeof window === 'undefined' ? '' : getAccessCode()));
  const loaded = useRef(false);
  loaded.current = true;

  const saveCode = async () => {
    setAccessCode(code.trim());
    await refresh();
    toast.success(code.trim() ? 'Código salvo neste navegador.' : 'Código removido.');
  };

  const wipe = async () => {
    if (!window.confirm('Apagar TODOS os projetos e imagens deste navegador? Isso não pode ser desfeito.')) return;
    resetAll();
    await clearAllImages();
    toast.success('Dados locais apagados.');
  };

  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle
          icon={KeyRound}
          title="Integrações de IA"
          subtitle="As chaves ficam em variáveis de ambiente no servidor — nunca no navegador."
          actions={
            <Button variant="secondary" size="sm" loading={loading} icon={<RefreshCw className="h-3.5 w-3.5" />} onClick={refresh}>
              Verificar de novo
            </Button>
          }
        />
        {status === null && !loading && (
          <Notice tone="warn" className="mb-4">
            Não consegui consultar o servidor. Verifique se o app está rodando e recarregue a página.
          </Notice>
        )}
        {status?.accessCodeRequired && !status.authorized && (
          <Notice tone="warn" className="mb-4">
            Este servidor exige um código de acesso. Informe-o abaixo para ver o status e usar a IA.
          </Notice>
        )}
        <ul className="space-y-3">
          <Row
            label="Texto (histórias, roteiros, legendas)"
            info={status?.text}
            envHint="Defina ANTHROPIC_API_KEY (Claude) ou OPENAI_API_KEY no arquivo .env.local e reinicie."
          />
          <Row
            label="Imagens (personagens e cenas 9:16)"
            info={status?.image}
            envHint="Defina OPENAI_API_KEY (gpt-image-1) ou REPLICATE_API_TOKEN no arquivo .env.local e reinicie."
          />
          <Row
            label="Vozes (áudio das falas)"
            info={status?.audio}
            envHint="Defina OPENAI_API_KEY (TTS) ou ELEVENLABS_API_KEY (+ Voice IDs) no arquivo .env.local e reinicie."
          />
        </ul>
        <Notice tone="info" className="mt-4">
          Passo a passo completo no <strong>README.md</strong> do projeto e no arquivo <strong>.env.example</strong>. Na Vercel,
          cadastre as mesmas variáveis em <em>Settings → Environment Variables</em> e faça um novo deploy.
        </Notice>
      </Card>

      <Card>
        <SectionTitle
          icon={ShieldCheck}
          title="Código de acesso"
          subtitle="Se o servidor definir APP_ACCESS_CODE, só quem tem o código consegue usar a IA (protege seus créditos)."
        />
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Seu código">
            <Input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Deixe vazio se o servidor não exige" />
          </Field>
          <Button onClick={saveCode}>Salvar código</Button>
        </div>
      </Card>

      <Card>
        <SectionTitle icon={Database} title="Seus dados" subtitle="Projetos e imagens ficam salvos somente neste navegador e dispositivo." />
        <Notice tone="warn" className="mb-4">
          Limpar os dados do navegador apaga seus projetos. Use <strong>Projetos → .json</strong> para fazer backup regularmente.
        </Notice>
        <p className="mb-3 text-sm text-slate-600">{projects.length} projeto(s) salvo(s) neste navegador.</p>
        <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={wipe}>
          Apagar todos os dados locais
        </Button>
      </Card>
    </div>
  );
}
