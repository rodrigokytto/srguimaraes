# Modelo de dados

Reutilizar `registro_fonte`, `pessoa`, `evento` do schema Pessoas.

- Registro: empresaId da origem, sistema `imobiliaria`, idExterno=leadId, empresaTipo `imobiliaria`, nome, telefone/email normalizados. Sem contatos verificados automaticamente.
- Atendimento: tipo `atendimento`, chave `pedido:<leadId>`, referência leadId, canal `site`, ocorridoEm do evento original. Sem mensagem livre.
- Notificação: pessoaId, registroId, leadId, empresaId, tipo do pedido. Envelope com ID `pedido-identificado:<leadId>`, aggregateId=leadId, causationId do evento recebido.
- Mesmo pedido é a mesma origem; outro tenant tem identidade isolada.
