# Cliente 360 do grupo

Uma pessoa por cliente em todas as empresas do grupo, com ID estável, origem de cada dado, linha do tempo única, consentimentos por empresa e unificação que pode ser desfeita. Especificação: `specs/008-cliente-360/spec.md`. Pacote: `packages/mod-c360`. Tela: `/plataforma/clientes-360`.

## Como funciona

1. **Entrada.** Cada sistema manda o cadastro bruto (`c360.fontes.importar`) ou eventos no contrato `identify` / `track` / `alias` (`c360.eventos.registrar`, mesmo formato do analytics dos sites). Nada de receita oftalmológica: o banco tem CHECK e a entrada recusa tipo ou campo de receita.
2. **Normalização.** Nome sem acento, sem sufixo societário (LTDA, S/A, ME, EPP, EIRELI, MEI) e sem partículas; chave fonética brasileira própria; telefone E.164 com 9º dígito (libphonenumber-js); e-mail válido (validator) e descartável marcado (mailchecker); chave simples de endereço; CPF/CNPJ pelo `mod-pessoas`.
3. **Julgamento dos pares.** Blocagem por chave → regras (CPF/CNPJ → e-mail forte → telefone + primeiro nome com a mesma pronúncia) → pontuação probabilística (Jaro-Winkler, pesos estilo Fellegi-Sunter). Correspondências por telefone/nome e pontuações probabilísticas a partir de 0,5 geram candidatos para revisão humana; a pontuação sozinha não autoriza unificação. Documentos válidos diferentes e PF × PJ viram "não é" automático.
4. **Agrupamento.** Union-find sobre os "mesma"; um "não é" entre os grupos impede a união e aparece como conflito. O último julgamento humano de um par vale sobre os automáticos.
5. **IDs estáveis.** O grupo fica com o id da pessoa que tinha mais registros nele (empate: a mais antiga). Quem perde todos os registros fica `unificada` apontando o destino; separações ganham id novo; id nenhum é reaproveitado.
6. **Desfazer.** No histórico do perfil, "Desfazer" grava "não é" humano em todos os pares que ligavam os dois lados (o causador primeiro) e roda a unificação. Linha do tempo, vínculos, consentimentos e relações estão presos ao registro de origem e seguem junto.

## Regras de LGPD

- Consentimento é por empresa, finalidade e canal, com recibo (versão e hash do texto, origem, data, quem coletou), no espírito da ISO/IEC TS 27560 e do W3C DPV. Nunca é herdado entre empresas numa unificação; se dois cadastros da mesma empresa discordam, vale o revogado.
- Oferta de outra empresa do grupo só aparece como próxima ação com `compartilhamento_grupo` vigente. O limite de contatos do grupo continua sendo conferido no CRM.
- Sem `c360.identidade.ver` (só o perfil administrador tem), CPF, telefone e e-mail chegam mascarados da API. A ferramenta de agente `c360_resumo_cliente` não devolve nenhum identificador.

## Banco

Schema `c360` (`packages/mod-c360/migrations/0001_c360.sql`), RLS em todas as tabelas. `julgamento_par`, `evento_unificacao`, `evento` e `consentimento` só aceitam inserção (gatilho). `evento` é particionada por mês com partição padrão; criar as partições mensais é tarefa do job de manutenção. Liga com `GRUPO_REPOSITORIO=postgres` e `DATABASE_URL`; sem isso roda em memória com dados de exemplo fictícios (`C360_EXEMPLO=0` desliga). Empresas da tela: sites da imobiliária do tenant, ótica (`OTICA_EMPRESA_ID`) e construtora (`CONSTRUTORA_EMPRESA_ID`/`CONSTRUTORA_EMPRESA_NOME`, ou id estável por tenant).

## Permissões

| Permissão | Para quê | Perfis |
|---|---|---|
| `c360.ler` | busca, perfil, segmentos | todos |
| `c360.identidade.ver` | CPF, telefone e e-mail sem máscara | administrador |
| `c360.importar` | cadastros, eventos e relações | equipe, administrador |
| `c360.revisar` | fila de revisão, julgar e desfazer | equipe, administrador |
| `c360.consentimento.gravar` | registrar e revogar consentimento | equipe, administrador |
| `c360.unificar` | rodada de unificação, splink e scores | administrador |
| `c360.segmento.gravar` | criar segmentos (JsonLogic) | administrador |

## Ficou para depois

- **libpostal** como serviço no Cloud Run (hoje a chave de endereço é local e simples).
- **Job do splink** em Python: os pares entram por `c360.unificacao.importarSplink` com origem "splink".
- **pg_cron** chamando o recálculo noturno de RFM e próximas ações (`c360.scores.recalcular`); o job não foi criado.
- **family-chart** na aba Família (hoje lista simples) e **react-querybuilder** no editor de segmentos (hoje JsonLogic em texto com validação).
- **pg_ivm / pgmq**, se o Cloud SQL aceitar, para visões incrementais e fila de unificação.
- Unificação incremental: hoje cada rodada relê todos os registros do tenant (adequado ao volume do piloto).
