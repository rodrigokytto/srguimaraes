# Recompra da ótica

Estado: implementado e publicado em guimaraes-teste-00076-mil, código 132ed662, com conferência em computador e celular. A configuração/homologação das integrações externas continua pendente conforme decisão do responsável.

## Comportamento

Criar régua configurável de 12, 18 e 24 meses a partir da compra, e lembrete clínico separado somente sob finalidade lembrete_saude_visual. Cálculo de validade e leitura de receita permanecem exclusivamente na Ótica. Nenhum grau, receita, imagem ou data clínica deve sair para Cliente 360, grafo, agentes, prompts ou eventos gerais; somente tarefa autorizada com identificadores mínimos e indicação de elegibilidade sem revelar o motivo clínico.

Separar revisão clínica de promoção comercial: base para lembrete de saúde não autoriza oferta de armação. Consentimento próprio de marketing e autorização de compartilhamento entre empresas são verificados conforme o destinatário e finalidade. Revogação, compra posterior e agendamento confirmado cancelam elegibilidade futura sem apagar prova histórica.

Envio por template de utilidade aprovado quando aplicável; promoções usam categoria e consentimento próprios. Canal deve estar homologado e cumprir regras de janela e limites de contato do grupo. Tarefa precisa de responsável e revisão humana até homologação; não simular mensagem entregue. Cada etapa possui chave de idempotência e auditoria restrita. Atendimento confirma exame ou retorno; sistema não prescreve nem afirma validade clínica.

## Métrica de aceite

Taxa de retorno em 12 meses por coorte elegível; agendamentos confirmados; opt-out e duplicações evitadas. A/B de janela de lembrete com exclusão clínica e sem expor informações de saúde em métricas.

## Critérios de segurança e operação

- Tenant e empresa obrigatórios, serviço declarado entre módulos e permissões por ação.
- Tela utilizável em computador e celular, com estados vazios, falha, dependência e retentativa explícitos.
- Prova de origem, versões e motivos legíveis; decisão humana antes de ação que exige aprovação.
- Não ativar canal, banco ou provedor externo sem homologação.
