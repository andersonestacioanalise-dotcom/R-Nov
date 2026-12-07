'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Film, ScrollText, Sparkles, Timer } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { EpisodePicker } from '../shared';
import { useToast } from '../toast';
import { Badge, Button, Card, EmptyState, Field, SectionTitle, Textarea } from '../ui';
import { aiText } from '@/lib/api-client';
import { DURATION_MAX, DURATION_MIN } from '@/lib/constants';
import { useAsync } from '@/lib/hooks';
import { normalizePlan } from '@/lib/normalize';
import { useEpisode } from '@/lib/use-script';
import type { Project } from '@/lib/types';
import { cn, formatDuration } from '@/lib/utils';

const SEGMENT_COLORS = [
  'from-violet-500 to-violet-600',
  'from-fuchsia-500 to-pink-500',
  'from-blue-500 to-violet-500',
  'from-pink-500 to-rose-500',
];

export function EpisodePanel({ project }: { project: Project }) {
  const { episode, script, plan, updateScript, patchPlan } = useEpisode();
  const toast = useToast();
  const { busy, run } = useAsync();

  const story = project.story;
  const outline = story?.episodes.find((e) => e.number === episode) ?? null;
  const nextOutline = story?.episodes.find((e) => e.number === episode + 1) ?? null;

  const scenes = script?.scenes ?? [];
  const total = scenes.reduce((a, s) => a + s.durationSec, 0);
  const target = plan.targetDurationSec;
  const diff = total - target;
  const onTarget = total > 0 && Math.abs(diff) <= target * 0.1;

  const move = (index: number, dir: -1 | 1) =>
    updateScript((s) => {
      const next = [...s.scenes];
      const to = index + dir;
      if (to < 0 || to >= next.length) return s;
      [next[index], next[to]] = [next[to], next[index]];
      return { ...s, scenes: next.map((sc, i) => ({ ...sc, number: i + 1 })) };
    });

  const fitDurations = () => {
    if (!total) return;
    const factor = target / total;
    updateScript((s) => ({
      ...s,
      scenes: s.scenes.map((sc) => ({ ...sc, durationSec: Math.max(3, Math.round(sc.durationSec * factor)) })),
    }));
    toast.success('Durações das cenas ajustadas para a duração alvo.');
  };

  const generate = async () => {
    if (!script) return;
    const ep = episode;
    const raw = await run('plan', () =>
      aiText('episode', {
        title: story?.title,
        targetDurationSec: target,
        episode: ep,
        outline,
        nextOutline,
        isLast: !nextOutline,
        scenes: script.scenes.map((s) => ({ number: s.number, summary: s.summary, narration: s.narration.slice(0, 200) })),
      }),
    );
    if (!raw) return;
    const result = normalizePlan(raw, ep, target);
    if (!result.opening && !result.closing && !result.cliffhanger) {
      toast.error('A IA não devolveu os textos. Tente novamente.');
      return;
    }
    patchPlan(
      { opening: result.opening, closing: result.closing, cliffhanger: result.cliffhanger, nextTeaser: result.nextTeaser },
      `Abertura e encerramento gerados: episódio ${ep}`,
    );
    toast.success('Abertura, encerramento e cliffhanger criados.');
  };

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="text" />

      <Card>
        <SectionTitle
          icon={Film}
          title="Montagem do episódio"
          subtitle="Defina a duração (30 s a 3 min), organize a ordem das cenas e crie abertura, encerramento e cliffhanger."
        />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          <Field label={`Duração alvo: ${formatDuration(target)}`} hint="Vídeos curtos entre 30 s e 3 min funcionam bem em TikTok, Reels e Shorts.">
            <input
              type="range"
              min={DURATION_MIN}
              max={DURATION_MAX}
              step={5}
              value={target}
              onChange={(e) => patchPlan({ targetDurationSec: Number(e.target.value) })}
              className="w-full"
              aria-label="Duração alvo do episódio"
            />
          </Field>
        </div>
      </Card>

      {!script ? (
        <EmptyState
          icon={ScrollText}
          title={`O episódio ${episode} ainda não tem roteiro`}
          text="Crie o roteiro para organizar as cenas e montar o episódio."
          action={
            <Link
              href="/roteiros"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
            >
              Ir para Roteiros
            </Link>
          }
        />
      ) : (
        <>
          <Card>
            <SectionTitle
              icon={Timer}
              title="Linha do tempo"
              subtitle="Reordene as cenas com as setas. A barra mostra o peso de cada cena no tempo total."
              actions={
                <>
                  <Badge tone={onTarget ? 'green' : 'amber'}>
                    {formatDuration(total)} de {formatDuration(target)}
                  </Badge>
                  {!onTarget && total > 0 && (
                    <Button size="sm" variant="secondary" onClick={fitDurations}>
                      Ajustar às cenas
                    </Button>
                  )}
                </>
              }
            />
            <div className="flex h-12 w-full gap-1 overflow-hidden rounded-xl bg-slate-100 p-1" aria-hidden>
              {scenes.map((s, i) => (
                <div
                  key={s.id}
                  style={{ flexGrow: s.durationSec, flexBasis: 0 }}
                  className={cn(
                    'flex min-w-[22px] items-center justify-center rounded-lg bg-gradient-to-r text-xs font-bold text-white',
                    SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                  )}
                  title={`Cena ${s.number} · ${s.durationSec}s`}
                >
                  {s.number}
                </div>
              ))}
            </div>

            <ol className="mt-4 space-y-2">
              {scenes.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-sm font-extrabold text-white">
                    {s.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">{s.location || 'Local não definido'}</p>
                    <p className="truncate text-xs text-slate-500">{s.summary}</p>
                  </div>
                  <Badge tone="slate">{s.durationSec}s</Badge>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="sm" aria-label="Mover para cima" disabled={i === 0} icon={<ArrowUp className="h-4 w-4" />} onClick={() => move(i, -1)} />
                    <Button variant="ghost" size="sm" aria-label="Mover para baixo" disabled={i === scenes.length - 1} icon={<ArrowDown className="h-4 w-4" />} onClick={() => move(i, 1)} />
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <SectionTitle
              icon={Sparkles}
              title="Abertura, encerramento e cliffhanger"
              subtitle="Textos que prendem no início e fazem o público voltar no próximo episódio."
              actions={
                <Button loading={busy === 'plan'} icon={<Sparkles className="h-4 w-4" />} onClick={generate}>
                  Gerar com IA
                </Button>
              }
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Abertura (3–5 segundos)">
                <Textarea rows={4} value={plan.opening} onChange={(e) => patchPlan({ opening: e.target.value })} />
              </Field>
              <Field label="Encerramento">
                <Textarea rows={4} value={plan.closing} onChange={(e) => patchPlan({ closing: e.target.value })} />
              </Field>
              <Field label="Cliffhanger para o próximo episódio">
                <Textarea rows={4} value={plan.cliffhanger} onChange={(e) => patchPlan({ cliffhanger: e.target.value })} />
              </Field>
              <Field label="Chamada do próximo episódio">
                <Textarea rows={4} value={plan.nextTeaser} onChange={(e) => patchPlan({ nextTeaser: e.target.value })} />
              </Field>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
