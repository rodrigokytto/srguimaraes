# TODO — integrações, ótica e construtora

## Central de integrações e dados públicos

- [ ] A central `/plataforma/integracoes` deve listar fontes por domínio (imobiliária, ótica, construtora e grupo), método, frequência, documentação, referência Git, licença, base legal, estado real e pendências.
- [ ] A verificação de fontes públicas deve consultar apenas endpoints oficiais permitidos, respeitar timeout/limite/cache, persistir proveniência por tenant e não enviar dados de clientes.
- [ ] Cada conector sem API pública deve aparecer como contrato, convênio ou processo assistido; nunca como ativo por ter um SDK instalado.
- [ ] Sincronizações externas devem entrar por evento interno, com idempotência, versão/cursor, retry seguro e trilha de falha; polling só onde não houver webhook.

## Ótica

- [ ] Operar catálogo por loja, estoque e fornecedores; movimentação de entrada, venda, devolução e ajuste deve ser auditável e idempotente.
- [ ] Operar venda, caixa e ordem de serviço/laboratório com estados explícitos; confirmação de venda baixa estoque uma única vez.
- [ ] Guardar receita oftalmológica em domínio restrito, com permissão própria, auditoria de leitura e sem grau no CRM, no grafo ou em oferta cruzada.
- [ ] Deixar pontos de integração para NF-e/NFC-e, adquirente/Pix, crediário e laboratórios VCA/DCS sem simular conexão homologada.

## Construtora

- [ ] Operar obra, empreendimento/unidade, etapas, orçamento, compras, diário/documentos e medições com aprovação e histórico.
- [ ] Aprovação de medição deve atualizar realizado da etapa uma vez e publicar evento para financeiro/recebíveis.
- [ ] Publicação de unidade deve produzir evento para imobiliária; preço, bairro, custo e disponibilidade devem ter origem explícita.
- [ ] Ligar fontes BCB/IBGE/SINAPI/CUB/INCC por adaptadores versionados, distinguindo API pública, arquivo mensal e contrato.

## Grafo, IA e referências Git

- [ ] Consumir eventos de venda, produto, obra, compra e medição no grafo com relações explicáveis e origem.
- [ ] Usar apenas referências com licença permissiva conferida; separar “incorporar”, “referência” e “recusar”.
- [ ] Manter concorrência, similaridade e inteligência de preço como análise de dados autorizados; não raspar concorrente em desacordo com ToS.

## Entrega e segurança

- [ ] Atualizar migrations, catálogo de módulos, permissões e `manus-routes.json`.
- [ ] Rodar typecheck/testes/build; corrigir diagnósticos reais.
- [ ] Publicar somente após confirmar a versão e manter secrets fora do navegador e do Git.

## Onda de autonomia técnica — pesquisa GitHub 21/10/2026

- [ ] **Busca:** habilitar `pgvector`/`pgvector-node` em POC, com projeção pesquisável, busca lexical + vetorial, reranking medido, RLS, replay e exclusão de embeddings.
- [ ] **Eventos:** fechar envelope `eventId/eventType/version/tenantId/aggregateId/correlationId/causationId/provenance`, tabela outbox e worker `pg-boss`; testar crash, duplicata, DLQ, retry e replay.
- [ ] **Mapas:** criar spike MapLibre/Turf com dados sintéticos e job `geobr` para um município de MT; decidir PostGIS somente após revisão GPL/provedor e teste point-in-polygon.
- [ ] **Meta:** encapsular Cloud API/Lead Ads com raw body, assinatura, token no cofre, outbox, dedupe, janela de atendimento e App Review; não usar sample arquivado ou n8n como core.
- [ ] **Financeiro:** abrir sandbox Efí para Pix/boleto/extrato; modelar charge/settlement/conciliation e reconciliar webhooks, estorno e timeout antes da baixa.
- [ ] **Fiscal:** fixar @brasil-fiscal/nfe em ambiente isolado e homologar NF-e/NFC-e em MT; comparar NFS-e/nfse-js com Swagger oficial sem executar POST em produção.
- [ ] **CDC:** testar `pg-logical-replication` exclusivamente sobre outbox append-only, com slot dedicado, checkpoint após persistência e alarme de WAL/lag.
- [ ] **Flags/IA:** adicionar OpenFeature com provider in-memory/defaults seguros; montar Promptfoo com dois tenants fictícios e testes negativos de BOLA/cross-tenant em CI.
- [ ] **Documentos:** comparar Docling e PaddleOCR em corpus anonimizado de imobiliária, ótica e construtora; guardar evidência por página/caixa e exigir revisão humana.
- [ ] **BIM:** spike ThatOpen/web-ifc com IFCs reais autorizados; separar quantity takeoff de medição contratual e auditar MPL/dependências antes de distribuir.
- [ ] **Observabilidade:** avaliar OpenTelemetry/Langfuse com redaction e tenant pseudonimizado; não enviar receitas, documentos pessoais ou leads reais para traces/datasets.
- [ ] **Licenças:** gerar SBOM/NOTICE por versão lockada e revisar GPL/MPL/AGPL/SSPL/ELv2, ODbL, CC BY-NC, pesos de IA, tiles e termos dos provedores antes de produção.
- [ ] **Relatório:** revisar o [mapa GitHub de autonomia](docs/pesquisa/mapa-github-autonomia-2026-10-21.md) a cada mudança de versão, licença, release ou contrato.

