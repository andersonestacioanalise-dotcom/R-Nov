'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Download, FolderKanban, FolderPlus, History, Pencil, Trash2, Upload } from 'lucide-react';
import { useToast } from '../toast';
import { Badge, Button, Card, EmptyState, Input, ProgressBar, SectionTitle, Spinner } from '../ui';
import { GENRES } from '@/lib/constants';
import { projectToJson } from '@/lib/export';
import { overallProgress } from '@/lib/steps';
import { useApp } from '@/lib/store';
import { downloadText, formatDate, slugify } from '@/lib/utils';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function ProjectsPanel() {
  const {
    hydrated,
    projects,
    current,
    history,
    selectProject,
    createProject,
    renameProject,
    deleteProject,
    duplicateProject,
    importProject,
  } = useApp();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  if (!hydrated) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const p = importProject(parsed);
      if (p) toast.success(`Projeto "${p.name}" importado. As imagens não vêm no .json — gere-as novamente se precisar.`);
      else toast.error('Arquivo inválido: não parece um projeto do Novelinha AI Studio.');
    } catch {
      toast.error('Não consegui ler o arquivo. Use um .json exportado por este app.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const commitRename = () => {
    if (editingId && nameDraft.trim()) renameProject(editingId, nameDraft.trim());
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button icon={<FolderPlus className="h-4 w-4" />} onClick={() => createProject()}>
          Novo projeto
        </Button>
        <Button variant="secondary" icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>
          Importar .json
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onImport(e.target.files?.[0])}
        />
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Nenhum projeto ainda"
          text="Crie sua primeira novelinha: ela será salva automaticamente aqui."
          action={
            <Link
              href="/criar"
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
            >
              Criar minha primeira novelinha
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const isCurrent = p.id === current?.id;
            const genre = GENRES.find((g) => g.id === p.brief.genre);
            const progress = overallProgress(p);
            return (
              <Card key={p.id} className={isCurrent ? 'ring-2 ring-fuchsia-300' : ''}>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {editingId === p.id ? (
                      <div className="flex gap-1.5">
                        <Input
                          autoFocus
                          aria-label="Novo nome do projeto"
                          value={nameDraft}
                          onChange={(e) => setNameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                        />
                        <Button size="md" aria-label="Salvar nome" icon={<Check className="h-4 w-4" />} onClick={commitRename} />
                      </div>
                    ) : (
                      <h3 className="truncate text-base font-extrabold text-slate-900">{p.name}</h3>
                    )}
                    <p className="mt-0.5 text-xs text-slate-400">Atualizado em {formatDate(p.updatedAt)}</p>
                  </div>
                  {isCurrent && <Badge tone="pink">Aberto</Badge>}
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                  <Badge tone="violet">
                    {genre?.emoji} {genre?.label}
                  </Badge>
                  <Badge tone="blue">{plural(p.story?.episodes.length ?? 0, 'episódio', 'episódios')}</Badge>
                  <Badge tone="slate">{plural(p.characters.length, 'personagem', 'personagens')}</Badge>
                  <Badge tone="slate">{plural(Object.keys(p.scripts).length, 'roteiro', 'roteiros')}</Badge>
                </div>

                <div className="mb-4">
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500">
                    <span>Progresso</span>
                    <span>{progress}%</span>
                  </div>
                  <ProgressBar value={progress} />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/criar"
                    onClick={() => selectProject(p.id)}
                    className="inline-flex h-8 items-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-3 text-xs font-semibold text-white shadow-md"
                  >
                    Abrir / editar
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingId(p.id);
                      setNameDraft(p.name);
                    }}
                  >
                    Renomear
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => {
                      const copy = duplicateProject(p.id);
                      if (copy) toast.success(`Duplicado como "${copy.name}".`);
                    }}
                  >
                    Duplicar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Exportar ${p.name}`}
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => downloadText(projectToJson(p), `${slugify(p.name)}.json`, 'application/json')}
                  >
                    .json
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    aria-label={`Excluir ${p.name}`}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (window.confirm(`Excluir "${p.name}" e todas as suas imagens? Isso não pode ser desfeito.`)) deleteProject(p.id);
                    }}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <SectionTitle icon={History} title="Histórico de criações" subtitle="As últimas ações feitas nos seus projetos." />
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Nada por aqui ainda.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {history.slice(0, 30).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold text-slate-800">{h.action}</span>
                  <span className="text-slate-400"> · {h.projectName}</span>
                </span>
                <span className="text-xs text-slate-400">{formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
