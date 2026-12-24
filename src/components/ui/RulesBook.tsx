'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { PieceToken } from '@/components/board/PieceToken';
import { MODES, RANKS, RANK_ORDER } from '@/lib/game';
import type { Rank } from '@/lib/game';
import { Modal } from './Modal';

const Tokens = ({ attacker, defender }: { attacker: Rank; defender: Rank }) => (
  <div className="flex shrink-0">
    <div className="size-12"><PieceToken owner="blue" rank={attacker} /></div>
    <div className="size-12"><PieceToken owner="red" rank={defender} /></div>
  </div>
);

const Special = ({ attacker, defender, title, children }: {
  attacker: Rank; defender: Rank; title: string; children: ReactNode;
}) => (
  <li className="flex items-center gap-3">
    <Tokens attacker={attacker} defender={defender} />
    <div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-muted">{children}</p>
    </div>
  </li>
);

const TABS: { id: string; label: string; content: ReactNode }[] = [
  {
    id: 'objetivo',
    label: 'Objetivo',
    content: (
      <div className="space-y-3">
        <p>Capture a Bandeira do adversário, ou deixe-o sem nenhuma peça que possa se mover.</p>
        <p>Antes da partida, cada um organiza o próprio exército sem ver o do outro. Toque em uma peça e depois em outra para trocá-las de lugar.</p>
        <p>O jogo começa quando os dois confirmam. Quem joga primeiro é sorteado.</p>
        <p>As peças inimigas ficam de costas. Depois de um combate, a peça que sobrevive continua revelada até o fim. Um ponto amarelo marca as suas que o adversário já conhece.</p>
      </div>
    ),
  },
  {
    id: 'patentes',
    label: 'Patentes',
    content: (
      <>
        <p className="mb-3 text-muted">O número é a força, e as estrelas e divisas mostram o posto. As peças em tom escuro não se movem. A quantidade vale para o modo Clássico e, depois da barra, para o Rápido.</p>
        <ul className="space-y-2">
          {RANK_ORDER.map((rank) => (
            <li key={rank} className="flex items-center gap-3">
              <div className="size-14 shrink-0"><PieceToken owner="blue" rank={rank} /></div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{RANKS[rank].name}</h3>
                <p className="text-sm text-muted">{RANKS[rank].description}</p>
              </div>
              <span className="font-display text-lg font-semibold tabular-nums">
                {MODES.classic.army[rank]} / {MODES.quick.army[rank]}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Ícones de{' '}
          <a href="https://game-icons.net" target="_blank" rel="noopener" className="underline">game-icons.net</a>
          , licença CC BY 3.0.
        </p>
      </>
    ),
  },
  {
    id: 'movimento',
    label: 'Movimento',
    content: (
      <ul className="list-disc space-y-3 pl-5">
        <li>Cada turno tem um único movimento, de uma casa, na horizontal ou na vertical.</li>
        <li>O Batedor anda quantas casas livres quiser em linha reta e pode atacar no fim do trajeto.</li>
        <li>Bandeira e Bombas nunca se movem.</li>
        <li>Ninguém atravessa lagos nem outras peças.</li>
        <li>Uma peça não pode ir e voltar entre as mesmas duas casas mais de três vezes seguidas, a não ser que não exista outra jogada.</li>
      </ul>
    ),
  },
  {
    id: 'combates',
    label: 'Combates',
    content: (
      <>
        <p className="mb-4">Para atacar, entre na casa de uma peça inimiga. As duas são reveladas e a mais forte vence. Em caso de empate, ambas saem.</p>
        <ul className="space-y-4">
          <Special attacker="spy" defender="marshal" title="Espião ataca o Marechal">O Espião vence. Se for o Marechal quem ataca, o Espião perde.</Special>
          <Special attacker="general" defender="bomb" title="Ataque a uma Bomba">O atacante é eliminado e a Bomba continua no lugar.</Special>
          <Special attacker="miner" defender="bomb" title="Sapador desarma a Bomba">A Bomba sai do jogo e o Sapador ocupa a casa.</Special>
          <Special attacker="scout" defender="flag" title="Captura da Bandeira">Qualquer peça que se move pode capturá-la e vencer.</Special>
        </ul>
      </>
    ),
  },
];

export function RulesBook({ onClose }: { onClose: () => void }) {
  const [active, setActive] = useState(TABS[0].id);
  return (
    <Modal title="Livro de regras" onClose={onClose}>
      <div role="tablist" aria-label="Seções das regras" className="sticky top-0 z-10 -mx-5 mb-4 flex bg-panel px-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`aba-${tab.id}`}
            aria-selected={tab.id === active}
            aria-controls="regras-conteudo"
            className={`min-h-11 flex-1 border-b-2 px-1 text-sm font-semibold ${
              tab.id === active ? 'border-accent text-ink' : 'border-line text-muted'
            }`}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id="regras-conteudo" role="tabpanel" aria-labelledby={`aba-${active}`} className="min-h-[50dvh] sm:min-h-96">
        {TABS.find((tab) => tab.id === active)?.content}
      </div>
    </Modal>
  );
}
