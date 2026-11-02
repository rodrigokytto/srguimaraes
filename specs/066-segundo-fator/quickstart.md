# Validação de segundo fator

Usar conta fictícia e banco temporário. Nunca inscrever autenticador de teste em conta real.

1. Executar testes de segundo-fator e usuarios, depois pnpm verificar.
2. Executar pnpm test:prd com filtro de segundo fator: PostgreSQL real, duas conexões, runtime restrito e aplicação compilada.
3. Conta sem fator entra; inscrição com senha incorreta falha; preparação válida e código correto ativam; sessões antigas são recusadas.
4. Sair e entrar com senha sozinha falha; código válido permite uma vez. Duas solicitações iguais têm no máximo um sucesso.
5. Código de recuperação serve uma vez; listar usuário/estado não mostra chave nem hashes. Outro site/tenant não acessa o registro.
6. Cinco erros bloqueiam a conta temporariamente, inclusive em outra instância do serviço. Expiração permite nova tentativa sem remover o fator.
7. Desativar com senha e fator corretos revoga sessões; os códigos antigos não autenticam mais.
8. Conferir teclado, toque, foco e largura em desktop, Android e iPad/WebKit; aparelho físico continua sendo etapa de homologação própria.

Publicação: candidata e revisão exata com checks, sem inscrição real automatizada; conferência de leitura e regressão das jornadas existentes. Anexar recibo e pendências de ativação pessoal.

Antes da candidata com inscrição completa, validar a contingência compatível e o plano de retirada das tags legadas que ainda alcancem um login sem MFA. Conferir destinos e argumentos de Scheduler/Workflows para preservar as rotinas canônicas, mantendo dados, revisões e imagens. Somente runtimes com suporte ao fator ou bloqueio conservador podem permanecer roteáveis depois do corte. Testar essa condição com contas sintéticas em ambiente isolado; nunca ativar fator de teste em conta real.

Reversão: após ativação de qualquer conta, não promover imagem que ignore o registro segundo_fator. Preparar e validar revisão de retorno com suporte MFA ou bloqueio explícito de contas protegidas. O bloqueio conservador evita senha sozinha, mas exige correção posterior para restabelecer o acesso dessas contas. Não apagar fatores nem códigos como parte da reversão. A capacidade é identificada em /saude.protecoesLogin; ela indica compatibilidade, não inscrição dos usuários ou disponibilidade do cofre.
