# Atendimento contextual na central

## Objetivo
Aprofundar as prioridades com contexto acionável do mesmo negócio: registros anteriores pelo telefone normalizado, critérios explícitos de compatibilidade de imóveis e rascunho editável de resposta. Preservar a frente paralela e os módulos existentes.

## Aceite
- Exigir imobiliaria.lead.ler e validar tenant/empresa para abrir o contexto pelo ID.
- Histórico mostra snapshots dos pedidos (não inventa mensagens/eventos), até 20, com total e atualização.
- Nunca agrupar contatos inválidos/vazios; telefone compartilhado não comprova identidade, sinalizar esse limite.
- Encomenda: aplicar todos os critérios cadastrados; não afrouxar preço/bairro/características silenciosamente.
- Pedido com imóvel: alternativas só publicadas, do mesmo tipo/cidade/UF e finalidade em comum. Não inferir orçamento pela referência; explicar isso e os critérios adicionais de ordenação.
- Excluir reservados, encerrados, outra empresa/tenant e o próprio imóvel das alternativas.
- Sem perfil ou referência: pedir requisitos, sem recomendar arbitrariamente.
- Até três alternativas com justificativas factuais, total compatível e dados mínimos públicos; endereço privado e proprietários fora.
- Rascunho editável e cópia local, sem enviar contato, mudar status nem executar ação externa.

## Plano
Motor puro em atendimento-contextual.ts reutiliza atendeFiltros e normalizarTelefoneBR. Query no router existente; UI carregada apenas ao abrir um caso, com erro isolado, estados de espera e painel sem modal. Sem dependência ou migração nova. Modelos e integrações fiscais continuam com a configuração anterior.

## Tarefas
- [X] Testes antes de implementar: critérios, isolamento, privacidade e ausência de perfil.
- [X] Contexto e query autenticada.
- [X] Painel acionável com histórico, justificativas e rascunho editável.
- [X] Verificações e navegador.

## Validação
215 testes aprovados, incluindo cinco novos casos do contexto e autorização da query. Tipos, arquitetura (193 módulos), licenças em 13 workspaces e build aprovados. Navegador: encomenda fictícia até R$ 800 mil, 5 opções elegíveis, 3 apresentadas, critérios, preços, atualização, histórico e cópia sem envio. Preparação do hash inicial dos testes de usuários isolada em beforeEach, mantendo parâmetros reais de produção e todas as asserções. O caso de inicialização/reinicialização e autenticação executa três operações scrypt reais; recebe 15 segundos apenas nesse teste, pois o executor compartilhado do Git excedeu 5 segundos mesmo após separar o setup. Os parâmetros criptográficos e os prazos de autenticação do produto não mudaram.
