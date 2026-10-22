# Harvey comercial dentro de Automações

Integração selecionada: ethanplusai/harvey, MIT, revisão 55866a1830ea73b7d96127b10dc7ad38b838a663.

## Entrega e critérios
- Importar JSON do endpoint `/api/prospects` do Harvey, até 100 registros por lote e 200 KB. Validar lote inteiro antes de gravar; deduplicar por identificador upstream por empresa.
- Reter somente empresa, setor, fonte pública e estado upstream; descartar nomes pessoais, telefone, email, personalização e pontuação LLM.
- Não buscar URLs, executar comandos, reutilizar assinatura de IA nem iniciar campanhas.
- Confirmar evidências manualmente, pontuação determinística explicável, preparar texto editável, aprovar a versão exata. Alterar evidências ou texto invalida aprovação. Concorrência protegida por versão.
- Estados upstream contatado/respondido/reunião/encerrado bloqueiam nova abordagem nesta ponte. Não inferir consentimento de cadastro público.
- Registros e histórico por tenant/empresa em automacao.registro; permissões existentes automacao.ler/executar/aprovar. Auditoria sem conteúdo pessoal.
- Mostrar memória versus persistência e limites de integração: ponte de dados e revisão, runtime/canais/agendamento não conectados. Não declarar CRM de pedidos sincronizado.

## Cenários
1. Operador importa lote, confere origem e aprova evidências. Pontuação explica cada critério.
2. Aprovador revisa texto; edição posterior remove aprovação. Versão antiga retorna conflito.
3. Outro tenant/empresa não acessa os registros. Consulta não escreve; operador não aprova.
4. Reimportação não sobrescreve revisão local; rejeita lote inválido atomicamente.
