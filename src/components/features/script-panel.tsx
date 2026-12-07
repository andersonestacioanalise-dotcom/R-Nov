'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Download, MessageSquarePlus, Plus, ScrollText, Sparkles, Trash2 } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { EpisodePicker } from '../shared';
import { useToast } from '../toast';
import { Badge, Button, Card, EmptyState, Field, Input, Notice, SectionTitle, Select, Textarea } from '../ui';
import { aiText } from '@/lib/api-client';
import { emptyDialogue, emptyScene } from '@/lib/factory';
import { scriptToText } from '@/lib/export';
import { useAsync } from '@/lib/hooks';
import { normalizeScript } from '@/lib/normalize';
import { useApp } from '@/lib/store';
import { useEpisode } from '@/lib/use-script';
import type { Character, Project, Scene } from '@/lib/types';
import { clamp, downloadText, formatDuration, slugify } from '@/lib/utils';

const DURATIONS = [30, 45, 60, 90, 120, 150, 180];

function CharacterSelect({
  value,
  characters,
  onChange,
}: {
  value: string;
  characters: Character[];
  onChange: (v: string) => void;
}) {
  const names = characters.map((c) => c.name);
  if (!names.length) {
    return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Personagem" aria-label="Personagem" />;
  }
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Personagem">
      <option value="">— personagem —</option>
      {value && !names.includes(value) && <option value={value}>{value}</option>}
      {names.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </Select>
  );
}

