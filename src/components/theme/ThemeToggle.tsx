'use client';

import { Moon, Sun } from 'lucide-react';
import { THEME_COLORS, THEME_KEY } from './theme';
import type { Theme } from './theme';

function toggleTheme() {
  const root = document.documentElement;
  const next: Theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const system: Theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[next]);
  try {
    // Voltar ao tema do aparelho retoma o modo automático.
    if (next === system) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
  } catch {
    // Sem armazenamento, a escolha vale até recarregar.
  }
}

export function ThemeToggle() {
  return (
    <button type="button" className="btn-icon" aria-label="Alternar entre tema claro e escuro" onClick={toggleTheme}>
      <Moon className="dark:hidden" aria-hidden />
      <Sun className="hidden dark:block" aria-hidden />
    </button>
  );
}
