'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Circle, Download, FileArchive, Mic, PackageCheck, TrendingUp } from 'lucide-react';
import { EpisodePicker } from '../shared';
import { useToast } from '../toast';
import { Button, Card, Notice, SectionTitle } from '../ui';
import {
  buildEpisodeZip,
  charactersToText,
  imagePromptsToText,
  projectToJson,
  scriptToText,
  storyToText,
  viralToText,
  voiceLinesToText,
} from '@/lib/export';
import { useAsync } from '@/lib/hooks';
import { imageKey, loadImage } from '@/lib/media';
import { useApp } from '@/lib/store';
import type { Project } from '@/lib/types';
import { downloadBlob, downloadText, slugify } from '@/lib/utils';

function Check_({ ok, label, hint }: { ok: boolean; label: string; hint?: string }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      {ok ? (
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
          <Check className="h-3 w-3" />
        </span>
      ) : (
        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
      )}
      <span className={ok ? 'font-semibold text-slate-800' : 'text-slate-500'}>
        {label}
        {!ok && hint && <span className="block text-xs text-slate-400">{hint}</span>}
      </span>
    </li>
  );
}

export function ExportPanel({ project }: { project: Project }) {
  const { activeEpisode: episode } = useApp();
  const toast = useToast();
  const { busy, run } = useAsync();
  const [imageCount, setImageCount] = useState(0);

  const script = project.scripts[episode];
  const base = `${slugify(project.name)}-ep${episode}`;

  useEffect(() => {
    let alive = true;
    const scenes = project.scripts[episode]?.scenes ?? [];
    Promise.all(scenes.map((s) => loadImage(imageKey(project.id, s.id)))).then((list) => {
      if (alive) setImageCount(list.filter(Boolean).length);
    });
    return () => {
      alive = false;
    };
  }, [project.id, project.scripts, episode]);

  const zip = async () => {
    const blob = await run('zip', () => buildEpisodeZip(project, episode));
    if (blob) {
      downloadBlob(blob, `${base}.zip`);
      toast.success('Pacote do episódio baixado.');
    }
  };

  const files: Array<{ label: string; file: string; text: () => string; disabled?: boolean }> = [
    { label: 'História', file: `${slugify(project.name)}-historia.txt`, text: () => storyToText(project), disabled: !project.story },
    { label: 'Personagens', file: `${slugify(project.name)}-personagens.txt`, text: () => charactersToText(project), disabled: project.characters.length === 0 },
    { label: 'Roteiro', file: `${base}-roteiro.txt`, text: () => scriptToText(project, episode), disabled: !script },
    { label: 'Prompts de imagem', file: `${base}-prompts.txt`, text: () => imagePromptsToText(project, episode), disabled: !script },
    { label: 'Falas por personagem', file: `${base}-falas.txt`, text: () => voiceLinesToText(project, episode, true), disabled: !script },
    { label: 'Conteúdo viral', file: `${base}-viral.txt`, text: () => viralToText(project.viral[episode]), disabled: !project.viral[episode] },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle
          icon={PackageCheck}
          title="Exportar materiais"
          subtitle="Baixe tudo do episódio em um pacote ou arquivo por arquivo."
        />
        <div className="space-y-4">
          <EpisodePicker project={project} />
          <ul className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <Check_ ok={!!project.story} label="História" hint="Crie em Histórias" />
            <Check_ ok={project.characters.length > 0} label={`Personagens (${project.characters.length})`} hint="Crie em Personagens" />
            <Check_ ok={!!script} label={`Roteiro do episódio ${episode}`} hint="Gere em Roteiros" />
            <Check_
              ok={!!script && imageCount === script.scenes.length && imageCount > 0}
              label={`Imagens das cenas (${imageCount}/${script?.scenes.length ?? 0})`}
              hint="Opcional: gere em Cenas ou use os prompts em outra ferramenta"
            />
            <Check_ ok={!!project.episodes[episode]?.opening} label="Abertura e cliffhanger" hint="Gere em Episódios" />
            <Check_ ok={!!project.viral[episode]} label="Legendas e hashtags" hint="Gere em Conteúdo viral" />
          </ul>
          <Button size="lg" loading={busy === 'zip'} disabled={!script} icon={<FileArchive className="h-5 w-5" />} onClick={zip}>
            Baixar pacote do episódio (.zip)
          </Button>
          {!script && <p className="text-xs text-slate-500">Gere o roteiro do episódio para liberar o pacote.</p>}
        </div>
      </Card>

      <Card>
        <SectionTitle title="Arquivos individuais" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((f) => (
            <Button
              key={f.file}
              variant="secondary"
              disabled={f.disabled}
              icon={<Download className="h-4 w-4" />}
              onClick={() => downloadText(f.text(), f.file)}
            >
              {f.label}
            </Button>
          ))}
          <Button
            variant="secondary"
            icon={<Download className="h-4 w-4" />}
            onClick={() => downloadText(projectToJson(project), `${slugify(project.name)}.json`, 'application/json')}
          >
            Projeto completo (.json)
          </Button>
        </div>
      </Card>

      <Card>
        <SectionTitle title="Complete o seu pacote" subtitle="Dois materiais que fecham a produção do episódio." />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/vozes"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-sm font-semibold text-violet-700 hover:bg-violet-50"
          >
            <Mic className="h-4 w-4" /> Preparar vozes
          </Link>
          <Link
            href="/viral"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-sm font-semibold text-violet-700 hover:bg-violet-50"
          >
            <TrendingUp className="h-4 w-4" /> Legendas e hashtags
          </Link>
        </div>
        <Notice tone="info" className="mt-4">
          <strong>Como virar vídeo:</strong> o Novelinha AI Studio entrega roteiro, imagens 9:16, falas e legendas. Para montar o
          vídeo final, importe as imagens e os áudios em um editor (CapCut, VN, DaVinci Resolve...) e use os textos como legenda.
          Este app não renderiza vídeo.
        </Notice>
      </Card>
    </div>
  );
}
