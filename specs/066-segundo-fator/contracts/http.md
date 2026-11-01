# Contratos de segundo fator

Todas as respostas de segurança têm Cache-Control no-store. Rotas pessoais exigem sessão vigente e revalidam tenant/site/usuário/versão no serviço. Nenhuma entrada aceita escolher outro usuário.

- GET /painel/segundo-fator: somente disponivel, ativo e recuperacoesRestantes.
- POST /painel/segundo-fator/preparar: senhaAtual (1 a 200 caracteres); confirma senha e retorna chave de cadastro e prazo. Não substitui fator ativo.
- POST /painel/segundo-fator/confirmar: codigo (6 dígitos); ativa preparação válida, retorna dez codigosRecuperacao uma vez e token renovado. Códigos não ficam em armazenamento do navegador.
- POST /painel/segundo-fator/desativar: senhaAtual e codigo (até 32 caracteres); prova com fator existente e revoga versões anteriores; retorna token renovado.
- POST /painel/entrar: contrato existente mais codigo opcional (até 32 caracteres). Credencial ou fator incorreto responde genericamente 401, sem distinguir conta existente/protegida; limitação de rede existente permanece e contenção por conta é persistente no serviço: oito senhas erradas ou cinco fatores inválidos levam ao bloqueio temporário de quinze minutos, em contadores próprios.

Falhas pessoais: 401 sem sessão, 400 entrada inválida/ação não concluída, 429 para bloqueio de tentativas, 503 quando cofre/persistência necessária indisponível. Revalidar senha/versão antes de alterar. Não registrar conteúdo da requisição nem chave de preparação. Desativar não recebe perfil/id de terceiros.
