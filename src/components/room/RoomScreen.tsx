'use client';

import { AnimatePresence, MotionConfig } from 'framer-motion';
import { BookOpen, Check, Copy, House, Layers, Settings, Share2, Shuffle, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Board } from '@/components/board/Board';
import { CombatHistory } from '@/components/ui/CombatHistory';
import { DuelOverlay, isExplosion } from '@/components/ui/DuelOverlay';
import { PiecesDrawer } from '@/components/ui/PiecesDrawer';
import { ResultModal } from '@/components/ui/ResultModal';
import { RulesBook } from '@/components/ui/RulesBook';
import { SettingsModal } from '@/components/ui/SettingsModal';
import { opponentOf, samePos } from '@/lib/game';
import type { GameAction, PlayerView, Pos, ViewPiece } from '@/lib/game';
import type { RoomClient, RoomSnapshot } from '@/lib/multiplayer/types';
import { useSettings } from '@/lib/settings';
import { playSound } from '@/lib/sound';
import { RoomNotice } from './RoomNotice';
import { REVEAL_S } from './duel-timing';
import { useGameSounds } from './useGameSounds';
import { usePresentedView } from './usePresentedView';

type Panel = 'rules' | 'pieces' | 'settings' | null;

function statusOf(view: PlayerView): string {
  if (view.phase === 'setup') return view.ready[view.you] ? 'Aguardando' : 'Monte seu exército';
  if (view.phase === 'finished') return 'Fim de jogo';
  return view.turn === view.you ? 'Sua vez' : 'Vez do oponente';
}

interface Props {
  code: string;
  client: RoomClient;
  /** Endereço que coloca o oponente na sala. */
  invitePath: string;
}

