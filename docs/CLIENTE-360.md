# Cliente 360 do grupo

Data: 21/10/2026. Módulo: `packages/mod-pessoas` (schema Postgres `pessoas`). Tela: `/plataforma/cliente-360`.

Um cadastro por pessoa para a imobiliária, as quatro óticas e a construtora: identidades com origem, vínculos com
cada empresa, linha do tempo de todas as empresas, consentimentos por empresa, scores com motivos, segmentos e
próximas ações que respeitam consentimento e o limite de contato do grupo. A receita oftalmológica **não entra**.

## 1. Modelo

| Tabela (`pessoas.*`) | O que guarda | Regra |
|---|---|---|
| `pessoa` | Pessoa consolidada: id estável, nome, tipo, documento, nascimento, `campos` (cada campo com a origem), `qualidade` (0–100), `status` | Id **nunca reaproveitado**: pessoa unida a outra fica `fundida` com `fundida_em` (redirecionamento); gatilho impede reativar |
| `registro_fonte` | Cadastro bruto de um sistema de uma empresa (`empresa_id`, `sistema`, `id_externo`) com chaves normalizadas (nome, fonética, bloco, endereço) | Único por empresa+sistema+id externo; é a ele que eventos, vínculos e consentimentos se prendem |
| `identidade` | CPF/CNPJ, e-mail, telefone (E.164) com força (`forte`, `media`, `fraca`), verificação e marca de descartável | Refeita a cada recebimento do cadastro |
| `vinculo_empresa` | Papel: cliente da ótica, locatário, proprietário, fiador, comprador, cliente da construtora, cliente, fornecedor, oportunidade, cliente fidelidade (que se excluem: o mais recente encerra o outro) | Por cadastro |
| `julgamento_par` | Par de cadastros: `mesma`, `nao_e`, `incerto`; origem `regra`, `modelo` ou `humano`; autor, motivo, pontuação e contribuições | Só acrescenta (gatilho). O humano mais recente vale; sem humano, o automático mais recente |
| `evento_unificacao` | `unir`, `separar`, `reatribuir`, `anonimizar`, `desfazer` com cadastros movidos, restantes e contagens | Só acrescenta; base do "desfazer" |
| `evento` | Linha do tempo (padrão message-db): tipo de lista fechada, data, valor, canal, referência, resumo, chave de idempotência | Imutável; só o `resumo` pode ser apagado na anonimização; `CHECK` barra texto de saúde |
| `consentimento` | Por cadastro e empresa: finalidade, `concedido`/`negado`/`revogado`, base legal, canal, autor | Só acrescenta; nunca herdado entre empresas |
| `segmento` | Nome, descrição e regra JsonLogic | Desativar = `ativo=false` |
| `score` | RFM, propensões e churn com 3 motivos, por pessoa/tipo/escopo | Regravado pelo recálculo em lote |
| `acesso_perfil` | Quem abriu, exportou ou anonimizou o perfil, e se viu dados completos | Só acrescenta |

As tabelas originais `pessoa`, `contato` e `vinculo` (que não tinham migration) ganharam a `0001_pessoas.sql`; a
`0002_cliente360.sql` acrescenta o resto. Todas têm `tenant_id` e a política `isolamento_tenant` (FORCE RLS).
O índice único de documento virou índice comum: documento divergente entre cadastros é pendência, não erro.

### Contrato com os sistemas das empresas (padrão analytics-next)

- **identify** → `pessoas.clientes.identificar` / `ServicoCliente360.identificar`: cadastro (nome, documento, nascimento,
  e-mails, telefones, endereço, papéis, consentimentos, contatos verificados). Campos fora da lista são recusados.
- **track** → `pessoas.clientes.rastrear`: evento preso ao cadastro (`empresaId + sistema + idExterno`); `chave` evita duplicar.
- **alias** → `pessoas.clientes.aliar`: o sistema afirma que dois cadastros são a mesma pessoa (julgamento `regra`).
- Evento `otica.venda.registrada` é consumido: a venda entra na linha do tempo do cadastro da ótica (só id e valor).

## 2. Normalização e comparação (TypeScript puro, testado)

| Função | Arquivo | Origem das regras |
|---|---|---|
| `removerAcentos`, `normalizarNomePessoa`, `tokensNome`, `normalizarNomeEmpresa` (remove LTDA, S/A, ME, EPP, EIRELI, MEI, SLU…) | `texto.ts` | opensanctions/rigour (MIT), anyascii (ISC) — reimplementado |
| `metaphoneBR` (Thiago/Tiago, Luiz/Luis, Souza/Sousa, Walter/Valter…) | `fonetica.ts` | ipeadata-lab/metaphonebr (MIT) — portado, com acréscimos `TH→T` e H mudo |
| `normalizarTelefone` (E.164, 9º dígito, celular/fixo) | `contatos.ts` | libphonenumber-js (MIT, dependência) |
| `analisarEmail` (formato, descartável, sugestão de domínio sem trocar) | `contatos.ts` | validator.js e mailchecker (MIT) — lista pequena embutida (40 domínios) |
| `chaveEndereco` (R./Rua, Av., Qd./Q., Lt., nº, CEP) | `endereco.ts` | próprio; libpostal fica para depois |
| `levenshtein`, `jaro`, `jaroWinkler`, `similaridadeTokens` | `comparacao.ts` | jellyfish e RapidFuzz (MIT) — reimplementado |

