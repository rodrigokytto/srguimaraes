# Pesquisa de automação e agentes — 21/10/2026

A evidência versionada inclui licença informada, manutenção e commit em `automacao-repositorios-auditados.json`. Popularidade é um sinal de adoção; não comprova adequação, segurança ou disponibilidade no nosso ambiente.

| Projeto | Avaliação | Decisão nesta entrega |
|---|---|---|
| [XState](https://github.com/statelyai/xstate) | MIT, máquina de estados TypeScript | Versão 5.33.3 incorporada ao controle do ciclo de execução |
| [Temporal](https://github.com/temporalio/temporal) / [SDK TS](https://github.com/temporalio/sdk-typescript) | MIT, execução durável com infraestrutura própria | Referência para processos longos e recuperação; serviço/SDK não instalados |
| [LangGraph JS](https://github.com/langchain-ai/langgraphjs) | MIT, estados/checkpoints/interrupções de agentes | Candidato a planejamento LLM quando modelos, avaliação e operação estiverem preparados; não incorporado |
| [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) | MIT, sucessor recomendado pelo AutoGen | Avaliado; preservamos o runtime TypeScript existente sem acrescentar serviços Python/.NET |
| [BullMQ](https://github.com/taskforcesh/bullmq) | MIT no núcleo, fila Redis | Alternativa futura para volume; Redis não foi contratado/provisionado por esta entrega |
| [Kestra](https://github.com/kestra-io/kestra) | Apache-2.0 no núcleo | Avaliado para processos operacionais; serviço extra não instalado |
| [Dagster](https://github.com/dagster-io/dagster) | Apache-2.0 no núcleo | Avaliado para pipelines dos dados; serviço extra não instalado |
| [Activepieces](https://github.com/activepieces/activepieces) | MIT fora dos diretórios EE; licença comercial nos diretórios especificados | Possível aproveitamento seletivo de conectores após auditoria por pacote; nenhum código EE incorporado |
| [Mastra](https://github.com/mastra-ai/mastra) | Apache-2.0 fora de diretórios EE; raiz tem licença composta | Candidato a runtime TS; requer revisão do pacote escolhido e dependências; não incorporado |
| [n8n](https://github.com/n8n-io/n8n) | Sustainable Use License e licença Enterprise em partes | Não incorporado ao monorepo permissivo. Repositório famoso não significa MIT/Apache |

O [AutoGen informa modo de manutenção](https://github.com/microsoft/autogen) e recomenda o Microsoft Agent Framework para projetos novos. Isso foi conferido antes de selecionar dependências.

## O avanço concreto

A etapa acrescenta planos que medem, executam ferramentas existentes, conferem e registram o resultado. A máquina XState governa as transições; o armazenamento e as reservas utilizam as transações e RLS já adotadas pelo produto. Não copiamos um motor externo inteiro nem afirmamos ter instalado Temporal/LangGraph.

A biblioteca incorporada é verificável no lockfile e a lista de licenças permitidas não foi ampliada. Os planos do catálogo usam regras e ferramentas dos módulos; inteligência LLM continua dependente do provedor e da avaliação próprios. Retomada, idempotência, aprovação, permissões e medição são requisitos operacionais antes de ampliar a autonomia.
