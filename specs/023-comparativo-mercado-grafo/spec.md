# Comparativo de mercado no grafo

Pedido (23/10/2026): no grafo da plataforma (`/plataforma/grafo`), ao clicar num bairro, num imóvel ou na empresa,
mostrar as nossas unidades e as disponíveis no mercado no mesmo padrão, comparando valores, o máximo de
especificações parecidas, custos do proprietário e tudo o mais que for possível. Empresa regional de Tangará da
Serra (MT): comparar com toda a região, só com dados públicos e abertos, atualizados uma vez por dia.

## Aceite
- Clicar num nó `imovel`, `bairro`, `empresa` ou `grupo` abre o comparativo abaixo do grafo, sem sair da tela.
  Outros nós dizem quais têm comparativo.
- **Imóvel:** até 12 anúncios do mercado no mesmo padrão (mesma operação e tipo, mesma cidade; mesmo bairro conta
  mais), com nota de semelhança 0–100 explicada campo a campo (bairro, área ±30%, quartos, suítes, banheiros,
  vagas). Tabela lado a lado: preço, preço/m², área, quartos, suítes, banheiros, vagas, condomínio, IPTU,
  tempo anunciado, queda de preço e link público da fonte.
- **Faixa de mercado:** mediana, 1º e 3º quartis do m² com tamanho da amostra; posição do nosso imóvel (abaixo,
  dentro ou acima da faixa) e faixa de preço equivalente. Com menos de 3 comparáveis, diz "amostra insuficiente"
  e não estima.
- **Custos do proprietário (comprador):** ITBI (lei municipal), escritura e registro (tabela de emolumentos MT
  vigente), total de aquisição, parcela estimada do financiamento (taxa média do Banco Central, 80% financiado,
  360 meses, Price), IPTU e condomínio informados e custo mensal total. Custo de reposição da construção pelo
  custo médio do m² do SINAPI/IBGE (MT). Cada valor cita a fonte, a referência e a data; estimativa nunca é
  apresentada como orçamento ou proposta.
- **Bairro:** por tipo e operação, nossas unidades × mercado (quantidade, mediana do m², participação nossa na
  oferta), nossas unidades acima/abaixo da faixa, rendimento bruto de aluguel quando houver venda e locação no
  mesmo padrão e evolução da mediana nos últimos 90 dias (índice diário).
- **Região:** ranking de bairros e cidades do radar pela mediana do m², por tipo e operação, com amostra.
- **Insights** em linguagem simples, com o número que os sustenta (ex.: "Seu CA2615 está 18% acima da mediana do
  m² de 7 casas parecidas no Centro").
- Atualização: os anúncios seguem a coleta diária do radar (06:20, America/Cuiaba); juros do BCB e custo SINAPI
  entram na rotina diária; o índice de mercado é gravado uma vez por dia. A tela mostra a data de cada fonte.
- Só dados públicos e abertos ou de uso permitido: nada de contorno de robots, login, cookie ou anti-robô; dados
  pessoais de anunciantes não são lidos nem guardados.
- Leitura exige `integracoes.ler`. Sem dado de saúde.

## Fora do escopo
- Avaliação formal (laudo NBR 14653), preço de venda efetivado (ITBI por transação não é aberto em Tangará) e
  valor venal do cadastro municipal.
