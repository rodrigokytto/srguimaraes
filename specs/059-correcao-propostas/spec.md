# Correção de propostas pelo fornecedor

A equipe solicita correções de uma versão recebida, descreve divergências e define prazo individual de até 30 dias. Um e-mail individual renova o acesso, invalidando o token anterior. Pedido não é enviado automaticamente.

Solicitação idempotente e auditada; envio incerto não é repetido silenciosamente. Histórico conserva versões, condições e anexos. Reenvio usa controle de versão otimista, responde à correção e exige nova análise/aprovação; pedidos existentes permanecem imutáveis.

Plano: testes de domínio antes da implementação; rotas protegidas; formulário da equipe e portal com pendências; histórico carregado sob demanda; testes de regressão e validação autenticada antes de publicação.

Critérios: isolamento por empresa; convite revogado não reabre; token antigo inválido; versão antiga rejeitada; correção pendente impede recomendação; nova versão preserva anterior; falha de e-mail exibida; aprovação anterior não gera pedido da nova versão.
