# Jornadas conectadas com evidências

**Branch**: `codex/jornadas-conectadas-20261101` · **Data**: 01/11/2026
**Estado**: especificado; implementação e publicação por fase.
**Pedido**: cinco jornadas, IA contextual e confiabilidade, com validação em produção a cada fase.

## Cenários e testes

### US1 — Hoje orientado a decisões (P1)
A equipe encontra atendimento atrasado, estoque a reconferir, dossiê com pendência e fonte com falha, priorizados por regra explícita, e abre o registro certo.
Aceite: pendência vencida aparece com motivo e origem; confirmação real remove a pendência ao atualizar; abrir um cartão não conclui ação; erro de uma fonte não vira zero nem oculta as outras áreas; perfil sem acesso não consulta a área.
Teste independente: dados fictícios de cada categoria, revisão de estoque, persistência e retorno a Hoje; navegador, teclado e telas de celular/tablet.

### US2 — Comparação e retorno (P2)
Equipe e cliente comparam preços pedidos, áreas, custos, localização, documentos e ausências. Favorito e recusa com motivo retornam à seleção privada e ao atendimento.
Aceite: mesma seleção em todas as colunas, custos desconhecidos explícitos, recusa opcional sem texto inventado, vínculo e validade respeitados.

### US3 — Grafo explicado (P3)
Terreno mostra projetos, documentos, fontes, fornecedores e oportunidades relacionados. Ligação confirmada e sugerida têm texto e estilo diferentes, motivo, origem e data. Relação sem evidência é explicitamente não confirmada.
Aceite: navegar sem arrastar, abrir origem permitida, consultar lista equivalente ao grafo e filtrar relações.

### US4 — Terreno e cenário (P4)
Selecionar terreno reaproveita dados conferidos no simulador. Variar custos, prazo, vendas e velocidade explica capital necessário e sensibilidade; documentos ausentes ficam explícitos.
Aceite: resultado invalidado ao mudar premissa, dado importado mantém origem e pode ser revisto, cenário não vira autorização urbanística.

### US5 — Formulários progressivos (P5)
Campos pertinentes ao tipo, busca em opções, estados de ausência e rascunho recuperável. Resumo aponta pendências e leva ao campo.
Aceite: ausente não vira zero, navegação não perde rascunho, conflito entre versões não sobrescreve silenciosamente.

### US6 — IA contextual com evidências (P6)
Explicar pendências, comparar ofertas, extrair documentos, apontar conflitos, explicar cenários e resumir mudanças. Toda alteração é preparada para revisão e respeita ferramentas/permissões existentes.
Aceite: afirmações com evidência ou ausência explícita; nenhuma mudança de preço/contato/negócio implícita; medição de fidelidade, custo, latência e correções; indisponibilidade do modelo mantém o fluxo por regras.

### US7 — Cobertura regional (P7)
Cobertura de 60 meses de Tangará da Serra, Nova Olímpia e Barra do Bugres, diferenciando oferta, contrato próprio e registro. Meses ausentes não são preenchidos com aproximações.
Aceite: cada célula indica fonte, competência e cobertura; somente dados efetivamente acessíveis; contratação registral continua dependência externa.

## Casos de borda
Sem permissão, módulo indisponível, erro parcial, data inválida/futura, ausência de histórico, resposta atrasada, edição concorrente, lista truncada, ausência de fonte e dados de outra empresa.

## Requisitos
- R01: pendências sempre trazem motivo, origem e ação contextual.
- R02: consultas não alteram status, não executam coleta ou contato.
- R03: escritas passam por permissão e validação existente, com autoria e concorrência.
- R04: não expor dados de saúde, contatos ou documentos privados na página inicial.
- R05: estados desconhecido, não aplicável, erro e zero confirmado são distintos.
- R06: manter filtros e contexto entre lista, grafo, comparação e cenário.
- R07: publicar uma fase por vez após testes e conferência; preservar dados, revisão e rollback.
- R08: IA usa provedores e ferramentas já permitidos; nenhuma dependência paga nova.

## Entidades
Pendência derivada, conferência de estoque, pedido, dossiê, execução de fonte, seleção privada, evidência de relação, cenário e rascunho.

## Critérios de sucesso
Todas as categorias da fase1 abrem o registro correto; toda pendência exibida tem motivo; falha parcial é visível; tarefas encerradas corretamente deixam de aparecer após atualização; jornadas funcionam por teclado e em quatro formatos, sem transbordamento de página.
As métricas de tempo de cadastro, resolução, fontes, aceitação de IA e seleção→visita serão medidas sem alegar ganho antes de comparação de períodos equivalentes.

## Premissas e limites
Reaproveitar conferência de estoque existente (sete dias), ações comerciais, documentos, seleções e simulador. Não recriar funcionalidades entregues. Publicação coordenada com uma única frente. Nenhum dado fictício em produção.
