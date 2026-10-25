# Marketplaces e homologação de suprimentos

## Objetivo e limites
Verificar a conexão Mercado Livre por leitura real de um anúncio e estimativa para o CEP informado, separadamente do consentimento OAuth. O teste não salva monitoramentos, não habilita agentes, não compra, não contata vendedores e não transforma estimativa em proposta confirmada. Empresa e permissões vêm da sessão. Falhas não expõem tokens nem corpo do provedor.

Adicionar a fonte pública Telhanorte: amostra diária limitada de cimento, argamassa e vergalhão; marca, SKU, unidade e preço anunciado, sem promessa de entrega em TGA. Consultar robots a cada rodada; checkout bloqueado não será acessado. Respeitar 403/429 sem evasão; preservar o último retrato em falha. Integrar ao histórico, inteligência de compras e controles existentes da Central. Nenhuma migração.

## Outras conexões verificadas em 25/10/2026
- Magalu Empresas: onboarding comercial e campanha B2B são pré-requisitos; catálogo e frete via contrato autorizado. https://institucional.magaluempresas.com.br/api-gateway-externo e https://b2b-platform-docs.luizalabs.com/introduction
- Amazon Creators API: cadastro Associates, credenciais próprias, elegibilidade e termos de exibição; não é API de compra corporativa irrestrita. https://affiliate-program.amazon.com/creatorsapi/docs/en-us/troubleshooting/error-codes-and-messages
- Magalu seller e Leroy Merlin Mirakl: gestão da loja do vendedor, não busca geral para abastecimento. https://developers.magalu.com/docs/apis/products/overview/index.html e https://portalseller.leroymerlin.com.br/
- VTEX: busca pública de catálogo quando permitida por cada loja. Telhanorte: robots permite catálogo mas bloqueia checkout. Não usar simulação de checkout para contornar essa regra. https://developers.vtex.com/docs/guides/getting-started-list-of-rest-apis

## Aceite
Testes de validação/limites/robots/indisponibilidade/precisão, tenant/permissões/sem persistência no diagnóstico. Tela distingue conta conectada de coleta homologada e mostra dependências reais das demais redes. Nenhum estado conectado fictício. Verificar tipos, testes, arquitetura, licenças e portal antes de abrir PR. Publicação só após candidata, backup e verificações de produção.
