# Operação comercial integrada

**Data:** 2026-10-23 · **Situação:** especificada
**Solicitação:** próxima fase completa — oportunidades CRM, autoridade de consentimentos e limite global transacional.

## Cenários de usuário e testes

### US1 — Pedido vira oportunidade (P1)
Como atendente, quero que cada pedido identificado apareça na agenda comercial com sua pessoa, origem e próxima ação, sem recadastro.

Aceite independente: repetir e processar concorrentemente o pedido deve produzir uma oportunidade e um funil de entrada por empresa. Falha da notificação permite recuperar sem duplicação. Movimentar etapa não pode aceitar funil de outra empresa ou etapa inexistente. Pedido solicitado pelo próprio interessado não é oferta cruzada.

### US2 — Uma decisão de consentimento para os consumidores (P1)
Como titular, quero que minha revogação registrada no Cliente 360 ou no cadastro central bloqueie a oferta seguinte.

Aceite independente: a consulta central considera decisões atuais de ambas as origens, preserva empresa/finalidade, não autoriza marketing próprio de outra empresa e não ressuscita concessão anterior a uma negativa/revogação. Empate de horário favorece a decisão restritiva. Uma nova concessão explícita e posterior pode reautorizar. Ausência de base verificável bloqueia.

### US3 — Contato limitado no grupo inteiro (P1)
Como cliente, quero que contatos de empresas e canais diferentes respeitem conjuntamente quatro contatos em 30 dias e 48 horas de intervalo.

Aceite independente: duas reservas simultâneas em canais/empresas diferentes autorizam apenas uma; a mesma chave não consome duas vagas. Históricos antigos do CRM são contabilizados. No limite exato de 48 horas, novo contato é permitido; a janela de 30 dias é explicitamente aberta no início. Falha comprovada antes de envio libera reserva; resultado incerto mantém bloqueio até conciliação. Reserva pendente não expira liberando envio incerto automaticamente.

### US4 — Despacho governado e rastreável (P1)
Como operador, quero ver bloqueio explícito e poder repetir um envio sem burlar consentimento ou multiplicar contato.

Aceite independente: Canais revalida consentimento e reserva limite global antes da chamada externa; indisponibilidade de autoridade bloqueia. Confirmação de envio atualiza o histórico global. Revogação antes do retry bloqueia. Confirmação tardia por webhook reconcilia o contato. CRM usa a mesma autoridade para consulta e reserva de contatos manuais.

## Requisitos
- RF01: pedido identificado tem chave única tenant/empresa/pedido e referência à pessoa/cadastro de origem.
- RF02: criar funil de entrada apenas se ausente, com etapas aberta/ganha/perdida, próxima ação imediata e sem inventar responsável.
- RF03: preservar permissões e isolamento em rotas e serviços internos.
- RF04: manter evidências de consentimento em suas fontes, concentrando a decisão de autorização em serviço único, sem copiar tabelas entre módulos.
- RF05: decisões têm escopo de empresa quando disponíveis; concessões legadas sem empresa não autorizam marketing próprio indiscriminadamente.
- RF06: reservas e confirmações compartilham o histórico CRM do grupo e são serializadas por pessoa/tenant.
- RF07: cada chave pertence a pessoa/empresa/canal; reutilização conflitante é rejeitada.
- RF08: nenhum envio de marketing sem serviço global de limites disponível.
- RF09: não liberar resultado externo incerto automaticamente nem reenviar envio confirmado.
- RF10: manter próximo passo e motivo de bloqueio visíveis na API; não registrar telefone/email em logs/eventos derivados.

## Entidades
Oportunidade e funil existentes; pedido identificado; decisão de consentimento normalizada; contato com chave, origem, reserva, confirmação/cancelamento e instante; serviço de identidade canônica.

## Critérios de sucesso
- Um pedido entregue três vezes gera uma oportunidade.
- Dez reservas simultâneas de uma pessoa inicialmente livre autorizam exatamente uma chave distinta.
- Histórico combinado de empresas/canais bloqueia o quinto contato na janela.
- Todos cenários negativos entre tenants falham sem alteração de outro tenant.
- Revogação no C360 passa a afetar o consumidor central imediatamente, sem depender de replay de projeção.
- Gate técnico e testes de integração local aprovados com saídas registradas.

## Premissas e limites
Consolidação da leitura de consentimentos preserva fontes históricas; não é migração destrutiva. `compartilhamento_grupo` é finalidade de grupo, marketing próprio é por empresa. Unificação/separação de identidades exige consulta canônica e tratamento explícito dos históricos. Não executar contato real ou deploy. Homologação de locks entre processos em PostgreSQL externo depende de infraestrutura disponível; PGlite não comprova isso. A atomicidade pedido/outbox e receita/contrato pertencem a incrementos seguintes.
