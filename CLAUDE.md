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
```

O CI (`ci.yml`) roda o typecheck, o build, o `npm audit --audit-level=high` e, no job `container`, sobe a imagem e
confere os caminhos em `/conta/`, o `/conta/config.js` e os cabeçalhos de segurança.

## Como funciona

- **Base `/conta/`** (`vite.config.ts`): os arquivos ficam em `/conta/assets/`, e a imagem os serve de
  `html/conta/`. Endereços do app em `src/routes.ts`; para a SPA principal, links para `/`.
- **Login compartilhado com a SPA principal** (ADR-0001): o mesmo cliente OAuth e a mesma chave no `sessionStorage`
  (`expense.tokens`, em `src/auth/oauth.ts`). Não mude a chave nem o formato sem mudar no `budgetplus.web`. O login
  daqui volta para `/conta/callback`.
- **Configuração em tempo de execução:** `/conta/config.js`, gerado pelo `docker/40-runtime-config.sh` com as
  variáveis `APP_*`; `src/runtimeConfig.ts` lê.
- **CSP e cabeçalhos** (ADR-0002): `docker/security-headers.conf` em cada `location`.
- **Visual:** tema e componentes de `src/ui/` são uma cópia dos do `budgetplus.web` (ADR-0001, decisão 4). Ao
  mudar um, considere o outro.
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
