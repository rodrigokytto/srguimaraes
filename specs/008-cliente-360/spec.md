# Cliente 360 do grupo

## Objetivo
Uma pessoa por cliente em todas as empresas do grupo (imobiliária, óticas, construtora, sites), com ID estável, origem de cada dado, linha do tempo única, consentimentos por empresa/finalidade/canal e unificação reversível. Levantamento aprovado pelo Rodrigo em 21/10/2026 (pacote C1–C14); esta entrega cobre o núcleo de dados, a unificação e a tela do perfil.

## Aceite
- Schema próprio `c360` com RLS por tenant em todas as tabelas; acesso só por `comTenant`.
- Cadastro bruto de cada empresa (`registro_fonte`) com chaves normalizadas: documento (CPF/CNPJ), e-mail (válido, não descartável), telefone E.164 com 9º dígito, nome sem acento/sufixo societário, chave fonética brasileira e chave de endereço.
- Unificação: regras (documento → e-mail forte → telefone + fonética do primeiro nome) → pontuação probabilística (Jaro-Winkler, Fellegi-Sunter) com faixa cinza para revisão humana; julgamentos do splink podem ser importados.
- `nao_e` (não é a mesma pessoa) impede a união e vira conflito; o último julgamento humano de um par vale sobre os automáticos.
- ID da pessoa estável: o grupo herda o id existente com mais registros (empate: mais antigo); separação ganha id novo; id nunca é reaproveitado.
- Desfazer: marca o julgamento que causou a união como `nao_e` humano com motivo e recalcula; linha do tempo, vínculos e consentimentos seguem o registro de origem.
- Consentimento nunca é herdado entre empresas; conflito na mesma empresa/finalidade/canal → vale o mais restritivo.
- Sem a permissão `c360.identidade.ver`, CPF, telefone e e-mail chegam mascarados.
- Receita oftalmológica fora: CHECK no banco e validação na entrada recusam tipo/campo de receita.
- Scores (RFM) e próximas ações sempre com 3 motivos legíveis. Segmentos em JsonLogic.

## Plano
Pacote `packages/mod-c360` com normalização, unificação pura, repositório (memória e Postgres), router tRPC `c360` e uma ferramenta de agente somente leitura sem identificadores. API liga o repositório Postgres quando há `GRUPO_REPOSITORIO=postgres`. Tela `/plataforma/clientes-360` (busca, fila de revisão) e `/plataforma/clientes-360/:id` (perfil). Dependências novas, todas MIT: libphonenumber-js, validator, mailchecker, json-logic-js.

## Tarefas
- [X] Testes antes: normalização, fonética, telefone, unificação, desfazer, consentimento, router e persistência com RLS.
- [X] Migration e repositórios.
- [X] Router, ferramenta e ligação na API.
- [X] Tela do perfil, fila de revisão e histórico com desfazer.
- [X] Verificações.

## Fora desta entrega
libpostal (serviço no Cloud Run), job do splink, family-chart, react-querybuilder, job do pg_cron, pg_ivm/pgmq.
