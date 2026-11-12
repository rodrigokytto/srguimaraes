# Comparação documental por item

## Resultado
Fornecedor declara quantidade/unidade e impostos por item, além de marca, preço e pagamento. A equipe compara lado a lado e lê evidências de PDF/imagem. Ausência permanece desconhecida. Nenhum tributo é calculado por legislação; valores são declarações do fornecedor.

## Plano
1. Contrato retrocompatível: dados antigos preservados; quantidade legada identificada como base solicitada; impostos ausentes não viram zero confirmado. Tributos acrescidos entram uma única vez no total, separados dos demais adicionais.
2. Extração versionada: itens e condições com página/trecho. Leitura anterior permanece histórica; reprocessamento explícito. Não associar itens pela ordem do PDF. Descrição idêntica ou vínculo manual auditado.
3. Confronto determinístico: quantidade, unidade, marca, preço, impostos e pagamento. Divergências retiram a proposta da recomendação; pendências explícitas e conferência da equipe. Aprovação obrigatória, sem pedido automático.
4. Interface progressiva e tabela comparativa. Confirmação explícita de tributos e pagamento na aprovação; novo hash invalida aprovações anteriores, preservando pedidos.
5. Testes de unidade, serviço, interface e modelo real; candidata sem tráfego, merge e publicação após verificar a base ativa.

## Limites
Trechos são transcrições da IA, não certificação. Não inferir equivalência de marca/unidade, alíquota, crédito fiscal, estoque, prazo financeiro nem custo de capital. Não alterar dados recebidos silenciosamente. Condições semanticamente semelhantes mas textualmente distintas exigem revisão.