## 3. Unificação

1. **Bloqueio (candidatos)**: mesma identidade (documento, e-mail não descartável, telefone), mesmo bloco fonético
   (primeiro e último nome; empresa: nome normalizado) ou mesma chave de endereço. Até 200 candidatos.
2. **Regras** (as mesmas do `unificacao.ts`, que continua exportado): mesmo CPF/CNPJ válido → mesma; CPF/CNPJ
   válidos diferentes → **não é**; PF × PJ com documento → não é; mesmo e-mail → mesma; mesmo telefone + mesmo
   primeiro nome fonético (PJ: mesmo nome de empresa) e sem diferença de Filho/Júnior → mesma.
3. **Modelo** (Fellegi-Sunter, no espírito do splink): `peso = log2(m/u)`, `W = log2(λ/(1−λ)) + Σ pesos`, `p = 2^W/(1+2^W)`, λ = 1/2000.

| Campo | Nível | m | u | peso |
|---|---|---|---|---|
| nome | igual depois de normalizar | 0,85 | 0,0005 | +10,73 |
| nome | soa igual (MetaphoneBR) | 0,08 | 0,001 | +6,32 |
| nome | Jaro-Winkler ≥ 0,92 | 0,04 | 0,003 | +3,74 |
| nome | Jaro-Winkler ≥ 0,85 | 0,02 | 0,02 | 0 |
| nome | diferente | 0,01 | 0,976 | −6,61 |
| geração | só um tem Filho/Júnior/Neto | 0,05 | 0,4 | −3,00 |
| nascimento | igual / diferente | 0,85 / 0,05 | 0,002 / 0,998 | +8,73 / −4,32 |
| telefone | igual / diferente | 0,6 / 0,4 | 0,002 / 0,998 | +8,23 / −1,32 |
| e-mail | mesmo usuário, outro domínio / diferente | 0,05 / 0,4 | 0,0005 / 0,99 | +6,64 / −1,31 |
| endereço | igual / mesmo CEP / diferente | 0,5 / 0,2 / 0,3 | 0,001 / 0,01 / 0,989 | +8,97 / +4,32 / −1,72 |

   Limiares: `p ≥ 0,99` une (origem `modelo`); `0,60 ≤ p < 0,99` é **faixa cinza** → `incerto` → fila de revisão;
   abaixo, nada é registrado. Exemplo conferido em teste: "Thiago Souza Lima" × "Tiago Sousa Lima" no mesmo
   endereço: 6,32 + 8,97 − 10,97 = 4,32 → p = 0,952 → revisão; com a mesma data de nascimento → p ≈ 0,9999 → une.
4. **Agrupamento** (padrão nomenklatura): uniões na ordem humano → regra → modelo (pontuação); um grupo nunca
   recebe outro se houver par `nao_e` entre eles.
5. **Id estável**: cada grupo fica com a pessoa que já tinha mais cadastros dele (empate: a mais antiga); grupo sem
   pessoa disponível ganha id novo; pessoa que perde todos os cadastros vira `fundida` → redireciona.
6. **Sobrevivência por campo** (padrão goldenmatch): documento só se todos concordarem; nome do cadastro com
   documento, o mais completo; nascimento mais frequente; endereço/cidade do cadastro mais recente. Cada campo
   guarda `registroId`, `empresaId`, `sistema` e a regra.
7. **Separar / desfazer**: separar grava `nao_e` humano entre os cadastros que saem e os que ficam (e `mesma`
   entre os que saem); eles vão para uma pessoa **nova** levando eventos, vínculos e consentimentos (que estão
   presos ao cadastro). Desfazer uma união = separar de novo; desfazer uma separação = `mesma` humano entre os
   lados, e a pessoa nova vira fundida na original. Tudo fica em `evento_unificacao` com contagens.

**Qualidade do cadastro** (0–100): documento válido 30, nome com 2+ palavras 15, celular válido 15, e-mail não
descartável 15, nascimento 10, endereço com CEP 10, sem duplicidade pendente 5. As faltas aparecem como pendências.

## 4. Segmentos, scores e próximas ações

