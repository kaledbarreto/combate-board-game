import { RANKS } from './config';
import type { CombatOutcome, Rank } from './types';

export function resolveCombat(attacker: Rank, defender: Rank): CombatOutcome {
  if (defender === 'flag') return 'attacker';
  if (defender === 'bomb') return attacker === 'miner' ? 'attacker' : 'defender';
  if (attacker === 'spy' && defender === 'marshal') return 'attacker';

  const difference = (RANKS[attacker].power ?? 0) - (RANKS[defender].power ?? 0);
  if (difference === 0) return 'both';
  return difference > 0 ? 'attacker' : 'defender';
}
