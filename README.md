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

O workflow `.github/workflows/deploy.yml` roda o build em pull requests e pushes na `main`. Em pushes na `main`, se o build passar, publica em produção na Vercel.

Configure os secrets em **Settings → Secrets and variables → Actions** no GitHub:

| Secret | Onde obter |
| --- | --- |
| `VERCEL_TOKEN` | Vercel → Account Settings → Tokens |
| `VERCEL_ORG_ID` | campo `orgId` de `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | campo `projectId` de `.vercel/project.json` |

O arquivo `.vercel/project.json` é gerado ao rodar `npx vercel link` na raiz do projeto (não é versionado).

Se o repositório também estiver conectado pela integração Git da Vercel, desative os deploys automáticos dela para não publicar duas vezes.
