# Modelo da fase1
Pendência derivada: id estável com categoria, categoria estoque/pedido/documento/fonte, título, motivo, evidência, prioridade alta/normal, link interno e data quando conhecida.
Nenhuma tabela nova. Conferência e conclusão preservam autoria/estado existentes.
Estoque: estado recente/sem_conferencia/vencida/alterado; somente últimos três geram pendência. Histórico consultado até20mil, sinalizar truncamento.
Pedido: somente contexto permitido; prioridade pelo motor existente.
Dossiê: somente pendências de parecer e estado aberto; não incluir nome/partes/campos privados.
Fonte: habilitada, última tentativa e último sucesso distintos; falha e execução inconclusiva não removem evidência anterior. Ausência de execução não comprova falha.
