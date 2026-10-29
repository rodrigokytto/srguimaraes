# Grafo estratégico da construtora

## Objetivo
Aprofundar o grafo existente preservando o padrão visual compartilhado. Permitir investigar cidades, obras próprias, empresas atribuídas pelas fontes, empreendimentos, bairros conhecidos, situações e evidências. Expor contexto territorial e lacunas de cobertura para apoiar estudos de produto e contratação.

## Critérios de aceite
- Camadas independentes, busca e seleção acessível, detalhes estruturados e fontes clicáveis.
- Diagnóstico municipal com unidades observadas, completude, obras próprias e financiamento na janela original de 12 meses, sem confundir contratos com vendas.
- Fontes estratégicas verificadas com utilidade, acesso, prioridade e próximo passo; fonte pesquisada não aparece como integração ativa.
- Contexto editorial datado separado dos indicadores calculados no filtro.
- Identidades empresariais não são fundidas por nome. Sem dados pessoais, saúde ou alteração de permissões.
- Limite de 200 nós, sem arestas penduradas; detalhes tabulares completos.
- Testes de agregação parcial, filtros, fontes, limite e jornada desktop/celular.

## Plano
1. Testar projeção de diagnóstico, enriquecimento e fontes.
2. Implementar projeção pura sobre dados já autorizados, sem coleta durante leitura.
3. Ampliar detalhes e camadas; catálogo de fontes e diagnóstico territorial.
4. Verificar tipos, testes, arquitetura, licenças e navegador.

## Tarefas
- [x] Projeção e testes de domínio
- [x] Grafo e detalhes
- [x] Diagnóstico e fontes
- [x] Validação e evidências

## Validação
`pnpm verificar`: 40 tarefas aprovadas; arquitetura sem violações; licenças em 20 workspaces. Cinco novos testes de domínio e quatro jornadas Playwright desktop/celular aprovados. Biome nos dez arquivos alterados e análise Knip sem pendências. Capturas em entregas/cliente360-bases-abertas-20261026/grafo-estrategico (fora do código). Sem novas dependências, tabelas ou permissões.

## Publicação
Alteração desenvolvida e validada localmente. Fontes sugeridas permanecem explicitamente como integrações pendentes; curadoria editorial consultada em 26/10/2026.