export function ScriptPanel({ project }: { project: Project }) {
  const { updateCurrent } = useApp();
  const { episode, script, plan, updateScript, patchScene, patchPlan } = useEpisode();
  const toast = useToast();
  const { busy, run } = useAsync();

  const story = project.story;
  const outline = story?.episodes.find((e) => e.number === episode) ?? null;
  const nextOutline = story?.episodes.find((e) => e.number === episode + 1) ?? null;
  const prevOutline = story?.episodes.find((e) => e.number === episode - 1) ?? null;

  const generate = async () => {
    if (!story) return;
    if (script && !window.confirm(`Gerar um novo roteiro substitui o atual do episódio ${episode}. Continuar?`)) return;
    const ep = episode;
    const raw = await run('script', () =>
      aiText('script', {
        title: story.title,
        genre: project.brief.genre,
        synopsis: story.synopsis,
        style: project.style,
        episode: ep,
        outline,
        nextOutline,
        previousSummary: prevOutline?.summary,
        targetDurationSec: plan.targetDurationSec,
        characters: project.characters.map((c) => ({
          name: c.name,
          role: c.role,
          personality: c.personality,
          traits: c.traits,
          voiceGender: c.voiceGender,
          voiceStyle: c.voiceStyle,
        })),
      }),
    );
    if (!raw) return;
    const result = normalizeScript(raw, ep, outline?.title ?? `Episódio ${ep}`);
    if (!result.scenes.length) {
      toast.error('A IA não devolveu cenas. Tente gerar novamente.');
      return;
    }
    updateCurrent((p) => ({ ...p, scripts: { ...p.scripts, [ep]: result } }), `Roteiro gerado: episódio ${ep}`);
    toast.success(`Roteiro do episódio ${ep} criado com ${result.scenes.length} cenas.`);
  };

  const createBlank = () => {
    const ep = episode;
    updateCurrent(
      (p) => ({
        ...p,
        scripts: { ...p.scripts, [ep]: { episode: ep, title: outline?.title ?? `Episódio ${ep}`, scenes: [emptyScene(1)] } },
      }),
      `Roteiro em branco: episódio ${ep}`,
    );
  };

  const addScene = () =>
    updateScript((s) => ({ ...s, scenes: [...s.scenes, emptyScene(s.scenes.length + 1)] }));

  const removeScene = (id: string) => {
    if (!window.confirm('Excluir esta cena?')) return;
    updateScript((s) => ({ ...s, scenes: s.scenes.filter((x) => x.id !== id).map((x, i) => ({ ...x, number: i + 1 })) }));
  };

  const patchDialogue = (sceneId: string, dialogueId: string, patch: Record<string, string>) =>
    updateScript((s) => ({
      ...s,
      scenes: s.scenes.map((sc) =>
        sc.id === sceneId ? { ...sc, dialogues: sc.dialogues.map((d) => (d.id === dialogueId ? { ...d, ...patch } : d)) } : sc,
      ),
    }));

  const addDialogue = (sc: Scene) => patchScene(sc.id, { dialogues: [...sc.dialogues, emptyDialogue()] });
  const removeDialogue = (sc: Scene, id: string) => patchScene(sc.id, { dialogues: sc.dialogues.filter((d) => d.id !== id) });

  if (!story) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Primeiro crie a história"
        text="O roteiro de cada episódio é construído a partir da história e dos episódios planejados."
        action={
          <Link
            href="/historias"
            className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
          >
            Criar história
          </Link>
        }
      />
    );
  }

  const total = script?.scenes.reduce((a, s) => a + s.durationSec, 0) ?? 0;

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="text" />

      <Card>
        <SectionTitle icon={ScrollText} title="Roteiro do episódio" subtitle="Cenas, falas, narração, expressões e emoções — prontos para virar vídeo." />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          {outline && (
            <div className="rounded-xl bg-violet-50/70 p-3 text-sm text-slate-700">
              <strong className="text-violet-800">
                Ep. {outline.number} — {outline.title}:
              </strong>{' '}
              {outline.summary}
            </div>
          )}
          {project.characters.length === 0 && (
            <Notice tone="warn">
              Você ainda não criou personagens. O roteiro funciona sem eles, mas ficará bem melhor (e as imagens mais consistentes) se você criar o elenco primeiro em{' '}
              <Link href="/personagens" className="font-semibold underline">
                Personagens
              </Link>
              .
            </Notice>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Duração alvo">
              <Select
                value={plan.targetDurationSec}
                onChange={(e) => patchPlan({ targetDurationSec: Number(e.target.value) })}
                className="w-40"
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {formatDuration(d)}
                  </option>
                ))}
              </Select>
            </Field>
            <Button
              size="lg"
              loading={busy === 'script'}
              icon={<Sparkles className="h-5 w-5" />}
              onClick={generate}
            >
              {script ? 'Gerar novo roteiro' : `Gerar roteiro do episódio ${episode}`}
            </Button>
            {!script && (
              <Button variant="secondary" size="lg" onClick={createBlank}>
                Escrever à mão
              </Button>
            )}
            {script && (
              <Button
                variant="secondary"
                size="lg"
                icon={<Download className="h-4 w-4" />}
                onClick={() => downloadText(scriptToText(project, episode), `roteiro-${slugify(project.name)}-ep${episode}.txt`)}
              >
                Baixar roteiro
              </Button>
            )}
          </div>
        </div>
      </Card>

      {script && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge tone="violet">{script.scenes.length} cenas</Badge>
              <Badge tone="blue">≈ {formatDuration(total)}</Badge>
            </div>
            <Button variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={addScene}>
              Adicionar cena
            </Button>
          </div>

          {script.scenes.map((sc) => (
            <Card key={sc.id}>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-sm font-extrabold text-white">
                  {sc.number}
                </span>
                <Input
                  aria-label="Local da cena"
                  className="min-w-0 flex-1 font-semibold"
                  placeholder="Local (ex.: Pátio da escola)"
                  value={sc.location}
                  onChange={(e) => patchScene(sc.id, { location: e.target.value })}
                />
                <Input
                  aria-label="Momento do dia"
                  className="w-36"
                  placeholder="Momento do dia"
                  value={sc.timeOfDay}
                  onChange={(e) => patchScene(sc.id, { timeOfDay: e.target.value })}
                />
                <div className="flex items-center gap-1.5">
                  <Input
                    aria-label="Duração em segundos"
                    type="number"
                    min={3}
                    max={60}
                    inputMode="numeric"
                    className="w-20"
                    value={sc.durationSec}
                    onChange={(e) => patchScene(sc.id, { durationSec: clamp(parseInt(e.target.value, 10) || 3, 3, 60) })}
                  />
                  <span className="text-xs font-semibold text-slate-400">seg</span>
                </div>
                <Button variant="danger" size="sm" aria-label={`Excluir cena ${sc.number}`} icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => removeScene(sc.id)} />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="O que acontece">
                  <Textarea rows={3} value={sc.summary} onChange={(e) => patchScene(sc.id, { summary: e.target.value })} />
                </Field>
                <Field label="Narração (opcional)">
                  <Textarea rows={3} value={sc.narration} onChange={(e) => patchScene(sc.id, { narration: e.target.value })} />
                </Field>
              </div>

              <div className="mt-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-700">Falas</h4>
                {sc.dialogues.length === 0 && <p className="text-sm text-slate-400">Nenhuma fala nesta cena.</p>}
                {sc.dialogues.map((d) => (
                  <div key={d.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
                      <CharacterSelect
                        value={d.character}
                        characters={project.characters}
                        onChange={(v) => patchDialogue(sc.id, d.id, { character: v })}
                      />
                      <Input
                        aria-label="Emoção"
                        placeholder="Emoção"
                        value={d.emotion}
                        onChange={(e) => patchDialogue(sc.id, d.id, { emotion: e.target.value })}
                      />
                      <Input
                        aria-label="Expressão"
                        placeholder="Expressão (olhar, gesto...)"
                        value={d.expression}
                        onChange={(e) => patchDialogue(sc.id, d.id, { expression: e.target.value })}
                      />
                      <Button variant="ghost" size="sm" aria-label="Excluir fala" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => removeDialogue(sc, d.id)} />
                    </div>
                    <Textarea
                      aria-label="Texto da fala"
                      rows={2}
                      className="mt-2"
                      placeholder="O que o personagem diz"
                      value={d.text}
                      onChange={(e) => patchDialogue(sc.id, d.id, { text: e.target.value })}
                    />
                  </div>
                ))}
                <Button variant="secondary" size="sm" icon={<MessageSquarePlus className="h-3.5 w-3.5" />} onClick={() => addDialogue(sc)}>
                  Adicionar fala
                </Button>
              </div>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
