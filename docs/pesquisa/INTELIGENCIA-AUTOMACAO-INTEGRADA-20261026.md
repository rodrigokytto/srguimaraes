# Projetos públicos para inteligência e automação do NossaGuimaraes

A próxima ampliação deve conectar documentos, dados autorizados, decisão e execução ao sistema existente. A seleção abaixo prioriza leitura de documentos, busca com fontes, agentes que retomam tarefas e acompanhamento de resultados. Não há um repositório que entregue sozinho as regras imobiliárias, financeiras e fiscais do NossaGuimaraes.

## Regra de origem do código

Por instrução do usuário em 26/10/2026, usar somente repositórios públicos. Todo candidato deve ter código acessível publicamente e licença compatível com a política do projeto. Antes da instalação, conferir o pacote distribuído, versão escolhida e dependências transitivas; para IA, conferir também as licenças dos pesos e modelos utilizados. Partes Enterprise ou fechadas ficam fora da adoção. Essa regra trata da origem dos componentes e não autoriza publicar o código ou os dados do NossaGuimaraes.

## Base atual e primeira prioridade

O sistema já possui serviços de modelos, moderação, transcrição e embeddings em `packages/mod-ia/src/servicos.ts`, além do motor XState com reservas, tentativas e aprovação em `packages/mod-automacao/src/motor.ts`. A configuração de serviços locais existe em `infra/ia/docker-compose.yml`; sua existência no código não comprova que estejam ativos na instalação de produção.

Na triagem, a memória de aprendizados e os registros de uso ficavam somente no processo. A etapa 013 implementou sua persistência no schema `ia`, com tenant, empresa, RLS e auditoria; configuração e validação estão em `docs/IA-CONFIABILIDADE.md`. Busca e agentes devem consumir apenas conteúdo autorizado para o usuário e a empresa. O motor de automação existente deve continuar controlando as ações do negócio.

## Seleção principal

