# Mesa de crédito — primeira versão

Módulo `packages/mod-credito` (nome `credito`), tela `/plataforma/analise-credito` ("Análise de crédito"; a rota `/plataforma/credito` é a mesa de crédito do portal, ver `MESA-CREDITO.md`) e ligação na API. Atende a linha "Mesa de crédito" de `docs/PLANO-PRODUTO-UX.md`: estado reflete a resposta do banco; sem credenciais fica desconectado; decisão sensível permanece humana. Base de pesquisa: `docs/pesquisa/credito_bancos_documentos.md`.

## O que existe

- **Dossiê** por pessoa e operação: financiamento imobiliário, venda na planta (construtora), locação com fiador e crediário da ótica. Número `CR-AAAA-NNNNNN` por tenant, participantes (titular, cônjuge, coobrigado, fiador) com renda informada e tipo de renda, valores (bem, entrada, prazo, taxa efetiva anual, SAC/Price, aluguel + encargos, outras parcelas). Etapas: `documentos → análise → decisão (2º voto) → banco → encerrado`.
- **Checklist ligado à central de documentos.** Documentos exigidos por operação e papel (`src/checklist.ts`), calculados ao vivo pelo serviço `documentos.situacao`: `pendente` (nada ou só rejeitado/descartado), `recebido` (ainda não aprovado) e `aprovado` (revisado por pessoa **e** antivírus limpo). Só segue para análise com todos os obrigatórios aprovados. Sem a central de documentos habilitada, tudo fica pendente.
- **Consentimentos antes de consultar.** SCR e birô exigem `analise_credito`; Open Finance exige `open_finance` (que só aceita consentimento explícito), sempre da pessoa consultada, via `core.consentimentos`. Sem consentimento (ou com o serviço fora do ar) a consulta é registrada como **bloqueada** e a fonte nem é chamada. Com consentimento e sem fonte ligada: `bloqueada: fonte desconectada`. Fontes são adaptadores (`FonteConsulta`); nenhuma está ligada.
- **Indicadores** (funções puras, centavos, `src/calculos.ts`): taxa mensal equivalente à efetiva anual, parcela Price, SAC (primeira, última, juros totais), renda composta (sem o fiador), comprometimento de renda ((parcela + outras parcelas) ÷ renda), LTV (financiado ÷ bem) e renda ÷ aluguel na locação. Conferidos em teste: R$ 300 mil, 360 meses, 10% a.a. → Price R$ 2.537,67; SAC R$ 3.225,58 → R$ 839,98, juros R$ 431.799,70.
- **Regras de alçada declarativas** (`src/regras.ts`): dados `{indicador, operador, valor, efeito, operações}` avaliados por função pura. Efeitos: alerta, **dupla aprovação** e **impede aprovação**. Padrão: comprometimento > 30% (dupla), > 50% (impede), LTV > 80% (dupla), financiado > R$ 500 mil (dupla), renda < 3× aluguel (dupla), crediário > R$ 3 mil (dupla) e > 12 parcelas (alerta); indicador sem dado (ex.: sem renda) exige dupla. `credito.configurar` troca a lista do tenant (validada) ou volta ao padrão.
- **Parecer preliminar por IA.** Rota `parecer_credito` do `CerebroIA` (que já exige aprovação). O prompt leva só operação, indicadores, regras disparadas e contagens do checklist — **sem nome, CPF ou ids**. O parecer fica marcado como preliminar e **não muda etapa nem decisão**; não existe caminho do parecer para a decisão. Sem IA configurada, o botão aparece desativado.
- **Decisão humana com motivo.** `credito.decidir`, usuário identificado (chamada sem `usuarioId`, como a de um agente, é recusada), motivo de ao menos 10 caracteres. Aprovar exige checklist completo e nenhum impedimento; na alçada dupla, o segundo voto precisa ser de **outra pessoa**. Recusar ou devolver (volta para documentos) valem com um voto. Mudar valores ou participantes zera votos e parecer. A decisão guarda decisores, alçada, indicadores e regras do momento.
- **Bancos.** Adaptador por banco/correspondente (`AdaptadorBanco`): Caixa (CCA/SIOPI), BB, Sicredi, Sicoob, Inter, Itaú, Bradesco e Santander, todos **desconectados** nesta versão — "sem credencial" ou, com `CREDITO_<BANCO>_CREDENCIAL_REF`, "integração não implementada". A credencial é só **referência** a segredo; a tela mostra apenas se há referência. Envio só depois da aprovação interna e para operações que vão ao banco (financiamento e venda na planta). O **estado do pedido vem só da resposta do adaptador** (`enviado`, `em análise no banco`, `aprovado pelo banco`, `recusado pelo banco`, `pendência`), cada resposta com origem `adaptador:<banco>`; não há rota para digitar estado. Falha de comunicação fica registrada e não muda o estado. Todos os pedidos finalizados → dossiê encerrado.
- **Eventos.** `credito.dossie.criado` (dossieId), `credito.dossie.decidido` (dossieId, resultado) e `credito.pedido_banco.atualizado` (dossieId, pedidoId, banco, estado). Sem valores nem dados pessoais.
- **Ferramentas de agente** (só leitura, `credito.ler`, exigem número do dossiê **e** o `pessoaId` do titular da conversa): `credito_status_dossie` devolve só etapa em linguagem neutra, número de pendências e o aviso "Não há aprovação garantida"; `credito_documentos_pendentes` devolve as descrições dos documentos que faltam ou estão em conferência. Nenhuma revela indicadores, regras, consultas, parecer ou decisão interna.

