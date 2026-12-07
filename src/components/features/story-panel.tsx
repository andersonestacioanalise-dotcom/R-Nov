'use client';

import React, { useState } from 'react';
import { BookOpen, PlusCircle, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { useToast } from '../toast';
import { Badge, Button, Card, Field, Input, OptionCards, SectionTitle, Select, Textarea } from '../ui';
import { aiText } from '@/lib/api-client';
import { AUDIENCES, DEFAULT_PROJECT_NAME, GENRES } from '@/lib/constants';
import { useAsync } from '@/lib/hooks';
import { normalizeContinuation, normalizeStory, normalizeTitles } from '@/lib/normalize';
import { useApp } from '@/lib/store';
import type { Brief, EpisodeOutline, Genre, Project, Story } from '@/lib/types';
import { clamp } from '@/lib/utils';

export function StoryPanel({ project }: { project: Project }) {
  const { updateCurrent } = useApp();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [extra, setExtra] = useState(3);
  const [direction, setDirection] = useState('');

  const brief = project.brief;
  const story = project.story;

  const patchBrief = (patch: Partial<Brief>) => updateCurrent((p) => ({ ...p, brief: { ...p.brief, ...patch } }));
  const patchStory = (patch: Partial<Story>) =>
    updateCurrent((p) => (p.story ? { ...p, story: { ...p.story, ...patch } } : p));
  const patchEpisode = (index: number, patch: Partial<EpisodeOutline>) =>
    updateCurrent((p) =>
      p.story
        ? { ...p, story: { ...p.story, episodes: p.story.episodes.map((e, i) => (i === index ? { ...e, ...patch } : e)) } }
        : p,
    );

  const generate = async () => {
    if (story && !window.confirm('Gerar uma nova história substitui a atual. Continuar?')) return;
    const raw = await run('story', () => aiText('story', brief));
    if (!raw) return;
    const result = normalizeStory(raw);
    if (!result.episodes.length) {
      toast.error('A IA não devolveu os episódios. Tente gerar novamente.');
      return;
    }
    updateCurrent(
      (p) => ({
        ...p,
        name: p.name === DEFAULT_PROJECT_NAME ? result.title : p.name,
        story: result,
        brief: { ...p.brief, episodeCount: result.episodes.length },
      }),
      `História gerada: ${result.title}`,
    );
    toast.success('História criada! Revise e edite o que quiser.');
  };

  const regenerateTitles = async () => {
    if (!story) return;
    const raw = await run('titles', () =>
      aiText('titles', { title: story.title, synopsis: story.synopsis, genre: brief.genre }),
    );
    if (!raw) return;
    const titles = normalizeTitles(raw);
    if (!titles.length) {
      toast.error('A IA não devolveu títulos. Tente de novo.');
      return;
    }
    patchStory({ viralTitles: [...new Set([...titles, ...story.viralTitles])].slice(0, 14) });
    toast.success('Novos títulos virais adicionados.');
  };

  const continueStory = async () => {
    if (!story) return;
    const raw = await run('continue', () =>
      aiText('continue', {
        title: story.title,
        genre: brief.genre,
        synopsis: story.synopsis,
        characters: project.characters.map((c) => ({ name: c.name, role: c.role, personality: c.personality })),
        episodes: story.episodes.map((e) => ({ number: e.number, title: e.title, summary: e.summary, cliffhanger: e.cliffhanger })),
        count: extra,
        startNumber: story.episodes.length + 1,
        direction,
      }),
    );
    if (!raw) return;
    const added = normalizeContinuation(raw, story.episodes.length);
    if (!added.length) {
      toast.error('A IA não devolveu novos episódios. Tente de novo.');
      return;
    }
    updateCurrent(
      (p) =>
        p.story
          ? {
              ...p,
              story: { ...p.story, episodes: [...p.story.episodes, ...added] },
              brief: { ...p.brief, episodeCount: p.story.episodes.length + added.length },
            }
          : p,
      `História continuada (+${added.length} episódios)`,
    );
    toast.success(`${added.length} novos episódios adicionados.`);
  };

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="text" />

      <Card>
        <SectionTitle
          icon={Wand2}
          title="Conte sua ideia"
          subtitle="Uma frase já basta. Se deixar em branco, a IA cria uma história original para você."
        />
        <div className="space-y-4">
          <Field label="Sobre o que é a sua novelinha?">
            <Textarea
              rows={3}
              value={brief.idea}
              onChange={(e) => patchBrief({ idea: e.target.value })}
              placeholder="Ex.: Uma garota descobre que o novo vizinho é o príncipe de um reino mágico escondido..."
            />
          </Field>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Gênero</span>
            <OptionCards<Genre>
              value={brief.genre}
              onChange={(genre) => patchBrief({ genre })}
              options={GENRES.map((g) => ({ id: g.id, label: g.label, emoji: g.emoji, desc: g.desc }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Quantidade de episódios" hint="De 1 a 20">
              <Input
                type="number"
                min={1}
                max={20}
                inputMode="numeric"
                value={brief.episodeCount}
                onChange={(e) => patchBrief({ episodeCount: clamp(parseInt(e.target.value, 10) || 1, 1, 20) })}
              />
            </Field>
            <Field label="Público">
              <Select value={brief.audience} onChange={(e) => patchBrief({ audience: e.target.value })}>
                {AUDIENCES.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tom (opcional)">
              <Input
                value={brief.tone}
                onChange={(e) => patchBrief({ tone: e.target.value })}
                placeholder="Ex.: leve e divertido"
              />
            </Field>
          </div>

          <Button
            size="lg"
            loading={busy === 'story'}
            icon={story ? <RefreshCw className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
            onClick={generate}
          >
            {story ? 'Gerar nova história' : 'Gerar história com IA'}
          </Button>
        </div>
      </Card>

      {story && (
        <>
          <Card className="overflow-hidden !p-0">
            <div className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 p-5 text-white">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/80">
                <BookOpen className="h-4 w-4" /> Sua história
              </div>
              <input
                aria-label="Título da história"
                value={story.title}
                onChange={(e) => patchStory({ title: e.target.value })}
                className="w-full rounded-lg bg-white/10 px-3 py-2 text-xl font-extrabold text-white placeholder:text-white/60 focus:bg-white/20 focus:outline-none sm:text-2xl"
              />
            </div>
            <div className="space-y-4 p-5">
              <Field label="Logline (a frase que vende)">
                <Input value={story.logline} onChange={(e) => patchStory({ logline: e.target.value })} />
              </Field>
              <Field label="Gancho para prender a audiência">
                <Textarea rows={2} value={story.openingHook} onChange={(e) => patchStory({ openingHook: e.target.value })} />
              </Field>
              <Field label="Sinopse">
                <Textarea rows={4} value={story.synopsis} onChange={(e) => patchStory({ synopsis: e.target.value })} />
              </Field>
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Começo">
                  <Textarea rows={4} value={story.beginning} onChange={(e) => patchStory({ beginning: e.target.value })} />
                </Field>
                <Field label="Meio">
                  <Textarea rows={4} value={story.middle} onChange={(e) => patchStory({ middle: e.target.value })} />
                </Field>
                <Field label="Fim">
                  <Textarea rows={4} value={story.end} onChange={(e) => patchStory({ end: e.target.value })} />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Títulos virais"
              subtitle="Clique em um título para usá-lo como título da série."
              actions={
                <Button
                  variant="secondary"
                  size="sm"
                  loading={busy === 'titles'}
                  icon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={regenerateTitles}
                >
                  Gerar mais títulos
                </Button>
              }
            />
            {story.viralTitles.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum título ainda. Use o botão acima.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {story.viralTitles.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => patchStory({ title: t })}
                    className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                      t === story.title
                        ? 'border-fuchsia-400 bg-fuchsia-50 text-fuchsia-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionTitle
              title={`Episódios (${story.episodes.length})`}
              subtitle="Cada episódio abre com um gancho e termina com um cliffhanger."
            />
            <div className="space-y-3">
              {story.episodes.map((e, i) => (
                <div key={e.number} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-sm font-extrabold text-white">
                      {e.number}
                    </span>
                    <Input
                      aria-label={`Título do episódio ${e.number}`}
                      value={e.title}
                      onChange={(ev) => patchEpisode(i, { title: ev.target.value })}
                      className="font-semibold"
                    />
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <Field label="O que acontece">
                      <Textarea rows={3} value={e.summary} onChange={(ev) => patchEpisode(i, { summary: ev.target.value })} />
                    </Field>
                    <Field label="Gancho (3 primeiros segundos)">
                      <Textarea rows={3} value={e.hook} onChange={(ev) => patchEpisode(i, { hook: ev.target.value })} />
                    </Field>
                    <Field label="Cliffhanger">
                      <Textarea
                        rows={3}
                        value={e.cliffhanger}
                        onChange={(ev) => patchEpisode(i, { cliffhanger: ev.target.value })}
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle
              icon={PlusCircle}
              title="Continuar esta história"
              subtitle="A série fez sucesso? Gere novos episódios que retomam o último cliffhanger."
            />
            <div className="grid gap-4 sm:grid-cols-[140px_1fr_auto] sm:items-end">
              <Field label="Novos episódios">
                <Input
                  type="number"
                  min={1}
                  max={10}
                  inputMode="numeric"
                  value={extra}
                  onChange={(e) => setExtra(clamp(parseInt(e.target.value, 10) || 1, 1, 10))}
                />
              </Field>
              <Field label="Para onde a história vai? (opcional)">
                <Input value={direction} onChange={(e) => setDirection(e.target.value)} placeholder="Ex.: novo vilão aparece" />
              </Field>
              <Button variant="blue" loading={busy === 'continue'} icon={<PlusCircle className="h-4 w-4" />} onClick={continueStory}>
                Continuar
              </Button>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              <Badge tone="blue">Dica</Badge> Para retomar uma novelinha antiga, abra-a em <strong>Projetos</strong> e volte aqui.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
