# Imob_facil — diagnóstico técnico, produto e crescimento

## 1. O que existe de fato e qual é a maturidade do projeto?

### Síntese

O `Imob_facil` é um **MVP operacional imobiliário com uma fundação modular de grupo em evolução**. Há implementação real de busca, pedidos, gestão do acervo, funil operacional, priorização de atendimento, grafo, usuários individuais, documentos fiscais e automações. Isso supera um protótipo visual. Entretanto, o fluxo entre imobiliária, Pessoas e CRM não está fechado, parte da persistência depende de configuração explícita, WhatsApp ainda depende de ação humana e a cobertura ponta a ponta não comprova a operação integrada. Fontes: [apps/api/src/catalogo.ts:24-149](../../../Imob_facil/apps/api/src/catalogo.ts#L24), [packages/mod-imobiliaria/src/index.ts:232-314](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L232), [packages/mod-crm/src/index.ts:190-199](../../../Imob_facil/packages/mod-crm/src/index.ts#L190), [packages/mod-integracoes/src/index.ts:164-201](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L164), [e2e/site.spec.ts:1-24](../../../Imob_facil/e2e/site.spec.ts#L1).

**Recorte:** somente `/Users/rodrigoribeirogoncalves/dev/Imob_facil`. Não foram analisados o código dos outros dois projetos nem o site `nossaguimaraes.kytto.com.br`. “Reaproveitar na unificada” significa candidato técnico oriundo deste projeto, não afirmação de ausência ou superioridade sobre a implementação de destino.

**Data:** 22/10/2026. **Referência Git:** `0808cad`, com numerosas modificações e arquivos não rastreados já presentes. A análise representa a árvore de trabalho observada, não exclusivamente esse commit e não necessariamente a versão publicada. Evidência operacional: comandos C01–C02 na seção 3.

**Método:** leitura inicial de `researcher.md`, instruções `CLAUDE.md`, constituição, READMEs e rastreamento de código por `glob`, `grep` e `read`. As normas locais exigem português, isolamento por tenant, autorização de ferramentas e evidência de verificação; a pesquisa priorizou implementação quando README e código divergiram. Fontes: [CLAUDE.md:1-82](../../../Imob_facil/CLAUDE.md#L1), [.specify/memory/constitution.md:8-50](../../../Imob_facil/.specify/memory/constitution.md#L8), [README.md:1-69](../../../Imob_facil/README.md#L1). Não foi localizado `AGENTS.md` dentro do projeto no levantamento inicial. Buscas de nomes em diretórios ancestrais devolveram também nomes fora do recorte; seus conteúdos não foram usados como evidência.

### Inventário de stack e arquitetura

| Camada | Implementação observada | Consequência prática |
|---|---|---|
| Organização | pnpm 10.28.0, Turborepo, TypeScript; 13 workspaces identificados pelo check | Monorepo com aplicação e bibliotecas separadas; quantidade não mede completude |
| Interface | React 18.3, React Router 6.30, Vite 6.3, TanStack Table, Lucide, Sigma/Graphology | SPA com site público, painel e plataforma; visualização de grafo real |
| API | Fastify 5.4, tRPC 11.4, Zod 4.1; bundle esbuild | Contratos tipados e validação de entrada compartilhados |
| Dados | Drizzle/Postgres, `comTenant`, políticas RLS; repositórios memória, arquivo e Postgres | A durabilidade varia por configuração e módulo |
| IA | Cérebro de roteamento; provedores compatíveis, Vertex e outros adaptadores; serviços HTTP de embeddings, reranking, transcrição e moderação | Adaptadores implementados não demonstram modelos ligados ou qualidade de resposta |
| Automação | Motor com XState, histórico, idempotência e repositório transacional | Base aproveitável para tarefas retomáveis, sem equivaler a todos os conectores prontos |
| Testes | Vitest, PGlite e teste opcional Testcontainers; Playwright estático | Boa base de testes de domínio; evidência operacional integrada limitada |
| Entrega | Docker, Cloud Run, GitHub Actions, Trivy/Syft no workflow de deploy | Caminho de entrega presente; configuração e execução remotas não verificadas |

Fontes: [package.json:6-37](../../../Imob_facil/package.json#L6), [apps/site-imobiliaria/package.json:7-36](../../../Imob_facil/apps/site-imobiliaria/package.json#L7), [apps/api/package.json:6-33](../../../Imob_facil/apps/api/package.json#L6), [packages/db/src/conexao.ts:8-37](../../../Imob_facil/packages/db/src/conexao.ts#L8), [apps/api/src/catalogo.ts:45-81](../../../Imob_facil/apps/api/src/catalogo.ts#L45), [packages/mod-ia/src/index.ts:46-199](../../../Imob_facil/packages/mod-ia/src/index.ts#L46), [packages/mod-ia/src/servicos.ts:111-201](../../../Imob_facil/packages/mod-ia/src/servicos.ts#L111), [packages/mod-automacao/src/motor.ts:1-165](../../../Imob_facil/packages/mod-automacao/src/motor.ts#L1), [Dockerfile:1-34](../../../Imob_facil/Dockerfile#L1), [.github/workflows/deploy.yml:26-82](../../../Imob_facil/.github/workflows/deploy.yml#L26).

### Inventário de páginas e jornadas

| Jornada | Rotas/telas | O que foi rastreado | Limite |
|---|---|---|---|
| Descoberta | `/`, `/imoveis` | Busca estruturada, interpretação de texto, coleções e novidades | Interpretação local por regras; não é prova de busca semântica com LLM |
| Avaliação do imóvel | `/imovel/:slug`, `/favoritos` | Detalhe, similares, favoritos/comparação, estimativa de capacidade de pagamento | Favoritos e perfil de bolso são conveniências de navegador; não comprovam cadastro identificado |
| Conversão | `/encomendar`, `/anunciar`, `/financiamento`, formulário no detalhe | Sete tipos de pedido: visita, proposta, interesse, encomenda, anúncio, contato, simulação | Confirmação do pedido não significa confirmação de horário, aprovação bancária ou envio via Meta |
| Atendimento | `/painel/funil`, `/painel/clientes`, `/painel/agenda`, `/painel/pedidos`; equivalentes em `/plataforma` | Status dos leads, agrupamento operacional por telefone, preferências de visita e próxima ação | Não é o cadastro único do módulo Pessoas nem o funil persistido de `mod-crm` |
| Acervo | `/painel/imoveis`, `/painel/imoveis/:id`, `/painel/importar` | Cadastro, validação para publicação, estados, importação e feed | Feed gerado não comprova publicação no portal |
| Gestão | `/plataforma`, `/plataforma/site`, `/plataforma/indicadores` | Alertas, problemas do acervo, procura versus oferta, etapas e sugestões | Métricas têm limitações descritas nos achados A07–A08 |
| Grafo e dados | `/plataforma/grafo`, `/plataforma/dados` | Dois caminhos de grafo: operacional da imobiliária e canônico com proveniência | A tela `/grafo` não usa a API do grafo canônico |
| Agentes | `/plataforma/agentes`, `/plataforma/automacoes` | Sugestões, alçadas, execução e planos retomáveis | Boa parte dos agentes é determinística, e não LLM |
| Administração | `/plataforma/usuarios`, `/plataforma/privacidade`, `/plataforma/integracoes`, `/plataforma/fiscal` | Usuários, perfis, direitos do titular, catálogo de integrações e documentos | Não comprova governança completa, entrega externa ou ERP financeiro |

Fontes principais das rotas: [apps/site-imobiliaria/src/App.tsx:82-247](../../../Imob_facil/apps/site-imobiliaria/src/App.tsx#L82). Fontes dos comportamentos: [packages/mod-imobiliaria/src/index.ts:385-493](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L385), [apps/site-imobiliaria/src/components/FormularioPedido.tsx:11-109](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L11), [apps/site-imobiliaria/src/painel/gestao/operacao.ts:3-68](../../../Imob_facil/apps/site-imobiliaria/src/painel/gestao/operacao.ts#L3), [packages/mod-imobiliaria/src/index.ts:514-701](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L514), [apps/site-imobiliaria/src/lib/api.ts:35-43](../../../Imob_facil/apps/site-imobiliaria/src/lib/api.ts#L35), [apps/site-imobiliaria/README.md:44-63](../../../Imob_facil/apps/site-imobiliaria/README.md#L44).

### Funcionalidade real versus demonstração/promessa

1. **Pedidos reais no modo API:** `enviarPedido` valida, normaliza contato, grava lead e publica evento; resposta contém protocolo. No modo estático, o mesmo método apenas devolve protocolo com a indicação “protótipo, não enviado”. As telas semelhantes representam capacidades diferentes. Fontes: [packages/mod-imobiliaria/src/index.ts:232-314](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L232), [packages/mod-imobiliaria/src/index.ts:489-493](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L489), [apps/site-imobiliaria/src/lib/transporte-estatico.ts:140-151](../../../Imob_facil/apps/site-imobiliaria/src/lib/transporte-estatico.ts#L140), [apps/site-imobiliaria/vite.config.ts:13-23](../../../Imob_facil/apps/site-imobiliaria/vite.config.ts#L13).
2. **Acervo inicial importado versus sincronização contínua:** o catálogo carrega o acervo inicial ou a demonstração; o README relata coleta em 21/10/2026. Não foi confirmada sincronização contínua com o fornecedor original. A quantidade documentada de 355 imóveis não foi recontada nos arquivos de dados. Fontes: [apps/api/src/catalogo.ts:34-54](../../../Imob_facil/apps/api/src/catalogo.ts#L34), [apps/site-imobiliaria/README.md:36-40](../../../Imob_facil/apps/site-imobiliaria/README.md#L36).
3. **WhatsApp:** links e textos preparados para o corretor são reais; Cloud API é explicitamente pendente. Ter uma rota de tarefa chamada `atendimento_whatsapp` no Cérebro não implementa canal, webhook ou entrega. Fontes: [packages/mod-imobiliaria/src/agentes.ts:69-85](../../../Imob_facil/packages/mod-imobiliaria/src/agentes.ts#L69), [packages/mod-integracoes/src/index.ts:164-170](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L164), [packages/mod-ia/src/index.ts:135-140](../../../Imob_facil/packages/mod-ia/src/index.ts#L135).
4. **Financiamento:** SAC e Price são cálculos implementados, com renda mínima e avisos. Não incluem seguros MIP/DFI, taxa administrativa ou TR; não são aprovação, CET bancário ou conexão com bancos. Fonte: [packages/mod-imobiliaria/src/financiamento.ts:3-85](../../../Imob_facil/packages/mod-imobiliaria/src/financiamento.ts#L3).
5. **Financeiro/fiscal:** existem recibos, PDF, rascunho de NFS-e, adaptador Focus e estados de processamento/incerteza. Não há evidência de um ERP financeiro completo ou de homologação municipal. NF-e/NFC-e aparecem como pendentes. Fontes: [packages/mod-fiscal/src/index.ts:27-100](../../../Imob_facil/packages/mod-fiscal/src/index.ts#L27), [packages/mod-fiscal/src/documentos.ts:239-329](../../../Imob_facil/packages/mod-fiscal/src/documentos.ts#L239), [packages/mod-integracoes/src/index.ts:114-124](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L114), [packages/mod-integracoes/src/index.ts:185-200](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L185).
6. **Ótica e construtora:** nós no grafo operacional são adicionados como próximas fases; não representam ingestão de vendas, obras ou saúde. Os canvases de `prototipo/` declaram números fictícios. Fontes: [packages/mod-imobiliaria/src/plataforma.ts:609-620](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L609), [prototipo/README.md:3-23](../../../Imob_facil/prototipo/README.md#L3).
7. **IA:** adaptação para provedores e serviços está implementada; configuração por ambiente não comprova resposta bem-sucedida. Isso é reconhecido no catálogo de integrações. Fontes: [packages/mod-ia/src/index.ts:46-172](../../../Imob_facil/packages/mod-ia/src/index.ts#L46), [packages/mod-integracoes/src/index.ts:154-163](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L154).
8. **Autenticação:** o README do site ainda diz “sem login individual”; o código atual tem criação, bloqueio, troca de senha, perfis e revogação por versão. Para comparação, usar o código e seu teste, não reproduzir a limitação antiga como fato atual. Fontes: [apps/site-imobiliaria/README.md:69-74](../../../Imob_facil/apps/site-imobiliaria/README.md#L69), [apps/api/src/usuarios.ts:4-23](../../../Imob_facil/apps/api/src/usuarios.ts#L4), [apps/api/src/usuarios.ts:102-174](../../../Imob_facil/apps/api/src/usuarios.ts#L102); check C07.

### Avaliação de maturidade por dimensão

As classificações abaixo são inferências qualitativas a partir das evidências, não métricas de mercado ou certificações.

- **Produto imobiliário: MVP funcional consistente.** Há uma jornada de descoberta até atendimento com regras brasileiras e estado persistível. A ausência de evidência de fechamento contratual/pagamento impede classificá-lo como gestão imobiliária completa. Fontes: [packages/mod-imobiliaria/src/index.ts:232-314](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L232), [packages/mod-imobiliaria/src/decisoes.ts:15-113](../../../Imob_facil/packages/mod-imobiliaria/src/decisoes.ts#L15), [README.md:56-58](../../../Imob_facil/README.md#L56).
- **Plataforma de grupo: fundação parcial.** Serviços, schemas e regras existem, mas Pessoas/CRM não recebem o evento imobiliário e integrações de ótica/construtora estão pendentes. Fontes: [packages/mod-pessoas/src/index.ts:176-195](../../../Imob_facil/packages/mod-pessoas/src/index.ts#L176), [packages/mod-crm/src/index.ts:190-199](../../../Imob_facil/packages/mod-crm/src/index.ts#L190), [packages/mod-integracoes/src/index.ts:171-184](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L171).
- **SaaS multi-tenant: isolamento estrutural relevante, ainda não homogêneo.** RLS e escopo aparecem nos repositórios, mas a memória de IA e o roteamento de instalação exigem revisão antes de ampliação. Fontes: [packages/db/src/conexao.ts:18-37](../../../Imob_facil/packages/db/src/conexao.ts#L18), [packages/mod-ia/src/memoria.ts:10-57](../../../Imob_facil/packages/mod-ia/src/memoria.ts#L10), [apps/api/src/servidor.ts:29-34](../../../Imob_facil/apps/api/src/servidor.ts#L29), [apps/api/src/servidor.ts:310-318](../../../Imob_facil/apps/api/src/servidor.ts#L310).
- **Operação e qualidade: base boa, gate atual vermelho.** Tipagem, arquitetura, licenças e API passaram; o teste imobiliário falhou; ponta a ponta é fumaça estática. Fontes: checks C03–C07, [playwright.config.ts:3-35](../../../Imob_facil/playwright.config.ts#L3), [e2e/site.spec.ts:6-24](../../../Imob_facil/e2e/site.spec.ts#L6).
- **Crescimento: diferenciais de conversão mais avançados que a mensuração.** Busca por intenção, bolso, encomenda e procura/oferta são aproveitáveis; atribuição e denominadores do funil ainda não sustentam decisões confiáveis de aquisição. Fontes: [packages/mod-imobiliaria/src/index.ts:397-413](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L397), [packages/mod-imobiliaria/src/inteligencia.ts:133-181](../../../Imob_facil/packages/mod-imobiliaria/src/inteligencia.ts#L133), [apps/site-imobiliaria/src/components/FormularioPedido.tsx:31-35](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L31).

## 2. Quais achados merecem prioridade e qual é seu impacto?

### Critérios

**P0:** corrigir antes de ampliar exposição/multi-tenancy; **P1:** tratar antes de depender do fluxo em operação comercial; **P2:** melhoria importante de escala, aquisição ou governança. Esforço **P/M/G** é estimativa relativa de implementação e validação, não orçamento nem compromisso de prazo. “Confirmado no código” não significa incidente observado em produção. Recomendações e impactos de negócio são inferências explicitadas a partir das fontes.

### A01 — Memória de aprendizados da IA não é segregada por tenant

- **Classificação:** P0 para uso multi-tenant do recurso; severidade alta; esforço M; confirmado no desenho do código.
- **Evidência:** `criarModuloIA` cria uma única `MemoriaAprendizados`. O tipo `Aprendizado` não contém tenant. `propor`, `pendentes`, `decidir` e `ativosPara` não recebem tenant. A rota de propor ignora `ctx`; as rotas administrativas listam/decidem sobre essa memória comum; `CerebroIA.executar` aplica aprendizados somente pela tarefa. Fontes: [packages/mod-ia/src/index.ts:175-220](../../../Imob_facil/packages/mod-ia/src/index.ts#L175), [packages/mod-ia/src/memoria.ts:10-57](../../../Imob_facil/packages/mod-ia/src/memoria.ts#L10), [packages/mod-ia/src/cerebro.ts:145-163](../../../Imob_facil/packages/mod-ia/src/cerebro.ts#L145).
- **Impacto:** uma instrução aprovada em um contexto pode influenciar respostas de outro tenant que use a mesma instância/tarefa. A lista de pendências também não isola conteúdo. Isso não é prova de vazamento ocorrido.
- **Condição importante:** o login atual não entrega `ia.administrar` aos perfis; portanto não se deve afirmar exploração administrativa via painel padrão. O risco aparece ao conceder essa permissão, usar ferramentas/serviços ou compartilhar a instância de memória em um SaaS. Fonte: [apps/api/src/servidor.ts:100-143](../../../Imob_facil/apps/api/src/servidor.ts#L100).
- **Recomendação:** chavear e persistir aprendizado por tenant, incluir escopo em todos os métodos, impor autorização para aprovação e testar não interferência entre dois tenants na seleção das instruções.

### A02 — Consultas autorizadas como leitura podem executar agentes e alterar imóveis

- **Classificação:** P0/P1 conforme autonomia ligada; severidade alta; esforço M; cadeia de execução confirmada no código, sem exploração HTTP realizada.
- **Evidência:** `hoje` e `agentes.listar` exigem somente `imobiliaria.ler`, mas chamam `rodarSePreciso`. Essa função chama `executar`; a execução pode chamar `aplicar` automaticamente. O redator automático pode gravar descrição por `d.gravarImovel`, sem revalidar a permissão de escrita do usuário que iniciou a consulta. O perfil `consulta` recebe `imobiliaria.ler`. Fontes: [packages/mod-imobiliaria/src/plataforma.ts:92-165](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L92), [packages/mod-imobiliaria/src/plataforma.ts:195-218](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L195), [packages/mod-imobiliaria/src/plataforma.ts:328-332](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L328), [packages/mod-imobiliaria/src/plataforma.ts:452-463](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L452), [apps/api/src/servidor.ts:133-143](../../../Imob_facil/apps/api/src/servidor.ts#L133).
- **Impacto:** acesso de consulta pode disparar custo, geração de registros e, com autonomia previamente habilitada e sugestão válida, mudança publicada. O padrão é `sugerir`, o que reduz o alcance inicial, mas não elimina os efeitos de escrita de execução/histórico. Fonte: [packages/mod-imobiliaria/src/agentes.ts:48-85](../../../Imob_facil/packages/mod-imobiliaria/src/agentes.ts#L48).
- **Recomendação:** tornar consultas puras; execução explícita com permissão e ator; mover gatilhos para fila/agendador e preservar auditoria de origem.

### A03 — Entrada de lead não fecha Cliente 360 e CRM do grupo

- **Classificação:** P1; severidade alta para promessa de grupo; esforço G; integração ausente no caminho rastreado.
- **Evidência:** lead é salvo e `imobiliaria.lead.recebido` é publicado; o comentário afirma que Pessoas/CRM escutam, mas os descritores/inicializadores desses módulos não registram esse consumidor. A pesquisa de ocorrências do evento e assinaturas não encontrou consumidor correspondente. O “cliente” da gestão é agrupamento por telefone sobre `Pedido`. Fontes: [packages/mod-imobiliaria/src/index.ts:300-313](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L300), [packages/mod-pessoas/src/index.ts:176-195](../../../Imob_facil/packages/mod-pessoas/src/index.ts#L176), [packages/mod-crm/src/index.ts:190-199](../../../Imob_facil/packages/mod-crm/src/index.ts#L190), [apps/site-imobiliaria/src/painel/gestao/operacao.ts:59-68](../../../Imob_facil/apps/site-imobiliaria/src/painel/gestao/operacao.ts#L59). O README do site reconhece essa pendência: [apps/site-imobiliaria/README.md:74](../../../Imob_facil/apps/site-imobiliaria/README.md#L74).
- **Impacto:** cadastros, histórico e consentimentos não se consolidam automaticamente; cross-sell, deduplicação e relatórios de grupo ficam incompletos.
- **Recomendação:** consumidor idempotente que resolva identidade, registre consentimento com evidência, vincule empresa, abra oportunidade e mantenha referência ao lead. A migração deve tratar contatos compartilhados e não assumir que telefone é identidade definitiva.

### A04 — Limite de contato anunciado como “do grupo” é contabilizado por pedido na operação imobiliária

- **Classificação:** P1; severidade alta; esforço M/G; divergência confirmada no código.
- **Evidência:** o contexto de agentes monta contatos a partir de sugestões aprovadas da empresa e chaveia por `leadId`. `podeContatar` consulta `ctx.contatos.get(lead.id)`. O módulo CRM tem outra regra por pessoa/tenant sobre atividades, mas não está integrado a esse caminho. Fontes: [packages/mod-imobiliaria/src/plataforma.ts:109-132](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L109), [packages/mod-imobiliaria/src/agentes-comum.ts:166-185](../../../Imob_facil/packages/mod-imobiliaria/src/agentes-comum.ts#L166), [packages/mod-crm/src/index.ts:42-50](../../../Imob_facil/packages/mod-crm/src/index.ts#L42), [packages/mod-crm/src/index.ts:148-169](../../../Imob_facil/packages/mod-crm/src/index.ts#L148).
- **Impacto:** vários pedidos da mesma pessoa não compartilham o mesmo contador; não há comprovação do teto de grupo nesse caminho. Aprovar sugestão tampouco comprova envio ou entrega.
- **Recomendação:** serviço único de orçamento de contato por pessoa no grupo; reserva e confirmação idempotentes, distinção entre solicitado/ativo/serviço, rechecagem no envio e atualização pelos eventos da Meta.

### A05 — Persistência é opt-in e está dividida em duas configurações independentes

- **Classificação:** P1; severidade alta para operação comercial; esforço M; risco condicional confirmado.
- **Evidência:** `IMOB_REPOSITORIO=postgres` controla imobiliária; sem ele há arquivo GCS ou memória. `GRUPO_REPOSITORIO=postgres` controla dados/fiscal/integrações/acesso/automação; sem ele esses registros são memória. Usuários usam `registros("acesso")`. Fontes: [apps/api/src/catalogo.ts:45-58](../../../Imob_facil/apps/api/src/catalogo.ts#L45), [apps/api/src/catalogo.ts:74-81](../../../Imob_facil/apps/api/src/catalogo.ts#L74), [apps/api/src/servidor.ts:116-120](../../../Imob_facil/apps/api/src/servidor.ts#L116).
- **Impacto:** configurar apenas a persistência do acervo não torna usuários e automações duráveis. Reinícios podem descartar estado dos módulos ainda em memória. Não foi verificado quais opções estão ligadas em produção.
- **Arquivo de piloto:** serializa todo o estado e escreve em lotes de dois segundos; o hook de resposta registra erro de gravação, mas preserva a resposta. Não é uma transação durável por pedido. Fontes: [packages/mod-imobiliaria/src/repositorio-arquivo.ts:56-110](../../../Imob_facil/packages/mod-imobiliaria/src/repositorio-arquivo.ts#L56), [apps/api/src/servidor.ts:382-397](../../../Imob_facil/apps/api/src/servidor.ts#L382).
- **Recomendação:** perfil de produção explicitamente persistente, validação no startup e readiness separado da simples disponibilidade HTTP; teste de reinício e restauração. GCS pode continuar útil para demonstração de instância única, com limite de uso documentado.

### A06 — Barramento em memória não garante integração durável

- **Classificação:** P1; severidade alta ao fechar integrações; esforço G.
- **Evidência:** servidor instancia `BarramentoMemoria`; a classe adiciona evento a array e chama tratadores sequencialmente. Não há confirmação durável/replay nesse caminho. A gravação do lead acontece antes da publicação. Fontes: [apps/api/src/servidor.ts:36-38](../../../Imob_facil/apps/api/src/servidor.ts#L36), [packages/modulo-sdk/src/eventos.ts:24-41](../../../Imob_facil/packages/modulo-sdk/src/eventos.ts#L24), [packages/mod-imobiliaria/src/index.ts:300-313](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L300).
- **Impacto:** após introduzir consumidores, falha entre gravação e consumo pode deixar lead sem oportunidade; falha de consumidor pode ocorrer depois de o lead já ter sido salvo. O histórico de eventos também cresce na memória do processo.
- **Recomendação:** outbox transacional, idempotência do consumidor, política de repetição e observabilidade; NATS declarado na infraestrutura não substitui uma implementação efetivamente ligada.

### A07 — Funil combina períodos diferentes e não é conversão de coorte

- **Classificação:** P1 para decisão de marketing; severidade média/alta; esforço M.
- **Evidência:** a rota de indicadores filtra buscas e leads por `desde`, mas soma `imovel.visualizacoes` acumuladas de todos os imóveis visíveis. O contador aumenta por consulta do detalhe, sem timestamp de evento nessa coluna. `funilSite` divide as quantidades sucessivas. Fontes: [packages/mod-imobiliaria/src/plataforma.ts:409-448](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L409), [packages/mod-imobiliaria/src/repositorio-pg.ts:249-255](../../../Imob_facil/packages/mod-imobiliaria/src/repositorio-pg.ts#L249), [packages/mod-imobiliaria/src/index.ts:425-438](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L425), [packages/mod-imobiliaria/src/inteligencia.ts:164-181](../../../Imob_facil/packages/mod-imobiliaria/src/inteligencia.ts#L164).
- **Impacto:** taxa de pedido por visualização pode parecer pior à medida que o contador histórico cresce; saída de imóveis da vitrine altera o universo. Etapas calculadas por status atual não demonstram a passagem histórica de uma mesma coorte.
- **Recomendação:** eventos de visualização e transição com data, janelas consistentes e definição explícita de sessão/usuário/lead; separar “volumes operacionais” de “conversão”. Não usar essas taxas atuais como CAC, ROI ou taxa real de fechamento.

### A08 — Atribuição UTM e contagem de procura têm perda de informação

- **Classificação:** P2; severidade média; esforço P/M.
- **Evidência:** o formulário lê UTM exclusivamente da URL no momento do envio. Não há nessa função persistência da origem de entrada. Já o registro de busca deduplica por site+filtros por 30 segundos, sem sessão, usuário ou texto na chave. Fontes: [apps/site-imobiliaria/src/components/FormularioPedido.tsx:31-35](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L31), [apps/site-imobiliaria/src/components/FormularioPedido.tsx:72-84](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L72), [packages/mod-imobiliaria/src/index.ts:460-485](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L460).
- **Impacto condicional:** se a navegação remover os parâmetros, a origem não chega ao pedido. Buscas iguais feitas por pessoas distintas em curto intervalo são agrupadas como uma. O indicador mede registros deduplicados, não visitantes nem volume exato de demanda.
- **Recomendação:** política de atribuição first/last touch com retenção proporcional, identificador de evento para deduplicar retries e definição documentada da métrica de procura. Medir também clique no WhatsApp sem pressupor que isso é mensagem entregue.

### A09 — SEO depende do JavaScript; fallback devolve HTML genérico para URLs desconhecidas

- **Classificação:** P1/P2 para aquisição orgânica; severidade média/alta; esforço M/G.
- **Evidência:** metadados e JSON-LD são inseridos em `useEffect`. O servidor entrega `index.html` no fallback de GET, sem renderizar o imóvel nem definir 404 para rotas de conteúdo desconhecidas. Sitemap/robots estão implementados separadamente. Fontes: [apps/site-imobiliaria/src/lib/seo.ts:4-24](../../../Imob_facil/apps/site-imobiliaria/src/lib/seo.ts#L4), [apps/api/src/servidor.ts:351-379](../../../Imob_facil/apps/api/src/servidor.ts#L351), [apps/api/src/servidor.ts:283-307](../../../Imob_facil/apps/api/src/servidor.ts#L283), [packages/mod-imobiliaria/src/index.ts:841-860](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L841).
- **Impacto inferido:** previews sociais que não executam JavaScript podem receber metadados genéricos; maior dependência de renderização do buscador; risco de soft-404. Não foi feita consulta ao Search Console, indexação ou tráfego, portanto não se afirma perda medida de ranking.
- **Recomendação:** renderizar/pré-renderizar páginas públicas, canonical por imóvel e páginas de busca selecionadas, respostas 404/410 apropriadas e redirecionamento de URLs antigas. Validar HTML recebido sem JS e compartilhamento real.

### A10 — WhatsApp e portais ainda não fecham o ciclo de entrega e retorno

- **Classificação:** P1 para automação comercial; severidade alta de expectativa de produto; esforço G.
- **Evidência:** catálogo marca WhatsApp como não conectado; faltam aplicação, webhook e fila. O feed é considerado localmente válido por gerar XML contendo `ListingDataFeed`; o próprio catálogo ressalva XSD/publicação/captação não verificados. Fontes: [packages/mod-integracoes/src/index.ts:125-136](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L125), [packages/mod-integracoes/src/index.ts:164-170](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L164), [apps/api/src/catalogo.ts:107-112](../../../Imob_facil/apps/api/src/catalogo.ts#L107).
- **Distinção operacional:** aprovação de sugestão de mensagem registra nota e pode avançar status, mas o trecho não chama a API da Meta. Fontes: [packages/mod-imobiliaria/src/plataforma.ts:231-243](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L231), [packages/mod-imobiliaria/src/agentes.ts:69-78](../../../Imob_facil/packages/mod-imobiliaria/src/agentes.ts#L69).
- **Impacto:** “aprovado”, “aberto no WhatsApp”, “enviado” e “entregue” podem ser confundidos; lead de portal precisa entrar por caminho adicional.
- **Recomendação:** estados separados e auditáveis, integração oficial, assinatura de webhook, idempotência, retorno de entrega e opt-out; homologação do feed e deduplicação de leads externos.

### A11 — Moderação de IA é opcional mesmo em rotas marcadas como moderadas

- **Classificação:** P1 antes de expor atendimento automatizado; severidade alta condicional; esforço P/M.
- **Evidência:** `CerebroIA` só considera uma rota moderada quando o sinalizador e a dependência `moderar` existem. `criarModuloIA` fornece a dependência apenas se o serviço guarda estiver configurado. Fontes: [packages/mod-ia/src/cerebro.ts:130-150](../../../Imob_facil/packages/mod-ia/src/cerebro.ts#L130), [packages/mod-ia/src/index.ts:182-192](../../../Imob_facil/packages/mod-ia/src/index.ts#L182).
- **Impacto:** ausência de configuração não bloqueia a rota; ela segue sem moderação. Quando o serviço configurado falha, existe tratamento para revisão humana, o que é positivo e diferente de ausência total.
- **Recomendação:** contrato de disponibilidade para rotas externas, explicitar modo sem guarda e garantir que consumidores respeitem `exigeAprovacao`/`bloqueado`, em vez de transportar apenas `.texto`. O adaptador de síntese retorna somente texto/modelo/provedor/fontes, sem propagar esses campos: [apps/api/src/automacao.ts:12](../../../Imob_facil/apps/api/src/automacao.ts#L12), [apps/api/src/automacao.ts:39-50](../../../Imob_facil/apps/api/src/automacao.ts#L39). Nesse caso o uso é gerencial interno, não evidência de envio automático a cliente.

### A12 — Uso/custos de IA não são uma contabilidade confiável na configuração atual

- **Classificação:** P2; severidade média; esforço M.
- **Evidência:** configuração de ambiente retorna `precos: {}`; o cálculo retorna zero sem preço cadastrado. Usos e gastos mensais são arrays/maps em memória. Há seleção de principal/reserva e suporte a limite mensal, mas isso não basta para medir gasto real nesse bootstrap. Fontes: [packages/mod-ia/src/index.ts:163-198](../../../Imob_facil/packages/mod-ia/src/index.ts#L163), [packages/mod-ia/src/cerebro.ts:109-127](../../../Imob_facil/packages/mod-ia/src/cerebro.ts#L109).
- **Impacto:** custo exibido como zero pode significar preço ausente; reinício perde histórico local. Não há evidência de custo efetivo ou economia de IA.
- **Recomendação:** distinguir “desconhecido” de zero, persistir uso com preços versionados e reconciliar com a fonte de cobrança. Restringir provedores à política do produto: o código aceita provedores externos quando variáveis existem, embora `CLAUDE.md` restrinja novas integrações pagas fora do GCP. Fontes: [packages/mod-ia/src/index.ts:75-92](../../../Imob_facil/packages/mod-ia/src/index.ts#L75), [CLAUDE.md:64-68](../../../Imob_facil/CLAUDE.md#L64).

### A13 — Existem dois grafos e os nós de outras empresas no operacional são marcadores

- **Classificação:** P2; severidade média de consistência; esforço M/G.
- **Evidência:** `/plataforma/grafo` consulta `api.imobiliaria.admin.plataforma.grafo`; a montagem usa acervo, pedidos, buscas e sugestões e injeta ótica/construtora como próximas fases. `mod-dados` oferece outro grafo, importação idempotente, ontologia, origem e exportação JSON-LD. Fontes: [apps/site-imobiliaria/src/plataforma/Grafo.tsx:31-38](../../../Imob_facil/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L31), [packages/mod-imobiliaria/src/plataforma.ts:596-620](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L596), [packages/mod-dados/src/index.ts:43-129](../../../Imob_facil/packages/mod-dados/src/index.ts#L43), [packages/mod-dados/src/grafo.ts:17-59](../../../Imob_facil/packages/mod-dados/src/grafo.ts#L17).
- **Impacto:** a aparência do grafo pode sugerir integração de grupo maior que a conectada; os dois contratos podem evoluir divergentes. O frontend avisa que ótica e construtora entram depois, reduzindo esse risco de interpretação: [apps/site-imobiliaria/src/plataforma/Grafo.tsx:203-215](../../../Imob_facil/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L203).
- **Recomendação:** manter a visualização operacional como recorte derivado do grafo canônico, separar nós “conectados” de “planejados” e ligar cada alerta a ação/resultado verificáveis. Não tratar grafo visual como motor de recomendação comprovado.

### A14 — Escala da busca e do grafo está limitada pelo carregamento completo

- **Classificação:** P2; severidade média futura; esforço M/G; gargalo potencial, sem benchmark.
- **Evidência:** busca pública carrega todos os imóveis visíveis e filtra/calcula mercado em memória. `listarImoveis` não pagina. Grafo da interface calcula ForceAtlas2 com 260 iterações em `useMemo`. O grafo canônico lê todos os nós/arestas/lotes antes de limitar o retorno a 1.000 nós. Fontes: [packages/mod-imobiliaria/src/index.ts:388-411](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L388), [packages/mod-imobiliaria/src/repositorio-pg.ts:179-193](../../../Imob_facil/packages/mod-imobiliaria/src/repositorio-pg.ts#L179), [apps/site-imobiliaria/src/plataforma/Grafo.tsx:90-99](../../../Imob_facil/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L90), [packages/mod-dados/src/grafo.ts:155-204](../../../Imob_facil/packages/mod-dados/src/grafo.ts#L155).
- **Impacto inferido:** crescimento de acervo/grupo pode aumentar CPU, memória, transferência e bloqueio de interface. Não se afirma lentidão atual.
- **Recomendação:** medir com acervos maiores, filtros e paginação no banco, projeções pré-calculadas de mercado e subgrafos paginados; layout em worker quando os dados justificarem.

### A15 — Segurança de acesso tem bons controles, mas configuração e escopo precisam evoluir

- **Classificação:** P1/P2; severidade média/alta condicional; esforço M.
- **Pontos positivos:** scrypt com sal, comparação constante, resposta de usuário sem hash, proteção do último administrador, auditoria e revogação por versão. Fontes: [apps/api/src/usuarios.ts:36-70](../../../Imob_facil/apps/api/src/usuarios.ts#L36), [apps/api/src/usuarios.ts:102-174](../../../Imob_facil/apps/api/src/usuarios.ts#L102), [apps/api/src/servidor.ts:153-157](../../../Imob_facil/apps/api/src/servidor.ts#L153).
- **Limites:** HMAC usa segredo aleatório por processo se variável não existir; sessões expiram em 12 horas. Limite de login é um `Map` por IP em processo. Cabeçalhos de tenant/permissão são aceitos em ambiente diferente de `production`, tornando a configuração correta de ambiente parte da fronteira de confiança. Fontes: [apps/api/src/acesso.ts:17-39](../../../Imob_facil/apps/api/src/acesso.ts#L17), [apps/api/src/servidor.ts:159-181](../../../Imob_facil/apps/api/src/servidor.ts#L159), [apps/api/src/servidor.ts:337-343](../../../Imob_facil/apps/api/src/servidor.ts#L337).
- **Escopo:** habilitação de módulos é global da instalação, não contrato por tenant consultado a cada chamada; permissões dos perfis não incluem CRM/Pessoas/Core nem administração IA. Isso pode ser limitação deliberada do piloto, mas impede interpretar o catálogo de módulos como recursos já acessíveis ao administrador padrão. Fontes: [apps/api/src/servidor.ts:29-34](../../../Imob_facil/apps/api/src/servidor.ts#L29), [apps/api/src/servidor.ts:100-143](../../../Imob_facil/apps/api/src/servidor.ts#L100), [apps/api/src/servidor.ts:310-318](../../../Imob_facil/apps/api/src/servidor.ts#L310).
- **Recomendação:** configuração obrigatória de segredo em produção, limitação distribuída conforme escala, matriz de papéis por recurso e escopo de empresa/tenant, recuperação de acesso e MFA conforme perfil de clientes. Não foi comprovada vulnerabilidade criptográfica nem quebra de RLS.

### A16 — LGPD tem mecanismos reais, mas “anonimizar” e “sem dado pessoal” são afirmações mais fortes que o código

- **Classificação:** P1/P2; severidade média/alta; esforço M/G; exige revisão do ciclo de dados.
- **Evidência positiva:** opt-in de grupo separado, autorização de contato obrigatória, exportação, guarda e pseudônimo na auditoria. Fontes: [apps/site-imobiliaria/src/components/FormularioPedido.tsx:142-151](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L142), [packages/mod-imobiliaria/src/titular.ts:23-88](../../../Imob_facil/packages/mod-imobiliaria/src/titular.ts#L23).
- **Limites rastreados:** “anonimização” substitui telefone por SHA-256 truncado sem segredo e preserva o registro. Isso é pseudonimização determinística, não comprovação de anonimização irreversível. A rota elimina campos de leads, mas não percorre sugestões/eventos históricos; portanto a pesquisa não comprova eliminação de todas as cópias derivadas. Fontes: [packages/mod-imobiliaria/src/titular.ts:23-25](../../../Imob_facil/packages/mod-imobiliaria/src/titular.ts#L23), [packages/mod-imobiliaria/src/titular.ts:48-60](../../../Imob_facil/packages/mod-imobiliaria/src/titular.ts#L48), [packages/mod-imobiliaria/src/plataforma.ts:670-703](../../../Imob_facil/packages/mod-imobiliaria/src/plataforma.ts#L670), [packages/modulo-sdk/src/eventos.ts:27-35](../../../Imob_facil/packages/modulo-sdk/src/eventos.ts#L27).
- **Texto livre:** registro de busca aceita e persiste texto livre com `trim`, apesar do comentário “sem dado pessoal”; não há nesse caminho remoção de documentos/telefones digitados pelo visitante. Fonte: [packages/mod-imobiliaria/src/index.ts:460-485](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L460).
- **Recomendação:** inventário de dados derivados e retenção, política específica para pesquisas livres, exclusão/desidentificação coerente e nomenclatura precisa. As regras jurídicas citadas pelo código não foram validadas externamente e não representam parecer jurídico desta pesquisa.

### A17 — Gate de testes falha por expectativa antiga do catálogo de agentes

- **Classificação:** P1 para entrega; severidade média; esforço P para investigar/alinhamento, sem correção realizada.
- **Evidência executada:** `env -u TESTES_INTEGRACAO pnpm verificar` falhou em `autonomia.test.ts:122`, `expected 16 to be 6`. O catálogo atual lista 16 identificadores e a montagem do grafo adiciona todos. Fontes: [packages/mod-imobiliaria/src/autonomia.test.ts:114-127](../../../Imob_facil/packages/mod-imobiliaria/src/autonomia.test.ts#L114), [packages/mod-imobiliaria/src/agentes-comum.ts:10-27](../../../Imob_facil/packages/mod-imobiliaria/src/agentes-comum.ts#L10), [packages/mod-imobiliaria/src/grafo.ts:125-140](../../../Imob_facil/packages/mod-imobiliaria/src/grafo.ts#L125); check C03.
- **Interpretação:** divergência de teste/catálogo, não prova de que o grafo deveria continuar com seis agentes. O teste para antes de suas últimas verificações de privacidade/arestas; não contar essas assertivas como executadas com sucesso nesse caso.
- **Recomendação:** confirmar intenção de produto e ajustar contrato/teste; manter assertivas de relações e privacidade, evitando substituir toda validação por mera contagem dinâmica.

### A18 — Testes ponta a ponta atuais não validam conversão, autenticação nem persistência real

- **Classificação:** P1; severidade alta de confiança operacional; esforço M/G.
- **Evidência:** Playwright usa build estático, dados demo e HashRouter. Os três testes cobrem home, listagem e abertura de detalhe, executados em desktop/celular. O transporte estático não envia pedidos. Fontes: [playwright.config.ts:3-35](../../../Imob_facil/playwright.config.ts#L3), [e2e/site.spec.ts:1-24](../../../Imob_facil/e2e/site.spec.ts#L1), [apps/site-imobiliaria/src/lib/transporte-estatico.ts:140-151](../../../Imob_facil/apps/site-imobiliaria/src/lib/transporte-estatico.ts#L140).
- **Impacto:** suíte verde não provaria que um pedido chega ao corretor ou que uma sessão não atravessa tenants. O teste real de RLS é genérico e opcional, embora bem desenhado com papel não privilegiado. Fonte: [packages/db/src/rls.integracao.test.ts:9-31](../../../Imob_facil/packages/db/src/rls.integracao.test.ts#L9).
- **Recomendação:** poucas jornadas críticas contra API e banco efêmeros: pedido → painel → próxima ação; isolamento entre tenants; revogação de sessão; reinício; aprovação de automação; erro/retry de conector. Não executar esses testes contra produção.

### A19 — Deploy de teste é independente do CI e saúde não verifica dependências

- **Classificação:** P1/P2; severidade média/alta condicional; esforço M.
- **Evidência:** deploy dispara por push no main/manual em workflow separado, sem dependência explícita do resultado de CI; o passo final consulta `/saude`. Essa rota devolve `ok: true`, módulos e contagem de ferramentas, sem consulta ao banco. Fontes: [.github/workflows/deploy.yml:12-31](../../../Imob_facil/.github/workflows/deploy.yml#L12), [.github/workflows/deploy.yml:73-82](../../../Imob_facil/.github/workflows/deploy.yml#L73), [apps/api/src/servidor.ts:82-86](../../../Imob_facil/apps/api/src/servidor.ts#L82).
- **Limite:** proteção de branch/environment pode impor controles adicionais; não foi consultada. Não se afirma que versão reprovada foi implantada.
- **Outras diferenças:** CI declara Node 22, Docker usa Node 26; migrations copiadas/aplicadas cobrem imobiliária e módulos novos, sem demonstrar nesse fluxo a preparação completa de Core/Pessoas/CRM. Fontes: [.github/workflows/ci.yml:26-42](../../../Imob_facil/.github/workflows/ci.yml#L26), [Dockerfile:3-31](../../../Imob_facil/Dockerfile#L3), [apps/api/src/servidor.ts:39-71](../../../Imob_facil/apps/api/src/servidor.ts#L39).
- **Recomendação:** promover artefato do commit aprovado, alinhar runtimes e criar readiness de dependências críticas; testar bootstrap completo em banco vazio antes de ativar CRM de grupo.

### A20 — Validações arquiteturais passam, mas não comprovam todos os limites declarados

- **Classificação:** P2; severidade baixa/média; esforço P/M.
- **Evidência:** check encontrou zero violações em 197 módulos/634 dependências. Entretanto, a regra de não entrar no `src` de outro pacote tem origem limitada a `packages/`, enquanto o transporte estático em `apps/` importa diretamente arquivos de `packages/mod-imobiliaria/src`. Fontes: [.dependency-cruiser.cjs:22-29](../../../Imob_facil/.dependency-cruiser.cjs#L22), [apps/site-imobiliaria/src/lib/transporte-estatico.ts:8-13](../../../Imob_facil/apps/site-imobiliaria/src/lib/transporte-estatico.ts#L8); check C04.
- **Impacto:** aprovação do check não equivale a comprovação completa de encapsulamento. Migração/refatoração interna pode quebrar o protótipo.
- **Recomendação:** entrada pública própria para regras utilizáveis no navegador e cobertura do trilho coerente com a política desejada, sem simplesmente ampliar exclusões para manter o check verde.

### Achados positivos relevantes para a comparação

- **RLS e transações existem de verdade:** tenant fixado localmente na transação; políticas com `FORCE ROW LEVEL SECURITY`; testes com papel não superusuário. A tabela de roteamento de site é uma exceção explícita sem RLS, e a resposta pública remove tenant/empresa/token/hosts. Fontes: [packages/db/src/conexao.ts:18-37](../../../Imob_facil/packages/db/src/conexao.ts#L18), [packages/mod-imobiliaria/migrations/0001_imobiliaria.sql:4-12](../../../Imob_facil/packages/mod-imobiliaria/migrations/0001_imobiliaria.sql#L4), [packages/mod-imobiliaria/src/index.ts:167-169](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L167), [packages/db/src/rls.integracao.test.ts:9-90](../../../Imob_facil/packages/db/src/rls.integracao.test.ts#L9).
- **Automação não é apenas um botão de IA:** máquina de estados, hash de plano, chave de idempotência, histórico, reserva e estado incerto para recuperação de execução não idempotente. Fontes: [packages/mod-automacao/src/motor.ts:5-35](../../../Imob_facil/packages/mod-automacao/src/motor.ts#L5), [packages/mod-automacao/src/motor.ts:131-165](../../../Imob_facil/packages/mod-automacao/src/motor.ts#L131), [packages/mod-automacao/src/motor.ts:211-229](../../../Imob_facil/packages/mod-automacao/src/motor.ts#L211).
- **Fiscal distingue intenção de confirmação:** emissão exige persistência/configuração; falha de envio gera estado incerto e orienta consulta da mesma referência; produção pede permissão adicional. Fontes: [packages/mod-fiscal/src/documentos.ts:239-303](../../../Imob_facil/packages/mod-fiscal/src/documentos.ts#L239), [packages/mod-fiscal/src/index.ts:82-92](../../../Imob_facil/packages/mod-fiscal/src/index.ts#L82).
- **Priorização comercial explicável:** próxima ação vencida, primeira resposta, proposta parada, confirmação de visita e falta de responsável. O código ressalva que ausência de atualização não comprova ausência de conversa. Fonte: [packages/mod-imobiliaria/src/decisoes.ts:15-113](../../../Imob_facil/packages/mod-imobiliaria/src/decisoes.ts#L15).
- **Comparação de preço com amostra mínima:** mediana de imóveis do mesmo grupo/bairro, excluindo o próprio imóvel e exigindo pelo menos quatro outros comparáveis. É comparação do acervo, não avaliação oficial de mercado externo. Fonte: [packages/mod-imobiliaria/src/mercado.ts:28-59](../../../Imob_facil/packages/mod-imobiliaria/src/mercado.ts#L28).

## 3. O que reaproveitar, como priorizar crescimento e quais verificações sustentam o diagnóstico?

### Candidatos concretos para a unificada

Não copiar a árvore inteira sem comparação de contratos. Priorizar capacidades abaixo e transportar os testes relevantes, corrigindo antes os limites identificados.

| Recurso | Valor para o cliente brasileiro | Fonte a comparar/reaproveitar | Condição de adoção |
|---|---|---|---|
| Busca por intenção e filtros | Menos fricção para quem descreve bairro, quartos e orçamento em linguagem cotidiana | [packages/mod-imobiliaria/src/index.ts:397-403](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L397), `packages/mod-imobiliaria/src/linguagem.ts` | Preservar filtros visíveis e fallback quando a intenção não é entendida; não vender como compreensão universal |
| SAC/Price e qualificação por bolso | Conversa comercial orientada à capacidade de pagamento | [packages/mod-imobiliaria/src/financiamento.ts:3-85](../../../Imob_facil/packages/mod-imobiliaria/src/financiamento.ts#L3) | Avisos de estimativa e limites explícitos; taxas configuráveis e validadas |
| Formulários e encomenda | Captar demanda mesmo quando falta oferta e separar intenção de visita/proposta/captação | [apps/site-imobiliaria/src/components/FormularioPedido.tsx:11-109](../../../Imob_facil/apps/site-imobiliaria/src/components/FormularioPedido.tsx#L11), [packages/mod-imobiliaria/src/index.ts:212-229](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L212) | Consumidor CRM idempotente, rastreio de origem e persistência garantida |
| Próxima ação com evidência | Evitar pedido esquecido e orientar rotina do corretor | [packages/mod-imobiliaria/src/decisoes.ts:15-113](../../../Imob_facil/packages/mod-imobiliaria/src/decisoes.ts#L15), [packages/mod-imobiliaria/src/index.ts:581-660](../../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L581) | Responsável real e eventos de conclusão; não tratar atualização como contato entregue |
| Procura versus oferta | Direcionar captação para imóveis procurados e não encontrados | [packages/mod-imobiliaria/src/inteligencia.ts:133-153](../../../Imob_facil/packages/mod-imobiliaria/src/inteligencia.ts#L133) | Corrigir semântica de contagem e associar procura a resultado comercial |
| Indicador de m² por bairro | Apoiar triagem e argumentação comercial explicável | [packages/mod-imobiliaria/src/mercado.ts:28-59](../../../Imob_facil/packages/mod-imobiliaria/src/mercado.ts#L28) | Fonte/amostra/data exibidas; evitar confundir preço anunciado com preço de transação |
| Usuários e revogação | Equipe com permissões e auditoria individual | [apps/api/src/usuarios.ts:38-174](../../../Imob_facil/apps/api/src/usuarios.ts#L38) | Persistência de acesso, segredo estável e revisão da matriz de permissões |
| Camada de dados com proveniência | Explicar de onde vieram entidades e relações do grupo | [packages/mod-dados/src/grafo.ts:17-73](../../../Imob_facil/packages/mod-dados/src/grafo.ts#L17), [packages/mod-dados/src/grafo.ts:82-153](../../../Imob_facil/packages/mod-dados/src/grafo.ts#L82) | Escopo de dados pessoais e consentimento; resolver duplicidade com grafo operacional |
| Motor de automações | Retomada, auditoria e controle de efeitos externos | [packages/mod-automacao/src/motor.ts:5-165](../../../Imob_facil/packages/mod-automacao/src/motor.ts#L5), [apps/api/src/automacao.ts:139-197](../../../Imob_facil/apps/api/src/automacao.ts#L139) | Autorização vigente, fila persistente e observabilidade; evitar execução em query |
| Recibos e estados fiscais | Formalizar documentos sem declarar falsamente emissão/autorização | [packages/mod-fiscal/src/index.ts:42-100](../../../Imob_facil/packages/mod-fiscal/src/index.ts#L42), [packages/mod-fiscal/src/documentos.ts:279-329](../../../Imob_facil/packages/mod-fiscal/src/documentos.ts#L279) | Homologação municipal, contrato do provedor e reconciliação; não prometer financeiro completo |
| Gestão do titular | Exportação, avaliação de guarda e trilha operacional | [packages/mod-imobiliaria/src/titular.ts:27-88](../../../Imob_facil/packages/mod-imobiliaria/src/titular.ts#L27) | Revisar base legal, retenção e exclusão das cópias derivadas |
| Transporte estático | Demonstração comercial sem backend | [apps/site-imobiliaria/src/lib/transporte-estatico.ts:85-151](../../../Imob_facil/apps/site-imobiliaria/src/lib/transporte-estatico.ts#L85) | Identificação inequívoca de demo; nunca utilizá-lo para captar pedidos de produção |

### Sequência recomendada de melhoria e crescimento

Estas são propostas derivadas dos achados, não projeções financeiras. Não há dados de receita, clientes ativos, CAC ou conversão que permitam quantificar ganho.

**Etapa 1 — proteger a operação existente.** Resolver A01/A02, alinhar teste/catalogação A17, tornar explícita a persistência A05 e validar bootstrap/saúde A19. Critério sugerido: uma sessão de leitura não causa efeitos de escrita; dois tenants não compartilham aprendizado; pedido e acesso sobrevivem a reinício. Base: evidências A01, A02, A05, A17 e A19.

**Etapa 2 — fechar o ciclo comercial antes de aumentar canais.** Implementar lead → pessoa → oportunidade, responsável, próxima ação e histórico de contato unificado. Integrar WhatsApp oficial com confirmação de entrega e conciliação dos portais. Critério sugerido: cada origem gera uma oportunidade rastreável, retry não duplica e opt-out impede novo contato ativo. Base: evidências A03, A04, A06 e A10.

**Etapa 3 — medir antes de escalar aquisição.** Corrigir janelas do funil e atribuição; criar métricas de tempo até primeiro atendimento, leads sem responsável, visitas confirmadas/realizadas, propostas e fechamento, além de receita de comissão efetivamente registrada quando houver integração financeira. Critério sugerido: números reconstruíveis por eventos com data/origem e definições explícitas. Base: evidências A07–A08 e priorização implementada em [packages/mod-imobiliaria/src/decisoes.ts:46-93](../../../Imob_facil/packages/mod-imobiliaria/src/decisoes.ts#L46).

**Etapa 4 — expandir diferenciais de conversão.** Melhorar SEO público e usar procura/oferta para captação local; experimentar encomenda e qualificação por bolso em públicos brasileiros sem prometer aprovação de crédito. Medir resultados por coorte, não por quantidade de agentes ou tamanho do grafo. Base: A09 e recursos de [packages/mod-imobiliaria/src/inteligencia.ts:133-153](../../../Imob_facil/packages/mod-imobiliaria/src/inteligencia.ts#L133), [packages/mod-imobiliaria/src/financiamento.ts:33-85](../../../Imob_facil/packages/mod-imobiliaria/src/financiamento.ts#L33).

**Etapa 5 — ampliar para o grupo com contrato de dados.** Usar proveniência/ontologia e consentimento como critérios para ligar novos domínios. Não inserir receita oftalmológica no grafo de grupo. Exigir um caso de uso operacional mensurável por integração, em vez de apenas acrescentar nós e telas. Base: [packages/mod-dados/src/grafo.ts:17-59](../../../Imob_facil/packages/mod-dados/src/grafo.ts#L17), [packages/mod-crm/src/index.ts:27-39](../../../Imob_facil/packages/mod-crm/src/index.ts#L27), [CLAUDE.md:54-60](../../../Imob_facil/CLAUDE.md#L54).

### Comandos e resultados observados

Todos os comandos abaixo foram executados com diretório de trabalho `/Users/rodrigoribeirogoncalves/dev/Imob_facil`. Não houve instalação, deploy, commit/push ou conexão a banco operacional. Testes existentes usaram memória/PGlite efêmero; o teste com Docker/Postgres externo foi explicitamente desabilitado no comando de verificação. Ferramentas de check podem atualizar caches locais ignorados; nenhuma implementação foi editada.

| ID | Comando | Resultado observado | Interpretação |
|---|---|---|---|
| C01 | `git status --short` | Muitas modificações e arquivos não rastreados, inclusive módulos e arquivos novos | Diagnóstico da árvore de trabalho, não apenas do HEAD |
| C02 | `git rev-parse --short HEAD` | `0808cad` | Âncora Git, insuficiente para reproduzir sozinha a árvore modificada |
| C03a | `node --version && pnpm --version` | `v26.3.0`; `10.28.0` | Runtime local diferente do Node 22 declarado no CI |
| C03 | `env -u TESTES_INTEGRACAO pnpm verificar` | Exit 1; falha em `@plataforma/mod-imobiliaria#test` | Gate completo não passou; arquitetura/licenças não chegaram a executar nesse encadeamento |
| C04 | `pnpm arquitetura` | Exit 0; `no dependency violations found (197 modules, 634 dependencies cruised)` | Passou nas regras efetivamente configuradas |
| C05 | `pnpm licencas` | Exit 0; `Licenças conferidas em 13 workspaces.` | Passou no script local; não é nova auditoria jurídica de todos os ativos/modelos |
| C06 | `pnpm typecheck` | Exit 0; `13 successful, 13 total`; 9 em cache | Tipagem passou; parte reusou cache do Turbo |
| C07 | `env -u TESTES_INTEGRACAO pnpm --filter @plataforma/api test` | Exit 0; 4 arquivos, 12 testes passaram | Usuários, autorização de agentes, automação e migrations; não sobe o servidor HTTP completo |

Trecho essencial da saída C03:

```text
@plataforma/mod-imobiliaria:test:
FAIL src/autonomia.test.ts > grafo > liga empresa, bairros, imóveis, clientes, pedidos e agentes sem expor telefone
AssertionError: expected 16 to be 6 // Object.is equality
src/autonomia.test.ts:122:31
Test Files  1 failed | 11 passed (12)
Tests       1 failed | 106 passed (107)

@plataforma/db:test:
Test Files  1 skipped (1)
Tests       3 skipped (3)

Tasks: 19 successful, 22 total
Cached: 4 cached, 22 total
Failed: @plataforma/mod-imobiliaria#test
```

Outros resultados visíveis em C03: `mod-core` 6 testes passaram; Pessoas 11; CRM 5; Dados 8; Integrações 5; Automação 11; Fiscal 17. SDK 4 e IA 35 apareceram como logs de cache, não como nova execução nesta sessão. Não somar esses resultados como se toda a suíte tivesse terminado; o Turbo interrompeu a execução na falha. A API foi executada separadamente em C07 para cobrir a área de acesso que não havia terminado no gate.

### Limites de verificação e lacunas restantes

- Nenhum `.env` foi aberto ou gravado; nenhum segredo/configuração real de produção foi consultado. Nomes de variáveis citados vêm do código. Não são reproduzidos valores de senha, tokens ou dados pessoais nas notas.
- Não foi iniciado o servidor, pois seu startup pode aplicar migrations e carga inicial. Esse comportamento está em [apps/api/src/servidor.ts:39-71](../../../Imob_facil/apps/api/src/servidor.ts#L39).
- Não foi executado `pnpm e2e`: o fluxo compila/gera artefatos e exercita transporte estático, com pouco ganho para as lacunas integradas identificadas; a configuração do Vite também participa do carregamento de ambiente. A avaliação dessa cobertura foi por leitura, sem navegador nem inspeção visual. Fontes: [playwright.config.ts:25-33](../../../Imob_facil/playwright.config.ts#L25), [apps/site-imobiliaria/vite.config.ts:10-39](../../../Imob_facil/apps/site-imobiliaria/vite.config.ts#L10).
- Não foi executado teste de RLS com Postgres real, lint completo, build Docker, scanner de vulnerabilidades ou medição de desempenho. Não há atestado de isolamento do banco publicado, ausência de vulnerabilidades ou Core Web Vitals.
- Checks com PGlite não demonstram permissões do usuário PostgreSQL real, backups, recuperação, conexões Cloud SQL ou comportamento distribuído. O teste real de RLS fica condicionado à flag e usa papel restrito: [packages/db/src/rls.integracao.test.ts:9-37](../../../Imob_facil/packages/db/src/rls.integracao.test.ts#L9).
- Não foram chamados Meta, bancos, Focus, IBGE, BCB ou provedores de IA. Catálogo “configurado/validado localmente” não comprova credencial, contrato, homologação ou entrega externa. A separação de estados é explícita em [packages/mod-integracoes/src/index.ts:114-162](../../../Imob_facil/packages/mod-integracoes/src/index.ts#L114).
- Não foi auditada acessibilidade visual/interativa. Existem sinais positivos, como link de pular conteúdo e rótulos no grafo, mas isso não comprova navegação completa por teclado ou leitor de tela. Fontes: [apps/site-imobiliaria/src/App.tsx:53-77](../../../Imob_facil/apps/site-imobiliaria/src/App.tsx#L53), [apps/site-imobiliaria/src/plataforma/Grafo.tsx:59-75](../../../Imob_facil/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L59), [apps/site-imobiliaria/src/plataforma/Grafo.tsx:167-175](../../../Imob_facil/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L167).
- Não foram inspecionados dados brutos do acervo, arquivos de estado ou cadastros reais. Quantidades de imóveis/fotos citadas no README são documentais, não inventário recontado nesta pesquisa.
- Regras jurídicas, preços de serviços e nomes/disponibilidade de modelos presentes em comentários não foram pesquisados fora do repositório. Tratar essas afirmações como configuração/documentação local a validar, não como fatos externos certificados.
- Como a árvore está modificada e pode ser compartilhada por outros trabalhos, referências de linha representam o momento da leitura. A pesquisa não corrigiu nenhum dos achados.

### Conclusão para a síntese comparativa

O ativo mais valioso do `Imob_facil` é a combinação de **jornada imobiliária adaptada ao Brasil + regras operacionais explicáveis + fundação modular testável**. Busca por intenção, orçamento, encomenda, priorização e procura/oferta têm ligação mais direta com a rotina comercial que a simples presença de muitos agentes ou nós no grafo. Os principais impedimentos ao crescimento sustentável são o fechamento incompleto do ciclo lead/cliente/oportunidade, a medição inconsistente de conversão e lacunas de autorização/isolamento/durabilidade em caminhos específicos. Essa conclusão deriva dos fluxos e achados acima; não constitui comparação já realizada com os outros projetos nem validação da versão publicada.
