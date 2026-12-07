'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Clapperboard, Download, ImagePlus, ScrollText, Sparkles, Square } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { EpisodePicker, StoredImage, StylePicker } from '../shared';
import { useToast } from '../toast';
import { Badge, Button, Card, CopyButton, EmptyState, Field, Notice, ProgressBar, SectionTitle, Textarea } from '../ui';
import { aiImage, aiText } from '@/lib/api-client';
import { imagePromptsToText } from '@/lib/export';
import { useAsync } from '@/lib/hooks';
import { buildScenePrompt, charactersInScene } from '@/lib/image-prompts';
import { imageKey, loadImage, saveImage } from '@/lib/media';
import { normalizeScenePrompts } from '@/lib/normalize';
import { useEpisode } from '@/lib/use-script';
import type { Project, Scene } from '@/lib/types';
import { downloadBlob, slugify } from '@/lib/utils';

export function ScenesPanel({ project }: { project: Project }) {
  const { episode, script, patchScene, updateScript } = useEpisode();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const cancelRef = useRef(false);

  const generateImage = async (sc: Scene) => {
    const dataUrl = await aiImage(buildScenePrompt(sc, project.characters, project.style));
    await saveImage(imageKey(project.id, sc.id), dataUrl);
  };

  const genOne = async (sc: Scene) => {
    const ok = await run(`img-${sc.id}`, async () => {
      await generateImage(sc);
      return true;
    });
    if (ok) toast.success(`Imagem da cena ${sc.number} criada.`);
  };

  const genAll = async () => {
    if (!script) return;
    const scenes = script.scenes;
    cancelRef.current = false;
    setProgress({ done: 0, total: scenes.length });
    const ok = await run('all', async () => {
      for (let i = 0; i < scenes.length; i++) {
        if (cancelRef.current) return 'cancelled';
        await generateImage(scenes[i]);
        setProgress({ done: i + 1, total: scenes.length });
      }
      return 'done';
    });
    setProgress(null);
    if (ok === 'done') toast.success('Todas as imagens foram geradas.');
    if (ok === 'cancelled') toast.info('Geração interrompida. As imagens já criadas foram mantidas.');
  };

  const refine = async () => {
    if (!script) return;
    const raw = await run('refine', () =>
      aiText('scene-prompts', {
        style: project.style,
        characterNames: project.characters.map((c) => c.name),
        scenes: script.scenes.map((s) => ({
          number: s.number,
          location: s.location,
          timeOfDay: s.timeOfDay,
          summary: s.summary,
          characters: charactersInScene(s, project.characters).map((c) => c.name),
          currentPrompt: s.imagePrompt,
        })),
      }),
    );
    if (!raw) return;
    const map = normalizeScenePrompts(raw);
    if (!Object.keys(map).length) {
      toast.error('A IA não devolveu prompts. Tente de novo.');
      return;
    }
    updateScript(
      (s) => ({ ...s, scenes: s.scenes.map((sc) => (map[sc.number] ? { ...sc, imagePrompt: map[sc.number] } : sc)) }),
      `Prompts de cena refinados: episódio ${episode}`,
    );
    toast.success('Prompts refinados.');
  };

  const download = async (sc: Scene) => {
    const data = await loadImage(imageKey(project.id, sc.id));
    if (!data) return;
    downloadBlob(await (await fetch(data)).blob(), `${slugify(project.name)}-ep${episode}-cena${sc.number}.png`);
  };

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="image" />

      <Card>
        <SectionTitle
          icon={Clapperboard}
          title="Cenas e imagens"
          subtitle="Cada cena recebe um prompt profissional que já inclui a descrição fixa dos personagens presentes — é isso que mantém a identidade visual."
          actions={<Badge tone="pink">Vertical 9:16</Badge>}
        />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          <StylePicker />
        </div>
      </Card>

      {!script ? (
        <EmptyState
          icon={ScrollText}
          title={`O episódio ${episode} ainda não tem roteiro`}
          text="Gere o roteiro primeiro: os prompts de imagem de cada cena vêm dele."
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
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="blue" loading={busy === 'refine'} icon={<Sparkles className="h-4 w-4" />} onClick={refine}>
                Refinar prompts com IA
              </Button>
              {busy === 'all' ? (
                <Button
                  variant="danger"
                  icon={<Square className="h-4 w-4" />}
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                >
                  Parar
                </Button>
              ) : (
                <Button icon={<ImagePlus className="h-4 w-4" />} onClick={genAll} disabled={busy !== null}>
                  Gerar todas as imagens
                </Button>
              )}
              <CopyButton text={imagePromptsToText(project, episode)} label="Copiar todos os prompts" size="md" />
            </div>
            {progress && (
              <div className="mt-4">
                <ProgressBar value={(progress.done / progress.total) * 100} />
                <p className="mt-1.5 text-xs font-semibold text-slate-500">
                  {progress.done} de {progress.total} imagens
                </p>
              </div>
            )}
            <Notice tone="info" className="mt-4">
              Gerar imagens consome créditos do seu provedor de IA (uma chamada por cena). Os prompts também funcionam em qualquer
              outra ferramenta de imagem: use <strong>Copiar</strong> e cole onde preferir.
            </Notice>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {script.scenes.map((sc) => {
              const present = charactersInScene(sc, project.characters);
              const finalPrompt = buildScenePrompt(sc, project.characters, project.style);
              return (
                <Card key={sc.id} className="flex gap-4">
                  <div className="w-28 shrink-0 sm:w-36">
                    <div className="aspect-[9/16] w-full overflow-hidden rounded-xl bg-gradient-to-br from-violet-100 via-fuchsia-100 to-blue-100">
                      <StoredImage
                        storageKey={imageKey(project.id, sc.id)}
                        alt={`Cena ${sc.number}`}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-violet-400">
                            <Clapperboard className="h-6 w-6" />
                            Sem imagem
                          </div>
                        }
                      />
                    </div>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <Button size="sm" loading={busy === `img-${sc.id}`} disabled={busy === 'all'} icon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => genOne(sc)}>
                        Gerar
                      </Button>
                      <Button size="sm" variant="ghost" icon={<Download className="h-3.5 w-3.5" />} onClick={() => download(sc)}>
                        Baixar
                      </Button>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Cena {sc.number} · {sc.location || 'Local'}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {present.length === 0 ? (
                          <Badge tone="slate">sem personagens detectados</Badge>
                        ) : (
                          present.map((c) => (
                            <Badge key={c.id} tone="pink">
                              {c.name}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                    <Field label="Descrição da cena (inglês)">
                      <Textarea
                        rows={4}
                        value={sc.imagePrompt}
                        onChange={(e) => patchScene(sc.id, { imagePrompt: e.target.value })}
                        placeholder="Ambiente, ação, enquadramento, luz..."
                      />
                    </Field>
                    <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                      <summary className="cursor-pointer font-bold text-slate-700">Prompt final (com personagens e estilo)</summary>
                      <pre className="mt-2 whitespace-pre-wrap break-words font-sans leading-relaxed">{finalPrompt}</pre>
                    </details>
                    <CopyButton text={finalPrompt} label="Copiar prompt final" />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
