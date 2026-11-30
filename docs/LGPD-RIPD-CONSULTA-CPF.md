# Consulta CPF: registro das operações e relatório de impacto (RIPD)

> **Rascunho para revisão do DPO.** Escrito em 30/11/2026 a partir do que o código faz (branch
> `feat/b12-cpf-mcp-dpo`). Não substitui parecer jurídico. As bases legais abaixo são as que o próprio sistema mostra
> à equipe (`packages/mod-credito/src/ficha-credito-360.ts`); cabe ao DPO confirmá-las. Onde o código não decide (prazo
> de guarda, contratos com fornecedores), o texto diz "a definir" em vez de supor.

## 1. Identificação

| Item | Conteúdo |
| --- | --- |
| Tratamento | Consulta de CPF para análise de crédito e diligência (Consulta CPF e dossiê da mesa de crédito) |
| Controladora | A empresa do grupo que abre o dossiê (tenant da plataforma). Nome e CNPJ: **a preencher pelo DPO** |
| Operadores (fornecedores chamados pelo código) | SERPRO, Direct Data, Pluggy, Portal da Transparência (CGU). Ver seção 6 |
| Sistema | Módulo `packages/mod-credito`, tela `/plataforma/consulta-cpf` e `/plataforma/analise-credito`, API `apps/api` |
| Onde ficam os dados | Postgres, schema `credito`, tabela `credito.registro` com RLS por tenant (`FORCE`); dossiês, consultas, trilha e cache por pessoa |
| Encarregado (DPO) | **a preencher** |

## 2. Registro das operações de tratamento (art. 37)

### 2.1 Finalidades

1. **Análise de crédito** de quem compra, aluga, financia ou é fiador (financiamento imobiliário, venda na planta,
   locação com fiador e crediário da ótica): renda, endividamento, pendências e capacidade de pagamento.
2. **Prevenção a fraude na identificação**: CPF na Receita, conferência de nome e nascimento, óbito.
3. **Prevenção à lavagem de dinheiro (PLD/FT)** e cumprimento de sanções: PEP, CEIS/CNEP/CEAF, ONU, OFAC, TCU, Lista
   Suja do MTE.
4. **Risco da compra de imóvel** (fraude à execução): processos, certidões trabalhista e estadual, dívida ativa da União.

Fora da finalidade, de propósito (a ficha mostra o bloco como "fora da política"): redes sociais, família, veículos,
"imprensa" e perfil de comportamento. O código antigo que montava esse tipo de dossiê foi contido em 25/11/2026
(rotas `/api/consulta360/*` e `/api/cpf-360/*` respondem 410; teste `apps/api/src/consulta-cpf-contencao.test.ts`).

### 2.2 Titulares

Participantes do dossiê: titular, cônjuge, coobrigado e fiador. Só se consulta quem está no dossiê
(`ServicoCredito.consultar` recusa pessoa de fora).

### 2.3 Fontes, bases legais e o que é guardado

Toda consulta exige registro vigente da finalidade `analise_credito` da pessoa em `core.consentimentos` (Open Finance
exige `open_finance`, e esta só aceita base "consentimento"). Sem ele, a consulta é gravada como
`bloqueada_sem_consentimento` e o fornecedor **não é chamado**.