**Segmentos**: regra JsonLogic avaliada por `jsonlogic.ts` (sem `eval`; operadores `var missing == != === !== < <= > >=
and or ! !! in if + - * / max min some all none`; até 12 níveis e 400 nós; bloqueia `__proto__`/`constructor`).
Campos disponíveis em `CAMPOS_SEGMENTO` (`scores.ts`), que a tela usa para montar o editor.
O editor visual é próprio: o `react-querybuilder` traria Redux Toolkit e immer só para isto (decisão registrada em
`vendor/repos.tsv`). "Testar" avalia até 5.000 pessoas ativas na hora.

**Scores** (pontos por regra, não probabilidade; sempre 3 motivos):

- **RFM** (grupo e por empresa; compras = `compra` e `locacao_inicio`; valor em 12 meses = compra + pagamento +
  locação − devolução): R por dias desde a última compra (≤30→5, ≤90→4, ≤180→3, ≤365→2, senão 1); F por compras
  em 12 meses (≥8→5, ≥4→4, ≥2→3, 1→2, 0→1); M em R$ (≥50 mil→5, ≥10 mil→4, ≥2 mil→3, ≥500→2, senão 1).
  Valor = (R+F+M)/15 × 100. Faixas: campeão (R≥4 e F≥4), fiel (F≥4), em risco (R≤2 e F≥3), novo (R≥4 e F≤2),
  hibernando (R≤2 e F≤2), regular. Conferido em teste: R5 F3 M3 → 73.
- **Recompra na ótica** (só vendas e contatos; nunca receita): última compra 300–539 dias +45, ≥540 +35, 180–299 +20,
  <180 +5, sem compra +10; 2+ compras +20, 1 compra +10; ticket médio ≥ R$ 800 +10; procurou o grupo em 90 dias +15.
- **Compra/locação de imóvel**: visita em 60 dias +30; proposta em 60 dias +30; pedido pelo site em 30 dias +20;
  locatário há 24+ meses +15; contato do cliente em 30 dias +10.
- **Risco de churn** (só quem já comprou/alugou/pagou): sem interação >365 dias +50, >180 +30, >90 +15; compras dos
  últimos 6 meses menores que as dos 6 anteriores +25; consentimento negado/revogado +15; fim de locação em 90 dias +20.
- Faixa: ≥70 alta, ≥40 média, senão baixa.

**Próximas ações** (≥40 pontos): convite da ótica (recompra), imóveis compatíveis (compra/locação), relacionamento
(churn, pela empresa de maior valor) e lançamento da construtora (RFM campeão/fiel sem cadastro na construtora).
Cada ação confere: consentimento `marketing_proprio` da empresa que faria o contato; se a pessoa não tem cadastro
nela, é **oferta cruzada** e exige `compartilhamento_grupo` concedido e nenhum negado/revogado em empresa alguma;
e o limite do grupo `respeitaLimiteContato` do `mod-crm` (4 contatos ativos em 30 dias, 48 h entre contatos, contando
eventos `contato_ativo` de todas as empresas). A ação bloqueada mostra o motivo e quando libera.

**Consentimento**: cada cadastro vale pelo seu último registro; entre cadastros da mesma empresa vale o mais
restritivo (revogado > negado > concedido) e a tela marca a divergência. Revogar pela tela grava `revogado` em todos
os cadastros da pessoa **naquela** empresa. Os consentimentos do `core.consentimentos` não são sincronizados (ver limites).

### Job noturno (pg_cron)

A função de recálculo é `ServicoCliente360.recalcular(tenant)` (rota `pessoas.clientes.scores.recalcular`, permissão
`pessoas.gravar`). Agendamento proposto às 03:30 de Cuiabá:

```sql
-- Cloud SQL tem pg_cron (flag cloudsql.enable_pg_cron=on). Sem pg_net no Cloud SQL, o job só marca a fila
-- e o Cloud Scheduler (ou o /agentes/rodar já existente) chama a rota de recálculo por tenant.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('c360-recalculo', '30 7 * * *', $$NOTIFY pessoas_recalcular$$);  -- 07:30 UTC = 03:30 em Cuiabá
```

Alternativa sem pg_cron: Cloud Scheduler → rota de recálculo com token do Secret Manager, como em `/agentes/rodar`.
Nenhum job foi ligado nesta entrega.

## 5. Permissões e LGPD

| Permissão | Para quê | Perfis (apps/api/src/servidor.ts) |
|---|---|---|
| `pessoas.ler` | Lista, perfil (mascarado), fila, segmentos, ferramentas de agente | todos os perfis |
| `pessoas.gravar` | identify/track/alias e recálculo | operação, administrador |
| `pessoas.revisar` | Decidir pares, separar, desfazer | operação, administrador |
| `pessoas.consentimento` | Registrar e revogar | operação, administrador |
| `pessoas.segmentos` | Salvar e desativar segmentos | administrador |
| `pessoas.ver_dados_completos` | CPF, telefone, e-mail, nascimento e endereço sem máscara | administrador |
| `pessoas.lgpd` | Exportar dados do titular, anonimizar, ver trilha de acessos | administrador |

