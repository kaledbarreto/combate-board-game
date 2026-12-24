'use client';

import { BookOpen, PanelsTopLeft, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { PieceToken } from '@/components/board/PieceToken';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { RulesBook } from '@/components/ui/RulesBook';
import { MODES, armySize } from '@/lib/game';
import type { ModeId, Player, Rank } from '@/lib/game';
import { createLocalRoom, localRoomPath } from '@/lib/multiplayer/local-room';
import { createOnlineRoom, onlineRoomPath } from '@/lib/multiplayer/online-room';
import { normalizeRoomCode } from '@/lib/multiplayer/room-code';

const LINEUP: { owner: Player; rank: Rank | null }[] = [
  { owner: 'blue', rank: 'spy' },
  { owner: 'blue', rank: 'marshal' },
  { owner: 'blue', rank: 'miner' },
  { owner: 'red', rank: null },
  { owner: 'red', rank: null },
  { owner: 'red', rank: null },
];

export function Home({ onlineAvailable }: { onlineAvailable: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<ModeId>('quick');
  const [showRules, setShowRules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');

  const startOnline = async () => {
    setCreating(true);
    setError(null);
    try {
      router.push(onlineRoomPath(await createOnlineRoom(mode)));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível criar a sala.');
      setCreating(false);
    }
  };

  const enterRoom = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === 4) router.push(onlineRoomPath(code));
    else setError('O código da sala tem 4 letras.');
  };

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
        <div className="mb-3 flex justify-end">
          <ThemeToggle />
        </div>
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
              className="cursor-pointer rounded-xl border-2 border-line bg-panel p-3 has-checked:border-accent has-focus-visible:outline-3 has-focus-visible:outline-accent"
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
        <button
          type="button"
          className="btn btn-primary w-full"
          disabled={!onlineAvailable || creating}
          onClick={() => void startOnline()}
        >
          <Users className="size-5" aria-hidden /> {creating ? 'Criando sala…' : 'Criar sala'}
        </button>
        <button type="button" className="btn btn-secondary w-full" onClick={startLocal}>
          <PanelsTopLeft className="size-5" aria-hidden /> Testar sozinho (2 abas)
        </button>
      </section>

      <form className="space-y-2" onSubmit={enterRoom}>
        <label htmlFor="codigo" className="block font-semibold">Entrar em uma sala</label>
        <div className="flex gap-3">
          <input
            id="codigo"
            value={code}
            onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
            disabled={!onlineAvailable}
            placeholder="Código"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="min-h-12 w-full min-w-0 flex-1 rounded-xl border border-line bg-panel px-4 text-xl font-semibold tracking-wider placeholder:font-normal placeholder:text-muted disabled:opacity-50"
          />
          <button type="submit" className="btn btn-secondary" disabled={!onlineAvailable}>Entrar</button>
        </div>
        {!onlineAvailable && (
          <p className="text-sm text-muted">As salas online ainda não foram configuradas neste site.</p>
        )}
        {error && <p role="alert" className="text-red-text">{error}</p>}
      </form>

      <button type="button" className="btn btn-secondary" onClick={() => setShowRules(true)}>
        <BookOpen className="size-5" aria-hidden /> Livro de regras
      </button>
      {showRules && <RulesBook onClose={() => setShowRules(false)} />}
    </main>
  );
}
