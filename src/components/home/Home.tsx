'use client';

import { BookOpen, PanelsTopLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PieceToken } from '@/components/board/PieceToken';
import { RulesBook } from '@/components/ui/RulesBook';
import { MODES, armySize } from '@/lib/game';
import type { ModeId, Player, Rank } from '@/lib/game';
import { createLocalRoom, localRoomPath } from '@/lib/multiplayer/local-room';

const LINEUP: { owner: Player; rank: Rank | null }[] = [
  { owner: 'blue', rank: 'spy' },
  { owner: 'blue', rank: 'marshal' },
  { owner: 'blue', rank: 'miner' },
  { owner: 'red', rank: null },
  { owner: 'red', rank: null },
  { owner: 'red', rank: null },
];

export function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<ModeId>('quick');
  const [showRules, setShowRules] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startLocal = () => {
    try {
      router.push(localRoomPath(createLocalRoom(mode), 'blue'));
    } catch {
      setError('O navegador bloqueou o armazenamento local. Saia da navegação privada e tente de novo.');
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-7 px-5 py-8">
      <header>
        <div className="mb-5 grid grid-cols-6" aria-hidden>
          {LINEUP.map((piece, index) => (
            <div key={index} className="aspect-square"><PieceToken {...piece} /></div>
          ))}
        </div>
        <h1 className="font-display text-6xl leading-none font-bold">Combate</h1>
        <p className="mt-2 text-lg text-muted">Esconda sua Bandeira, descubra a do adversário.</p>
      </header>

      <section aria-label="Nova partida" className="space-y-3">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-2 font-semibold">Tamanho da partida</legend>
          {(['quick', 'classic'] as const).map((id) => (
            <label
              key={id}
              className="cursor-pointer rounded-lg border-2 border-line bg-panel p-3 has-checked:border-brass has-checked:bg-raised has-focus-visible:outline-3 has-focus-visible:outline-brass"
            >
              <input
                type="radio"
                name="modo"
                className="sr-only"
                checked={mode === id}
                onChange={() => setMode(id)}
              />
              <span className="block font-display text-2xl font-bold">{MODES[id].name}</span>
              <span className="text-sm text-muted">
                {MODES[id].size}×{MODES[id].size}, {armySize(id)} peças
              </span>
            </label>
          ))}
        </fieldset>
        <button type="button" className="btn btn-primary w-full" onClick={startLocal}>
          <PanelsTopLeft className="size-5" aria-hidden /> Testar sozinho (2 abas)
        </button>
        {error && <p role="alert" className="text-red-team">{error}</p>}
      </section>

      <section aria-labelledby="online" className="space-y-3">
        <h2 id="online" className="font-semibold">Jogar em dois celulares</h2>
        <button type="button" className="btn btn-secondary w-full" disabled>Criar sala</button>
        <div className="flex gap-3">
          <input
            disabled
            aria-label="Código da sala"
            placeholder="Código"
            className="min-h-12 w-full min-w-0 flex-1 rounded-lg border border-line bg-panel px-4 font-display text-xl tracking-wider opacity-50"
          />
          <button type="button" className="btn btn-secondary" disabled>Entrar</button>
        </div>
        <p className="text-sm text-muted">As salas online chegam na próxima etapa.</p>
      </section>

      <button type="button" className="btn btn-secondary" onClick={() => setShowRules(true)}>
        <BookOpen className="size-5" aria-hidden /> Livro de regras
      </button>
      {showRules && <RulesBook onClose={() => setShowRules(false)} />}
    </main>
  );
}
