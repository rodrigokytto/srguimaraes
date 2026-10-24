# Métricas e decisões

Todas as métricas retornam valor ou indisponível, unidade, natureza, período, filtros, tamanho da amostra, cobertura, data de atualização, versão da regra e evidências. Ausência de dados nunca vira zero. Indicadores abaixo são definições propostas, não resultados de mercado já calculados.

| Pergunta | Definição | Limite obrigatório |
|---|---|---|
| Quantos alvarás por ano? | Contar identificadores de atos emitidos no período, segregando novas obras, reforma, renovação e cancelamento | Alvarás não são imóveis nem unidades |
| Quantas obras concluídas? | Contar fases/obras com conclusão física comprovada e data do evento | Não usar previsão como conclusão |
| Quantos habite-se? | Contar atos e separadamente unidades/área abrangidas, descontando substituições | Ocupação licenciada não é entrega de chaves |
| Quantas entregas? | Fases/unidades com evidência explícita de entrega no período; próprias via serviço interno | Cobertura observada, não total municipal presumido |
| Qual oferta futura? | Soma de unidades previstas conhecidas de fases não entregues, por janela e produto | Desconhecidos separados; não somar total do empreendimento com suas fases |
| Quanto se pede? | Mediana e quartis de oferta deduplicada dentro da mesma operação, produto, base de área e período | Anúncio não é venda; mesma URL não infla amostra |
| Quanto se vende? | Distribuição de transações verificadas por natureza e data, com cancelamentos separados | ITBI declarado, avaliação tributária e registro não são a mesma medida |
| Qual produto vende mais? | Contagem de unidades vendidas verificadas por tipologia e período na população conhecida | Sem transações: somente mais anunciados/financiados na amostra |
| Qual liquidez? | Taxa de absorção = vendas líquidas verificadas / estoque comercial disponível no início + entradas no período | Somente universo reconciliado; sumiço de anúncio não é venda |
| Nossa participação? | Nossas unidades vendidas / unidades vendidas do universo reconciliado | Sem universo completo, participação na amostra, com lacunas |
| Nosso desempenho? | Prazo real vs planejado, custo real vs orçamento, margem e desvio por etapa, fornecidos pelo módulo | Custo público/SINAPI não é orçamento completo de nossa obra |

## Bairros e competitividade

Mostrar dimensões independentes antes de um ranking: transações verificadas, preço observado, oferta anunciada, oferta futura licenciada, infraestrutura pública e desempenho próprio. Não produzir um “bairro aquecido” por narrativa de IA.

Regra inicial proposta: ranking de transações exige ao menos 10 registros válidos por grupo e cobertura comparável em dois períodos; isto é um limiar operacional configurável, não garantia estatística. Para grupos menores, exibir “amostra insuficiente”. Privacidade pode exigir agregação ainda maior. Bairro sem dado transacional não concorre em ranking de vendas. Exibir mudanças de cobertura que invalidam comparação.

Grupos comparáveis: município/bairro, operação venda ou locação, casa/apartamento/terreno/comercial, novo/usado quando comprovado, fase, faixa de área e base de área. Não misturar terreno e área construída. Exibir quantos registros foram excluídos e por quê. Outliers são sinalizados com regra versionada, nunca apagados silenciosamente.

## Séries temporais

Ano atual é parcial. Comparar YTD com mesmo dia de corte e disponibilidade; publicação atrasada exige janela de maturação. Mapear bairro por versão geográfica do fato, oferecendo agregação compatível entre versões. Não anualizar um trimestre automaticamente. Separar estoque em uma data de fluxo durante um intervalo.

## Oportunidades e cenários

- Oferta futura concentrada em uma tipologia: verificar diferenciação de produto e prazo; não concluir excesso sem demanda.
- Mudança de preço pedido em grupo estável: sinal de reposicionamento observado; não alegar queda do preço efetivo de venda.
- Infraestrutura pública contratada/próxima: acompanhar execução, localização e prazo; não prometer valorização.
- Custo próprio acima do orçamento ou referência comparável: investigar composição, BDI, frete, padrão e data antes de recomendar.
- Terreno candidato: comparar área, preço pedido, restrições documentadas, oferta futura e cenário financeiro; viabilidade urbanística depende de conferência profissional.

Cada oportunidade contém regra, fatores, evidências, confiança da extração (não probabilidade de lucro), lacunas, impacto estimado com premissas e tarefa interna. Sem envio comercial automático.

Cenário financeiro usa motor determinístico existente: receita prevista, distratos, impostos, terreno, construção, BDI, despesas comerciais, cronograma e custo de capital informado. Exibir sensibilidade de preço/custo/prazo, fluxo de caixa e versão das premissas. Nenhuma taxa ou regime tributário é inventado pela IA.
