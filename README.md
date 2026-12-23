# combate-board-game

Base de um jogo web com Vite + TypeScript. A lógica do jogo ainda não foi implementada.

## Rodar localmente

Requer Node 20.19+ ou 22.12+.

```bash
npm install
npm run dev     # servidor de desenvolvimento
npm run build   # checagem de tipos + build em dist/
```

## CI e deploy

O workflow `.github/workflows/deploy.yml` roda a checagem de tipos e o build em pull requests e pushes na `main`.

O deploy é feito pela integração Git da Vercel: com o repositório importado lá, cada push na `main` publica em produção. Não é preciso configurar secrets no GitHub.
