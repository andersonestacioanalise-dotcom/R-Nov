'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Clapperboard,
  Film,
  FolderKanban,
  Mic,
  Rocket,
  ScrollText,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAiStatus } from '../ai-status';
import { Badge, Card, LinkButton, ProgressBar, SectionTitle, Spinner } from '../ui';
import { nextStepIndex, overallProgress, STEPS } from '@/lib/steps';
import { useApp } from '@/lib/store';
import { formatDate } from '@/lib/utils';

const TOOLS: Array<{ href: string; label: string; desc: string; icon: LucideIcon; tone: string }> = [
  { href: '/historias', label: 'Gerador de histórias', desc: 'Ideia, gênero, episódios, ganchos e títulos virais', icon: BookOpen, tone: 'from-violet-500 to-fuchsia-500' },
  { href: '/personagens', label: 'Criador de personagens', desc: 'Elenco com ficha visual consistente', icon: Users, tone: 'from-fuchsia-500 to-pink-500' },
  { href: '/roteiros', label: 'Gerador de roteiros', desc: 'Cenas, falas, narração e emoções', icon: ScrollText, tone: 'from-blue-500 to-violet-500' },
  { href: '/cenas', label: 'Gerador de cenas', desc: 'Prompts e imagens 9:16 em 4 estilos', icon: Clapperboard, tone: 'from-pink-500 to-rose-500' },
  { href: '/episodios', label: 'Criador de episódios', desc: 'Duração, abertura, final e cliffhanger', icon: Film, tone: 'from-violet-600 to-blue-500' },
  { href: '/vozes', label: 'Gerador de vozes', desc: 'Falas por personagem e interpretação', icon: Mic, tone: 'from-blue-500 to-cyan-500' },
  { href: '/viral', label: 'Conteúdo viral', desc: 'Legendas, hashtags e descrições', icon: TrendingUp, tone: 'from-fuchsia-600 to-violet-600' },
  { href: '/projetos', label: 'Painel de projetos', desc: 'Salvar, duplicar e organizar', icon: FolderKanban, tone: 'from-indigo-500 to-blue-500' },
];

export function Dashboard() {
  const { hydrated, projects, current, activeEpisode } = useApp();
  const { status, loading } = useAiStatus();

  if (!hydrated) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const step = current ? nextStepIndex(current, activeEpisode) : 0;
  const progress = current ? overallProgress(current) : 0;
  const anyAi = status && (status.text.configured || status.image.configured || status.audio.configured);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2e1065] via-violet-700 to-fuchsia-600 p-6 text-white shadow-glow sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pink-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-blue-400/30 blur-3xl" />
        <div className="relative max-w-2xl">
          <Badge tone="pink" className="!bg-white/20 !text-white">
            <Sparkles className="mr-1 h-3 w-3" /> Sem desenhar, sem editar, sem roteirizar
          </Badge>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
            Crie sua novelinha animada com IA
          </h1>
          <p className="mt-3 text-base text-violet-100 sm:text-lg">
            História, personagens consistentes, roteiro, cenas verticais 9:16, vozes e legendas virais para TikTok, Reels e
            Shorts — em 6 passos guiados.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href="/criar" size="lg" className="!bg-white !from-white !to-white !text-violet-800 hover:!bg-fuchsia-50" icon={<Rocket className="h-5 w-5" />}>
              {current ? 'Continuar minha novelinha' : 'Criar minha primeira novelinha'}
            </LinkButton>
            <LinkButton href="/projetos" size="lg" variant="ghost" className="!text-white hover:!bg-white/10">
              Meus projetos
            </LinkButton>
          </div>
        </div>
      </section>

      {current && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-600">Projeto aberto</p>
              <h2 className="truncate text-xl font-extrabold text-slate-900">{current.name}</h2>
              <p className="text-xs text-slate-400">Atualizado em {formatDate(current.updatedAt)}</p>
            </div>
            <Link
              href="/criar"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-lg"
            >
              Próximo passo: {STEPS[step].title} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500">
              <span>Progresso geral</span>
              <span>{progress}%</span>
            </div>
            <ProgressBar value={progress} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Episódios', current.story?.episodes.length ?? 0],
              ['Personagens', current.characters.length],
              ['Roteiros', Object.keys(current.scripts).length],
              ['Pacotes virais', Object.keys(current.viral).length],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-xl bg-violet-50/70 p-3 text-center">
                <div className="text-2xl font-black text-violet-700">{value}</div>
                <div className="text-xs font-semibold text-slate-500">{label}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {!loading && status && !anyAi && (
        <Card className="border-amber-200 bg-amber-50">
          <h3 className="font-extrabold text-amber-900">Falta ativar a inteligência artificial</h3>
          <p className="mt-1 text-sm text-amber-800">
            O app está pronto, mas nenhuma chave de API foi encontrada no servidor. Sem ela, os botões de geração avisam que a IA não
            está configurada (você ainda pode escrever tudo à mão).
          </p>
          <Link href="/configuracoes" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-amber-900 underline">
            Ver como configurar <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      )}

      <section>
        <SectionTitle title="Seu fluxo em 6 passos" subtitle="Siga a ordem e saia com tudo pronto para publicar." />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-sm font-extrabold text-white">
                {i + 1}
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-500">{s.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <SectionTitle title="Ferramentas" subtitle="Use o fluxo guiado ou vá direto à ferramenta que precisar." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TOOLS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-fuchsia-300 hover:shadow-glow"
            >
              <span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${t.tone} text-white shadow-md`}>
                <t.icon className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-extrabold text-slate-900">{t.label}</h3>
              <p className="mt-1 text-xs text-slate-500">{t.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {projects.length === 0 && (
        <p className="text-center text-sm text-slate-400">Tudo é salvo automaticamente no seu navegador.</p>
      )}
    </div>
  );
}