## Permissões e perfis

| Permissão | Uso |
| --- | --- |
| `credito.ler` | fila, dossiê, simulação, regras (leitura), ferramentas |
| `credito.analisar` | abrir/alterar dossiê, enviar para análise, consultas, parecer, atualizar pedido no banco, cancelar |
| `credito.decidir` | decisão humana e envio ao banco |
| `credito.configurar` | regras de alçada |

Perfil novo **Analista de crédito**: `documentos.ler/enviar/revisar` e `credito.ler/analisar/decidir`. **Administrador**: tudo de documentos e crédito. Operação, financeiro e consulta não recebem permissões de crédito.

## Persistência e configuração

- Migration `packages/mod-credito/migrations/0001_credito.sql`: schema `credito` com `registro` e RLS `isolamento_tenant` (`FORCE`). Tipos: `dossie`, `contador` (numeração por ano) e `config` (regras). A imagem copia para `/app/migrations/credito`.
- Sem banco, roda em memória com três **dossiês de exemplo** (financiamento, locação com fiador e crediário; pessoas fictícias, só ids). `CREDITO_EXEMPLO=0` desliga.
- O módulo `credito` depende de `core` e `documentos` em `MODULOS_HABILITADOS`.

## Verificação

`packages/mod-credito/src/*.test.ts` (Vitest; a central de documentos real em memória para o checklist; PGlite para RLS): cálculos Price/SAC/indicadores com números conferidos, regras (simples, dupla, impedimento, sem dado), checklist pendente → recebido → aprovado, consulta bloqueada sem consentimento (fonte não chamada), finalidade errada, serviço de consentimento fora do ar, parecer da IA sem dado pessoal e sem efeito na decisão, decisão sem usuário recusada, alçada dupla com pessoas diferentes, impedimento acima de 50%, bancos desconectados por padrão e referência de segredo fora da tela, estado do pedido só pela resposta do adaptador (falha não muda estado), eventos só com ids, ferramentas sem dados internos e negadas sem permissão, isolamento de tenant, regras configuráveis e persistência/numeração no PGlite.

## Limites desta versão (não feitos)

- **Nenhum banco, birô, SCR ou Open Finance real.** Não há API pública de financiamento imobiliário (Caixa/SIOPI é operação humana de correspondente); integrar exige contrato, ambiente e credencial. SCR só via instituição autorizada; Open Finance só via receptora regulada, com regra do BC em revisão até dez/2026.
- Não há **registro manual da resposta do banco** (ex.: correspondente lendo o SIOPI): pelo critério do plano, o estado só muda por adaptador. Se a operação precisar, criar um adaptador "registro de correspondente" com comprovante anexado e autoria.
- Taxas são informadas no dossiê (não há tabela de bancos), sem CET, seguros (MIP/DFI), tarifas, FGTS, subsídio MCMV nem correção (TR/IPCA) no saldo.
- Renda informada não é conferida automaticamente com os campos extraídos dos holerites (a central não expõe valores a outros módulos nesta versão).
- Sem score próprio/scorecard (optbinning/toad): nenhuma probabilidade é calculada.
- Alçada é por número de pessoas (simples/dupla), não por cargo; ainda não há papéis de gerente/diretoria na identidade.
- Pessoas aparecem só pelo id (a mesa não lê o cadastro de pessoas).
- Teste com Postgres real (Docker) não executado nesta estação; RLS verificado com PGlite.