## Concluído nesta rodada — sem promover integrações externas

- [x] Envelope de evento versionado e proveniência; outbox com persistência no registro de integrações, estados de falha, replay protegido, deduplicação e testes.
- [x] Filtro de empresa nas leituras transacionais de ótica/construtora; estoque com referência idempotente; venda e medição publicam evento único mesmo em repetição.
- [x] Limites de saldo de etapa/custo previsto na aprovação de medição e isolamento de tentativa de acesso entre empresas do mesmo tenant.
- [x] Grafo corrige unidade publicada para entidade `imovel` e projeta preço de venda.
- [x] Recomendação imobiliária explicável por sinais estruturados, com teste de ausência de dados privados.
- [ ] Ainda pendentes: credenciais, App Review, homologação fiscal/financeira, fornecedores/caixa/laboratórios, OCR/BIM, pgvector/pg-boss, mapas/provedor, observabilidade e SBOM de produção.

## Catálogo ERP — solicitação de 18/11/2026

- [x] Novo Item deve abrir cadastro de produto, material ou serviço, permitir cancelar, salvar, consultar e editar dados completos: identificação/SKU, marca, fabricante, modelo, características, preço/custo, unidades, logística, fornecedor e serviço. Somente confirmar sucesso após persistência no servidor.
- [x] Cadastro por tenant e empresa operacional, autenticação e permissão, validação no servidor, unicidade de SKU, controle de concorrência e trilha de auditoria. Nenhum mock ou localStorage como fonte de verdade.
- [x] Duplicar deve abrir novo cadastro editável antes de salvar, permitindo trocar marca e características; gerar nova identidade, exigir SKU único e não copiar saldos de estoque, histórico, aprovação fiscal nem publicação automática.
- [x] Excluir com confirmação deve remover o item do catálogo operacional por exclusão lógica, preservando referências e histórico; permitir inativar. Estoque e documentos anteriores não devem ser apagados.
- [x] Dados fiscais específicos NF-e/NFC-e e NFS-e, unidades tributáveis e conversão, NCM/CEST/origem/CFOP/CST/CSOSN, ICMS/ST/IPI/PIS/Cofins, LC116/município/ISS/retenções e IBS/CBS/classificação tributária; distinguir pendências de cadastro e revisão contábil da autorização real do emissor, sem presumir alíquotas.
- [x] Integração do catálogo persistente com ERP e consumidores de loja/PDV sem dados tributários privados em API pública; não emitir notas, mensagens ou movimentações reais nos testes.

## Cupons e fretes — solicitação de 18/11/2026, PR #252

- [x] Cupons: incluir, consultar, editar/modificar, salvar, cancelar, duplicar, ativar/pausar e excluir com confirmação; cadastro completo de código, desconto, validade e regras, persistência por empresa/tenant, controle de versão e auditoria sem mocks.
- [x] Entregas: mapear Tangará da Serra–MT por regiões/bairros, tabela completa de frete com cobertura, tarifas, modalidade, distância/peso, prazo/janelas, veículo, vigência e fonte, CRUD, duplicação e exclusão confirmada; regiões editáveis, tarifas null até configuração, sem presumir CEP/rota.
- [x] Validar backend, interfaces e consumidores com testes locais; adicionar ao PR #252, sem self-merge/deploy, CI e aprovação humana pendentes. Verificação global e envio remoto comprovados em specs/088-cupons-fretes-tangara/evidencias.md.

## PRD e evidências — solicitação de 18/11/2026

- [x] Consolidar PRD do catálogo, cupons e fretes e trazer evidências reais de testes/telas ao PR #252, sem declarar publicação ou aprovação humana. PRD, 20 capturas, logs, PDFs e matriz de rastreabilidade preparados e validados.
