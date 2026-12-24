import { useSyncExternalStore } from 'react';

export interface Settings {
  sound: boolean;
  /** De 0 a 100. */
  volume: number;
  /** Partículas e tremor de tela. */
  effects: boolean;
}

const STORAGE_KEY = 'combate:ajustes';
const DEFAULTS: Settings = { sound: true, volume: 100, effects: true };

/** Lê o que foi salvo, trocando pelo padrão tudo que faltar ou for inválido. */
export function parseSettings(raw: string | null): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (typeof value === 'object' && value !== null) saved = value;
  } catch {
    // Conteúdo corrompido: volta ao padrão.
  }
  const { sound, volume, effects } = saved;
  return {
    sound: typeof sound === 'boolean' ? sound : DEFAULTS.sound,
    volume:
      typeof volume === 'number' && Number.isFinite(volume)
        ? Math.min(100, Math.max(0, volume))
        : DEFAULTS.volume,
    effects: typeof effects === 'boolean' ? effects : DEFAULTS.effects,
  };
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  if (!current) {
    try {
      current = parseSettings(localStorage.getItem(STORAGE_KEY));
    } catch {
      current = DEFAULTS;
    }
  }
  return current;
}

export function updateSettings(changes: Partial<Settings>): void {
  current = { ...getSettings(), ...changes };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Sem armazenamento, a escolha vale até recarregar.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSettings = (): Settings => useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);
