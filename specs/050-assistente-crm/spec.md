# Assistente operacional do CRM

Concentrar a próxima ação, pendências e tarefas internas na ficha do Cliente 360. A rotina deve funcionar ao salvar uma ficha quando habilitada por gestor da empresa, e também por comando explícito da equipe.

O motor calcula ações a partir dos campos estruturados e do acervo próprio. O Cérebro pode ordenar somente os códigos permitidos de ações com contexto mínimo: objetivo, etapa, contagens e sinalizadores. Não recebe nome, contato, documento, endereço privado, valores financeiros ou texto livre. Resposta inválida, moderação ou falha mantém organização por regras, com origem explícita. Não altera score ou elegibilidade e não concede crédito.

Execução cria tarefas internas versionadas e auditadas, idempotentes por ficha/versão/tipo. Demanda suspensa/concluída não cria tarefa; mudança de versão supera tarefas antigas pendentes. Não altera os dados ou responsável da ficha, não registra conversa realizada, não envia mensagens nem cria propostas. Revalidar versão e vínculo antes de gravar. Controle por empresa, permissões separadas de gestor, leitura e gravação; pessoa canônica com aliases.

Aceite: isolamento tenant/empresa/pessoa; rejeitar versão ultrapassada; duas execuções não duplicam tarefas; rotina desativada não executa ao salvar; habilitada organiza automaticamente a ficha salva; origem da IA identificada apenas com resposta válida; entradas livres/privadas não chegam ao modelo; ferramenta declarada; tela não reapresenta resultado de outra pessoa e mantém estados de carga/erro claros.
