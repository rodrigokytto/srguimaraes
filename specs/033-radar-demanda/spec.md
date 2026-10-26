# Radar de demanda regional e grafo
Pedido: antecipar demanda de casas e construção em TGA e região e cruzar com os grafos existentes.

## Critérios
- Segmentos por critérios estruturados; texto livre, nomes e contatos ficam fora da projeção.
- Eventos de busca não são pessoas únicas. Repetição do mesmo ID é eliminada; paginar/ordenar não cria segmento novo.
- Separar período atual e anterior, encomendas abertas, pedidos encerrados e inventário publicado disponível (reservado não atende oferta livre).
- Pontuação operacional explicável, sem probabilidade de compra. Evidência, data, amostra, pendências e próxima ação por segmento.
- Isolamento tenant/empresa na consulta e na função pura; pedidos somente com permissão própria.
- Grafo liga demanda a cidade, bairro e imóveis compatíveis; contexto da construtora somente com permissão, em grafo regional, sem transferir identidades.
- Censo, SINAPI e PNCP conservam referências e cobertura próprias. Caged, alvarás e transações permanecem lacunas explícitas até integração comprovada.
- Nenhuma mensagem, coleta externa, compra, preço ou aprovação alterada por consulta.
