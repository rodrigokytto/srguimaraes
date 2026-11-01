# Retorno seguro após ativação de segundo fator

Base DD3 do portal e confiabilidade. Preserva o tratamento de documento arquivado e as demais correções publicadas. Esta revisão de contingência não oferece inscrição ou verificação de código MFA. Ela se recusa a autenticar por senha sozinha uma conta cujo registro segundo_fator esteja ativo.

Contas sem fator continuam entrando. Contas protegidas podem ficar sem novos acessos durante a contingência e exigem recuperação por uma versão com suporte completo ao fator; o retorno não apaga o registro nem reabre acesso apenas por senha. Sessões válidas continuam sujeitas à versão do usuário já verificada no runtime.

Antes de publicar MFA completo, preparar revisão de retorno com esse bloqueio ou suporte MFA completo. O operador confere SHA, imagem e capacidade /saude.protecoesLogin, incluindo preservação do arquivamento do portal. Não retornar automaticamente a 252 ou outra imagem que ignore estados persistidos. Não desativar fatores nem desarquivar documentos para facilitar reversão.

A marca segundo-fator-falha-fechada-v1 identifica o comportamento conservador, não disponibilidade de configuração, inscrição de usuários ou conclusão da onda 0.
