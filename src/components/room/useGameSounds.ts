'use client';

import { useEffect, useRef } from 'react';
import type { Combat, PlayerView } from '@/lib/game';
import { playSound, unlockSound } from '@/lib/sound';
import type { SoundName } from '@/lib/sound';
import { IMPACT_S, REVEAL_S } from './duel-timing';

function outcomeSound({ attacker, defender, outcome }: Combat, view: PlayerView): SoundName | null {
  if (defender.rank === 'flag') return null; // o som de fim de partida vem em seguida
  if (defender.rank === 'bomb') return outcome === 'attacker' ? 'defuse' : 'explosion';
  if (outcome === 'both') return 'tie';
  const winner = outcome === 'attacker' ? attacker : defender;
  return winner.owner === view.you ? 'win' : 'lose';
}

/** Toca os sons conforme o que aparece na tela, nunca ao abrir ou recarregar a sala. */
export function useGameSounds(view: PlayerView | null, duel: Combat | null) {
  const previous = useRef<PlayerView | null>(null);

  useEffect(() => {
    const unlock = () => unlockSound();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    if (!before || !view || before === view) return;

    if (before.phase === 'setup' && view.phase === 'playing') playSound('start');
    if (!before.result && view.result) {
      playSound(view.result.winner === null ? 'tie' : view.result.winner === view.you ? 'victory' : 'defeat');
      return;
    }
    const moved = view.lastMove && JSON.stringify(view.lastMove) !== JSON.stringify(before.lastMove);
    const fought = view.combats.at(-1)?.seq !== before.combats.at(-1)?.seq;
    if (moved && !fought) playSound('move');
  }, [view]);

  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  });
  useEffect(() => {
    if (!duel || !viewRef.current) return;
    const result = outcomeSound(duel, viewRef.current);
    const timers = [
      setTimeout(() => playSound('clash'), IMPACT_S * 1000),
      setTimeout(() => result && playSound(result), REVEAL_S * 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [duel]);
}
