# Grafo imobiliário e seleção cadastral por nome

Pedidos de 30/10/2026: ampliar detalhes de imóveis e compras de Tangará da Serra e substituir a digitação de códigos por busca de nome nas telas cadastrais.

## Seleção cadastral

Componente comum com busca por nome, escolha explícita e identificador interno preservado. Alterar o texto da busca deve limpar a seleção anterior; respostas atrasadas não podem selecionar outra pessoa. Campos obrigatórios não aceitam texto sem seleção. Respeitar tenant, permissões e reset do formulário. Nomes iguais precisam mostrar contexto e permitir conferir o cadastro. Não criar pessoa, acesso, consentimento ou operação automaticamente ao selecionar.

Crédito e portal usam clientes já vinculados à operação, sem confundir ID de acesso ao portal com ID canônico de pessoa. Análise de crédito, documentos, ótica e construtora usam o cadastro de pessoas. Fiscal mantém a busca fiscal própria por empresa, complementando apenas seletores locais ainda sem pesquisa. Nenhuma ampliação de permissões.

## Grafo

Ligar imóvel a bairro/município e a contrato de compra e venda confirmado da própria operação, com fonte e data. Preço anunciado, valor contratual, base de ITBI e preço registrado são medidas distintas. Confirmação operacional de contrato não comprova registro de titularidade nem proprietário atual.

Comprador nominativo somente na consulta privada de contrato da própria operação, com acesso cadastral e do portal e auditoria. Não incluir nomes, CPF, contatos ou patrimônio pessoal no grafo genérico, exportação ou corpus de IA. Não inferir compradores a partir da base UISA, anúncio retirado, nome parecido ou endereço.

Dados externos: somente anúncios públicos e indicadores agregados com cobertura comprovada. Em 30/10/2026 o portal municipal indicado pela Prefeitura respondeu 403; nenhum contorno foi tentado. A série histórica completa de transações de TGA continua sem fonte aberta homologada. Preparar pedido técnico agregado via SIC sem enviá-lo automaticamente. Preservar specs/049 e 057.

## Aceite

Testes de seleção/reset/resposta atrasada, empresa/tenant/permissões, layout 390/820/1280, vínculo contratual explícito, separação de valores, ausência de nomes no grafo e zero compradores inventados. Sem migration aplicada alterada, envio comercial, merge próprio ou publicação automática. Sem novo fornecedor/serviço; correção de dependências transitivas identificadas pelo CI está documentada em `seguranca-dependencias.md`.
