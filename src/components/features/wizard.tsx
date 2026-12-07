'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Rocket } from 'lucide-react';
import { CharactersPanel } from './characters-panel';
import { EpisodePanel } from './episode-panel';
import { ExportPanel } from './export-panel';
import { ScenesPanel } from './scenes-panel';
import { ScriptPanel } from './script-panel';
import { StoryPanel } from './story-panel';
import { Button, Card, Field, Input, Spinner } from '../ui';
import { STEPS } from '@/lib/steps';
import { useApp } from '@/lib/store';
import type { Project } from '@/lib/types';
import { clamp, cn } from '@/lib/utils';

function StepContent({ index, project }: { index: number; project: Project }) {
  switch (index) {
    case 0:
      return <StoryPanel project={project} />;
    case 1:
      return <CharactersPanel project={project} />;
    case 2:
      return <ScriptPanel project={project} />;
    case 3:
      return <ScenesPanel project={project} />;
    case 4:
      return <EpisodePanel project={project} />;
    default:
      return <ExportPanel project={project} />;
  }
}

export function Wizard() {
  const { hydrated, current, createProject, renameProject, updateCurrent, activeEpisode } = useApp();
  const [name, setName] = useState('');

  if (!hydrated) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!current) {
    return (
      <Card className="mx-auto max-w-2xl text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-pink-500 text-white shadow-glow">
          <Rocket className="h-7 w-7" />
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900">Vamos criar sua novelinha?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Em 6 passos guiados você sai com história, personagens, roteiro, cenas, episódio pronto e materiais para publicar.
        </p>
        <ol className="mx-auto my-6 grid max-w-md gap-2 text-left text-sm sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2.5 rounded-xl bg-violet-50 px-3 py-2 font-semibold text-violet-800">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-fuchsia-600">
                {i + 1}
              </span>
              {s.title}
            </li>
          ))}
        </ol>
        <div className="mx-auto max-w-sm text-left">
          <Field label="Nome da novelinha (opcional)">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Meu Príncipe Secreto" />
          </Field>
        </div>
        <Button size="lg" className="mt-5" icon={<Rocket className="h-5 w-5" />} onClick={() => createProject(name.trim() || undefined)}>
          Começar agora
        </Button>
      </Card>
    );
  }

  const project = current;
  const step = clamp(project.wizardStep, 0, STEPS.length - 1);
  const setStep = (n: number) => updateCurrent((p) => ({ ...p, wizardStep: clamp(n, 0, STEPS.length - 1) }));

  const reachable = (i: number) => i === 0 || STEPS.slice(0, i).every((s) => s.done(project, activeEpisode));
  const currentDone = STEPS[step].done(project, activeEpisode);
  const isLast = step === STEPS.length - 1;

  return (
    <div className="space-y-6">
      <Card className="!p-4 sm:!p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <input
              aria-label="Nome do projeto"
              value={project.name}
              onChange={(e) => renameProject(project.id, e.target.value)}
              className="w-full max-w-md truncate rounded-lg bg-transparent px-1 text-lg font-extrabold text-slate-900 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
            <p className="px-1 text-xs text-slate-400">Salvo automaticamente neste navegador</p>
          </div>
          <Link href="/projetos" className="text-sm font-semibold text-violet-700 hover:underline">
            Meus projetos
          </Link>
        </div>

        <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Passos">
          {STEPS.map((s, i) => {
            const done = s.done(project, activeEpisode) && i !== STEPS.length - 1;
            const active = i === step;
            const can = reachable(i);
            return (
              <li key={s.id} className="min-w-[88px] flex-1">
                <button
                  type="button"
                  disabled={!can}
                  onClick={() => setStep(i)}
                  aria-current={active ? 'step' : undefined}
                  className={cn(
                    'flex w-full flex-col items-center gap-1.5 rounded-xl px-2 py-2.5 text-center transition',
                    active && 'bg-gradient-to-b from-violet-50 to-pink-50 ring-2 ring-fuchsia-300',
                    !active && can && 'hover:bg-slate-50',
                    !can && 'cursor-not-allowed opacity-45',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold',
                      done
                        ? 'bg-emerald-500 text-white'
                        : active
                          ? 'bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-md'
                          : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {done ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className={cn('text-xs font-bold', active ? 'text-violet-800' : 'text-slate-500')}>{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-center text-sm text-slate-500">
          <strong className="text-slate-700">
            Passo {step + 1} de {STEPS.length}:
          </strong>{' '}
          {STEPS[step].description}
        </p>
      </Card>

      <StepContent index={step} project={project} />

      <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-glow backdrop-blur">
        <Button variant="secondary" disabled={step === 0} icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(step - 1)}>
          Voltar
        </Button>
        {isLast ? (
          <Link
            href="/projetos"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
          >
            Concluir
            <Check className="h-4 w-4" />
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            {!currentDone && <span className="hidden text-xs text-slate-500 sm:block">Conclua este passo para avançar</span>}
            <Button disabled={!currentDone} onClick={() => setStep(step + 1)}>
              Próximo: {STEPS[step + 1].title}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
