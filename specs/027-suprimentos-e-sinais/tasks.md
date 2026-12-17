# Tarefas

- [ ] T001 — Homologar termos/campos/limites de cada fonte e códigos CATMAT com amostras não vazias.
- [ ] T002 — Validar competência SINAPI e tratamento de ausência/zero antes de ranking de preço.
- [x] T003 — Implementar e testar comparador determinístico com exclusões explicadas.
- [x] T004 — Endpoint privado e tela de cotações informadas, sem compra automática.
- [ ] T005 — Homologar conectores de fornecedores consentidos e importação estruturada.
- [x] T006 — Integrar controles, cadência e orçamento de coleta à Central existente.
- [ ] T007 — Ligar demanda ao cronograma, curva ABC, estoque e consumo real.
- [ ] T008 — Otimizar cesta/frete/minímos e recebimento após baseline de uma demanda validado.
- [ ] T009 — Extrair eventos públicos sanitizados de Diário/SEMA/infraestrutura com revisão.
- [ ] T010 — Serviço/evento público mínimo para imobiliária e grafo da construtora.
- [ ] T011 — Cenários territoriais com cobertura, controles e nenhuma causalidade presumida.
- [ ] T012 — Histórico privado de compras, entregas e qualidade por empresa.
- [x] T013 — Homologação local, CI, UX e integração com o PR #36.
- [x] T014 — Publicação futura autorizada com backup, candidata, revisão e reversão conferidos.

T005 depende de acesso autorizado de fornecedores. T006 foi implementada para CATMAT/compras públicas; demais fontes aguardam homologação. Os itens assinalados só representam o aceite integral, nunca uma promessa de conector ativo. O progresso real será registrado em `implementacao.md`.

T003/T004: implementados motor e tela para cotações informadas, com 18 testes de domínio/contrato. T013: validação local e UX realizadas; CI remoto e integração entre branches serão registrados em implementacao.md. T006: dois adaptadores públicos implementados e homologados por leitura real; pendente publicação/CI. T005 permanece pendente.

Publicação de 24/10/2026: grafo, suprimentos e controles das duas fontes homologadas promovidos em guimaraes-teste-00112-gap, preservando a revisão vigente. CI técnico do commit de imagem aprovado. T014 concluída: conferência visual autenticada no domínio principal em computador/celular, saúde e proteção de sessão aprovadas. Demais fontes dependem de homologação/acesso, conforme manifesto.
