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
