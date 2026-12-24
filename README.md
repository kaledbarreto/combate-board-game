# Combate

Jogo web de tabuleiro para dois jogadores, feito para o celular, baseado no clássico Combate (Stratego). Next.js, TypeScript, Tailwind CSS e Framer Motion.

## O que tem

- Motor de regras completo, nos modos Clássico (10×10) e Rápido (6×6)
- Salas online entre dois celulares, por código ou link de convite, com Supabase
- Sons sintetizados no navegador, efeitos de combate e tema claro ou escuro

## Rodar localmente

Requer Node 22.12+.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # testes do motor de regras
npm run build   # checagem de tipos e build de produção
```

Para jogar é preciso configurar o Supabase, como explicado abaixo. Para testar sozinho, abra o convite em uma janela anônima.

## Salas online (Supabase)

1. Crie um projeto no Supabase, abra o **SQL Editor** e execute o conteúdo de `supabase/schema.sql`.
2. Copie `.env.example` para `.env.local` e preencha com os valores do painel. Na Vercel, cadastre as mesmas variáveis em **Settings → Environment Variables** e faça um novo deploy:

| Variável | O que é |
| --- | --- |
| `SUPABASE_URL` | Endereço do projeto |
| `SUPABASE_PUBLISHABLE_KEY` | Chave pública (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | Chave secreta (`sb_secret_…`), usada só no servidor |

Sem essas variáveis o site abre, mas não cria salas.

As rotas em `/api/salas` validam cada jogada e respondem apenas a visão de quem pergunta. O Realtime só avisa que a sala mudou; se ele falhar, o jogo consulta o servidor a cada poucos segundos. Salas paradas há mais de 48 horas são apagadas quando alguém cria outra.

## Estrutura

- `src/lib/game/`: regras puras. `engine.ts` aplica ações e `view.ts` monta o que cada jogador pode ver
- `src/lib/multiplayer/`: contrato de sala (`RoomClient`) e o cliente das salas online
- `src/lib/server/`: salas no servidor e acesso ao Supabase
- `src/components/`: tabuleiro, modais, tela inicial e sala
- `src/app/`: página inicial e `/sala/[codigo]`

A interface recebe apenas a `PlayerView`, que nunca traz a patente de uma peça inimiga que ainda não combateu.

## Deploy

Importe o repositório na Vercel. O `vercel.json` já define o framework como Next.js, e cada push na `main` publica em produção.

O GitHub Actions roda os testes e o build em pull requests e pushes na `main`.

## Créditos

Ícones das peças de [game-icons.net](https://game-icons.net), de Lorc, Delapouite, Skoll e outros autores, sob a licença [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
