# Plano — integrações, ótica e construtora

## Objetivo

Entregar na linha do produto uma central de integrações que diferencie fontes públicas verificáveis, conectores que exigem contrato/credencial e processos assistidos; ligar referências Git permissivas sem copiar ERP inteiro; e transformar ótica e construtora em módulos operacionais mínimos, auditáveis e orientados a eventos. A rota continua protegida pelo login da plataforma.

## Decisões de implementação

- **Base:** absorver o PR `codex/cerebro-fiscal-automacao-20261021`, pois ele já traz a rota `/plataforma/integracoes`, registros por tenant, fiscal, automação e grafo.
- **Integrações:** manter adaptadores próprios e catálogo versionado. IBGE e BCB têm verificação de leitura; VRSync, Meta/WhatsApp, portais, NF-e/NFS-e, bancos, laboratórios e assinaturas aparecem com seu estado real, não como “ativas” por mera existência de código.
- **Sincronização:** usar eventos internos como contrato entre módulos. Polling/scheduler fica apenas na borda para fontes que não oferecem webhook; toda entrada externa precisa ser idempotente, ter proveniência, cursor/versão e registro de falha.
- **Ótica:** módulo com catálogo, estoque por loja, venda, devolução, ordem de serviço/laboratório e receita oftalmológica isolada. Grau e dados clínicos nunca entram no grafo nem em oferta cruzada.
- **Construtora:** módulo com obras, etapas, compras, medições e publicação de unidade para a imobiliária via evento; custos e documentos ficam no domínio da construtora.
- **Grafo:** projeções dos eventos criam nós de empresa, produto, venda, obra, compra, medição e contrato, com origem e confiança. O grafo não é fonte de verdade operacional.
- **Referências Git:** preferir MIT, Apache-2.0, BSD, ISC ou PostgreSQL; usar `FinOpenPOS`, `brasil-fiscal/nfe`, `dhtmlx/gantt`, `frappe/gantt`, `qdrant`, `dedupe`, `docling`, `nats` e `temporal` como referências/adaptadores quando fizer sentido. Não incorporar GPL/AGPL/ELv2, clientes WhatsApp não oficiais ou cópia de dados de concorrentes sem permissão.
- **Nova onda de autonomia:** iniciar POCs controladas com `pgvector`/`pgvector-node`, `pg-boss`, `MapLibre`/`Turf`, `meta-cloud-api`, Efí, `@brasil-fiscal/nfe`, `pg-logical-replication`, OpenFeature e Promptfoo. Todos entram como pendentes até passar benchmark, revisão de licença, credencial, RLS, LGPD e homologação; nenhum SDK instalado será tratado como integração ativa.
- **Componentes isolados:** manter Docling/PaddleOCR, ThatOpen/web-ifc, Temporal, Debezium, Qdrant/Meilisearch, Chatwoot, Langfuse/Flagsmith e NFS-e como workers, serviços ou estudos independentes. Só promover após provar qualidade/custo e preservar o Postgres como autoridade.
- **Recusas atuais:** não incorporar NFeWizard (GPL), Unleash (AGPL), Inngest server (SSPL), Nango (ELv2), Airbyte no core, OpenAVMKit/CCAO, POS Prime, código sem licença resolvida ou binários CAD2DATA sem autorização comercial de SaaS.

## Estrutura

- `packages/mod-integracoes`: catálogo, estado e verificação de fontes.
- `packages/mod-otica`: operações de loja, estoque, venda, OS e receita restrita.
- `packages/mod-construtora`: obras, etapas, compras, medições e eventos para venda.
- `packages/mod-dados`: projeções event-driven no grafo.
- `apps/api`: catálogo de módulos, permissões, migrations e rotas tRPC.
- `apps/site-imobiliaria`: central de integrações, dashboards de ótica/construtora e navegação.
- `docs/pesquisa`: inventário de APIs, referências Git, mapa de autonomia, limites de automação e plano 30/60/90.

## Validação

Typecheck e testes dos pacotes alterados, teste de isolamento por tenant, teste de idempotência da confirmação de venda e da aprovação de medição, teste de bloqueio de receita, verificação do JSON de rotas e build do site/API. Não executar emissão fiscal, cobrança, envio de WhatsApp ou publicação em portal sem credenciais e homologação.

## Design aplicado

- Continuidade editorial do painel atual (0,07): cartões compactos, verde institucional, tipografia IBM Plex, estados explícitos.
- Operação por exceção (0,04): filas, pendências e ações com responsável antes de gráficos decorativos.
- Console de conectores (0,03): tabelas filtráveis, origem, frequência, licença e contrato visíveis.

Escolha: **continuidade editorial do painel atual**, porque integra a nova operação sem criar uma segunda linguagem visual.

## Onda implementada em 21/10/2026

- O barramento ganhou envelope versionado (`id`, tipo, versão, tenant, aggregate/correlation/causation e proveniência) e `BarramentoOutbox`, persistido no registro do módulo de integrações, com estados pendente/processando/entregue/falhou, deduplicação por id, retry e endpoint interno protegido por `AGENDADOR_TOKEN`.
- O repositório genérico agora permite leitura com filtro de empresa e leitura do metadado `empresaId`. Ótica e construtora usam esse filtro nas mutações sensíveis; estoque exige referência estável, confirmações/aprovações são idempotentes e limites de orçamento são verificados.
- O grafo passou a projetar unidade publicada como `imovel` e a carregar `precoVenda` em `valorCentavos`, mantendo proveniência e sem misturar receita oftalmológica.
- O detalhe imobiliário passou a expor `recomendacoes`, ranking determinístico e explicável por tipo, bairro, finalidade, preço, área, quartos e características; não usa dados pessoais nem SDK de embedding.
- Foram adicionados testes de outbox, replay/deduplicação, isolamento entre empresas, eventos únicos e ranking explicável. POCs externas continuam pendentes e não são tratadas como conectores ativos.

## Catálogo persistente de itens — 18/11/2026

Substituir apenas a subaba de catálogo demonstrativo por `PainelCatalogoItensErp`, mantendo o tema e os demais módulos. O contrato compartilhado sem dependências de servidor fica em `apps/api/src/erp-catalogo-modelo.ts`; rotas e serviço dedicados usam as transações e RLS do repositório `construtora.registro`, com empresa operacional resolvida pela sessão e pelo site. O formulário distingue material/produto e serviço, conserva alíquotas ausentes como não configuradas e apresenta pendências de revisão fiscal. As operações usam autenticação, permissão, versão otimista, unicidade de SKU, exclusão lógica e auditoria transacional.

A duplicação abre uma proposta de novo cadastro antes de persistir, sem copiar identidade, saldo, GTIN, revisão fiscal ou publicação. APIs separadas projetam somente dados comerciais públicos para a loja e itens de mercadorias disponíveis para o PDV; informação fiscal completa permanece interna. Cadastro não equivale a documento autorizado e nenhuma emissão ou transmissão fiscal será feita nesta tarefa. A implantação existente é externa ao Webdev Manus, via GitHub/Cloud Run, com publicação manual desativada no automático; alterações serão verificadas e preservadas sem acionar emissão ou manipular dados de produção.

## Cupons e fretes regionais — ampliação do PR #252

Implementar as subabas promocoes_cupons e entregas_fulfillment conforme specs/088-cupons-fretes-tangara, preservando o catálogo persistente existente. Contratos e backend compartilhados; painéis dedicados e responsivos de cadastro; fonte municipal de bairros e regiões logísticas revisáveis, sem tarifas inventadas. Entrega adicional somente na branch do PR #252.
