# Prospecção empresarial de Tangará da Serra

## Pedido
Incluir fontes de potenciais clientes de TGA, com evidências, atualização automática e encaminhamento ao CRM, preservando produção e sem abordagens comerciais automáticas.

## US1 — Descobrir empresas (P1)
Como operador, quero acompanhar estabelecimentos de TGA por API pública, com situação, atividade, bairro e datas. Minha Receita é provedor comunitário dos dados abertos da RFB, não API oficial nem dado em tempo real. Busca municipal paginada experimental; 429/403 não serão contornados. Página válida fica salva atomicamente e cursor permite retomada. Cobertura parcial sempre explícita. Contatos pessoais, QSA, CPF, capital e dados de saúde não são persistidos.

## US2 — Qualificar (P1)
Quero filtrar ativos por atividade/bairro, ver motivo objetivo, pendências e enviar um sinal à Central de negócios. Registro não comprova interesse ou autorização de contato. Deduplicar por estabelecimento CNPJ, tenant e empresa. Não criar pessoa automaticamente. Exclusão de prospecção é reversível, auditada e não é desfeita pela coleta.

## US3 — Operar e explicar (P2)
Quero habilitar/pausar pela Central de integrações, ver última tentativa, data da base e cobertura; rotina autenticada existente executa a descoberta diariamente. Agente consulta resumo e recomenda ação com regras determinísticas; sem renda ou intenção inferida. Grafo exibe empresa e evidência com origem e data, sem dados dos sócios. Não produz alerta vermelho com cadastro empresarial.

## Aceite
Isolamento tenant/empresa; paginação completa/parcial, cursor repetido, erros, rate limit e concorrência; dados de outra cidade recusados; dados extras descartados; opt-out preservado; CRM idempotente e sem pessoa; projeção no grafo com permissão; interface responsiva. Fontes PNCP/obras existentes continuam separadas e não tornam fornecedor de fora em empresa local.
