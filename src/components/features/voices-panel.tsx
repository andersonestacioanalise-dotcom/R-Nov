'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Download, Mic, Play, ScrollText, Sparkles } from 'lucide-react';
import { AiSetupNotice } from '../ai-status';
import { EpisodePicker } from '../shared';
import { useToast } from '../toast';
import { Badge, Button, Card, CopyButton, EmptyState, Input, Notice, SectionTitle, Select } from '../ui';
import { aiAudio, aiText } from '@/lib/api-client';
import { VOICE_GENDERS } from '@/lib/constants';
import { voiceLinesToText } from '@/lib/export';
import { useAsync } from '@/lib/hooks';
import { normalizeVoices } from '@/lib/normalize';
import { useApp } from '@/lib/store';
import { useEpisode } from '@/lib/use-script';
import type { Character, Project, VoiceGender } from '@/lib/types';
import { downloadText, slugify } from '@/lib/utils';

interface Row {
  key: string;
  sceneId: string;
  sceneNumber: number;
  dialogueId?: string;
  text: string;
  emotion: string;
  delivery: string;
}

interface Group {
  id: string;
  name: string;
  isNarrator: boolean;
  character?: Character;
  gender: VoiceGender;
  rows: Row[];
}

function buildGroups(project: Project, episode: number): Group[] {
  const script = project.scripts[episode];
  if (!script) return [];
  const map = new Map<string, Group>();
  const get = (name: string, isNarrator: boolean): Group => {
    const id = name.toLowerCase();
    let g = map.get(id);
    if (!g) {
      const character = isNarrator ? undefined : project.characters.find((c) => c.name.toLowerCase() === id);
      g = {
        id,
        name: isNarrator ? 'Narrador' : name,
        isNarrator,
        character,
        gender: isNarrator ? project.narratorGender : character?.voiceGender ?? 'neutra',
        rows: [],
      };
      map.set(id, g);
    }
    return g;
  };

  for (const sc of script.scenes) {
    if (sc.narration.trim()) {
      get('narrador', true).rows.push({
        key: `s${sc.number}n`,
        sceneId: sc.id,
        sceneNumber: sc.number,
        text: sc.narration,
        emotion: '',
        delivery: '',
      });
    }
    sc.dialogues.forEach((d, i) => {
      if (!d.text.trim()) return;
      get(d.character || 'Sem nome', false).rows.push({
        key: `s${sc.number}d${i + 1}`,
        sceneId: sc.id,
        sceneNumber: sc.number,
        dialogueId: d.id,
        text: d.text,
        emotion: d.emotion,
        delivery: d.delivery,
      });
    });
  }
  return [...map.values()];
}

const groupText = (g: Group, withDirection: boolean) =>
  g.rows
    .map((r, i) => {
      const dir = [r.emotion, r.delivery].filter(Boolean).join(' — ');
      return withDirection ? `${i + 1}. (cena ${r.sceneNumber}${dir ? `; ${dir}` : ''}) ${r.text}` : `${i + 1}. ${r.text}`;
    })
    .join('\n');

