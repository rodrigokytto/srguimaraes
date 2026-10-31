# Plano — mapa de calor

## Resumo e contexto
React18/TypeScript, tRPC existente, Leaflet1.9.4 BSD-2-Clause com importação dinâmica apenas ao abrir o mapa. Sem plugin externo de calor: camada canvas própria, escala relativa e pontos de seleção por bairro. Agregação pura em mod-imobiliaria; endpoint protegido por imobiliaria.ler, pedidos só com imobiliaria.lead.ler. Reutiliza repositórios existentes (RLS), sem tabela ou migração nova.

## Constituição
Modular: função no próprio módulo, tipos inferidos via API. RLS e tenant/empresa verificados. LGPD: só agregados, sem GPS ou PII. Testes antes: função e contrato/permissões, depois E2E com dados fictícios. Licença permissiva verificada. Sem alterações em infra ou produção.

## Estrutura
packages/mod-imobiliaria/src/mapa-site.ts e mapa-site.test.ts; endpoint em plataforma.ts; apps/site-imobiliaria/src/plataforma/MapaSite.tsx, MapaCalor.tsx e mapa-site.css; integração em SitePortais.tsx; e2e/pwa/mapa-site.spec.ts.

## Desempenho e limites
Camada recalcula apenas com filtros/dados e movimento do mapa. Sem acesso a Pessoas ou locks globais. Endpoint só lê acervo/buscas/pedidos autorizados. Mapa é opcional e lista fica funcional se biblioteca/cartografia falhar. Nenhum tile em cache PWA nem download em massa.
