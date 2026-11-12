# Comparação operacional de propostas

Problema verificado em produção em 12/11/2026: propostas recebidas aparecem apenas em cartões individuais.

Escopo: quadro por solicitação com fornecedor, situação, preço por item/especificação, total informado, frete/modalidade, descarga, adicionais, desconto, prazo, validade, pagamento, observações, versão e anexos baixáveis. Preservar cartões, APIs, permissões e envio existentes. Não comparar solicitações diferentes nem aprovar compras. Sinalizar proposta vencida, acesso revogado, ausência de proposta/anexo e transporte FOB sujeito à conferência. Não inferir menor custo final a partir de FOB ou custos não confirmados.

Plano: componente visual isolado com tipos derivados da API; mesma função autorizada de download. Tabela semântica em região rolável com teclado, controles com foco visível e espaço no celular. Nenhuma migração ou dependência nova.

Validação: testes antes da implementação para isolamento por solicitação, total discriminado, pendências e anexos; verificação do repositório; conferência local e em PRD. Publicação coordenada com o chat responsável, sem sobrescrever alterações concorrentes. Testes com múltiplas propostas usam dados fictícios locais; registros de produção não serão inventados para simular concorrentes.