export function VoicesPanel({ project }: { project: Project }) {
  const { updateCurrent } = useApp();
  const { episode, script, updateScript } = useEpisode();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [audio, setAudio] = useState<Record<string, string>>({});
  const audioRef = useRef(audio);
  audioRef.current = audio;

  useEffect(
    () => () => {
      Object.values(audioRef.current).forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );

  const groups = buildGroups(project, episode);

  const setGender = (g: Group, gender: VoiceGender) => {
    if (g.isNarrator) updateCurrent((p) => ({ ...p, narratorGender: gender }));
    else if (g.character) {
      const id = g.character.id;
      updateCurrent((p) => ({ ...p, characters: p.characters.map((c) => (c.id === id ? { ...c, voiceGender: gender } : c)) }));
    }
  };

  const setVoiceStyle = (g: Group, voiceStyle: string) => {
    if (!g.character) return;
    const id = g.character.id;
    updateCurrent((p) => ({ ...p, characters: p.characters.map((c) => (c.id === id ? { ...c, voiceStyle } : c)) }));
  };

  const setDelivery = (r: Row, delivery: string) => {
    if (!r.dialogueId) return;
    updateScript((s) => ({
      ...s,
      scenes: s.scenes.map((sc) =>
        sc.id === r.sceneId
          ? { ...sc, dialogues: sc.dialogues.map((d) => (d.id === r.dialogueId ? { ...d, delivery } : d)) }
          : sc,
      ),
    }));
  };

  const suggest = async () => {
    if (!script) return;
    const lines = script.scenes.flatMap((sc) =>
      sc.dialogues.map((d, i) => ({ key: `s${sc.number}d${i + 1}`, character: d.character, text: d.text, emotion: d.emotion })),
    );
    const raw = await run('suggest', () =>
      aiText('voices', {
        characters: project.characters.map((c) => ({
          name: c.name,
          voiceGender: c.voiceGender,
          personality: c.personality,
          age: c.age,
        })),
        lines,
      }),
    );
    if (!raw) return;
    const res = normalizeVoices(raw);
    if (!Object.keys(res.lines).length) {
      toast.error('A IA não devolveu sugestões. Tente novamente.');
      return;
    }
    updateScript(
      (s) => ({
        ...s,
        scenes: s.scenes.map((sc) => ({
          ...sc,
          dialogues: sc.dialogues.map((d, i) => {
            const delivery = res.lines[`s${sc.number}d${i + 1}`];
            return delivery ? { ...d, delivery } : d;
          }),
        })),
      }),
      `Sugestões de interpretação: episódio ${episode}`,
    );
    updateCurrent((p) => ({
      ...p,
      characters: p.characters.map((c) =>
        !c.voiceStyle && res.characters[c.name.toLowerCase()] ? { ...c, voiceStyle: res.characters[c.name.toLowerCase()] } : c,
      ),
    }));
    toast.success('Sugestões de interpretação criadas.');
  };

  const listen = async (g: Group, r: Row) => {
    const key = `${episode}-${r.key}`;
    const instructions = [
      'Fale em português do Brasil, como em uma dublagem de desenho animado.',
      r.emotion && `Emoção: ${r.emotion}.`,
      r.delivery && `Interpretação: ${r.delivery}`,
      g.character?.voiceStyle && `Voz do personagem: ${g.character.voiceStyle}.`,
    ]
      .filter(Boolean)
      .join(' ');
    const ok = await run(`audio-${key}`, async () => {
      const blob = await aiAudio({ text: r.text, gender: g.gender, instructions });
      const url = URL.createObjectURL(blob);
      setAudio((prev) => {
        if (prev[key]) URL.revokeObjectURL(prev[key]);
        return { ...prev, [key]: url };
      });
      return true;
    });
    if (ok) toast.success('Áudio gerado. Toque em play para ouvir.');
  };

  if (!script) {
    return (
      <div className="space-y-5">
        <Card>
          <EpisodePicker project={project} />
        </Card>
        <EmptyState
          icon={ScrollText}
          title={`O episódio ${episode} ainda não tem roteiro`}
          text="As falas de cada personagem vêm do roteiro."
          action={
            <Link
              href="/roteiros"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
            >
              Ir para Roteiros
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AiSetupNotice kind="audio" />

      <Card>
        <SectionTitle
          icon={Mic}
          title="Vozes e interpretação"
          subtitle="Falas separadas por personagem, com sugestão de interpretação e texto pronto para ferramentas de voz."
        />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          <div className="flex flex-wrap gap-2">
            <Button variant="blue" loading={busy === 'suggest'} icon={<Sparkles className="h-4 w-4" />} onClick={suggest}>
              Sugerir interpretação (IA)
            </Button>
            <CopyButton text={voiceLinesToText(project, episode, true)} label="Copiar tudo (com direção)" size="md" />
            <Button
              variant="secondary"
              icon={<Download className="h-4 w-4" />}
              onClick={() => downloadText(voiceLinesToText(project, episode, true), `falas-${slugify(project.name)}-ep${episode}.txt`)}
            >
              Baixar falas
            </Button>
          </div>
          <Notice tone="info">
            <strong>Ouvir</strong> gera o áudio pela IA de voz configurada no servidor (consome créditos). Para usar outra
            ferramenta (ElevenLabs, CapCut, etc.), copie o texto de cada personagem abaixo.
          </Notice>
        </div>
      </Card>

      {groups.length === 0 ? (
        <EmptyState icon={Mic} title="Sem falas neste episódio" text="Adicione falas ou narração no roteiro para prepará-las aqui." />
      ) : (
        groups.map((g) => (
          <Card key={g.id}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-pink-500 text-lg font-black text-white">
                {g.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-900">{g.name}</h3>
                <p className="text-xs text-slate-500">
                  {g.rows.length} {g.rows.length === 1 ? 'fala' : 'falas'}
                  {!g.isNarrator && !g.character && ' · personagem não cadastrado'}
                </p>
              </div>
              {(g.isNarrator || g.character) && (
                <Select
                  aria-label={`Voz de ${g.name}`}
                  value={g.gender}
                  onChange={(e) => setGender(g, e.target.value as VoiceGender)}
                  className="w-44"
                >
                  {VOICE_GENDERS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              )}
              <CopyButton text={groupText(g, true)} label="Copiar c/ direção" />
              <CopyButton text={groupText(g, false)} label="Só texto" />
            </div>

            {g.character && (
              <Input
                aria-label={`Estilo da voz de ${g.name}`}
                className="mb-4"
                placeholder="Estilo da voz (ex.: doce e animada)"
                value={g.character.voiceStyle}
                onChange={(e) => setVoiceStyle(g, e.target.value)}
              />
            )}

            <ul className="space-y-3">
              {g.rows.map((r) => {
                const key = `${episode}-${r.key}`;
                return (
                  <li key={r.key} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone="slate">Cena {r.sceneNumber}</Badge>
                      {r.emotion && <Badge tone="pink">{r.emotion}</Badge>}
                    </div>
                    <p className="text-sm font-medium text-slate-800">{r.text}</p>
                    {r.dialogueId && (
                      <Input
                        aria-label="Sugestão de interpretação"
                        className="mt-2"
                        placeholder="Como interpretar (tom, ritmo, pausas)"
                        value={r.delivery}
                        onChange={(e) => setDelivery(r, e.target.value)}
                      />
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="blue"
                        loading={busy === `audio-${key}`}
                        icon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => listen(g, r)}
                      >
                        Ouvir
                      </Button>
                      <CopyButton text={r.text} label="Copiar fala" />
                      {audio[key] && <audio controls src={audio[key]} className="h-9 max-w-full" />}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))
      )}
    </div>
  );
}
