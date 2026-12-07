'use client';

import React, { useState } from 'react';
import { ImagePlus, Mic, Pencil, Plus, Sparkles, Trash2, UserPlus, Users } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { StoredImage, StylePicker } from '../shared';
import { useToast } from '../toast';
import { Badge, Button, Card, EmptyState, Field, Input, SectionTitle, Select, Textarea } from '../ui';
import { aiImage, aiText } from '@/lib/api-client';
import { ROLES, VOICE_GENDERS } from '@/lib/constants';
import { emptyCharacter } from '@/lib/factory';
import { useAsync } from '@/lib/hooks';
import { buildCharacterSheetPrompt } from '@/lib/image-prompts';
import { imageKey, removeImage, saveImage } from '@/lib/media';
import { normalizeCharacters, normalizeVisualPrompt } from '@/lib/normalize';
import { useApp } from '@/lib/store';
import type { Character, CharacterRole, Project, VoiceGender } from '@/lib/types';
import { clamp, downloadBlob, slugify } from '@/lib/utils';

const ROLE_TONE = { protagonista: 'pink', antagonista: 'violet', secundario: 'blue' } as const;

export function CharactersPanel({ project }: { project: Project }) {
  const { updateCurrent } = useApp();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [draft, setDraft] = useState<Character | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [count, setCount] = useState(3);
  const [hint, setHint] = useState('');

  const patchDraft = (patch: Partial<Character>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  const generate = async () => {
    const raw = await run('chars', () =>
      aiText('characters', {
        title: project.story?.title,
        synopsis: project.story?.synopsis,
        idea: project.brief.idea,
        genre: project.brief.genre,
        style: project.style,
        count,
        hint,
        existing: project.characters.map((c) => ({ name: c.name, role: c.role })),
      }),
    );
    if (!raw) return;
    const list = normalizeCharacters(raw);
    if (!list.length) {
      toast.error('A IA não devolveu personagens. Tente novamente.');
      return;
    }
    updateCurrent((p) => ({ ...p, characters: [...p.characters, ...list] }), `${list.length} personagem(ns) criado(s) com IA`);
    toast.success(`${list.length} personagem(ns) criado(s). Gere a imagem de cada um para ver a ficha visual.`);
  };

  const startNew = () => {
    setDraft(emptyCharacter());
    setIsNew(true);
  };

  const saveDraft = () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      toast.error('Dê um nome ao personagem.');
      return;
    }
    const clean = { ...draft, name: draft.name.trim() };
    updateCurrent(
      (p) => ({
        ...p,
        characters: isNew ? [...p.characters, clean] : p.characters.map((c) => (c.id === clean.id ? clean : c)),
      }),
      isNew ? `Personagem criado: ${clean.name}` : `Personagem editado: ${clean.name}`,
    );
    setDraft(null);
    toast.success('Personagem salvo.');
  };

  const remove = (c: Character) => {
    if (!window.confirm(`Excluir ${c.name}?`)) return;
    updateCurrent((p) => ({ ...p, characters: p.characters.filter((x) => x.id !== c.id) }), `Personagem excluído: ${c.name}`);
    removeImage(imageKey(project.id, c.id)).catch(() => undefined);
  };

  const genVisual = async () => {
    if (!draft) return;
    const raw = await run('sheet', () =>
      aiText('character-sheet', {
        style: project.style,
        age: draft.age,
        appearance: draft.appearance,
        clothes: draft.clothes,
        personality: draft.personality,
        traits: draft.traits,
      }),
    );
    const vp = raw ? normalizeVisualPrompt(raw) : '';
    if (vp) {
      patchDraft({ visualPrompt: vp });
      toast.success('Ficha visual criada.');
    } else if (raw) toast.error('A IA não devolveu a descrição visual.');
  };

  const genImage = async (c: Character) => {
    const url = await run(`img-${c.id}`, async () => {
      const dataUrl = await aiImage(buildCharacterSheetPrompt(c, project.style));
      await saveImage(imageKey(project.id, c.id), dataUrl);
      return dataUrl;
    });
    if (url) toast.success(`Imagem de ${c.name} criada.`);
  };

  const downloadImage = async (c: Character) => {
    const { loadImage } = await import('@/lib/media');
    const data = await loadImage(imageKey(project.id, c.id));
    if (!data) return;
    downloadBlob(await (await fetch(data)).blob(), `personagem-${slugify(c.name)}.png`);
  };

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="text" />

      <Card>
        <SectionTitle
          icon={Users}
          title="Seus personagens"
          subtitle="Cada personagem tem uma descrição visual fixa que é reutilizada em todas as cenas para manter a mesma aparência."
        />
        <StylePicker />
        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-[110px_1fr_auto] sm:items-end">
          <Field label="Quantos?">
            <Input
              type="number"
              min={1}
              max={8}
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(clamp(parseInt(e.target.value, 10) || 1, 1, 8))}
            />
          </Field>
          <Field label="Pedido para a IA (opcional)">
            <Input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Ex.: uma vilã elegante e uma melhor amiga engraçada" />
          </Field>
          <Button loading={busy === 'chars'} icon={<Sparkles className="h-4 w-4" />} onClick={generate}>
            Criar com IA
          </Button>
        </div>
        <div className="mt-3">
          <Button variant="secondary" icon={<UserPlus className="h-4 w-4" />} onClick={startNew}>
            Criar personagem manualmente
          </Button>
        </div>
      </Card>

      {draft && (
        <Card className="border-fuchsia-200 ring-2 ring-fuchsia-100">
          <SectionTitle title={isNew ? 'Novo personagem' : `Editando ${draft.name || 'personagem'}`} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nome">
              <Input value={draft.name} onChange={(e) => patchDraft({ name: e.target.value })} placeholder="Ex.: Luna" />
            </Field>
            <Field label="Idade fictícia">
              <Input value={draft.age} onChange={(e) => patchDraft({ age: e.target.value })} placeholder="Ex.: 17 anos" />
            </Field>
            <Field label="Papel na história">
              <Select value={draft.role} onChange={(e) => patchDraft({ role: e.target.value as CharacterRole })}>
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Voz">
              <Select value={draft.voiceGender} onChange={(e) => patchDraft({ voiceGender: e.target.value as VoiceGender })}>
                {VOICE_GENDERS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Aparência" className="md:col-span-2">
              <Textarea rows={2} value={draft.appearance} onChange={(e) => patchDraft({ appearance: e.target.value })} placeholder="Cabelo, olhos, pele, altura, marcas..." />
            </Field>
            <Field label="Roupas e acessórios">
              <Textarea rows={2} value={draft.clothes} onChange={(e) => patchDraft({ clothes: e.target.value })} />
            </Field>
            <Field label="Personalidade">
              <Textarea rows={2} value={draft.personality} onChange={(e) => patchDraft({ personality: e.target.value })} />
            </Field>
            <Field label="Características marcantes">
              <Input value={draft.traits} onChange={(e) => patchDraft({ traits: e.target.value })} placeholder="Ex.: corajosa, desastrada, ri alto" />
            </Field>
            <Field label="Estilo da voz">
              <Input value={draft.voiceStyle} onChange={(e) => patchDraft({ voiceStyle: e.target.value })} placeholder="Ex.: doce e animada" />
            </Field>
            <Field
              className="md:col-span-2"
              label="Descrição visual fixa (inglês) — usada em todas as imagens"
              hint="Quanto mais específica (cores, cabelo, roupa), mais parecido o personagem fica em cada cena."
            >
              <Textarea rows={3} value={draft.visualPrompt} onChange={(e) => patchDraft({ visualPrompt: e.target.value })} />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={saveDraft}>Salvar personagem</Button>
            <Button variant="blue" loading={busy === 'sheet'} icon={<Sparkles className="h-4 w-4" />} onClick={genVisual}>
              Gerar ficha visual com IA
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
          </div>
        </Card>
      )}

      {project.characters.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum personagem ainda"
          text="Peça para a IA criar o elenco da sua história ou monte cada personagem à mão."
          action={
            <Button icon={<Plus className="h-4 w-4" />} onClick={startNew}>
              Novo personagem
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {project.characters.map((c) => (
            <Card key={c.id} className="flex flex-col overflow-hidden !p-0">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-400">
                <StoredImage
                  storageKey={imageKey(project.id, c.id)}
                  alt={`Ficha visual de ${c.name}`}
                  className="h-full w-full object-cover object-top"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-6xl font-black text-white/90">
                      {c.name.slice(0, 1).toUpperCase()}
                    </div>
                  }
                />
                <div className="absolute left-3 top-3">
                  <Badge tone={ROLE_TONE[c.role]}>{c.role}</Badge>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{c.name}</h3>
                  <p className="text-xs font-semibold text-slate-400">{c.age || 'idade não definida'}</p>
                </div>
                <p className="line-clamp-3 text-sm text-slate-600">{c.personality || c.appearance || 'Sem descrição.'}</p>
                {c.traits && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.traits
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .slice(0, 4)
                      .map((t) => (
                        <Badge key={t} tone="slate">
                          {t}
                        </Badge>
                      ))}
                  </div>
                )}
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Mic className="h-3.5 w-3.5" /> {c.voiceGender}
                  {c.voiceStyle ? ` · ${c.voiceStyle}` : ''}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="blue"
                    loading={busy === `img-${c.id}`}
                    icon={<ImagePlus className="h-3.5 w-3.5" />}
                    onClick={() => genImage(c)}
                  >
                    Gerar imagem
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setDraft({ ...c });
                      setIsNew(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Editar
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => downloadImage(c)}>
                    Baixar
                  </Button>
                  <Button size="sm" variant="danger" aria-label={`Excluir ${c.name}`} icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => remove(c)} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
