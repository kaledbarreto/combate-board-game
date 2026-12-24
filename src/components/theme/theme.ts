export type Theme = 'light' | 'dark';

/** Guardado só quando a escolha difere do padrão do aparelho. */
export const THEME_KEY = 'combate:tema';

/** Cor da barra do navegador; acompanha `--color-ground`. */
export const THEME_COLORS: Record<Theme, string> = { light: '#eef1f4', dark: '#11161e' };