| Fonte (tipo) | Fornecedor / origem | Dado enviado | Base legal mostrada no sistema | O que fica no dossiê (resumo) | Cache | Liga com |
| --- | --- | --- | --- | --- | --- | --- |
| CPF na Receita (`cadastro_receita`) | SERPRO Consulta CPF | CPF e nascimento | Proteção do crédito e prevenção a fraude (art. 7º, X; art. 11, II, g) | situação cadastral, nome na Receita, se nome e nascimento conferem, ano de óbito | 30 dias | `SERPRO_CPF_MODO`, `SERPRO_CPF_CHAVE`, `SERPRO_CPF_SEGREDO`, `SERPRO_CPF_URL`; limite `SERPRO_CPF_LIMITE_MES` (padrão 500) |
| PEP e sanções (`pep_sancoes`) | Portal da Transparência (CGU) | CPF | Obrigação legal de PLD/FT (Lei 9.613/1998; Res. COFECI 1.336/2014) | se há registro, função e órgão do PEP, datas, tipos de sanção vigente | 7 dias | `PORTAL_TRANSPARENCIA_CHAVE` |
| Sanções da ONU (`sancoes_onu`) | Lista pública da ONU | **nada** (lista baixada e cruzada no servidor) | Lei 13.810/2019 | nº de correspondências, se forte, referências da ONU | lista 12 h em memória | ligada; `SANCOES_ONU_URL=desligado` desliga |
| Sanções da OFAC (`sancoes_ofac`) | Lista SDN pública (EUA) | **nada** (cruzamento local) | Diligência reforçada de PLD/FT | idem, referências OFAC | lista 12 h | ligada; `SANCOES_OFAC_URL=desligado` |
| TCU inabilitados e inidôneos | Listas públicas do TCU | **nada** (cruzamento local) | Lei 8.443/1992, arts. 46 e 60 | correspondências e referências | — | ligada; `TCU_LISTAS=desligado` |
| Lista Suja (`lista_suja_mte`) | PDF público do MTE | **nada** (cruzamento local) | Portaria Interministerial MTE/MDHC/MIR 18/2024 | correspondências e referências | — | ligada; `LISTA_SUJA_URL` |
| Protestos (`protestos`) | Direct Data (CENPROT) | CPF | Registro público (Lei 9.492/1997) para proteção do crédito | quantidade, valor, UFs | 3 dias | `PROTESTOS_DIRECTD_TOKEN` |
| Processos judiciais | Direct Data | CPF | Proteção do crédito e risco da compra (art. 7º, X) | totais, polo passivo, ativos, execuções e despejos como réu, valor, segmentos. Sem número de processo nem nome de terceiro | 7 dias | `DIRECTD_TOKEN` (ou o dos protestos) |
| Óbito | Direct Data | CPF | Prevenção a fraude (art. 11, II, g) e proteção do crédito | consta / ano | 30 dias | idem |
| CNDT (`certidao_trabalhista`) | Direct Data | CPF | Certidão pública (Lei 12.440/2011) | emitida, débito, quantidade, validade | 15 dias | idem |
| CND estadual | Direct Data | CPF e UF | Certidão pública da Fazenda estadual | emitida, débito, UF, validade | 15 dias | idem + `CND_ESTADUAL_UF` (padrão MT) |
| Birô (`biro`) | Quod ou Boa Vista, pela Direct Data | CPF | Proteção do crédito (Lei 12.414/2011; art. 7º, X) | score, faixa, pendências e valor; e, quando o produto traz: probabilidade de inadimplência, restrições, cheques, ações cíveis, faixa de renda presumida, nota do cadastro positivo, nº de credores | 15 dias | `BIRO_DIRECTD=quod` ou `boavista`, com `DIRECTD_TOKEN` |
| Dívida ativa da União | SERPRO Consulta Dívida Ativa (PGFN) | CPF | Inscrições públicas; fraude à execução (CTN, art. 185) | inscrições, em cobrança, valor | 7 dias | `SERPRO_DIVIDA_ATIVA_CHAVE`, `_SEGREDO`, `_URL` |
| Identidade (`identidade_datavalid`) | SERPRO Datavalid | CPF, nome, nascimento | Prevenção a fraude na identificação (art. 11, II, g) | nome e nascimento conferem; similaridade de face quando houver | sem cache | `DATAVALID_CHAVE`, `DATAVALID_SEGREDO`, `DATAVALID_URL` |
| Open Finance | Pluggy (receptora autorizada) | autorização feita pela pessoa no app do banco | Consentimento (Res. Conjunta 1/2020) + `open_finance` | só agregados: renda média, parcelas, saldos de dívida, investimentos, principais categorias. Nenhuma descrição, contraparte ou conta | — | `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET` |
| Extrato OFX | Motor próprio (arquivo da pessoa) | — | Consentimento `analise_credito` | só o resumo; o arquivo é lido e descartado | — | sempre |
| SCR (Registrato) | Relatório que a pessoa emite no gov.br | — | Proteção do crédito; SCR só por instituição financeira | totais registrados pelo analista | — | sempre (manual) |
| Vínculo empregatício | RH conveniado (carga própria) | — | Consentimento `analise_credito` | renda, admissão, cargo; CNH mascarada | — | carga do RH |
| Histórico de aluguel | Carteira própria da imobiliária | — | Dados do contrato de locação + `analise_credito` | contratos, competências em dia e em atraso, média de dias de atraso, aluguel médio, período | — | sempre |
| Imóveis no registro (ONR) | Pesquisa feita pela equipe no RI Digital | — | Registro público (Lei 6.015/1973) | resultado registrado com comprovante | — | sempre (manual) |

Observações conferidas no código:

