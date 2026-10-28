# Plano

Reutilizar simulação SAC/Price e pedido transacional da imobiliária. Separar triagem determinística de concessão. Nova operação pública usa corpo POST, resolve site e imóvel no servidor e descarta os dados financeiros após responder. Frontend mantém dados só em memória e invalida resultado ao editar. Cadastro só envia o cenário que foi analisado; servidor revalida o imóvel.

Sem dependências novas, migrations ou alteração de tráfego nesta etapa. Preservar a candidata regional. As skills speckit/superpowers citadas no repositório não estão disponíveis; especificação e teste antes foram executados manualmente.
