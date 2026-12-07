'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { emptyProject, normalizeProject } from './factory';
import { copyProjectImages, removeProjectImages } from './media';
import { clearState, loadState, saveState } from './storage';
import type { HistoryEntry, Project } from './types';
import { nowIso, uid } from './utils';

interface State {
  projects: Project[];
  currentId: string | null;
  history: HistoryEntry[];
}

interface AppContextValue {
  hydrated: boolean;
  projects: Project[];
  current: Project | null;
  history: HistoryEntry[];
  activeEpisode: number;
  setActiveEpisode: (n: number) => void;
  createProject: (name?: string) => Project;
  selectProject: (id: string) => void;
  /** Atualiza o projeto aberto. `fn` recebe SEMPRE a versão mais recente (seguro para chamadas assíncronas). */
  updateCurrent: (fn: (p: Project) => Project, action?: string) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => Project | null;
  importProject: (raw: unknown) => Project | null;
  resetAll: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const HISTORY_LIMIT = 200;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ projects: [], currentId: null, history: [] });
  const [hydrated, setHydrated] = useState(false);
  const [activeEpisode, setActiveEpisode] = useState(1);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      const projects = saved.projects.map((p) => normalizeProject(p)).filter((p): p is Project => !!p);
      const currentId = projects.some((p) => p.id === saved.currentId) ? saved.currentId : projects[0]?.id ?? null;
      setState({ projects, currentId, history: saved.history });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => saveState(state), 250);
    return () => clearTimeout(t);
  }, [state, hydrated]);

  const currentId = state.currentId;
  useEffect(() => {
    setActiveEpisode(1);
  }, [currentId]);

  const addHistory = (history: HistoryEntry[], p: Project, action: string): HistoryEntry[] =>
    [{ id: uid(), at: nowIso(), projectId: p.id, projectName: p.name, action }, ...history].slice(0, HISTORY_LIMIT);

  const createProject = useCallback((name?: string) => {
    const p = emptyProject(name);
    setState((prev) => ({
      projects: [p, ...prev.projects],
      currentId: p.id,
      history: addHistory(prev.history, p, 'Projeto criado'),
    }));
    return p;
  }, []);

  const selectProject = useCallback((id: string) => {
    setState((prev) => (prev.projects.some((p) => p.id === id) ? { ...prev, currentId: id } : prev));
  }, []);

  const updateCurrent = useCallback((fn: (p: Project) => Project, action?: string) => {
    setState((prev) => {
      const id = prev.currentId;
      if (!id) return prev;
      let changed: Project | null = null;
      const projects = prev.projects.map((p) => {
        if (p.id !== id) return p;
        changed = { ...fn(p), id: p.id, updatedAt: nowIso() };
        return changed;
      });
      if (!changed) return prev;
      return {
        ...prev,
        projects,
        history: action ? addHistory(prev.history, changed, action) : prev.history,
      };
    });
  }, []);

  const renameProject = useCallback((id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, name, updatedAt: nowIso() } : p)),
    }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      const projects = prev.projects.filter((p) => p.id !== id);
      const nextId = prev.currentId === id ? projects[0]?.id ?? null : prev.currentId;
      return {
        projects,
        currentId: nextId,
        history: target ? addHistory(prev.history, target, 'Projeto excluído') : prev.history,
      };
    });
    removeProjectImages(id).catch(() => undefined);
  }, []);

  const duplicateProject = useCallback((id: string) => {
    const src = stateRef.current.projects.find((p) => p.id === id);
    if (!src) return null;
    const copy: Project = {
      ...(JSON.parse(JSON.stringify(src)) as Project),
      id: uid(),
      name: `${src.name} (cópia)`,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    setState((prev) => ({
      projects: [copy, ...prev.projects],
      currentId: copy.id,
      history: addHistory(prev.history, copy, `Duplicado de "${src.name}"`),
    }));
    copyProjectImages(src.id, copy.id).catch(() => undefined);
    return copy;
  }, []);

  const importProject = useCallback((raw: unknown) => {
    const p = normalizeProject(raw);
    if (!p) return null;
    const fresh: Project = { ...p, id: uid(), updatedAt: nowIso() };
    setState((prev) => ({
      projects: [fresh, ...prev.projects],
      currentId: fresh.id,
      history: addHistory(prev.history, fresh, 'Projeto importado'),
    }));
    return fresh;
  }, []);

  const resetAll = useCallback(() => {
    clearState();
    setState({ projects: [], currentId: null, history: [] });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      projects: state.projects,
      current: state.projects.find((p) => p.id === state.currentId) ?? null,
      history: state.history,
      activeEpisode,
      setActiveEpisode,
      createProject,
      selectProject,
      updateCurrent,
      renameProject,
      deleteProject,
      duplicateProject,
      importProject,
      resetAll,
    }),
    [
      hydrated,
      state,
      activeEpisode,
      createProject,
      selectProject,
      updateCurrent,
      renameProject,
      deleteProject,
      duplicateProject,
      importProject,
      resetAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp precisa estar dentro de <AppProvider>.');
  return ctx;
}
