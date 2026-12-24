import { THEME_COLORS, THEME_KEY } from './theme';

/** Roda no navegador, antes da primeira pintura, para a tela não piscar. */
function init(key: string, colors: Record<string, string>) {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(key);
    } catch {
      // Sem armazenamento, vale o padrão do aparelho.
    }
    const theme = saved === 'dark' || saved === 'light' ? saved : system.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[theme]);
  };
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  system.addEventListener('change', apply);
  addEventListener('storage', apply);
}

export function ThemeScript() {
  const code = `(${init.toString()})(${JSON.stringify(THEME_KEY)},${JSON.stringify(THEME_COLORS)})`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
