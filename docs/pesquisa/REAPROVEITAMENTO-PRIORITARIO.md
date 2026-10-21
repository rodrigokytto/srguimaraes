# Reaproveitamento prioritário de GitHub

Verificado em 21/10/2026. O objetivo é reduzir código de infraestrutura e interface a manter, preservando as regras próprias do grupo. O catálogo `vendor/repos.tsv` já contém os dez projetos abaixo; esta pesquisa revalida os candidatos prioritários e define uma adoção concreta. Não representa dez novas integrações concluídas.

## Critérios e evidência

Foram consultados repositório oficial, estado de arquivamento, última atualização enviada (`pushed_at`), commit da branch padrão e arquivo de licença no commit exato. Os metadados estão em `revalidacao-github-2026-10-21.json`; o texto e URL de cada licença em `licencas-revalidadas-2026-10-21.json`. Todos os dez estavam não arquivados e habilitados na consulta. Número de estrelas é evidência de adoção, não de segurança, qualidade ou adequação ao domínio.

Essa é uma triagem técnica e documental. Não inclui auditoria independente de segurança, verificação completa de dependências transitivas, SLA de mantenedores ou teste de desempenho de cada candidato. Antes de cada adoção: fixar versão, conferir árvore de licenças, avisos de segurança, compatibilidade e integração em cenário representativo. Dependência do registro oficial com lockfile é preferível a copiar o repositório inteiro.

## Escolhas e ordem

| Prioridade | Repositório / licença conferida | O que resolve | Integração e limite |
|---|---|---|---|
| Implementado | [TanStack/table](https://github.com/TanStack/table), MIT | Ordenação e paginação de listas | `@tanstack/react-table` 8.21.3 fixado; aplicado ao acervo; componente reutilizável para outras listas. Não muda regras de publicação nem autorização |
| Próxima: identidade | [better-auth/better-auth](https://github.com/better-auth/better-auth), MIT | Sessões e identidade por usuário | Adaptar ao contexto tenant/empresa/permissões do SDK. Não substituir o login provisório sem migrations, revogação e teste de isolamento |
| Próxima: agenda | [schedule-x/schedule-x](https://github.com/schedule-x/schedule-x), MIT | Calendário semanal/mensal | Só depois de persistir início/fim, responsável e conflito de horário. A agenda entregue usa data/período do pedido. Validar licenças de plugins separadamente |
| Próxima: jobs | [taskforcesh/bullmq](https://github.com/taskforcesh/bullmq), MIT | Importações, OCR, notificações e reprocessamento | Worker separado, Redis, tentativas limitadas, chave idempotente e fila de falhas. Não executar trabalho longo dentro da requisição HTTP. Produto Pro fora desta seleção |
| Documentos | [pdfme/pdfme](https://github.com/pdfme/pdfme), MIT | Editor de modelos e geração de PDF | Versionar modelo por tenant, preencher no servidor e guardar trilha. Geração de PDF não equivale a assinatura digital |
| Documentos | [docling-project/docling](https://github.com/docling-project/docling), MIT no código | Extração de conteúdo e tabelas | Serviço Python isolado, arquivo privado, cotas e revisão humana. Pesos/modelos têm licenças próprias, como o README oficial ressalta |
| Construtora | [frappe/gantt](https://github.com/frappe/gantt), MIT | Visualização de tarefas, prazos e dependências | Adaptador React e API de obras próprios. Não confundir a licença do Gantt com as de outros produtos Frappe. Último push observado: 18/06/2026; manutenção mais espaçada que os demais desta triagem |
| Processos longos | [temporalio/sdk-typescript](https://github.com/temporalio/sdk-typescript), MIT | Processos que esperam eventos por dias | Introduzir quando contratos/crédito exigirem retomada durável. Exige serviço Temporal e workers; não duplicar BullMQ para a mesma responsabilidade |
| Referência de CRM | [marmelab/atomic-crm](https://github.com/marmelab/atomic-crm), MIT | Padrões de atividades, contatos e oportunidades | Usar como referência de experiência e modelagem. Não importar uma segunda arquitetura de autenticação/backend para dentro do monorepo |
| Site / geografia | [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js), BSD-3-Clause no arquivo principal | Mapa de acervo e obras | Adotar quando coordenadas, provedor de tiles e política de localização estiverem definidos. A API GitHub retorna NOASSERTION; a licença principal foi lida diretamente. Tiles, estilos e dados têm condições independentes |

## Integração entregue

`TabelaGestao.tsx` encapsula TanStack Table v8, mantendo marca e HTML semântico. Oferece ordenação, `aria-sort`, seleção de quantidade, avanço/retorno e contagem. `Imoveis.tsx` fornece colunas de imóvel, preço, situação, visualizações e qualidade do anúncio. Os dados continuam vindo de `api.imobiliaria.admin.imoveis.listar`, com autorização existente. Pacote e transitivo `@tanstack/table-core` fixados no lockfile.

A escolha pela linha v8 é deliberada: foi implementada e verificada contra a [documentação v8](https://tanstack.com/table/v8/docs/guide/pagination). Não presumir que a documentação `latest` corresponde à versão instalada. A versão selecionada não é apresentada como a mais recente ou livre de vulnerabilidades conhecidas.

## Adaptadores que faltam por domínio

- `mod-canais`: webhook Meta verificado → registro idempotente → fila → atendente/agente → envio → status e auditoria.
- `mod-documentos`: armazenamento privado → extração Docling → revisão → modelo pdfme → versão aprovada. Assinatura exige implementação separada.
- `mod-construtora`: orçamento e etapas próprios → cronograma Gantt → diário → medição aprovada → eventos financeiros.
- `mod-otica`: produtos/estoque/venda e OS próprios, com receita restrita. Nenhum repositório desta triagem entrega um ERP ótico completo.
- `mod-processos`: começar com jobs curtos; adicionar Temporal quando houver processo durável concreto, com versionamento e compensações.
- `mod-pessoas`: persistência/consentimentos existentes → API de UI → cadastro unificado → revisão de conflitos. Atomic CRM serve de referência, não de autoridade cadastral.

## Candidatos que não entram automaticamente

O projeto já estabelece licenças permissivas. [Documenso](https://github.com/documenso/documenso) apresenta núcleo AGPL; [OCRmyPDF](https://github.com/ocrmypdf/OCRmyPDF) declara MPL-2.0. A exclusão nesta proposta segue a política local do repositório, não uma afirmação de que esses projetos sejam inseguros ou proibidos para qualquer uso. Não relaxar essa política por popularidade.

Também não incorporar pacotes Enterprise/Pro por estarem ao lado de um núcleo permissivo, nem usar licença do código como evidência da licença de pesos, modelos, mapas ou dados. Os demais 168 registros do inventário anterior não foram todos revalidados nesta rodada.

## Estimativa de economia

O ganho verificável desta entrega é deixar de implementar internamente o motor de ordenação/paginação. Não há base para prometer um percentual de redução do prazo total. Para cada próxima biblioteca, comparar uma prova de integração com o custo de implementar e manter a mesma capacidade; medir esforço, dependências operacionais e testes de domínio antes de expandir a adoção.
