import '@fontsource-variable/outfit';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ThemeScript } from '@/components/theme/ThemeScript';
import { THEME_COLORS } from '@/components/theme/theme';

export const metadata: Metadata = {
  title: 'Combate',
  description: 'O clássico jogo de tabuleiro Combate para dois jogadores, no celular.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: THEME_COLORS.light,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