export function RoomScreen({ code, client, invitePath }: Props) {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [resultClosed, setResultClosed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => client.subscribe(setSnapshot), [client]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const { view, duel, busy } = usePresentedView(snapshot?.status === 'ready' ? snapshot.view : null);

  useGameSounds(view, duel);
  const { effects } = useSettings();

  const send = useCallback(
    async (action: GameAction) => {
      setSelectedId(null);
      const result = await client.send(action);
      if (!result.ok) setToast(result.error);
    },
    [client],
  );

  if (snapshot?.status === 'missing') {
    return (
      <RoomNotice title={`A sala ${code} não existe`}>
        Confira o código com quem convidou você. Salas paradas são apagadas depois de dois dias.
      </RoomNotice>
    );
  }
  if (snapshot?.status === 'full') {
    return (
      <RoomNotice title={`A sala ${code} já está cheia`}>
        Se você já estava nessa partida, abra a sala no mesmo navegador em que entrou.
      </RoomNotice>
    );
  }
  if (snapshot?.status === 'unavailable') {
    return <RoomNotice title="Não foi possível abrir a sala">{snapshot.error}</RoomNotice>;
  }
  if (!view || !snapshot) return <main className="h-dvh" aria-busy />;

  // Revanche: o resultado da próxima partida deve abrir de novo.
  if (!view.result && resultClosed) setResultClosed(false);

  const isSetup = view.phase === 'setup';
  const isReady = view.ready[view.you];
  const canAct = isSetup ? !isReady : view.phase === 'playing' && view.turn === view.you && !busy;
  const selected = canAct ? view.pieces.find((piece) => piece.id === selectedId) : undefined;
  const targets = selected && !isSetup ? (view.legalMoves[selected.id] ?? []) : [];
  const opponent = opponentOf(view.you);

  const onCellTap = (pos: Pos, piece: ViewPiece | undefined) => {
    if (!canAct) return;
    if (selected && targets.some((target) => samePos(target, pos))) {
      void send({ type: 'move', pieceId: selected.id, to: pos });
    } else if (isSetup && selected && piece && piece.id !== selected.id) {
      playSound('move');
      void send({ type: 'swap', a: selected.id, b: piece.id });
    } else if (piece?.owner !== view.you || piece.id === selectedId) {
      setSelectedId(null);
    } else if (isSetup || view.legalMoves[piece.id]) {
      playSound('select');
      setSelectedId(piece.id);
    } else {
      setSelectedId(null);
      setToast('Essa peça não pode se mover agora.');
    }
  };

  const invite = async () => {
    const url = new URL(invitePath, location.href).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Combate', text: `Jogue Combate comigo. Sala ${code}`, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast('Link de convite copiado.');
    } catch {
      setToast(`Não foi possível copiar o link. Passe o código ${code}.`);
    }
  };

  const myTurn = view.phase === 'playing' && view.turn === view.you;

  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 mx-auto flex h-dvh max-w-3xl flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex h-14 shrink-0 items-center px-2 sm:gap-1">
          <Link href="/" className="btn-icon" aria-label="Voltar ao início"><House aria-hidden /></Link>
          <div className="flex min-w-0 flex-1 justify-center">
            <p
              role="status"
              data-testid="status"
              className={`truncate rounded-full py-1.5 font-semibold sm:text-lg ${
                !myTurn ? '' : view.you === 'blue' ? 'bg-blue-team px-5 text-white' : 'bg-red-team px-5 text-white'
              }`}
            >
              {statusOf(view)}
            </p>
          </div>
          <button
            type="button"
            className="flex min-h-11 items-center gap-1 rounded-lg px-1.5 font-semibold tracking-wide sm:text-lg hover:bg-raised"
            aria-label={`Sala ${code}: enviar convite`}
            onClick={() => void invite()}
          >
            {code} <Copy className="hidden size-4 text-muted sm:block" aria-hidden />
          </button>
          <button type="button" className="btn-icon" aria-label="Ajustes" onClick={() => setPanel('settings')}>
            <Settings aria-hidden />
          </button>
          <button type="button" className="btn-icon" aria-label="Livro de regras" onClick={() => setPanel('rules')}>
            <BookOpen aria-hidden />
          </button>
        </header>

        <div
          className={`board-area mx-2 flex min-h-0 flex-1 items-center justify-center ${effects && duel && isExplosion(duel) ? 'shake' : ''}`}
          style={{ animationDelay: `${REVEAL_S}s` }}
        >
          <Board
            view={view}
            selectedId={selected?.id ?? null}
            targets={targets}
            disabled={busy}
            onCellTap={onCellTap}
          />
        </div>

        <footer className="shrink-0 p-3">
          {isSetup ? (
            <div className="space-y-3">
              {!snapshot.opponentJoined ? (
                <button type="button" className="btn btn-secondary w-full" onClick={() => void invite()}>
                  <Share2 className="size-5" aria-hidden /> Convidar oponente
                </button>
              ) : (
                <p className="text-center text-muted">
                  {view.ready[opponent]
                    ? 'O oponente está pronto.'
                    : isReady
                      ? 'O oponente ainda está se preparando.'
                      : 'Toque em duas peças para trocá-las de lugar.'}
                </p>
              )}
              <div className="flex gap-2">
                {isReady ? (
                  <button type="button" className="btn btn-secondary flex-1" onClick={() => void send({ type: 'unready' })}>
                    <Undo2 className="size-5" aria-hidden /> Mudar formação
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-secondary flex-auto px-2 whitespace-nowrap" onClick={() => void send({ type: 'randomize' })}>
                      <Shuffle className="size-5" aria-hidden /> Formação aleatória
                    </button>
                    <button type="button" className="btn btn-primary flex-auto px-2 whitespace-nowrap" onClick={() => void send({ type: 'ready' })}>
                      <Check className="size-5" aria-hidden /> Estou pronto
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex min-h-12 items-center justify-between gap-2">
              <CombatHistory combats={view.combats} you={view.you} />
              {view.phase === 'finished' && resultClosed ? (
                <button type="button" className="btn btn-primary" onClick={() => setResultClosed(false)}>Resultado</button>
              ) : (
                <button type="button" className="btn btn-secondary shrink-0 px-3" onClick={() => setPanel('pieces')}>
                  <Layers className="size-5" aria-hidden /> Peças
                </button>
              )}
            </div>
          )}
        </footer>

        <AnimatePresence>
          {duel && <DuelOverlay key={duel.seq} combat={duel} you={view.you} />}
        </AnimatePresence>
        {!snapshot.connected && (
          <p role="alert" className="fixed inset-x-4 top-16 z-30 mx-auto w-fit rounded-xl bg-ink px-4 py-2 text-center text-ground shadow-lg">
            Sem conexão. Tentando de novo…
          </p>
        )}
        {toast && (
          <p role="alert" className="fixed inset-x-4 bottom-24 z-30 mx-auto w-fit rounded-lg bg-ink px-4 py-3 text-center font-medium text-ground shadow-lg">
            {toast}
          </p>
        )}
        {panel === 'settings' && <SettingsModal onClose={() => setPanel(null)} />}
        {panel === 'rules' && <RulesBook onClose={() => setPanel(null)} />}
        {panel === 'pieces' && <PiecesDrawer view={view} onClose={() => setPanel(null)} />}
        {view.result && !resultClosed && !busy && (
          <ResultModal
            result={view.result}
            you={view.you}
            onRematch={() => void send({ type: 'rematch' })}
            onClose={() => setResultClosed(true)}
          />
        )}
      </main>
    </MotionConfig>
  );
}