- **Máscara** no servidor: CPF `***.982.247-**`, telefone `(65) 9****-1234`, e-mail `m******@exemplo.com`,
  nascimento `**/**/1988`, endereço só bairro/cidade. CNPJ aparece inteiro.
- **Auditoria**: toda abertura de perfil, exportação, anonimização e uso por ferramenta de agente grava `acesso_perfil`.
- **Exportação do titular (DSAR)**: tudo o que o módulo guarda (cadastros, identidades, vínculos, eventos,
  consentimentos, julgamentos, scores, acessos). A receita é exportada pela ótica, à parte.
- **Anonimização**: apaga nome, documento, contatos, endereço, identidades, scores e resumos de eventos; mantém valores
  e datas dos eventos e a prova dos consentimentos, sem identificação. Cadastro novo com o mesmo CPF vira pessoa nova.
- **Saúde fora**: `garantirSemSaude` recusa campos (receita, esférico, cilíndrico, eixo, adição, DNP, dioptria,
  diagnóstico, CID, laudo, olho direito/esquerdo…) e textos (miopia, astigmatismo, catarata, glaucoma…) em cadastro,
  evento e segmento; o schema zod é estrito; o Postgres tem `CHECK` na lista de tipos de evento e no resumo. Testes
  conferem que perfil, ferramentas e exportação nunca trazem esses termos.

## 6. Ferramentas de agente

`pessoas_resumo_atendimento` (primeiro nome, empresas e papéis, contatos mascarados, 5 últimos eventos, segmentos,
consentimentos e ações permitidas — sem documento), `pessoas_segmentos_da_pessoa` e `pessoas_proximas_acoes` (só as
permitidas, com 3 motivos). Todas só leitura (`efeitoColateral: false`), com `pessoas.ler`, tenant e auditoria.
A ferramenta original `pessoas_identificar_cliente` continua igual.

## 7. Tela

`/plataforma/cliente-360` (item "Cliente 360" no menu): busca por nome/CPF/telefone/e-mail e lista com qualidade.
Perfil com cabeçalho (nome, empresas, segmentos, qualidade e pendências), abas Visão geral (campos com origem,
identidades com origem e força, vínculos, consentimentos com revogar, cadastros de origem com separar), Linha do
tempo, Scores e próximas ações, Família (SVG próprio: quem divide telefone ou endereço — indício, não parentesco),
Conflitos lado a lado (é a mesma / não é / pular) e Histórico com desfazer; bloco LGPD para quem tem permissão.
`/plataforma/cliente-360/revisao` (fila) e `/plataforma/cliente-360/segmentos` (editor visual). A tela antiga
`/plataforma/clientes` (contatos do site agrupados por telefone) continua, renomeada no menu para "Contatos do site".
Sem banco, a API carrega **dados de exemplo identificados** (`PESSOAS_EXEMPLO=0` desliga).

## 8. Limites honestos

- **Sem splink real**: os pesos m/u são fixos e escolhidos à mão; o próximo passo é um serviço Python (splink + DuckDB)
  no Cloud Run estimando m/u com EM nos dados reais e devolvendo julgamentos `modelo` pelo mesmo contrato.
- **Sem libpostal**: a chave de endereço cobre os padrões mais comuns de MT; endereços rurais, abreviações raras e
  erros de digitação no logradouro não casam. O libpostal ficaria num serviço Cloud Run (imagem com ~2 GB de dados).
- Lista de e-mails descartáveis é uma amostra (40 domínios), não a do mailchecker inteira.
- Candidatos limitados a 200 por cadastro e componente fechado em até 3 voltas; teste de segmento e recálculo em lote
  percorrem as pessoas ativas na transação (ok para dezenas de milhares; acima disso, paginar ou materializar).
- O consentimento do Cliente 360 é próprio (por cadastro/empresa) e **não** é sincronizado com `core.consentimentos`,
  que o CRM e a ótica ainda usam para `compartilhamento_grupo`.
- O serviço `pessoas.vinculos` agora responde pelo Cliente 360 (cadastros e vínculos); as rotas originais
  (`pessoas.criar/buscar/perfil`, tabelas `pessoa/contato/vinculo` via Drizzle) foram mantidas, mas não alimentam o 360.
- Família é inferida por telefone/endereço compartilhado; não há cadastro explícito de parentesco.
- Nenhum sistema real das empresas foi ligado (identify/track ainda não são chamados pelos PDVs e CRMs); o job noturno
  não foi agendado; PGlite cobre migrations e RLS, mas não houve teste com Postgres real (Docker indisponível).
