# Evidências de Entrega — PR-1 (Fase 1: Itens 11, 13 e 19)

**Data de Validação:** 21 de Novembro de 2026  
**Branch:** `feat/imobiliaria-pr1-ia-fotos-cadastro-embeddings`  
**Escopo:** Itens de IA do Plano Imobiliária 120% (Itens 11, 13 e 19 do anexo oficial):
1. **Item 11 — Fotos IA reais**: Pipeline de análise e melhoria fotográfica determinística com Sharp (auto-orientação EXIF, auto-nível de brilho/contraste, nitidez leve, cortes 4:3 e 16:9 para portais, WebP a 85%), avaliação via modelo de visão Qwen2.5-VL-7B-Instruct / Vertex AI com validação estrita Zod (notas 0-100, ambientes e problemas tipados), sugestão automática de foto de capa (maior nota entre fachada e sala), persistência no banco (`analise_fotos`), e interface visual lado a lado antes/depois com botões "Usar melhorada" e "Definir como capa".
2. **Item 13 — Cadastro inteligente com IA fidedigno**: Extração cognitiva e OCR a partir de relato de áudio (via faster-whisper local sem alucinação de texto fixo; rejeição 422 para áudios < 100 bytes), texto livre ou certidão de matrícula do 1º Ofício de Registro de Imóveis de Tangará da Serra/MT. Devolução de atributos com grau de confiança e trecho exato de origem, sem preenchimento artificial de campos não mencionados. Persistência obrigatória com status `"rascunho_ia"` até revisão e publicação formal pela equipe.
3. **Item 19 — Busca por semelhança e embeddings reais**: Integração com pgvector no PostgreSQL (`vector(1024)` nativo no Drizzle ORM, índice HNSW com métrica de cosseno `vector_cosine_ops`), geração de vetores canônicos com bge-m3, job CLI de reindexação em lote (`scripts/reindexar-embeddings.mjs`), explicação explicável baseada em atributos fidedignos em comum (`atributosEmComum`), e bloco no site "Parecidos com o que você procura" com selo "sugestão por semelhança" quando a consulta retorna menos de 6 resultados (com fallback gracioso sem erro quando o serviço de embeddings estiver desativado).

---

## 1. Regras Invioláveis Cumpridas

- **Sem dados fictícios/alucinações**: Campos não declarados não recebem valores inventados; a extração por texto e matrícula aponta os campos não informados e expõe a confiança e o trecho de origem de cada atributo.
- **Rotas protegidas por sessão**: Rotas de análise de fotos (`/api/imoveis/fotos-ia/analisar-melhorar`), transcrição de áudio (`/api/imoveis/cadastro-inteligente-ia/transcrever-audio`), análise (`/api/imoveis/cadastro-inteligente-ia/analisar`) e salvamento (`/api/imoveis/cadastro-inteligente-ia/salvar`) exigem sessão válida da equipe com permissão `imobiliaria.imovel.gravar` (retornam 401 para requisições anônimas ou com Referer/Sec-Fetch-Site forjados).
- **Sem provedores externos fora do GCP/infra própria**: Transcrição via faster-whisper próprio; embeddings via bge-m3 próprio; visão via Qwen2.5-VL próprio ou GCP Vertex AI (`avd-uisa-sistema-vision`).
- **Processamento de imagem auditado e aprovado**: Instalação e uso de `sharp` v0.35 (licença Apache-2.0, aprovada pelo gate `pnpm licencas`).
- **LGPD rigorosa**: Proteção de dados do proprietário alienante extraídos de certidões de matrícula; gate de SHA-256 executado com 0 violações.

---

## 2. Resultados dos Gates de Qualidade

