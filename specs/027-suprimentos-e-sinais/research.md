# Pesquisa aprofundada — suprimentos e sinais territoriais

Data: 24/10/2026. Escopo: Tangará da Serra e região, Cuiabá e fornecedores nacionais. Catálogo estruturado: `fontes.json`. Nenhuma API restrita foi contornada, cotação solicitada ou pedido enviado. Não há autorização presumida para raspar sites de fornecedores.

## Fontes verificadas e estado real

| Fonte | Estado | Utilidade e limite |
|---|---|---|
| [Menor Preço / Nota MT](https://www.sefaz.mt.gov.br/notamt/duvida) | documentacao_verificada_acesso_cadastrado | Valores de vendas recentes observadas em NF-e/NFC-e, estabelecimento e data. Não é oferta, estoque ou entrega garantida. Exige cadastro; API aberta de integração não confirmada. Não automatizar sessão pessoal. |
| [Compras.gov.br — API oficial](https://dadosabertos.compras.gov.br/swagger-ui/index.html) | openapi_verificado | CATMAT, unidades e preços praticados em contratações públicas. Preço de contrato público não é cotação privada; entrega, tributos, quantidade e especificação podem diferir. |
| [Manual oficial da API Compras.gov.br](https://www.gov.br/compras/pt-br/acesso-a-informacao/manuais/manual-dados-abertos/manual-api-compras.pdf) | documentacao_verificada | Semântica e parâmetros dos endpoints. Não usar portal catmat.com.br como se fosse governamental; ambiente -hml é homologação. |
| [SINAPI CAIXA — insumos e composições](https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/paginas/default.aspx) | pagina_verificada | Descrição técnica, unidades, composições e referências de preço quando disponíveis. Referência estadual não identifica fornecedor, marca comercial, estoque ou frete para TGA. Preço ausente/zero não é material grátis. |
| [SINAPI — histórico de notas](https://www.caixa.gov.br/Downloads/sinapi-historico-de-encargos-e-notas/Notas_SINAPI.pdf) | indice_encontrado_download_bloqueado | Avisos de suspensão/retificação/valores zerados. Índice de busca oficial aponta aviso de valores zerados; PDF retornou loop de redirecionamento. Não afirmar estado de todas as competências atuais sem arquivo verificado. |
| [Todimo — lojas TGA e Cuiabá](https://www.todimo.com.br/nossas-lojas) | indice_oficial_verificado | Candidatos locais/regionais para cotar a mesma cesta. Loja em uma cidade não comprova estoque/preço online nem entrega na obra. Conteúdo integral excedeu limite da ferramenta. |
| [Bigolin Tangará da Serra](https://bigolin-tangara-da-serra.lojaintegrada.com.br/) | pagina_verificada | Catálogo de categorias e fornecedor local identificado. Página contém placeholders de preço sem produto concreto; não extrair R$ -- como preço. Não foi obtida cotação válida. |
| [California Materiais para Construção](https://www.californiaconstrucao.com.br/) | indice_verificado_http_502 | Candidato local de orçamento e entrega. Preço e prazo concretos não publicados/validados; página direta retornou 502. |
| [Tigre — catálogos técnicos](https://www.tigre.com.br/catalogos-tecnicos/) | pagina_verificada | Família, código, aplicação, características e documentação. Catálogo técnico não é oferta nem aprovação automática de substituto. |
| [Inmetro — fios/cabos e registro](https://www.gov.br/inmetro/pt-br/acesso-a-informacao/perguntas-frequentes/avaliacao-da-conformidade/fios-e-cabos-eletricos/como-saber-se-alguma-empresa-ou-marca-de-fios-e-cabos-eletricos-esta-certificada-e-se-ela-esta-regular-para-a-comercializacao) | pagina_verificada | Verificação de conformidade/registro para modelo e aplicação. Não presumir que todo material exige mesmo registro, nem certificar produto por correspondência de marca apenas. |
| [Leroy Merlin — entrega](https://www.leroymerlin.com.br/institucional/politica-de-entrega) | redirecionamento_verificado_conteudo_historico | Canal nacional candidato, política de frete por loja. Redirecionou a artigo institucional de 2013; não comprova entrega atual em TGA nem SLA. Confirmar carrinho/cotação atual. |
| [VTEX — simulação de entrega](https://developers.vtex.com/docs/guides/vtexjs-for-checkout) | documentacao_verificada | Simulação por SKU, seller, quantidade, país e CEP; opções de frete/prazo. Documentação da plataforma não autoriza uso de qualquer loja. CEP sozinho não resolve todos os custos. Não criar pedido. |
| [Loja Integrada — API](https://ajuda.lojaintegrada.com.br/pt-BR/articles/12500189-como-utilizar-a-api-da-loja-integrada-para-automacoes-e-integracoes) | documentacao_verificada | Produtos, estoque e pedidos conforme escopo concedido. API da loja não é um agregador público irrestrito de todas as lojas. |
| [ANTT — piso mínimo](https://www.gov.br/antt/pt-br/assuntos/cargas/politica-nacional-de-pisos-minimos-de-frete) | pagina_verificada | Referência regulatória de piso e calculadora oficial. Piso mínimo não é proposta de transportadora nem prazo, e sua aplicabilidade exige análise da operação. |
| [ANP — preços de combustíveis](https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos) | pagina_verificada | Contexto de diesel e custo logístico. Cobertura amostral; diesel não determina sozinho o frete. |
| [INMET — BDMEP](https://portal.inmet.gov.br/servicos/bdmep-dados-historicos) | pagina_verificada | Histórico de chuva/temperatura para planejamento de etapas e recebimento. Histórico não é previsão da data de entrega; cobertura/estação precisam ser verificadas. |
| [SEMA MT — SIMLAM](https://sema.mt.gov.br/site/index.php/simlam) | portal_publico_identificado | Processos e licenças ambientais públicas conforme consulta disponível. Requerimento não é licença concedida; licença ambiental não é alvará de obra ou entrega. API não validada. |
| [Diário Oficial TGA — exemplo de desdobro](https://dom.tangaradaserra.mt.gov.br/materias/104190) | ato_verificado | Evento urbanístico de desdobro, referência normativa e localização territorial. Não é lançamento de loteamento inteiro, venda nem início de obra. Documento contém dados pessoais que devem ser excluídos do corpus. |
| [IOMAT — publicações estaduais](https://iomat.mt.gov.br/legislacao/diario_oficial/detalhes/1033750) | indice_encontrado_payload_nao_obtido | Pista de publicação ambiental/empreendimento a conferir. Resultado indexado não substitui ato integral; não criar projeto ativo a partir dele. |
| [SGB — suscetibilidade e dados](https://www.sgb.gov.br/cartografia-de-suscetibilidade) | pagina_verificada | Inundação, movimentos de massa e contexto geológico. Mapa regional não é laudo geotécnico do terreno; ausência de mapa não é ausência de risco. |
| [MTE — RAIS/Novo Caged](https://www.gov.br/pt-br/servicos/solicitar-consulta-as-estatisticas-da-rais-e-do-caged?id=7839&origem=servico) | documentacao_verificada | Emprego formal por atividade como sinal contextual de demanda. Admissão não é morador novo nem comprador; dados sujeitos a revisões. Não ingerir pessoas físicas. |
| [Anatel — dados abertos](https://www.gov.br/anatel/pt-br/dados/dados-abertos) | portal_verificado | Infraestrutura/conectividade e contexto de serviços. Cobertura municipal ou modelada não garante sinal em um lote. |
| [ANEEL — SIGA](https://www.gov.br/aneel/pt-br/centrais-de-conteudos/relatorios-e-indicadores/geracao) | pagina_verificada | Estágios de usinas e investimentos de geração. SIGA não é cadastro de ligações residenciais nem expansão de rede de distribuição por bairro. |
| [INPE — monitoramento ambiental](https://www.gov.br/inpe/pt-br/acesso-a-informacao/dados-abertos/monitoramento-ambiental) | portal_verificado | Vegetação/fogo e contexto territorial. Supressão de vegetação não comprova loteamento; pixel/foco não é perícia de lote. |

## Prova técnica da API pública

Documento `https://dadosabertos.compras.gov.br/v3/api-docs` lido com sucesso, limitado a 2,5 MB. O contrato documenta:
- `/modulo-material/4_consultarItemMaterial`: código, descrição, grupo/classe/PDM, situação e unidades por outros endpoints.
- `/modulo-pesquisa-preco/1_consultarMaterial`: tipo/código obrigatórios; filtros de UF, município, período e paginação.
- `/modulo-pesquisa-preco/2_consultarMaterialDetalhe`: código CATMAT obrigatório, período e paginação.

Teste limitado do catálogo: HTTP 200 com `resultado`, `totalRegistros`, `totalPaginas`, `paginasRestantes`; a descrição “CIMENTO PORTLAND” testada não retornou itens. Isso valida alcance/estrutura, não preço, marca ou cobertura de cimento. É necessário homologar códigos reais e semântica de unidades antes da integração operacional. Não usar ambiente `-hml` nem portal privado homônimo como origem oficial.

## Qualidade que pode evitar prejuízo

SINAPI tem publicações de manutenção e avisos excepcionais. O índice oficial consultado aponta nota de preços zerados, mas o PDF atual não pôde ser baixado (loop de redirecionamento); portanto é obrigatório conferir a competência e o aviso vigente. Um zero editorial/ausente não é proposta de fornecimento gratuita.

As buscas também retornaram uma “Tangará Materiais” localizada em Cascavel/PR: excluída do catálogo local. Nome comercial ou resultado de busca não resolve município. Todimo aparece no índice oficial com TGA/Cuiabá, mas preço e entrega precisam ser confirmados para a unidade e CEP.

## Software livre para acelerar depois de medir

- [Google OR-Tools](https://github.com/google/or-tools), [Apache-2.0](https://github.com/google/or-tools/blob/stable/LICENSE): candidato para cesta multi-fornecedor, cargas consolidadas, janelas e capacidade. Não instalar antes de o modelo de dados e restrições estar validado.
- [DuckDB](https://github.com/duckdb/duckdb), [MIT](https://github.com/duckdb/duckdb/blob/main/LICENSE): candidato para análise local de arquivos grandes de referência. PostgreSQL e ferramentas atuais bastam no início.

Nenhuma dependência nova foi adicionada. Licença permissiva do software não concede uso dos dados ou APIs de um fornecedor. Fixar versão e auditar dependências/NOTICE antes de adoção.

## Anúncios com marca/modelo e preço encontrados

O índice público da Todimo mostrou um rejunte Quartzolit Porcelanato de 1 kg, cor Cinza Ártico, referência 0110.00018.0015FD, a R$ 39,99. O corpo integral excedeu o limite da ferramenta; o valor fica registrado como anúncio indexado, sem filial, estoque, frete ou validade confirmados.

A loja Hiperliga anuncia um canal direto para obras/revendas e condições por volume. Seu índice mostrou argamassa polimérica de 25 kg por R$ 75,00, ou R$ 72,75 no Pix; a página aberta confirmou o canal comercial, mas não expôs esse preço no texto extraído. Também fica como observação indexada, sujeita a reconferência.

Esses produtos têm aplicações distintas e não são comparáveis entre si. Os registros estão em `evidencias/precos-observados.json`; nenhum é elegível como cotação de compra entregue. Nenhum contato foi feito. Fontes: https://www.todimo.com.br/pisos-e-porcelanatos/argamassas-e-rejuntes e https://loja.hiperliga.com.br/ .
