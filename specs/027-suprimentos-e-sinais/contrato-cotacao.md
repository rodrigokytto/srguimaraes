# Contrato para conexão com preços, estoque e entrega

## Registro comercial completo

Cada observação deve indicar fonte e natureza (anúncio, proposta privada, nota própria ou referência pública), ID/versão, fornecedor/filial/seller, município/UF, marca, modelo, código do fabricante, GTIN quando existente, especificação e unidade base. CATMAT e NCM são classificações auxiliares. Registrar conteúdo de embalagem, mínimo/múltiplo, quantidade máxima confirmada e data da confirmação de estoque.

Proposta para a obra: quantidade/lote, CEP de destino, preço bruto e descontos com condições, frete, descarga, seguro, tributos adicionais, condição/data de pagamento, validade, data ou intervalo de entrega e grau de confirmação. Prazo em dias úteis precisa de calendário, evento inicial (aprovação, pagamento, fabricação) e cutoff. Não converter em data garantida sem esses dados. Estoque e prazo não confirmados tornam a proposta pendente.

Versão inicial implementada: campos mínimos para um produto idêntico e uma entrega integral, com pagamento à vista ou 30 dias em grupo separado; custos adicionais somados e confirmados pelo operador. Não armazena cotações, não converte marcas/produtos nem calcula crédito fiscal. O modelo ampliado acima orienta os conectores futuros.

## Conectores futuros

1. Parceiro local: CSV/JSON/API autorizado pelo estabelecimento, somente catálogo/estoque/preço/logística. Segredo no cofre, nunca nesta conversa ou no navegador. Permissão da plataforma de e-commerce não implica permissão da loja.
2. Loja nacional: preço por seller e SKU + simulação permitida por quantidade/CEP, sem criar carrinho persistente/pedido, login de pessoa ou bypass. Guardar parâmetros e instante; frete de cesta não é soma arbitrária de itens isolados.
3. Fabricante/distribuidor: ficha técnica pública e proposta por lote, mínimo e janela; sem cotação, preço fica desconhecido.
4. Compras.gov/SINAPI: referências em conjunto separado; nunca promovidas automaticamente a ofertas compráveis.
5. Nota MT: consulta cadastrada/convênio permitido; não automatizar tokens pessoais nem assumir API aberta.

## Operação na Central de Integrações

Antes de habilitar: responsável, origem, campos, direitos, escopo, orçamento e frequência confirmados. Cada fonte tem interruptor, ultima publicação/coleta e indicadores de rejeição. Cotação logística exige destino/quantidade autorizados; só transmitir o mínimo necessário ao parceiro. Cache inclui SKU/seller/quantidade/CEP/condição, vigência e versão. Propostas privadas isoladas por tenant/empresa; não reutilizar cache de comprador diferente.

Recuo para 429/5xx; 401/403 e schema incompatível pausam para revisão. Zero/placeholder, campo monetário malformado, origem incerta ou unidade incompatível são rejeitados, sem virar preço baixo. Parse de NF-e próprio futuro deve desabilitar entidades externas, limitar arquivo e excluir compradores/documentos de pessoa física do corpus analítico.

## Pedido de cotação — conteúdo preparado, não enviado

Solicitar a fornecedores aprovados a mesma lista técnica, marca/modelo, unidade, lote por etapa e janela de recebimento. Pedir preço para a quantidade, embalagem/mínimo, estoque confirmado, validade, condições de pagamento, custos completos até o destino, quem descarrega e data/condições de entrega. Solicitar documento referenciável e restrições de substituição/lote. O CEP e os dados da obra só seguem após autorização para contatar o fornecedor.

## Sinais compartilhados

A imobiliária pode receber eventos públicos de infraestrutura/empreendimentos pelo serviço declarado, com estágio, data e limites. Não recebe cotações privadas, margens, compradores ou histórico de negociação da construtora. Qualquer uso de dados de clientes depende das permissões e consentimentos existentes.
