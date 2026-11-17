# syntax=docker/dockerfile:1
# Imagem única: API (Fastify + tRPC, empacotada num arquivo) servindo também o site compilado.
FROM mirror.gcr.io/library/node:26-slim AS build
WORKDIR /app
# O certificado extra (opcional) só existe em builds atrás de proxy corporativo.
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export npm_config_cafile=/run/secrets/ca; fi; \
    npm install -g pnpm@10.28.0
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json turbo.json ./
COPY apps ./apps
COPY packages ./packages
COPY vendor/modelos.tsv ./vendor/modelos.tsv
RUN --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export npm_config_cafile=/run/secrets/ca NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; \
    pnpm install --frozen-lockfile
# O domínio do ambiente de teste é o do Cloud Run: o site fica fixo na Casa Nova.
ARG VITE_SITE=casanova
ENV VITE_SITE=$VITE_SITE
RUN pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build
# Trava LGPD: a imagem não é gerada se o site compilado tiver CPF real ou link de perfil pessoal.
COPY scripts/varrer-dados-pessoais.mjs ./scripts/varrer-dados-pessoais.mjs
RUN node scripts/varrer-dados-pessoais.mjs apps/site-imobiliaria/dist

FROM mirror.gcr.io/library/node:26-slim
ARG REVISAO=desconhecida
LABEL org.opencontainers.image.revision=$REVISAO
ENV RELEASE_SHA=$REVISAO
# O runtime usa somente os executáveis empacotados; remove o npm e suas dependências vulneráveis.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
# Atualiza também o zlib1g herdado da base (DSA-6613-1).
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates zlib1g \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN mkdir -p licencas storage && chown -R node:node storage && cp /usr/share/doc/openssl/copyright licencas/openssl.txt
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/packages/mod-fiscal/LICENCAS-TERCEIROS.txt ./licencas/fiscal.txt
COPY --from=build /app/packages/mod-documentos/LICENCAS-TERCEIROS.txt ./licencas/documentos.txt
COPY --from=build /app/packages/mod-imobiliaria/dados ./dados
COPY --from=build /app/packages/mod-construtora/dados ./dados
COPY --from=build /app/packages/mod-integracoes/dados ./dados
COPY --from=build /app/packages/mod-core/migrations ./migrations/core
COPY --from=build /app/packages/mod-pessoas/migrations ./migrations/pessoas
COPY --from=build /app/packages/mod-crm/migrations ./migrations/crm
COPY --from=build /app/packages/mod-imobiliaria/migrations ./migrations/imobiliaria
COPY --from=build /app/packages/mod-automacao/migrations ./migrations/automacao
COPY --from=build /app/packages/mod-dados/migrations ./migrations/dados
COPY --from=build /app/packages/mod-financeiro/migrations ./migrations/financeiro
COPY --from=build /app/packages/mod-construtora/migrations ./migrations/construtora
COPY --from=build /app/packages/mod-portal/migrations ./migrations/portal
COPY --from=build /app/packages/mod-fiscal/migrations ./migrations/fiscal
COPY --from=build /app/packages/mod-integracoes/migrations ./migrations/integracoes
COPY --from=build /app/packages/mod-otica/migrations ./migrations/otica
COPY --from=build /app/packages/mod-canais/migrations ./migrations/canais
COPY --from=build /app/packages/mod-documentos/migrations ./migrations/documentos
COPY --from=build /app/packages/mod-credito/migrations ./migrations/credito
COPY --from=build /app/packages/mod-ia/migrations ./migrations/ia
COPY --from=build /app/vendor/modelos.tsv ./vendor/modelos.tsv
COPY --from=build /app/apps/api/migrations/acesso ./migrations/acesso
COPY --from=build /app/packages/mod-leiloes/migrations ./migrations/leiloes
COPY --from=build /app/apps/site-imobiliaria/dist ./site
ENV NODE_ENV=production PORT=8080 SITE_DIR=/app/site IMOB_SITE_PADRAO=casanova IMOB_MIGRATIONS_DIR=/app/migrations/imobiliaria GRUPO_MIGRATIONS_DIR=/app/migrations IA_CATALOGO_MODELOS=/app/vendor/modelos.tsv LEILOES_MIGRATIONS_DIR=/app/migrations/leiloes
EXPOSE 8080
USER node
CMD ["node", "dist/servidor.mjs"]
