# Modelo de segundo fator

No repositório acesso, tipo segundo_fator e id igual ao usuário. RLS por tenant e vínculo explícito site/usuário. Não adicionar segredo ao registro de usuário.

Campos: site, usuarioId, ativo; pendenteCifrado e pendenteAte (10 minutos); segredoCifrado; ultimoPasso aceito; hashesRecuperacao (dez inicialmente, removidos no consumo); falhas (máximo cinco antes de bloqueio de 15 minutos), bloqueadoAte; preparado/ativadoEm quando aplicável. Estado público: disponivel, ativo, recuperacoesRestantes. Código temporal é string de seis dígitos; código de recuperação é hexadecimal normalizado de vinte caracteres. Entradas são limitadas antes de processamento.

Transições: ausente → preparação → ativo → desativado. Preparação expirada não ativa. Não substituir ativo por outra preparação sem desativação autorizada. Ativar/desativar incrementa usuario.versao e escreve auditoria sem segredos na mesma transação. Login com TOTP avança ultimoPasso; recuperação remove hash e registra uso. Uma falha persiste antes de responder erro. Tentativas e consumo são serializados por tenant em memória e PostgreSQL.

Cofre indisponível impede inscrição e entrada de fator ativo; conta sem fator mantém seu contrato. Troca de senha não remove o fator. Registro desativado não conserva segredo, pendência ou hashes antigos. Não há recuperação automática quando o usuário perdeu todos os fatores.

Tentativas de senha primária: registro separado tentativas_login por usuário, com site, falhas, início da janela e bloqueadoAte. Oito senhas incorretas bloqueiam por quinze minutos, entre instâncias. Usuário inexistente não gera registro pelo texto não confiável do login. Senha correta não libera bloqueio ainda vigente; sucesso após a janela reinicia a contagem.
