# Suprimentos inteligentes e antecipação territorial

Branch: `codex/suprimentos-sinais-20261024`. Base independente: main `47c6c5d`. Complementa a spec 026 e o PR #36 sem depender de seu merge. Estado: desenho completo e primeira vertical de comparação de cotações implementada em branch; fontes novas ainda não ativadas.

## Objetivo

Reduzir custo entregue e atrasos de materiais e transformar mudanças territoriais verificadas em estudos úteis para construtora e imobiliária. Não há garantia de exclusividade dos dados públicos: a vantagem defensável vem do histórico próprio de preço negociado, entrega real, qualidade, produtividade e decisões, combinado com os sinais públicos.

## Jornadas priorizadas e aceites

### US1 — Comparar o mesmo material entregue na obra (P1)
Comprador informa demanda, especificação, destino e necessidade, recebe comparação de ofertas equivalentes com preço total entregue, embalagem, excedente e prazo confirmado.
- Oferta de R$ menor sem frete ou prazo fica em pendências, não no topo do ranking.
- Marca/modelo distintos não são equivalentes automaticamente; aprovação técnica documentada é necessária para substituição.
- GTIN, código do fabricante e CATMAT são identificadores diferentes; nenhum substitui a análise de aplicação.
- Varejo, orçamento privado, nota histórica, SINAPI e contrato público têm naturezas separadas.
- Produto com preço ausente/zero indevido, cotação vencida, estoque insuficiente, entrega tardia ou destino distinto não concorre como compra elegível.

### US2 — Comprar na janela correta (P1)
Planejador liga demanda à etapa e consumo previsto, compara compra imediata versus parcelada, com estoque, dinheiro imobilizado e capacidade de recebimento.
- Data limite de compra vem de prazo confirmado, calendário e margem informada, não de quilometragem convertida em dias.
- Cimento/argamassa, cerâmica por lote e itens volumosos têm validade, armazenamento e compatibilidade explícitos.
- Nenhum pedido, pagamento ou alteração do cronograma é automático.

### US3 — Receber sinais territoriais úteis aos dois negócios (P1)
Gestor acompanha anúncio, protocolo, aprovação, licença, contratação, execução, conclusão e operação como fatos distintos, com data e fonte.
- Desdobro de lote não vira novo bairro; pedido de licença não vira empreendimento aprovado.
- Escola, hospital, acesso, drenagem ou novo concorrente geram hipótese de impacto, nunca valorização percentual automática.
- Oferta futura pode pressionar preços para baixo; infraestrutura também pode trazer ruído, trânsito e restrições.
- Imobiliária recebe sinal público e contexto autorizado; custos privados e dados de clientes não atravessam a fronteira.

### US4 — Aprender com as compras próprias (P2)
Direção compara preço negociado, prazo prometido/real, avaria, devolução e rendimento por material, lote, fornecedor e obra.
- Economia estimada antes do pedido é separada de economia realizada com material recebido equivalente.
- Fornecedor com pouca amostra não recebe ranking de qualidade conclusivo.
- Notas/cotações próprias ficam privadas por empresa, sem corpus público ou compartilhamento comercial automático.

## Requisitos

FR-01: catálogo de produto com marca, modelo/MPN, GTIN opcional, especificação, unidade/base, embalagem e evidência técnica.
FR-02: observação de preço datada com natureza, quantidade mínima, estoque, filial/seller e moeda; sem inferir campos faltantes.
FR-03: frete, seguro, descarga, tributos adicionais, descontos e condição de pagamento explícitos, sem dupla contagem.
FR-04: data/CEP de entrega e validade confirmados por oferta; prazo estimado permanece rotulado.
FR-05: normalizar quantidade em unidades inteiras de milésimo da base, preço em centavos e arredondar para embalagem inteira.
FR-06: controles de integração na Central, confirmação e interruptores por fonte; execução diária decide se há nova publicação a coletar.
FR-07: rastrear evidência, versão, correção, cobertura e falhas; preço/prazo nunca inventados pela IA.
FR-08: isolamento tenant/empresa/permissão em importação, propostas, cálculo, exportação e corpus.
FR-09: propagar sinais territoriais por serviço/evento declarado, sem acesso entre schemas.
FR-10: manter política de fontes, limites e licenças; bloquear coleta sem direito de acesso confirmado.

## Casos de borda

Caixa de piso vs m²; rolo vs metro; barra de aço vs kg; versões 127/220V; cobre/alumínio; diâmetro/PN; produto descontinuado; tintas com rendimento diferente; lote/calibre/tom; stock parcial; entrega fracionada; retirada no depósito; desconto só no Pix; prazo após aprovação; cotação vencida; feriado; cancelamento de licença; valores venais confundidos com vendas; ausência de geometria.

## Sucesso mensurável

Todos os itens classificados têm fórmula, dados completos e justificativa; nenhum preço de referência aparece como oferta de compra. Duas empresas não leem propostas uma da outra. Reexecutar lote não duplica observações. Comprador explica o custo entregue e a causa de exclusão sem planilha externa. Toda hipótese territorial cita evento, estágio, raio/precisão e lacunas. Medir economia realizada e entrega no prazo com uma linha de base reproduzível, sem prometer percentual de ganho.
