# Contratos de eventos

## Entrada: imobiliaria.lead.recebido
Envelope padrão do SDK. Dados obrigatórios: leadId e empresaId UUID, tipo não vazio, nome e telefone. empresaNome opcional para compatibilidade com eventos anteriores, fallback `Imobiliária`. email opcional/nulo. Demais campos existentes não são copiados automaticamente.

## Saída: pessoas.pedido.identificado
Versão 1. Dados: pessoaId, registroId, leadId, empresaId e tipo. Sem nome, telefone, email ou consentimento. ID do envelope estável por pedido; tenant faz parte do escopo de persistência.

Consumidor deve validar entrada, falhar explicitamente em payload inválido e ser idempotente. Notificação não significa contrato criado nem autorização de oferta cruzada.
