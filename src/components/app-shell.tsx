'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Clapperboard,
  Film,
  FolderKanban,
  Home,
  Menu,
  Mic,
  Plus,
  ScrollText,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/criar', label: 'Criar novelinha', icon: Sparkles },
  { href: '/historias', label: 'Histórias', icon: BookOpen },
  { href: '/personagens', label: 'Personagens', icon: Users },
  { href: '/roteiros', label: 'Roteiros', icon: ScrollText },
  { href: '/cenas', label: 'Cenas', icon: Clapperboard },
  { href: '/episodios', label: 'Episódios', icon: Film },
  { href: '/vozes', label: 'Vozes', icon: Mic },
  { href: '/viral', label: 'Conteúdo viral', icon: TrendingUp },
  { href: '/projetos', label: 'Projetos', icon: FolderKanban },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('flex items-center gap-3', className)}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-glow">
        <Sparkles className="h-5 w-5 text-white" />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-extrabold tracking-tight text-white">Novelinha</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-fuchsia-200">AI Studio</span>
      </span>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { projects, current, selectProject, createProject, hydrated } = useApp();

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <Logo />
      </div>

      <div className="px-4">
        <button
          type="button"
          onClick={() => {
            createProject();
            router.push('/criar');
            onNavigate?.();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-800 shadow-lg transition hover:bg-fuchsia-50"
        >
          <Plus className="h-4 w-4" /> Nova novelinha
        </button>
      </div>

      <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Menu principal">
        {NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                active
                  ? 'bg-white/15 text-white shadow-inner ring-1 ring-white/20'
                  : 'text-violet-200 hover:bg-white/10 hover:text-white',
              )}
            >
              <item.icon className={cn('h-[18px] w-[18px]', active ? 'text-pink-300' : 'text-violet-300')} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-white/10 p-4">
        {hydrated && projects.length > 0 && (
          <div>
            <label htmlFor="project-select" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-violet-300">
              Projeto aberto
            </label>
            <select
              id="project-select"
              value={current?.id ?? ''}
              onChange={(e) => selectProject(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-400"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="text-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <Link
          href="/configuracoes"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
            pathname.startsWith('/configuracoes')
              ? 'bg-white/15 text-white ring-1 ring-white/20'
              : 'text-violet-200 hover:bg-white/10 hover:text-white',
          )}
        >
          <Settings className="h-[18px] w-[18px] text-violet-300" /> Configurações
        </Link>
      </div>
    </div>
  );
}

const SIDEBAR_BG = 'bg-gradient-to-b from-[#1e0b4b] via-[#2e1065] to-[#4a044e]';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop */}
      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden w-72 lg:block', SIDEBAR_BG)}>
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className={cn('sticky top-0 z-30 flex items-center justify-between px-4 py-3 shadow-lg lg:hidden', SIDEBAR_BG)}>
        <Logo />
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className={cn('absolute inset-y-0 left-0 w-[85%] max-w-xs animate-fade-up shadow-2xl', SIDEBAR_BG)}>
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 lg:pl-72">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
