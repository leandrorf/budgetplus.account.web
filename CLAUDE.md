# CLAUDE.md — budgetplus.account.web

Front do serviço de contas do BudgetPlus: **Perfil**, **Contas** e **Cartões**, em `/conta/` no mesmo domínio da SPA
principal (ADR-0001). React 19 + TypeScript + MUI, servido por nginx. Fala **só** com a API de contas
(`budgetplus.account.api`, pelo gateway: `/api/accounts`, `/api/credit-cards`, `/api/profile`).

| Repositório | Papel |
|---|---|
| `budgetplus.account.web` (este) | telas de perfil, cadastro de contas e de cartões, em `/conta/` |
| `budgetplus.account.api` | a API que este app usa |
| `budgetplus.web` | SPA principal, na raiz do domínio (resumo, lançamentos, faturas, saldo do dia...) |
| `budgetplus.api` | gateway, composes (proxy que manda `/conta/*` para cá), backlog e ADRs do produto |
| `lrf.auth.api` | provedor de login |

Os repositórios ficam clonados lado a lado na mesma pasta. O backlog do produto está em
`../budgetplus.api/docs/backlog.md` (épico MSV).

## Comandos

```bash
npm ci
npm run typecheck
npm run build            # typecheck + vite build (arquivos em dist/, servidos em /conta/)
npm run dev              # http://localhost:5174/conta/, com o stack do budgetplus.api no ar
node build/check-web-copies.mjs          # confere as cópias do budgetplus.web (o clone ao lado)
node build/check-web-copies.mjs --fix    # traz de lá as que mudaram
```

O CI (`ci.yml`) roda o typecheck, o build, o `npm audit --audit-level=high` e, no job `container`, sobe a imagem e
confere os caminhos em `/conta/`, o `/conta/config.js` e os cabeçalhos de segurança. O job `copias do budgetplus.web`
confere as cópias contra o `main` de lá.

## Como funciona

- **Base `/conta/`** (`vite.config.ts`): os arquivos ficam em `/conta/assets/`, e a imagem os serve de
  `html/conta/`. Endereços do app em `src/routes.ts`; para a SPA principal, links para `/`.
- **Login compartilhado com a SPA principal** (ADR-0001): o mesmo cliente OAuth e a mesma chave no `sessionStorage`
  (`expense.tokens`, em `src/auth/oauth.ts`). Não mude a chave nem o formato sem mudar no `budgetplus.web`. O login
  daqui volta para `/conta/callback`.
- **Configuração em tempo de execução:** `/conta/config.js`, gerado pelo `docker/40-runtime-config.sh` com as
  variáveis `APP_*`; `src/runtimeConfig.ts` lê.
- **CSP e cabeçalhos** (ADR-0002): `docker/security-headers.conf` em cada `location`.
- **Cópias do `budgetplus.web`** (ADR-0001, decisão 4; DT-7): os componentes e as máscaras de `src/ui/`, o tema, o
  modo de cor, a versão, o cliente da API e o login são cópia dos de lá. A lista fica em `build/web-copies.txt`, e
  cada arquivo tem de continuar igual, byte a byte, ao do `main` do `budgetplus.web`. Uma mudança neles nasce lá; depois
  do merge, um PR aqui traz a cópia com `node build/check-web-copies.mjs --fix`. O job `copias do budgetplus.web`
  reprova quando alguma cópia difere ou falta. O pacote comum fica para o terceiro front (ADR-0040 do
  `budgetplus.api`).
- **Testes de ponta a ponta:** as jornadas do Cypress ficam no `budgetplus.web` e passam pelos dois apps. Mantenha os
  `data-cy` das telas (ex.: `account-name`, `card-label`, `profile-cpf`).

## Regras do repositório

- **Tudo por PR para o `main`.** O Claude não faz merge: abre o PR e espera o dono. Merge é squash, com título
  `<tipo>: <descrição> (#N)`.
- **Antes de apagar uma branch depois de um merge**, confira que o PR está `MERGED` (`gh pr view N --json state`),
  mesmo que o dono diga que já mergeou.
- **Commits** em Conventional Commits, em português e sem acento no título, com o código do item do backlog quando
  houver (ex.: `(MSV-4)`).
- **Docs, ADRs e interface em português.**
- **Só a API de contas.** Dado de outro serviço (saldo do dia, faturas, lançamentos) é da SPA principal.
- **Release:** a tag `vX.Y.Z` publica `ghcr.io/leandrorf/budgetplus.account.web:X.Y.Z` (sem `latest`) e precisa bater
  com o `version` do `package.json`. Depois, um PR no `budgetplus.api` troca a tag nos dois composes.
