# Modelo, grafo e métricas

## Camada de suprimentos

Produto técnico → apresentação comercial/SKU → oferta do seller/filial → cotação logística para destino/quantidade → demanda da etapa → pedido aprovado → recebimento/lote → custo e desempenho realizado.

Campos-chave: marca, modelo/MPN, GTIN opcional verificado, descrição técnica versionada, aprovação de equivalência, unidade base, quantidade por embalagem, origem, seller, quantidade mínima, estoque com data, preço/validade, CEP e data de entrega, condição de pagamento, custos adicionais e evidência. Não usar NCM/CATMAT como identidade exata de produto. Não converter massa/volume/comprimento sem fator técnico validado.

Custo entregue do lote = embalagens inteiras × preço da embalagem + frete + descarga + seguro + tributos adicionais confirmados − desconto confirmado. Quantidade comprada = embalagens × conteúdo por embalagem; excedente fica explícito. Tributos já inclusos não entram novamente. Crédito tributário só entra em cenário validado pela contabilidade. Custo por unidade efetivamente necessária difere de custo por unidade comprada.

Compra por rendimento exige consumo/perdas aprovados: tinta em L/m² por demão, argamassa em kg/m² por técnica, aço por plano de corte. Não comparar classes diferentes por mera palavra-chave. Evitar atribuir custo logístico linear em uma cesta: frete, mínimo e desconto podem depender do pedido inteiro. O primeiro simulador trata uma demanda e uma oferta completa por vez; otimização de cesta é uma fase separada.

Fronteira de Pareto futura: custo entregue, prazo, condição de pagamento e risco operacional observado. O “mais barato” é apenas entre alternativas válidas para a mesma demanda. Sem frete, estoque, validade ou entrega confirmados, mostrar pendência e custo parcial; não assumir zero ou entrega nacional.

## Conhecimento próprio que cria vantagem

- Histórico de cotações privadas, negociações e revisões, por quantidade e condição de pagamento.
- OTIF: pedidos completos e no prazo / pedidos elegíveis, com definição de data acordada e entregas parciais.
- Avaria/devolução e taxa de divergência, com amostra, lote e causa.
- Consumo real por unidade produzida e perdas por etapa; comparar mesmo padrão/projeto.
- Desvio entre prazo prometido e recebido; percentis somente com amostra e tratamento de cancelamentos.
- Economia realizada: custo de referência elegível fixado antes da decisão − custo efetivo equivalente recebido, mesma quantidade/qualidade/prazo/base. Não somar economia potencial de propostas concorrentes.
- Concentração de fornecedores, materiais críticos, estoque parado, vencimentos e exposição a atraso.

## Camada territorial e uso pelo grupo

Nós: evento público, documento mínimo sanitizado, empreendimento/fase, infraestrutura, região versionada, restrição e hipótese de impacto. Relações: localizado em, próximo de (distância/precisão declaradas), habilitado por ato, contratado por, substitui/cancela, afeta potencialmente, exige verificação.

Preservar bitemporalidade: data do fato e data em que soubemos. Guardar previsões separadas de ocorrências. Um anúncio pode nunca ocorrer; licenciamento/contratação não garantem conclusão. Coordenada aproximada não suporta raio exato de lote.

Publicar um DTO público mínimo compartilhável por serviço declarado: ID, tipo/estágio, município/bairro, localização aproximada permitida, data/precisão, fonte, evidência mínima e limitações. Imobiliária usa o DTO para contextualizar imóveis/pedidos autorizados e preparar estudos humanos. Dados privados de compradores, orçamentos, margens e cotações não acompanham o evento.

## Valorização sem falsa causalidade

Monitorar grupos comparáveis por bairro/tipologia/área/operação e períodos antes/depois, com amostra e mudança de cobertura. Preço pedido, transação verificada e valor venal são séries distintas. Registrar outros fatores (crédito, renda, oferta concorrente, infraestrutura, sazonalidade). Associar evento a variação não demonstra que ele a causou. Grupo de controle e tendência prévia só sustentam estudos mais fortes quando houver dados suficientes e revisão metodológica; nunca criar percentual de valorização por resposta de LLM.

Saída para o gestor: hipótese positiva, negativa ou mista, mecanismo possível, datas, indicadores observados e o que falta confirmar. Preço do anúncio só muda por decisão humana. Dados de emprego/energia/conectividade são contexto, não prova de comprador ou conexão disponível no lote.
