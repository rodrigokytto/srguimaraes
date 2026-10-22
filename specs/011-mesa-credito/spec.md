# Mesa de crédito

A equipe financeira precisa organizar operações imobiliárias e de crédito próprio, coletar documentos, comparar condições e registrar decisões sem confundir aprovação interna com concessão bancária.

## Aceite
- Rota `/plataforma/credito` substitui “Em breve”, com fila pesquisável, indicadores e dossiê.
- Cadastro vinculado a cliente ativo da empresa, produto, valores, renda, compromissos, responsável e prazo.
- Checklist documental com evidência e referência opcional a PDF privado já publicado para o cliente.
- Parecer humano, revisão por outro usuário, justificativa e controle de versão impedem autoaprovação e perda concorrente.
- Condições de várias instituições, protocolo, validade e histórico de retorno, contratação e liberação externos.
- Análise numérica é informativa: limites são premissas internas configuradas no dossiê; não são regras universais dos bancos, CET ou decisão automática.
- Toda mutação exige permissão financeira, sessão, empresa e proteção de origem. Dados ficam no schema portal com RLS e auditoria atômica.
- Sem API bancária fictícia, coleta de receita médica ou envio de dados a projetos públicos.
