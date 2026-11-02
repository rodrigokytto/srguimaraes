# Rotas

POST /api/gestao-portal/locacao/previa e /api/gestao-portal/locacao/gerar: entrada estrita descrita em data-model.md. Ambas resolvem tenant/empresa pela sessão e site; exigem portal.gerenciar ou portal.financeiro, origem e autenticação vigentes. Prévia retorna parcelas e total, sem gravar; geração valida tudo novamente dentro de uma transação e retorna cobranças.400para dados inválidos;404para vínculo ausente;409para revisão/competência em conflito. Sem chamada a parceiro bancário.
