# Plano

Base isolada cecc8f2 e patch da etapa 008, verificados por hash. Repositório original mantido para trabalho do Claude.

Concluir hardening do portal, runner de migrations com lock e hash, configuração validada de produção, endpoint de readiness e entrypoint de migração. Usar Postgres 16 local temporário, já instalado, com conexão exclusivamente por socket privado, e testes de app com papel restrito. Empacotar aplicação e scripts de operação; workflow manual de imagem e plano de candidato Cloud Run sem tráfego, com promoção e reversão separadas. Configuração e segredos apenas por referência e entradas explícitas.
