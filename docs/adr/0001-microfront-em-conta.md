# ADR-0001: Front do serviço de contas em /conta/, no mesmo domínio e com o mesmo login da SPA principal

- **Status:** Aceito
- **Data:** 2026-12-05
- **Decisores:** dono do produto/repositório
- **Relacionados:** ADR-0034 do budgetplus.api (serviço de contas em repositório próprio); ADR-0001 e ADR-0003 do
  budgetplus.web (configuração em tempo de execução, cabeçalhos de segurança)

## Contexto

O BudgetPlus está virando um conjunto de serviços independentes. O serviço de contas já saiu para o
[budgetplus.account.api](https://github.com/leandrorf/budgetplus.account.api), com o perfil da pessoa. Faltava o front
dele: telas que falam só com essa API, com repositório, versão e imagem próprios, convivendo com a SPA principal
([budgetplus.web](https://github.com/leandrorf/budgetplus.web)), que segue com o resto do produto.

As telas Contas e Cartões da SPA principal misturavam o cadastro (API de contas) com números de outros serviços: o
saldo do dia (reporting), o limite disponível (reporting) e as faturas (reporting e transactions).

## Decisão

1. **Um app próprio em `/conta/`, no mesmo domínio da SPA principal.** O proxy da frente (Caddy na produção; no
   desenvolvimento, o proxy do compose na porta 5173) manda `/conta/*` para este container e o resto para a SPA
   principal. Trocar de um app para o outro recarrega a página. Cada aba tem o seu endereço: `/conta/perfil`,
   `/conta/contas` e `/conta/cartoes`.
2. **Mesmo login.** O mesmo cliente OAuth (`expense-tracking-spa`) e os mesmos tokens no `sessionStorage`: na mesma
   origem e na mesma aba, quem entrou na SPA principal já entra aqui sem redirecionamento. Quem abre `/conta/` direto
   (outra aba) entra pelo provedor, que volta para `/conta/callback` (cadastrado no cliente). A renovação do token
   segue a mesma regra da SPA principal: o provedor gira o refresh token, e só um app roda por aba.
3. **Só a API de contas.** Este app chama só `/api/accounts`, `/api/credit-cards` e `/api/profile` (pelo gateway).
   Contas e Cartões aqui são o cadastro: dados da conta e saldo informado; dados do cartão, limite e ciclo da fatura.
   O saldo do dia, o limite disponível e as faturas ficam na SPA principal. O Perfil é novo.
4. **Visual copiado no começo.** O tema e os poucos componentes usados são uma cópia dos da SPA principal, com as
   mesmas versões de React e MUI (o Dependabot usa os mesmos grupos nos dois). Um pacote comum vira um passo próprio
   quando surgir o terceiro front.
5. **A mesma forma de entrega da SPA principal:** configuração em tempo de execução (`/conta/config.js`, gerado pelas
   variáveis `APP_*`), nginx com cabeçalhos de segurança (ADR-0002) e imagem
   `ghcr.io/leandrorf/budgetplus.account.web:X.Y.Z` publicada pela tag, com a versão fixada nos composes do
   budgetplus.api.

## Consequências

- **Positivas:** o front de contas tem versão e deploy próprios; uma mudança nele não refaz a SPA principal; o padrão
  serve para os próximos módulos.
- **Navegação:** sair de um app para o outro é uma navegação de página inteira, não uma troca de aba.
- **Testes de ponta a ponta:** as jornadas do Cypress continuam no budgetplus.web e passam pelos dois apps, que estão
  na mesma origem no compose.
- **Desenvolvimento:** `npm run dev` roda em `http://localhost:5174/conta/`, outra origem: o login é o dele (o
  endereço de retorno de desenvolvimento está cadastrado no cliente) e o gateway precisa aceitar essa origem no CORS.
