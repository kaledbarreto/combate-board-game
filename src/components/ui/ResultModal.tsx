'use client';

import { RotateCcw } from 'lucide-react';
import type { GameResult, Player } from '@/lib/game';
import { Modal } from './Modal';

interface Props {
  result: GameResult;
  you: Player;
  onRematch: () => void;
  onClose: () => void;
}

export function ResultModal({ result, you, onRematch, onClose }: Props) {
  const won = result.winner === you;
  const title = result.winner === null ? 'Empate' : won ? 'Vitória!' : 'Derrota';
  const reasons = {
    flag: won ? 'Você capturou a Bandeira inimiga.' : 'O oponente capturou sua Bandeira.',
    'no-moves':
      result.winner === null
        ? 'Nenhum dos lados pode mais se mover.'
        : won
          ? 'O oponente ficou sem movimentos.'
          : 'Você ficou sem movimentos.',
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-5">{reasons[result.reason]}</p>
      <div className="flex gap-3">
        <button type="button" className="btn btn-secondary flex-1" onClick={onClose}>Ver tabuleiro</button>
        <button type="button" className="btn btn-primary flex-1" onClick={onRematch}>
          <RotateCcw className="size-5" aria-hidden /> Jogar de novo
        </button>
      </div>
    </Modal>
  );
}
