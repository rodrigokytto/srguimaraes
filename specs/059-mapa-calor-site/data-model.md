# Modelo e contrato
Entrada: site, dias7/30/90 (validado até180), finalidade opcional e tipo opcional. Município inicial fixado em Tangará da Serra/MT para não confundir bairros homônimos.
Saída: regiões com chave normalizada do bairro, nome, centro aproximado opcional, ofertas atuais, buscas/incidências no período, sem resultado, pedidos agregados opcionais, exemplos de códigos públicos do acervo; cobertura e buscas sem bairro/cidade.
Deduplicação por id de busca e por bairro dentro da busca. Sem texto livre de busca, endereços privados ou identidades. Pedidos null quando não autorizado; zero é distinto de indisponível. Centro derivado somente de imóveis do mesmo bairro/cidade, coordenadas válidas e arredondadas.

Região também preserva fonteCentro, fonteCentroUrl e codigoBairroIbge. Fallback público não muda o cadastro e só usa correspondência nominal não ambígua. Polígonos IBGE 2022 são arquivo público estático, independente dos dados privados; falha desta camada não remove calor/lista.
