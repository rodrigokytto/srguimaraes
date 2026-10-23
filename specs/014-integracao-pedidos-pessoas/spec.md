# Especificação: pedidos imobiliários no Cliente 360

**Criada em:** 2026-10-22
**Situação:** especificada para implementação incremental
**Solicitação:** iniciar o desenvolvimento completo do diagnóstico, priorizando qualidade e integração comercial.

## Cenários do usuário e testes

### História 1 — Interessado identificado sem recadastro (P1)
Como atendente, quero encontrar no Cliente 360 o interessado que enviou um pedido à imobiliária, com referência ao pedido original.

**Valor:** elimina a transcrição manual e preserva a origem.
**Teste independente:** receber um pedido sintético e consultar o cadastro e a linha do tempo.

1. Dado um pedido válido, quando recebido, então há um registro de origem correspondente à empresa e ao pedido.
2. Dada a repetição do mesmo pedido, quando reprocessado, então não há outro cadastro de origem nem outro evento de atendimento.
3. Dado um pedido de outro tenant, quando processado, então não altera o cadastro do primeiro tenant.

### História 2 — Identidade e consentimento preservados (P1)
Como responsável pelo atendimento, quero preservar conflitos de identidade e decisões de consentimento.

**Teste independente:** receber dois pedidos com telefone compartilhado e decisões distintas.

1. Telefone não verificado não deve ser promovido a identidade forte.
2. Consentimento de atendimento não equivale a autorização de marketing ou oferta entre empresas.
3. Reprocessar pedido antigo não reaplica autorização sobre revogação posterior.

### História 3 — Continuidade para outros módulos (P2)
Como gestor, quero um vínculo verificável entre pedido, pessoa e cadastro de origem para que a oportunidade comercial possa ser criada por integração posterior.

**Teste independente:** observar a notificação de identificação, sem nome, telefone ou e-mail.

1. A notificação contém somente identificadores e contexto comercial mínimo.
2. Uma falha na identificação permanece visível para recuperação, sem falsa confirmação de integração.

### Casos de borda
- Pedido duplicado após revogação de consentimento.
- Telefone compartilhado por pessoas diferentes.
- Empresa ou identificação obrigatória ausente.
- Consumidor indisponível e reprocessamento.
- Pedido recebido antes da inicialização do serviço.
- Conteúdo de saúde em texto livre: não copiar a mensagem para o cadastro ou histórico.

## Requisitos

- **RF01:** identificar por empresa, sistema de origem e pedido, preservando o vínculo com pessoa.
- **RF02:** reutilizar as regras de revisão de identidade existentes.
- **RF03:** registrar um atendimento por pedido, idempotentemente.
- **RF04:** não importar consentimento de marketing a partir do consentimento de atendimento.
- **RF05:** não regravar consentimentos no replay. A autoridade única de consentimento será uma entrega própria.
- **RF06:** publicar a identificação com IDs opacos, sem contatos, documentos ou mensagem livre.
- **RF07:** falha deve permitir nova tentativa e não ser silenciosamente ignorada.
- **RF08:** preservar isolamento por tenant e empresa em todas as operações.

### Entidades
- Pedido: solicitação original e contexto da imobiliária.
- Registro de origem: identidade de um cadastro no sistema da empresa.
- Pessoa: identidade revisável do interessado.
- Atendimento: fato comercial vinculado ao pedido.
- Notificação de identificação: vínculo mínimo para integrações posteriores.

## Critérios de sucesso
- Repetir cada pedido de teste três vezes produz um registro de origem e um atendimento.
- Nenhum dado de contato aparece na notificação de identificação.
- Nenhuma concessão de marketing é criada automaticamente por esse fluxo.
- Tenant distinto permanece isolado nos cenários negativos.
- Falha simulada permite recuperação sem duplicar cadastro ou atendimento.

## Premissas e limites
- Reutilizar o cadastro e a revisão de identidade existentes.
- A empresa vem do pedido validado pela imobiliária; nome comercial deve ser fornecido pela origem.
- A criação automática da oportunidade no CRM, autoridade única de consentimentos e atomicidade domínio/outbox são incrementos dependentes, não considerados entregues por esta especificação.
- Não importar retroativamente registros reais sem procedimento de migração autorizado.