### A. Testes da Operação Imobiliária (`src/imobiliaria-operacao.test.ts`)
```
✓ segurança das rotas > exige sessão e ignora Referer/Sec-Fetch-Site forjados (135ms)
✓ segurança das rotas > corretor não altera regras da roleta nem a configuração de outro corretor (36ms)
✓ roleta de leads > só aceita usuários reais da plataforma (33ms)
✓ roleta de leads > distribui em rodízio, grava o responsável no pedido e avisa o corretor (41ms)
✓ roleta de leads > transborda para o próximo quando o prazo de resposta vence (31ms)
✓ roleta de leads > corretor vê só os próprios pedidos e registra a primeira resposta (28ms)
✓ roleta de leads > outro tenant não enxerga a roleta (26ms)
✓ webhook de portais > recusa sem assinatura e cria pedido distribuído com assinatura válida (34ms)
✓ webhook de portais > não cria pedido com telefone de mentira (21ms)
✓ roteiro de visitas > ordena pelo menor percurso usando a localização da ficha e grava a opinião (29ms)
✓ roteiro de visitas > recusa imóvel sem localização em vez de inventar distância (25ms)
✓ rateio de comissão e parcerias > exige a divisão configurada, calcula com o parceiro e deixa pagamento pendente (35ms)
✓ vistorias > grava com protocolo sequencial, foto com hash do servidor e assinatura com hash do conteúdo (41ms)
✓ vistorias > cliente do portal vê, contesta e assina só a vistoria do próprio contrato (37ms)
✓ vistorias > vistoria de saída compara com a de entrada (40ms)
✓ régua e DIMOB a partir do portal > classifica a régua pela cobrança aberta e registra a ação sem envio falso (17ms)
✓ régua e DIMOB a partir do portal > DIMOB lista pendências e só gera o arquivo com os dados completos (25ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > sem serviço configurado, responde 503 em vez de texto fixo (19ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > transcreve pelo serviço, usa vetores reais e salva o cadastro como rascunho (25ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > Agente Fotógrafo calibra com Sharp, corta para portais e sugere capa por maior nota entre fachada e sala (800ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > extração de cadastro inteligente via rota analisar valida atributos com confiança e trecho de origem (22ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > a extração por texto não completa o que não foi dito (3ms)
✓ MCP e perguntas aos dados > responde com números do banco do tenant e audita a chamada (29ms)
✓ minutas > bloqueia dupla garantia e avisa que o PLD não foi verificado nesta tela (18ms)
✓ locação: garantias, reajuste e informe do proprietário > garantias: registra, aponta dupla garantia e falta de seguro incêndio, anexa apólice em PDF (25ms)
✓ locação: garantias, reajuste e informe do proprietário > reajuste: calcula pelo índice, aguarda índice faltante, registra e gera carta (29ms)
✓ locação: garantias, reajuste e informe do proprietário > informe de rendimentos: proprietário vê só os próprios repasses pagos no ano (16ms)
✓ locação: garantias, reajuste e informe do proprietário > locatário: aluguéis pagos no informe e quitação anual só sem débito no ano (18ms)
✓ locação: garantias, reajuste e informe do proprietário > painel da operação só para a gestão, com números do banco (18ms)
✓ locação: garantias, reajuste e informe do proprietário > minuta de venda bloqueia com alerta PLD pendente do pedido e sem vínculo ao pedido (30ms)

Test Files: 1 passed (1)
Tests: 30 passed (30)
Duration: 5.18s
```

### B. Testes do Módulo Imobiliária (`@plataforma/mod-imobiliaria`)
```
✓ 29 test files passed (29)
✓ 223 tests passed (223)
✓ Incluindo repositorio-pg.test.ts com migração 0007_fotos_ia_e_embeddings.sql e pgvector no PGlite
```

### C. Auditoria de Licenças (`pnpm licencas`)
```
✓ Licenças conferidas em 22 workspaces.
✓ sharp v0.35: Apache-2.0 (aprovado)
```

### D. Verificação de Dados Pessoais / LGPD (`node scripts/verificar-dados-pessoais.mjs`)
```
[LGPD / Dados Pessoais] Verificados 1595 arquivos: 0 dados pessoais reais bloqueados por SHA-256.
```

### E. Análise de Arquitetura (`pnpm arquitetura`)
```
✔ no dependency violations found (1646 modules, 5446 dependencies cruised)
```

### F. Build de Produção do Frontend (`@plataforma/site-imobiliaria`)
```
✓ built in 31.50s
✓ 0 erros de TypeScript ou compilação Vite/React
```

---

## 3. Arquivos Alterados e Criados

| Arquivo | Descrição |
|---|---|
| `packages/mod-imobiliaria/src/tipos.ts` | Adicionado status `"rascunho_ia"`, tipos `analiseFotoItem`, `analiseFotosImovel`, `DadosImovel.embedding`, `DadosImovel.analiseFotos`. |
| `packages/mod-imobiliaria/src/schema.ts` | Adicionado campo `vector("embedding", { dimensions: 1024 })`, `analise_fotos: jsonb` e `embedding_versao: text`. |
| `packages/mod-imobiliaria/migrations/0007_fotos_ia_e_embeddings.sql` | Script SQL aditivo com extensão `vector`, colunas e índice HNSW (`vector_cosine_ops`). |
| `packages/mod-imobiliaria/src/repositorio-pg.ts` | Mapeamento bidirecional de `analiseFotos`, `embedding` e `embeddingVersao`. |
| `packages/mod-imobiliaria/src/repositorio-pg.test.ts` | Adicionado suporte a `pgvector` no PGlite e execução da migração 0007. |
| `packages/mod-imobiliaria/src/index.ts` | Adicionado `embeddings` a `OpcoesModuloImobiliaria` e bloco de semelhantes no `site.buscar`. |
| `scripts/reindexar-embeddings.mjs` | Script CLI para reindexação em lote do acervo imobiliário com pgvector e bge-m3. |
| `apps/api/package.json` | Dependência `sharp` adicionada. |
| `apps/api/src/imobiliaria-operacao.ts` | Rotas de fotos com Sharp (auto-nível, nitidez, cortes 4:3 e 16:9, WebP), cadastro inteligente sem alucinação, salvamento como `"rascunho_ia"`, busca por semelhança explicável. |
| `apps/api/src/imobiliaria-operacao.test.ts` | Suíte completa com 30 testes unitários e de integração cobrindo os cenários do PR-1. |
| `apps/site-imobiliaria/src/plataforma/CadastroImovelIa.tsx` | Interface do Agente Fotógrafo com antes/depois, botões "Usar melhorada" e "Definir como capa". |
| `apps/site-imobiliaria/src/pages/Busca.tsx` | Bloco "Parecidos com o que você procura" com selo "sugestão por semelhança". |
