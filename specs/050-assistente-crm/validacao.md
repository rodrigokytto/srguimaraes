# Validação — assistente do CRM

Em 28/10/2026, com dados fictícios e sem alteração de produção:

- `pnpm verificar`: tipos, testes do monorepo, arquitetura e licenças aprovados.
- Domínio/router: 16 testes, incluindo isolamento, versão ultrapassada, conclusão preservada, ausência de duplicação, encerramento, configuração por empresa, ocultação e bloqueio de tarefas de versão antiga mesmo com rotina desligada, resposta bloqueada/inventada e permissão `ia.usar`.
- Jornada nova em navegador: computador e Pixel 7 aprovados; habilitar rotina, salvar, gerar tarefas, reorganizar, concluir, recarregar e desabilitar.
- Regressão do portal, gestão, construtora e documentos privados: 10 testes aprovados nos dois tamanhos, incluindo a jornada nova.
- `pnpm test:prd --grep 'assistente organiza'`: PostgreSQL real local, runtime restrito, migrations/bootstrap e imagem compilada aprovados; 2 jornadas aprovadas.
- Formatação e `git diff --check`: aprovados. Não há migration ou dependência nova.

A ordenação por modelo foi validada com adaptador controlado nos testes. A chamada ao modelo real e a ativação da rotina de uma empresa em produção ainda exigem homologação na candidata. Não se afirma IA ativa por haver apenas configuração: cada tarefa identifica a origem efetivamente usada. Sem modelo/permissão, moderação ou resposta inválida, permanecem critérios estruturados.

Esta entrega cobre tarefas internas de atendimento imobiliário e captação/construtora vinculadas à ficha. Não conclui toda a visão de CRM autônomo: coleta externa, enriquecimento de identidade, envio, agenda externa e propostas comerciais continuam sob seus fluxos existentes. Não há decisão de crédito automática nem uso de receita óptica.

O PR deve ser encadeado à consolidação #64, ainda aberta, preservando a base já publicada. Não aprovar nem fazer merge pelo próprio agente.
