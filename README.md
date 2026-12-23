# Combate

Jogo web de tabuleiro para dois jogadores, feito para o celular, baseado no clássico Combate (Stratego). Next.js, TypeScript, Tailwind CSS e Framer Motion.

## Situação atual

- Motor de regras completo, nos modos Clássico (10×10) e Rápido (6×6)
- Modo **Testar sozinho (2 abas)**, sem servidor
- Salas online entre dois celulares: próxima etapa, com Supabase

## Rodar localmente

Requer Node 20.19+ ou 22.12+.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # testes do motor de regras
npm run build   # checagem de tipos e build de produção
```

Para testar sozinho, crie a partida na tela inicial e toque em **Abrir aba do oponente**. As duas abas precisam estar no mesmo navegador.

## Estrutura

- `src/lib/game/`: regras puras. `engine.ts` aplica ações e `view.ts` monta o que cada jogador pode ver
- `src/lib/multiplayer/`: contrato de sala (`RoomClient`) e a implementação de duas abas
- `src/components/`: tabuleiro, modais, tela inicial e sala
- `src/app/`: página inicial e `/sala/[codigo]`

A interface recebe apenas a `PlayerView`, que nunca traz a patente de uma peça inimiga que ainda não combateu. No modo de duas abas o estado completo fica no `localStorage`, então ele serve só para teste.

## Deploy

Importe o repositório na Vercel. O `vercel.json` já define o framework como Next.js, e cada push na `main` publica em produção. Nenhuma variável de ambiente é necessária nesta etapa.

O GitHub Actions roda os testes e o build em pull requests e pushes na `main`.