| Projeto e licença lida | Aplicação no NossaGuimaraes | Integração proposta e critério para avançar |
| --- | --- | --- |
| [pgvector](https://github.com/pgvector/pgvector), PostgreSQL | Encontrar trechos de contratos, documentos e procedimentos por significado | Aproveitar Postgres e os serviços de embeddings já previstos. Criar ingestão e consulta por serviço autorizado, com fonte, versão do documento e filtro de tenant/empresa antes de retornar resultados. Verificar extensão efetivamente instalada. |
| [Docling](https://github.com/docling-project/docling), MIT no código | Extrair texto e tabelas de contratos, comprovantes e PDFs | Serviço separado recebe arquivo privado, devolve campos com página de origem e exige revisão para dados usados em emissão/pagamento. Testar documentos em português; pesos e modelos têm licenças independentes. |
| [Promptfoo](https://github.com/promptfoo/promptfoo), MIT | Medir se o assistente responde corretamente e usa as ferramentas certas | Criar conjunto fictício de perguntas, documentos e ações esperadas. Rodar contra modelos próprios, comparando acerto, fonte, recusa de acesso a outra empresa e comportamento quando uma ferramenta falha. Não exige contratar uma API de IA para esta proposta. |
| [LangGraph JS](https://github.com/langchain-ai/langgraphjs), MIT | Planejar tarefas com etapas, ferramentas e espera por revisão | Adotar em um fluxo piloto de documentos, com checkpoint persistente. O grafo propõe e chama ferramentas declaradas; permissões e decisões externas permanecem no motor operacional. Evitar um segundo catálogo paralelo de agentes. |
| [pg-boss](https://github.com/timgit/pg-boss), MIT | Executar ingestão, extração e indexação em segundo plano usando PostgreSQL | Candidato para transporte de jobs, complementar ao motor XState. Manifest consultado: 12.38.0, Node >=22.12.0; README exige PostgreSQL >=13. Validar versão fixada e licenças transitivas antes de instalar. Não substituir a fila fiscal por uma fila genérica sem manter a transação e a idempotência do documento. |
| [OpenTelemetry JS](https://github.com/open-telemetry/opentelemetry-js), Apache-2.0 | Acompanhar duração, falhas e dependências de cada execução | Correlacionar requisição, job e ferramenta com identificadores técnicos. Não registrar documentos, prompts privados, contatos ou segredos. Integrar primeiro a um fluxo piloto. |

As escolhas e a ordem são uma proposta de integração para o nosso código. As capacidades e licenças dos projetos estão nos repositórios oficiais vinculados; a árvore de dependências da versão escolhida precisa passar no verificador local, como ocorreu na revisão fiscal.

## Outras capacidades de negócio

| Projeto e licença lida | Uso proposto | Limite para a adoção |
| --- | --- | --- |
| [Splink](https://github.com/moj-analytical-services/splink), MIT | Sugerir cadastros duplicados e vínculos entre pessoas | Revisão antes de unir cadastros, preservar origem e permitir desfazer. Não usar dados da receita oftalmológica nem ultrapassar os consentimentos do grupo. |
| [StatsForecast](https://github.com/Nixtla/statsforecast), Apache-2.0 | Prever recebimentos, demanda e volume de atendimento | Primeiro medir qualidade e histórico dos dados. Comparar com previsão simples, separar empresas e apresentar intervalo/erro; não anunciar previsão de inadimplência individual como capacidade deste pacote. |
| [OR-Tools](https://github.com/google/or-tools), Apache-2.0 | Distribuir leads e montar agendas com capacidade, horários e deslocamento | Regras e restrições são próprias do NossaGuimaraes. Comparar sugestões com a operação e manter limites de contato, consentimento e disponibilidade. |
| [Node-RED](https://github.com/node-red/node-red), Apache-2.0 | Editor visual para integrações e eventos | Opcional depois do piloto. Fluxos chamam APIs autorizadas; o editor administrativo não deve ser exposto a clientes nem ter acesso irrestrito ao banco. Nós de terceiros exigem análise própria. |
| [Temporal TypeScript](https://github.com/temporalio/sdk-typescript), MIT | Coordenar processos que aguardam eventos por dias, como dossiês e financiamento | Adiar até haver processo que justifique servidor e workers próprios. Escolher responsabilidades sem duplicar pg-boss e o motor atual. A licença conferida aqui é do SDK; servidor, distribuição e extensões devem ser verificados à parte. |

## Projetos que não entram como base desta ampliação

[Microsoft GraphRAG](https://github.com/microsoft/graphrag) tem licença MIT, mas o README atual informa modo de manutenção e ausência de novas funcionalidades/PRs. Pode servir de referência de pesquisa; não é a primeira escolha para construir o novo núcleo de busca do produto.

[n8n](https://github.com/n8n-io/n8n/blob/master/LICENSE.md) utiliza Sustainable Use License e termos Enterprise em partes do código. Essa composição fica fora da política permissiva do projeto. A exclusão é uma decisão de compatibilidade com a política local; não uma avaliação geral de qualidade.

## Ordem de integração e entregas verificáveis

1. **Memória persistente e busca autorizada.** Persistir aprendizados/aprovações por tenant e empresa; implementar ingestão versionada, busca com fontes e teste de isolamento. A aprovação deve sobreviver ao reinício do servidor.
2. **Documentos e avaliação.** Conectar Docling a um conjunto fictício de contratos/comprovantes e medir extração e respostas com Promptfoo. Um campo extraído deve apresentar sua origem e passar por revisão antes de afetar dados fiscais.
3. **Um agente operacional.** Piloto: receber documento → identificar cadastro e pendências → propor preenchimento → revisar → executar ferramenta existente → acompanhar recibo/nota e entrega. LangGraph pode planejar; XState e os módulos preservam permissões, idempotência e auditoria. Retomar após reinício sem repetir uma emissão ou um envio incerto.
4. **Execução e acompanhamento.** Validar pg-boss para jobs de documentos e OpenTelemetry para o fluxo piloto. Medir tempo, falhas, tentativas e fila; não confundir entrega única de job com garantia de efeito externo único.
5. **Inteligência do negócio.** Somente com dados medidos: deduplicação assistida, previsão de recebimentos e otimização da agenda. Cada recurso precisa demonstrar ganho sobre a regra atual antes de agir automaticamente.

## Evidências e situação da pesquisa

Consulta em 26/10/2026. Treze repositórios tiveram metadados e arquivo de licença lidos; todos retornaram visibilidade pública, não arquivados e não desativados na consulta. Atividade recente não é prova de suporte ou adequação, como mostra o README do GraphRAG. O arquivo `inteligencia-automacao-github-20261026.json` registra URL, visibilidade pública confirmada, branch consultada, último push informado, licença e hash do texto lido. As URLs apontam para branches móveis; os hashes identificam o texto capturado, sem afirmar um commit fixado.

A pesquisa produziu a seleção e a ordem de integração. A execução posterior da etapa 013 entregou a base de memória persistente, sem instalar os candidatos desta lista. O avanço está documentado em `docs/IA-CONFIABILIDADE.md`. A implantação fiscal anterior foi preservada.
