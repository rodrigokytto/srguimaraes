# Fontes de transações de Tangará da Serra

Pesquisa de 30/10/2026:

- A [página oficial da Prefeitura](https://tangaradaserra.mt.gov.br/servico/portal-da-transparencia-consulta-de-dados-publicos-ou-acesso-a-informacao/) aponta o Portal da Transparência e o SIC. O destino `https://acessoainformacao.tangaradaserra.mt.gov.br/` retornou 403 nesta consulta. Nenhum contorno, login de terceiro ou coleta de dados pessoais foi tentado.
- A [página dos Indicadores do Registro Imobiliário da Fipe](https://www.fipe.org.br/pt-br/indices/indicadores-do-registro-imobiliario/) consultada lista outras capitais/municípios e informa proteção à privacidade das partes. Não foi confirmada cobertura de TGA nessa publicação; os indicadores de outras cidades não foram usados como substitutos.
- Especificações 049 e 057 permanecem válidas: leiaute de DOI não significa base aberta; catálogo de serventias não comprova acesso ao acervo registral nem competência de um imóvel.
- Não foi homologada API aberta com histórico completo de compras de TGA. A implementação usa somente contratos próprios explicitamente vinculados e confirmados, preservando a separação entre valores anunciados, contratuais, base de cálculo e registro.

## Rascunho de solicitação técnica — não enviado

Destinatário: Secretaria Municipal da Fazenda / Serviço de Informação ao Cidadão de Tangará da Serra.

Solicitamos verificar a disponibilidade de série agregada das transmissões imobiliárias onerosas do município (IBGE 5107958), no período de 30/10/2021 a 30/10/2026, em CSV ou JSON, com:

- Competência, bairro normalizado e categoria do imóvel, com contagem de operações e unidade de área.
- Quando disponíveis, área total, valores declarados agregados, bases de cálculo agregadas e arrecadação, em campos distintos e com definição metodológica. Não inferir preço de venda a partir da arrecadação.
- Critério temporal (guia/pagamento/escritura/registro), cobertura, cancelamentos, correções, duplicidades, periodicidade e licença de reutilização.
- Supressão de grupos pequenos e controles de divulgação complementar para impedir reidentificação. Preferir agrupamento de bairros ou períodos quando necessário; informar que células foram suprimidas, sem reconstruí-las por diferença.

Solicitamos excluir desde a origem nomes de compradores/vendedores, CPF, RG, contatos, identificadores individuais de matrícula/inscrição e endereços de unidades. Não é solicitada lista nominal de compradores. O objetivo é analisar o mercado por região, categoria e período, sem vincular patrimônio a pessoas.

O documento é um rascunho para revisão do responsável. Não houve envio, contratação, pagamento de certidão, criação de credencial ou habilitação de coleta automática.
