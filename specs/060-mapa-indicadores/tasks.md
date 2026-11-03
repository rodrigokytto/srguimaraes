# Tarefas
## Fundação
- [x] T001 Registrar especificação e pesquisa em specs/060-mapa-indicadores/.
## US1 — Recortes
- [x] T002 [US1] Testar múltiplos tipos, preços, quartos e intervalo em packages/mod-imobiliaria/src/mapa-site.test.ts.
- [x] T003 [US1] Implementar contrato e agregação em packages/mod-imobiliaria/src/mapa-site.ts e plataforma.ts.
## US2 — Indicadores e flags
- [x] T004 [US2] Implementar métricas por bairro e comparação em packages/mod-imobiliaria/src/mapa-site.ts.
- [x] T005 [US2] Implementar controles, flags, ranking e detalhes em apps/site-imobiliaria/src/plataforma/MapaSite.tsx, MapaCalor.tsx e mapa-site.css.
## US3 — Rankings
- [x] T006 [US3] Distribuição por tipo e disponibilidade comercial explícita em apps/site-imobiliaria/src/plataforma/MapaSite.tsx.
## Validação
- [x] T007 Testar cinco formatos em e2e/pwa/mapa-site.spec.ts; executar pnpm verificar e registrar resultado em specs/060-mapa-indicadores/validacao.md.
Dependências: T001 → T002 → T003 → T004 → T005 → T006 → T007. Pesquisa de contrato pode ocorrer independente da leitura de UI. Estratégia: completar recortes antes de visualizações; sem publicação concorrente.