- O **Datavalid** hoje envia só CPF, nome e nascimento (`FonteIdentidadeDatavalid`). A comparação de face (biometria,
  dado sensível do art. 11) está prevista na interface, mas o código atual não envia selfie.
- **Quem lê o resultado:** perfis `analista_credito`, `administrador` e `gerente` (permissões `credito.ler`,
  `credito.analisar`, `credito.decidir`). Os demais perfis não recebem permissão de crédito.
- **Decisão automatizada (art. 20):** não há. O parecer da IA é preliminar, não recebe nome, CPF ou id, não muda
  etapa nem decisão; a decisão exige usuário identificado, motivo e, na alçada dupla, segunda pessoa.

### 2.4 Ciclo de vida

1. A equipe abre a Consulta CPF de uma pessoa do Cliente 360. A tela mostra se há `analise_credito` vigente.
2. Abre (ou reaproveita) um dossiê. Consulta paga só por clique de uma pessoa (`consultarTodas` ou `consultar`), uma
   fonte por vez.
3. Cada consulta grava: tipo, pessoa, autor, data, situação (`realizada`, `erro`, `bloqueada_sem_consentimento`,
   `bloqueada_fonte_desconectada`), nome da fonte e o resumo. A trilha do dossiê ganha `consulta_<tipo>`.
4. O resultado normalizado do fornecedor fica em cache por pessoa no schema `credito` (registros `<tipo>_cache`) pelo
   prazo da tabela; depois disso a próxima consulta chama o fornecedor de novo e sobrescreve.
5. Os dossiês **não têm prazo de eliminação automática** (ver pendências).

## 3. Minimização

- O dossiê guarda o **resumo** (campos de texto, número e sim/não), nunca o JSON bruto do fornecedor.
- Listas de sanções (ONU, OFAC, TCU, MTE) são baixadas inteiras e cruzadas no servidor: o CPF não sai.
- O CPF é conferido pelos dígitos antes de qualquer chamada paga; CPF inválido não gera custo nem envio.
- Mensagens de erro do fornecedor não vão para a tela; a URL com o documento (Direct Data usa query string) não vai
  para log nem para mensagem de erro.
- A ferramenta de agente `credito_diligencia_dossie` e o servidor MCP interno devolvem só situação por fonte, por
  participante ("titular 1"), sem nome, CPF ou resumo de birô, e **não consultam nada**.
- Eventos de domínio do crédito levam só ids.

## 4. Medidas de segurança

| Medida | Onde |
| --- | --- |
| Login com token assinado (30 dias), validação do usuário ativo e da versão do usuário a cada pedido; segundo fator opcional | `apps/api/src/acesso.ts`, `sessaoVigente` em `servidor.ts` |
| Permissão por procedimento (`credito.ler`, `credito.analisar`, `credito.decidir`, `credito.configurar`) | `packages/mod-credito/src/index.ts` |
| Isolamento por tenant: RLS `isolamento_tenant` com `FORCE` em `credito.registro`; todo acesso via transação com `app.tenant_id` | `packages/mod-credito/migrations/0001_credito.sql`, `packages/db` |
| Trilha por dossiê (autor, data, ação, situação) e auditoria de agente em `core.auditoria` (inclusive chamadas MCP, sem argumentos) | `servico.ts`, `mod-core`, `apps/api/src/mcp-interno.ts` |
| Segredos dos fornecedores só por variável de ambiente vinda do Secret Manager; teste impede valor padrão no código | `sem-segredo-no-codigo.test.ts` |
| Log com `authorization`, cookie e senha redigidos | `servidor.ts` (`redact`) |
| Limite mensal de consultas pagas ao SERPRO; cache evita repetir consulta paga | `serpro.ts` |
| Link de Open Finance: HMAC, 72 h, uso único, sem CPF/nome/id, no fragmento da URL | `open-finance-convite.ts` |
| Verificação de dado pessoal real no repositório (CI e hook) | `scripts/verificar-dados-pessoais.mjs` |

## 5. Direitos do titular (art. 18)

- **Confirmação e acesso:** a ficha de crédito 360 da pessoa junta, por assunto, a última consulta de cada fonte, com
  fonte, data e base legal. Pode servir de base para a resposta. Não há exportação automática do dossiê para o titular.
- **Correção:** os dados vêm das fontes; a correção é na origem (Receita, cartório, birô). O cadastro do Cliente 360
  pode ser corrigido pela equipe.
- **Revogação:** revogar `analise_credito` em `core.consentimentos` bloqueia as **próximas** consultas; não apaga as já
  feitas.
