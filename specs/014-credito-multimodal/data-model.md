# Modelo
Simulação: modalidade, valor solicitado, custos financiados, juros mensais, prazo, renda, compromissos, limite interno. Saída: principal, prestação, total, custo acima do líquido, taxa anual equivalente, renda necessária e cenários. Não persistida.
Dossiê: acrescenta emprestimo_pessoal, capital_giro e consignado; mantém estados e revisão existentes.
Conector Mercado Pago: credencial referenciada, ambiente e vínculo por cliente/id/valor/vencimento. Conciliação usa chave idempotente existente.
