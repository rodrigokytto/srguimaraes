# Recomendação de propostas com IA e aprovação humana

Comparação por solicitação, sobre propostas reais, sem aproveitar percentuais ou laudos fictícios do analisador de demonstração.

Plano: pontuação reproduzível (custo total incluindo frete, prazo e existência de anexos), pesos visíveis; modelo recebe somente códigos temporários, números e indicadores, sem nomes, contatos ou conteúdo dos arquivos. Saída fechada validada contra os cálculos e códigos elegíveis. Explicações geradas por evidências conhecidas; nenhuma afirmação livre de conformidade documental. A IA considera existência de anexos, não atesta conteúdo, validade jurídica ou equivalência técnica. A equipe precisa baixar e conferir os documentos antes de aprovar. Essa limitação aparece na tela.

Recomendação exige resposta real de modelo com identificação, tempo e custo; falha/bloqueio não é apresentada como análise concluída. Reutilizar Cérebro com tarefa específica estruturada, sem modificar moderação de copiloto/atendimento.

Fluxo: analisar → conferir anexos, equivalência e custo final → aprovar com justificativa e identidade da sessão → gerar pedido interno por ação separada. Sem envio ao fornecedor, pagamento, NF ou compromisso automático. Aprovação e pedido vinculados ao hash do conjunto de propostas/anexos e às versões; mudança de dados invalida a aprovação. Pedido idempotente por solicitação, isolamento por tenant/empresa e auditoria. Chamadas de modelo fora da transação.

Validação: regras e rejeição de JSON/IDs/números indevidos; custos/prazos/documentos; indisponibilidade do modelo; alteração concorrente; autorização e isolamento; duplicidade; UI e regressão de convite/proposta. Homologar chamada real com registros técnicos sem valor comercial antes de promover. Preservar revisão ativa, manter reversão e não misturar outras entregas.
