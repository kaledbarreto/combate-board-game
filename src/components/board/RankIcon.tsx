import { Binoculars, Bomb, Flag, HatGlasses, Pickaxe } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Rank } from '@/lib/game';

const STAR = 'm12 2 2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.8z';

const star = (x: number, y: number, scale: number) => (
  <path key={`${x}-${y}`} d={STAR} transform={`translate(${x} ${y}) scale(${scale})`} fill="currentColor" />
);
const chevron = (y: number) => <path key={y} d={`m4 ${y} 8-5 8 5`} />;
const bar = (x: number) => <rect key={x} x={x} y="4" width="4.5" height="16" rx="1" fill="currentColor" stroke="none" />;

/** Insígnias dos oficiais: estrelas, barras e divisas, legíveis em tamanho mínimo. */
const INSIGNIA: Partial<Record<Rank, ReactNode>> = {
  marshal: (
    <>
      {star(4.8, 1.5, 0.6)}
      <path d="M4 8c-1.5 7 2 12 8 13 6-1 9.5-6 8-13" />
      <path d="M2 12.5 5 14M4 18l3-.5M22 12.5 19 14M20 18l-3-.5" />
    </>
  ),
  general: [star(6, 0, 0.5), star(0, 11, 0.5), star(12, 11, 0.5)],
  colonel: [star(0, 6, 0.5), star(12, 6, 0.5)],
  major: star(1.2, 1.2, 0.9),
  captain: [bar(6), bar(13.5)],
  lieutenant: bar(9.75),
  sergeant: [chevron(10), chevron(15), chevron(20)],
};

const LUCIDE: Partial<Record<Rank, typeof Bomb>> = {
  miner: Pickaxe,
  scout: Binoculars,
  spy: HatGlasses,
  bomb: Bomb,
  flag: Flag,
};

interface Props {
  rank: Rank;
  className?: string;
}

export function RankIcon({ rank, className }: Props) {
  const Icon = LUCIDE[rank];
  if (Icon) return <Icon className={className} strokeWidth={2.4} aria-hidden />;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {INSIGNIA[rank]}
    </svg>
  );
}

/** Brasão impresso no verso das peças. */
export function ArmyCrest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 1.5 21 4.500v7c0 5.5-3.8 9.2-9 11-5.2-1.8-9-5.5-9-11v-7z" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
      <path d={STAR} transform="translate(5.4 5) scale(.55)" fill="currentColor" />
    </svg>
  );
}
