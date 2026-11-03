# Plano — jornadas conectadas

## Resumo
Fase1 entrega uma fila acionável em Hoje; fases seguintes ficam no roteiro, sem alegação de implementação. Base 9a mais consolidação em curso, recebida antes de editar runtime.

## Contexto técnico
TypeScript estrito, React18/Vite, tRPC11, Zod, PostgreSQL com RLS e repositórios existentes. Vitest e Playwright; Cloud Run com publicador único. Sem nova dependência ou migração na fase1.

## Constituição
Permissão por área; isolamento de empresa/tenant; leituras não mutáveis; sem conteúdo nominal/documental na fila; testes antes de regra; revisão humana do PR. Todos os princípios satisfeitos pelo desenho.

## Estrutura
- packages/mod-imobiliaria/src/plataforma.ts: consulta leve de pendências de estoque e pedidos, sem análise de mercado.
- packages/mod-documentos/src/index.ts: resumo mínimo dos dossiês pendentes, sem partes ou campos privados.
- apps/site-imobiliaria/src/plataforma/HojePendencias.tsx: categorias, filtros, evidências e navegação.
- apps/site-imobiliaria/src/plataforma/hoje-pendencias.ts: normalização determinística e ordenação.
- OperacaoImobiliaria.tsx: link direto por imóvel para conferir e retornar ao painel.

## Sequência
Especificação→testes de regra/permissão→consulta/normalização→tela→jornada local→verificar→PR/CI→candidata→produção→conferência e recibo. Depois US2, US3, US4, US5, US6, US7, cada uma em publicação própria.

## Desempenho
Consultar apenas áreas permitidas e metadados. Falhas isoladas. Nenhuma consulta completa de comparáveis na página Hoje. Listagem visível paginada; limites de cobertura explícitos.
