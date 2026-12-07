'use client';

import { useEffect, useState } from 'react';
import { del, get, keys, set } from 'idb-keyval';

/**
 * Imagens geradas são grandes demais para o localStorage, então ficam no IndexedDB
 * do navegador (somente neste dispositivo). A chave é `img:<projeto>:<item>`.
 */

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export const imageKey = (projectId: string, itemId: string) => `img:${projectId}:${itemId}`;

export async function saveImage(key: string, dataUrl: string): Promise<void> {
  await set(key, dataUrl);
  notify();
}

export async function loadImage(key: string): Promise<string | null> {
  try {
    return (await get<string>(key)) ?? null;
  } catch {
    return null;
  }
}

export async function removeImage(key: string): Promise<void> {
  await del(key);
  notify();
}

export async function removeProjectImages(projectId: string): Promise<void> {
  const prefix = `img:${projectId}:`;
  const all = await keys();
  await Promise.all(all.filter((k) => typeof k === 'string' && k.startsWith(prefix)).map((k) => del(k)));
  notify();
}

export async function copyProjectImages(fromId: string, toId: string): Promise<void> {
  const prefix = `img:${fromId}:`;
  const all = await keys();
  for (const k of all) {
    if (typeof k === 'string' && k.startsWith(prefix)) {
      const v = await get<string>(k);
      if (v) await set(`img:${toId}:${k.slice(prefix.length)}`, v);
    }
  }
  notify();
}

export async function clearAllImages(): Promise<void> {
  const all = await keys();
  await Promise.all(all.filter((k) => typeof k === 'string' && k.startsWith('img:')).map((k) => del(k)));
  notify();
}

export function useStoredImage(key: string | null): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (!key) {
        setSrc(null);
        return;
      }
      loadImage(key).then((v) => {
        if (alive) setSrc(v);
      });
    };
    run();
    listeners.add(run);
    return () => {
      alive = false;
      listeners.delete(run);
    };
  }, [key]);
  return src;
}
