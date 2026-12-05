FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Sem VITE_* no build: a configuracao vem do container em tempo de execucao (/conta/config.js), para a mesma imagem
# servir o ambiente local, o CI e a producao (a regra do ADR-0001 do budgetplus.web).
RUN npm run build

FROM nginx:1.31-alpine AS final
COPY nginx.conf /etc/nginx/conf.d/default.conf
# ADR-0001: o app vive em /conta/ (o base do vite.config.ts).
COPY --from=build /app/dist /usr/share/nginx/html/conta
COPY docker/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
# ADR-0002: cabecalhos de seguranca; a CSP (snippets/csp.conf) e reescrita a cada subida, com o provedor e o gateway.
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
# O entrypoint da imagem oficial so roda os scripts executaveis; o /conta/config.js e reescrito a cada subida.
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh \
    && touch /usr/share/nginx/html/conta/config.js \
    && chown nginx:nginx /usr/share/nginx/html/conta/config.js \
    && touch /etc/nginx/snippets/csp.conf \
    && chown nginx:nginx /etc/nginx/snippets/csp.conf
EXPOSE 80
