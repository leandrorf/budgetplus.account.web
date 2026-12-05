# ADR-0002: Cabeçalhos de segurança do app

- **Status:** Aceito
- **Data:** 2026-12-05
- **Relacionados:** ADR-0003 do budgetplus.web (a mesma decisão para a SPA principal)

## Decisão

O nginx deste app manda os mesmos cabeçalhos da SPA principal em todas as respostas de `/conta/`: a
`Content-Security-Policy` gerada na subida do container (`connect-src` só para a própria origem, o provedor e o
gateway das variáveis `APP_*`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, `Permissions-Policy` e `Cross-Origin-Opener-Policy: same-origin`. O
`docker/security-headers.conf` entra em cada `location` do `nginx.conf`, e uma URL inválida nas variáveis impede a
subida. O HSTS fica no proxy que termina o TLS (o Caddy, no budgetplus.api).

Diferente da SPA principal, não há `worker-src`: os scripts que desinstalam um Service Worker antigo (`/sw.js`) são da
raiz do domínio, que é da SPA principal.

## Consequências

Biblioteca nova que carregue algo de fora (fonte, imagem, script, API) precisa entrar na CSP. O CI confere os
cabeçalhos no container (job `container`).