- **Eliminação e portabilidade:** o fluxo de `/plataforma/privacidade` (art. 18) cobre pedidos da imobiliária; **não
  cobre** dossiês nem caches do crédito (pendência).
- **Revisão de decisão:** não há decisão automatizada; a decisão humana guarda decisores, motivo e indicadores.

## 6. Compartilhamento com operadores

O código chama, por HTTPS, só estes fornecedores (endereços em `apps/api/src`):

| Operador | Para quê | Endpoint no código |
| --- | --- | --- |
| SERPRO | CPF na Receita, Dívida ativa (PGFN), Datavalid | `gateway.apiserpro.serpro.gov.br`; URLs de contrato por variável |
| Direct Data | Protestos, processos, óbito, CNDT, CND estadual, birô (Quod/Boa Vista) | `apiv3.directd.com.br` |
| Pluggy | Open Finance | `api.pluggy.ai` |
| Portal da Transparência (CGU) | PEP e sanções | `api.portaldatransparencia.gov.br` |
| ONU, OFAC, TCU, MTE | Download de listas públicas (sem envio de dado pessoal) | URLs públicas, configuráveis |

Contratos, cláusulas de proteção de dados e local de tratamento de cada operador: **não constam do código; a conferir
pelo DPO**. A infraestrutura da plataforma é o GCP (Cloud Run e Postgres); a região e o contrato também ficam para
conferência.

## 7. Riscos e mitigação

| Risco | Probab. | Impacto | Mitigação existente | Risco residual / ação |
| --- | --- | --- | --- | --- |
| Consulta sem base legal ou sem consentimento | Baixa | Alto | Bloqueio por `analise_credito` antes de chamar a fonte; fonte não chamada | `analise_credito` aceita qualquer base cadastrada (consentimento, proteção do crédito, legítimo interesse…); DPO deve definir quais bases valem |
| Consulta de pessoa fora do negócio (curiosidade) | Média | Alto | Só participante de dossiê; permissão `credito.analisar`; trilha com autor | Não há alerta de volume por usuário nem revisão periódica da trilha |
| Dossiê inventado ou "nada consta" falso | Baixa (após 25/11) | Alto | Rotas antigas em 410; "não consultada" nunca vira "nada consta" (testes) | Remover as rotas 410 após 30 dias |
| Vazamento entre empresas | Baixa | Alto | RLS `FORCE` por tenant; MCP com tenant da sessão e recusa de outra empresa | — |
| Excesso de dados guardados | Média | Médio | Resumo mínimo no dossiê | Cache guarda o resultado normalizado (ex.: lista de processos sem número, número da certidão); caches de SERPRO e PEP usam o **CPF como chave** do registro |
| Guarda por tempo indefinido | Alta | Médio | — | Sem prazo de eliminação de dossiê e cache (pendência) |
| Agente de IA consultando fonte paga ou expondo resultado | Baixa | Alto | Ferramentas não consultam fonte paga; MCP exclui `fontePaga`, exige login, permissão, moderação e auditoria | — |
| Envio de CPF ao fornecedor em URL | Média | Médio | URL não vai a log; HTTPS | Logs do fornecedor ficam fora do controle; tratar em contrato |
| Biometria (face) no Datavalid | — | Alto | Código atual não envia selfie | Se for ligada, exige RIPD específico (art. 11) |
| Homônimo em lista de sanções | Média | Médio | Correspondência "forte" só com documento ou nascimento; referência guardada para conferência humana | Procedimento de revisão de PLD a formalizar |

## 8. Pendências para o DPO e o responsável

1. Preencher controladora, encarregado e contratos com operadores (SERPRO, Direct Data, Pluggy, CGU).
2. Definir **prazo de guarda** de dossiês, consultas e caches do crédito (e de PLD, se aplicável) e implementar a
   eliminação automática.
3. Incluir o crédito no fluxo de direitos do titular (acesso, portabilidade e eliminação de dossiês e caches).
4. Definir quais bases legais valem para `analise_credito` (hoje o sistema aceita qualquer base cadastrada).
5. Trocar a chave dos caches de SERPRO e PEP de CPF para id da pessoa (ou hash), como as demais fontes.
6. Alerta de volume de consultas por usuário e revisão periódica da trilha.
7. Texto do aviso de privacidade/termo que o titular assina para `analise_credito` (o sistema só guarda o registro).
8. Se o Datavalid com face for ligado, RIPD específico para biometria.
9. Conferência em produção de cada fonte ligada (item F1 do plano) e da região de hospedagem.
