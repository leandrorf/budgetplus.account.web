# budgetplus.account.web

Front do serviço de contas do BudgetPlus: **Perfil** (nome completo, CPF e moeda padrão), **Contas** (cadastro,
banco pelo catálogo do Banco Central e saldo informado) e **Cartões** (cadastro, limite e ciclo da fatura). Vive em `/conta/` no mesmo domínio da SPA
principal ([budgetplus.web](https://github.com/leandrorf/budgetplus.web)), com o mesmo login, e fala só com a API de
contas ([budgetplus.account.api](https://github.com/leandrorf/budgetplus.account.api)). Decisão:
[ADR-0001](docs/adr/0001-microfront-em-conta.md).

| Endereço | Tela |
|---|---|
| `/conta/perfil` | Perfil |
| `/conta/contas` | Contas |
| `/conta/cartoes` | Cartões |
| `/conta/callback` | volta do login |

## Imagem

`ghcr.io/leandrorf/budgetplus.account.web:<versão>`, publicada pela tag `vX.Y.Z` (sem `latest`). O container (nginx,
porta 80) serve o app em `/conta/`; o proxy da frente manda `/conta/*` para ele sem tirar o prefixo. A configuração
vem das variáveis do container, lidas a cada subida:

| Variável | Para quê | Exemplo |
|---|---|---|
| `APP_IDENTITY_AUTHORITY` | provedor de login | `https://auth.<domínio>` |
| `APP_CLIENT_ID` | cliente OAuth (o mesmo da SPA principal) | `expense-tracking-spa` |
| `APP_REDIRECT_URI` | volta do login | `https://app.<domínio>/conta/callback` |
| `APP_POST_LOGOUT_REDIRECT_URI` | volta do logout | `https://app.<domínio>/` |
| `APP_SCOPE` | escopos | `openid profile expenses.read expenses.write offline_access` |
| `APP_API_BASE_URL` | gateway | `https://app.<domínio>` |
| `APP_TIME_ZONE` | fuso do "hoje" | `America/Sao_Paulo` |

## Desenvolvimento

```bash
npm ci
npm run dev     # http://localhost:5174/conta/, com o stack do budgetplus.api no ar
npm run build
```
