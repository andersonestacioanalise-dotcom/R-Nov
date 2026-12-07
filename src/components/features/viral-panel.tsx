'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Download, Sparkles, TrendingUp, X } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { EpisodePicker } from '../shared';
import { useToast } from '../toast';
import { Button, Card, CopyButton, EmptyState, Field, Input, SectionTitle, Textarea } from '../ui';
import { aiText } from '@/lib/api-client';
import { viralToText } from '@/lib/export';
import { useAsync } from '@/lib/hooks';
import { normalizeViral } from '@/lib/normalize';
import { useApp } from '@/lib/store';
import type { Project, ViralPack } from '@/lib/types';
import { downloadText, slugify } from '@/lib/utils';

export function ViralPanel({ project }: { project: Project }) {
  const { activeEpisode: episode, updateCurrent } = useApp();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [tag, setTag] = useState('');

  const story = project.story;
  const pack = project.viral[episode];
  const outline = story?.episodes.find((e) => e.number === episode) ?? null;
  const nextOutline = story?.episodes.find((e) => e.number === episode + 1) ?? null;

  const patchPack = (patch: Partial<ViralPack>) =>
    updateCurrent((p) => {
      const base = p.viral[episode];
      return base ? { ...p, viral: { ...p.viral, [episode]: { ...base, ...patch } } } : p;
    });

  const generate = async () => {
    if (!story) return;
    if (pack && !window.confirm('Gerar um novo pacote substitui o atual deste episódio. Continuar?')) return;
    const ep = episode;
    const script = project.scripts[ep];
    const raw = await run('viral', () =>
      aiText('viral', {
        title: story.title,
        genre: project.brief.genre,
        episode: ep,
        outline,
        hasNext: !!nextOutline,
        nextOutline,
        scenes: script?.scenes.map((s) => ({ number: s.number, summary: s.summary })) ?? [],
      }),
    );
    if (!raw) return;
    const result = normalizeViral(raw, ep);
    if (!result.captionTikTok && !result.titles.length) {
      toast.error('A IA não devolveu o pacote. Tente novamente.');
      return;
    }
    updateCurrent((p) => ({ ...p, viral: { ...p.viral, [ep]: result } }), `Pacote viral gerado: episódio ${ep}`);
    toast.success('Pacote de conteúdo viral criado.');
  };

  const addTag = () => {
    const t = tag.trim().replace(/\s+/g, '');
    if (!t || !pack) return;
    const full = t.startsWith('#') ? t : `#${t}`;
    if (!pack.hashtags.includes(full)) patchPack({ hashtags: [...pack.hashtags, full] });
    setTag('');
  };

  if (!story) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Primeiro crie a história"
        text="Legendas, títulos e hashtags são criados a partir do episódio."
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

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="text" />

      <Card>
        <SectionTitle
          icon={TrendingUp}
          title="Central de conteúdo viral"
          subtitle="Títulos, legendas, hashtags e chamadas para o próximo episódio — tudo pronto para publicar."
        />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          <div className="flex flex-wrap gap-2">
            <Button size="lg" loading={busy === 'viral'} icon={<Sparkles className="h-5 w-5" />} onClick={generate}>
              {pack ? 'Gerar novo pacote' : `Gerar pacote do episódio ${episode}`}
            </Button>
            {pack && (
              <>
                <CopyButton text={viralToText(pack)} label="Copiar tudo" size="md" />
                <Button
                  variant="secondary"
                  icon={<Download className="h-4 w-4" />}
                  onClick={() => downloadText(viralToText(pack), `viral-${slugify(project.name)}-ep${episode}.txt`)}
                >
                  Baixar
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {pack && (
        <>
          <Card>
            <SectionTitle title="Títulos chamativos" />
            <div className="space-y-2">
              {pack.titles.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    aria-label={`Título ${i + 1}`}
                    value={t}
                    onChange={(e) => patchPack({ titles: pack.titles.map((x, j) => (j === i ? e.target.value : x)) })}
                  />
                  <CopyButton text={t} />
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <SectionTitle title="Legenda TikTok" actions={<CopyButton text={pack.captionTikTok} />} />
              <Textarea rows={5} value={pack.captionTikTok} onChange={(e) => patchPack({ captionTikTok: e.target.value })} />
              <p className="mt-1 text-xs text-slate-400">{pack.captionTikTok.length} caracteres</p>
            </Card>
            <Card>
              <SectionTitle title="Legenda Instagram" actions={<CopyButton text={pack.captionInstagram} />} />
              <Textarea rows={5} value={pack.captionInstagram} onChange={(e) => patchPack({ captionInstagram: e.target.value })} />
              <p className="mt-1 text-xs text-slate-400">{pack.captionInstagram.length} caracteres</p>
            </Card>
          </div>

          <Card>
            <SectionTitle title="Hashtags" actions={<CopyButton text={pack.hashtags.join(' ')} label="Copiar todas" />} />
            <div className="flex flex-wrap gap-2">
              {pack.hashtags.map((h) => (
                <span key={h} className="inline-flex items-center gap-1 rounded-full bg-violet-100 py-1 pl-3 pr-1.5 text-sm font-semibold text-violet-700">
                  {h}
                  <button
                    type="button"
                    aria-label={`Remover ${h}`}
                    onClick={() => patchPack({ hashtags: pack.hashtags.filter((x) => x !== h) })}
                    className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-violet-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Input
                aria-label="Nova hashtag"
                placeholder="Adicionar hashtag"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button variant="secondary" onClick={addTag}>
                Adicionar
              </Button>
            </div>
          </Card>

          <Card>
            <SectionTitle title="YouTube Shorts" />
            <div className="space-y-4">
              <Field label="Título">
                <div className="flex gap-2">
                  <Input value={pack.youtubeTitle} onChange={(e) => patchPack({ youtubeTitle: e.target.value })} />
                  <CopyButton text={pack.youtubeTitle} />
                </div>
              </Field>
              <Field label="Descrição">
                <Textarea rows={6} value={pack.youtubeDescription} onChange={(e) => patchPack({ youtubeDescription: e.target.value })} />
              </Field>
              <CopyButton text={pack.youtubeDescription} label="Copiar descrição" />
            </div>
          </Card>

          <Card>
            <SectionTitle title="Chamadas para o próximo episódio" />
            <div className="space-y-2">
              {pack.nextEpisodeCtas.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    aria-label={`Chamada ${i + 1}`}
                    value={c}
                    onChange={(e) => patchPack({ nextEpisodeCtas: pack.nextEpisodeCtas.map((x, j) => (j === i ? e.target.value : x)) })}
                  />
                  <CopyButton text={c} />
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
