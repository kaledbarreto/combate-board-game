import { Binoculars, Bomb, Flag, HatGlasses, Pickaxe } from 'lucide-react';
import type { Rank } from '@/lib/game';

const SYMBOLS: Partial<Record<Rank, typeof Bomb>> = {
  miner: Pickaxe,
  scout: Binoculars,
  spy: HatGlasses,
  bomb: Bomb,
  flag: Flag,
};

export const hasSymbol = (rank: Rank): boolean => rank in SYMBOLS;

/** Símbolo das peças especiais. */
export function RankSymbol({ rank, className }: { rank: Rank; className?: string }) {
  const Icon = SYMBOLS[rank];
  return Icon ? <Icon className={className} strokeWidth={2} aria-hidden /> : null;
}

const STAR = 'M0-5 1.5-1.8 5-1.5 2.3.8 3.1 4.2 0 2.4-3.1 4.2-2.3.8-5-1.5-1.5-1.8z';
const CHEVRON = 'M-4 2.5 0-2 4 2.5';

/** Insígnias dos oficiais: estrelas para o alto comando, divisas para os demais. */
const INSIGNIA: Partial<Record<Rank, { shape: 'star' | 'chevron'; count: number }>> = {
  marshal: { shape: 'star', count: 4 },
  general: { shape: 'star', count: 3 },
  colonel: { shape: 'star', count: 2 },
  major: { shape: 'star', count: 1 },
  captain: { shape: 'chevron', count: 3 },
  lieutenant: { shape: 'chevron', count: 2 },
  sergeant: { shape: 'chevron', count: 1 },
};

export function RankInsignia({ rank, className }: { rank: Rank; className?: string }) {
  const insignia = INSIGNIA[rank];
  if (!insignia) return null;
  const { shape, count } = insignia;
  return (
    <svg viewBox="-24 -6 48 12" className={className} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <path
          key={index}
          transform={`translate(${(index - (count - 1) / 2) * 12} 0)`}
          {...(shape === 'star'
            ? { d: STAR, fill: 'currentColor' }
            : { d: CHEVRON, fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' })}
        />
      ))}
    </svg>
  );
}

/** Marca discreta no verso das peças. */
export function ArmyCrest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2 21 5v7c0 5-3.7 8.5-9 10-5.3-1.5-9-5-9-10V5z" fill="currentColor" />
    </svg>
  );
}
