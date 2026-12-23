'use client';

import { useEffect, useState } from 'react';
import type { Combat, PlayerView } from '@/lib/game';

const APPROACH_MS = 320;
const DUEL_MS = 2000;

const lastSeq = (view: PlayerView | null): number => view?.combats.at(-1)?.seq ?? 0;

/**
 * Atrasa a exibição do estado novo quando houve combate: primeiro o atacante
 * avança, depois o duelo aparece e só então o tabuleiro mostra o resultado.
 */
export function usePresentedView(latest: PlayerView | null) {
  const [shown, setShown] = useState<PlayerView | null>(latest);
  const [staged, setStaged] = useState<{ combat: Combat; duel: boolean } | null>(null);

  const isNewCombat = shown !== null && latest !== null && lastSeq(latest) > lastSeq(shown);

  // Um combate por vez: enquanto há um em cena, o estado novo espera.
  if (!staged && latest !== shown) {
    const combat = isNewCombat
      ? latest.combats.find((candidate) => candidate.seq > lastSeq(shown))
      : undefined;
    if (combat && shown) {
      setStaged({ combat, duel: false });
      setShown({
        ...shown,
        legalMoves: {},
        pieces: shown.pieces.map((piece) =>
          piece.id === combat.attacker.id ? { ...piece, pos: combat.at } : piece,
        ),
      });
    } else {
      setShown(latest);
    }
  }

  useEffect(() => {
    if (!staged) return;
    const timer = setTimeout(
      () => {
        if (!staged.duel) {
          setStaged({ ...staged, duel: true });
          return;
        }
        setShown((current) => current && withCombatApplied(current, staged.combat));
        setStaged(null);
      },
      staged.duel ? DUEL_MS : APPROACH_MS,
    );
    return () => clearTimeout(timer);
  }, [staged]);

  return { view: shown, duel: staged?.duel ? staged.combat : null, busy: staged !== null };
}

/** Marca o combate como já exibido; o estado real substitui este em seguida. */
function withCombatApplied(view: PlayerView, combat: Combat): PlayerView {
  const lost = [
    ...(combat.outcome !== 'attacker' ? [combat.attacker.id] : []),
    ...(combat.outcome !== 'defender' ? [combat.defender.id] : []),
  ];
  return {
    ...view,
    combats: [...view.combats, combat].slice(-3),
    pieces: view.pieces.filter((piece) => !lost.includes(piece.id)),
  };
}
