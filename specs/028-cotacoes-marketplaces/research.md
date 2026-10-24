# Pesquisa e homologação — 24/10/2026

## Mercado Livre

Documentação oficial de itens/buscas e custos de envio exige token. A leitura sem token do endpoint de busca no site MLB retornou HTTP403; interrompida sem contorno. Conector implementado apenas para itens identificados, novos, ativos, em BRL e sem variação ambígua. SKU original e disponibilidade anunciada são mantidos, sem guardar vendedor nem quantidade de estoque. [Itens e buscas](https://developers.mercadolivre.com.br/en_us/items-and-searches/items-and-searches) e [custos de envio](https://developers.mercadolivre.com.br/pt_br/produto-consulta-de-usuarios/custos-de-envio).

A documentação informa que a estimativa de envio considera um único artigo. Não multiplicar por quantidade do lote ou declarar entrega garantida. Ausência de opção de frete não vira grátis. Credencial, aplicação autorizada, validade/rotação de tokens e homologação real permanecem requisitos antes de habilitar. `MERCADO_LIVRE_ACCESS_TOKEN` fica somente no servidor; `MERCADO_LIVRE_COTACOES_HOMOLOGADAS=1` é trava operacional posterior à homologação, nunca configurada nesta entrega. Sem esses requisitos, Central e tela mostram pendência e não consultam a API.

## Magalu

[Magalu Empresas](https://institucional.magaluempresas.com.br/api-gateway-externo) oferece canal de catálogo, preço/disponibilidade e estimativa de frete, condicionado a onboarding de negócio/campanha. Isso não equivale ao acesso universal às ofertas públicas. O [portal developer](https://developers.magalu.com/docs/) e o [MCP oficial](https://developers.magalu.com/docs/mcp/tools/index.html) são voltados a operações autorizadas de sellers. Não usar esse MCP para prometer comparação de compras de todo o marketplace. Configuração de SKU/destino pode ser preparada; adaptador e credenciais de campanha ainda pendentes. Nenhum endpoint privado foi inventado.

## Fonte pública homologada: Hiperliga

Robots da loja permite o caminho da Store API utilizado. A [Store API oficial WooCommerce](https://developer.woocommerce.com/docs/apis/store-api/) fornece dados públicos sem autenticação, separada da API administrativa. [Contrato de produtos](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/).

Homologação pelo adaptador: 61 produtos informados, três páginas, 36 produtos simples com SKU/preço válido; 25 rejeitados por variação, ausência de SKU ou preço elegível. Valores em centavos com moeda BRL e duas casas. Dados pessoais/descrições HTML, avaliações e imagens não são guardados. Não inferir equivalência técnica, frete ou entrega em TGA. Evidência em `evidencias/hiperliga-20261024.json`.

Todos os acessos são leituras, com identidade do robô, domínio fixo, IP público validado, limite de tamanho, timeout e sem redirecionamento. 401/403 interrompem. 429 produz recuo persistente por fonte/empresa e respeita Retry-After inclusive entre dias. Nenhum carrinho, pedido, pagamento ou mensagem. Sem nova dependência, biblioteca GPL ou serviço pago.

## Autorização Mercado Livre e oportunidades imobiliárias
O responsável solicitou abrir o portal para entrar com a própria conta. O login no portal não substitui a autorização da aplicação. O cadastro precisa de nome, descrição, HTTPS callback implementado e escopos mínimos; não registrar callback fictício nem habilitar escrita para consultas. [Criação de aplicação](https://developers.mercadolivre.com.br/pt_br/crie-uma-aplicacao-no-mercado-livre), [autenticação](https://developers.mercadolivre.com.br/autenticacao-e-autorizacao), [desenvolvimento seguro](https://developers.mercadolivre.com.br/pt_br/desenvolvimento-seguro).

A API também oferece [pessoas interessadas](https://developers.mercadolivre.com.br/pt_br/produto-consulta-de-usuarios/pessoas-interessadas) e [solicitações de visita](https://developers.mercadolivre.com.br/pt_br/solicitacao-de-visita) de anúncios autorizados, pelo tópico VIS Leads. Uma integração posterior pode alimentar CRM/agenda com deduplicação e origem verificável. Não dá acesso aos leads privados dos concorrentes. Não ativar webhooks sem receptor autenticado/validação de recurso, idempotência e minimização de dados pessoais.
