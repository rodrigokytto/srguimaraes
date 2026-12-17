# Comparativo de mercado no grafo

Tela: `/plataforma/grafo`. Clique num **imóvel**, num **bairro** ou na **empresa**: o comparativo abre abaixo do
grafo. Link direto: `/plataforma/grafo?no=bairro:centro` (o id do nó). Especificação: `specs/023-comparativo-mercado-grafo`.

## O que mostra
| Alvo | Conteúdo |
| --- | --- |
| Imóvel | Para cada operação (venda, locação):<br>• faixa do m² do mercado (1º quartil, mediana e 3º quartil) no bairro, ou na cidade quando o bairro tem menos de 3 anúncios, com a posição do nosso imóvel e a faixa de preço para a área dele;<br>• até 12 anúncios do mesmo padrão lado a lado: preço, área, R$/m², quartos, suítes, banheiros, vagas, condomínio, IPTU, custo mensal, tempo no radar, queda de preço, nota de semelhança e link público;<br>• custos de quem compra (ITBI, escritura, registro), custo mensal (parcela estimada, condomínio, IPTU), custo de construir a área (SINAPI) e insights. |
| Bairro | Por tipo e operação:<br>• nossas unidades × mercado, com participação na oferta;<br>• mediana do m² nossa e do mercado e preço mediano;<br>• evolução de 90 dias pelo índice diário;<br>• posição de cada unidade nossa, rendimento bruto de aluguel e insights. |
| Região (empresa ou grupo) | Ranking de cidades e bairros pela mediana do m², por tipo e operação, com amostra; oferta por cidade e por fonte; insights. |

A **nota de semelhança** (0 a 100) soma bairro igual (30), área (até 30: ±10%, ±20% ou ±30%), quartos (15),
banheiros (8), suítes (7) e vagas (10). Campo que a fonte não informa vale zero e aparece como "sem dado".
Mesmo padrão significa mesma operação, tipo, cidade e UF, e área na mesma base, dentro de ±30%. Leilão fica fora,
porque tem análise própria no radar de leilões.

## Fontes e atualização (uma vez por dia)
| Dado | Fonte | Atualização |
| --- | --- | --- |
| Anúncios | Acervo Guimarães, Caixa MT, KCF, Denilson, OLX (respeitando robots) e feeds de parceiros autorizados | Coleta diária às 06:20 (America/Cuiaba) |
| Quartos, banheiros, vagas, condomínio, IPTU | O que o cartão público mostra (KCF: dormitórios, suítes, banheiros, vagas; OLX: quartos, banheiros, vagas, condomínio) | Junto com os anúncios |
| Índice do m² por cidade e bairro | Calculado pela plataforma com os anúncios de terceiros reobservados (mínimo de 3 por grupo) | Gravado a cada coleta diária |
| Juros do financiamento | Banco Central, SGS 20772 (taxa média PF com taxas de mercado) | Rotina diária (dado mensal) |
| Custo do m² da construção | IBGE/SINAPI, SIDRA tabela 2296, MT | Coletor `leiloes_sinapi` na rotina diária (dado mensal) |
| ITBI | Tangará da Serra, LC 22/1996, art. 37: 2%; no SFH, 1% sobre o financiado | Constante revisada quando a lei mudar |
| IPTU | LC 22/1996, art. 14: residencial de 0,3% a 0,5% do valor venal | Só referência; o valor exibido é o informado no anúncio |
| Escritura e registro | Emolumentos de MT 2026 (Provimento TJMT/CGJ 80/2025, Tabela A item 07 e Tabela C item 27) | Constante revisada todo ano |

As constantes legais ficam em `packages/mod-leiloes/src/custos-proprietario.ts` (`REFERENCIAS_CUSTO`), com a fonte e
o link de cada uma. Fora de Tangará, o ITBI usa 2% como referência e a tela marca com asterisco (lei não conferida).

## Limites
- Compara preços **anunciados**: não comprova valor de venda, não é laudo (NBR 14653) e não usa valor venal (o
  cadastro e as guias de ITBI de Tangará não são dados abertos).
- Nenhum contorno de robots, login, cookie ou anti-robô; dados pessoais de anunciantes não são lidos nem guardados.
- A parcela é Price com 80% financiado em 360 meses, sem seguros, tarifas e TR; o custo de construção é o médio do
  SINAPI, sem terreno, projetos e BDI.

## Para agentes
Ferramenta `mercado_comparar` (somente leitura, permissão `integracoes.ler`). Devolve números e textos, sem links.

Rotina diária, avisos à equipe e concorrentes: [MERCADO-AUTONOMO.md](MERCADO-AUTONOMO.md).
