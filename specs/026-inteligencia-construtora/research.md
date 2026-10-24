# Pesquisa de fontes e disponibilidade

Conferência: 24/10/2026. Pesquisa nas fontes primárias; páginas e documentação não equivalem a teste de um adaptador. O catálogo estruturado está em `fontes.json`; nenhum registro desse arquivo habilita coleta.

## Achado concreto

A Prefeitura informou **252 alvarás de obras no primeiro trimestre de 2026**, em publicação de 15/04/2026. É um agregado editorial: pode contextualizar licenciamento, mas não autoriza criar 252 obras, estimar unidades ou concluir entregas/vendas. Percentuais aproximados citados na notícia não devem gerar contagens exatas para anos anteriores.

## Inventário

| Fonte | Conferência / acesso | Uso e limitação |
|---|---|---|
| [Prefeitura: alvarás T1/2026](https://tangaradaserra.mt.gov.br/noticia/tangara-da-serra-registra-recorde-na-emissao-de-alvaras-de-obras-no-1o-trimestre-de-2026/) | `pagina_verificada`; HTML editorial, sem API de microdados verificada | 252 atos no T1/2026, publicação 15/04/2026. Não identifica obras/unidades; não é entrega nem venda. |
| [Obras TGA](https://tangaradaserra.mt.gov.br/obras-tga/) | `pagina_verificada`; Mapa dinâmico do fornecedor; contrato de API não validado | Localização e situação de infraestrutura, conforme portal. Não cobre todas as construções privadas. |
| [Acesso automatizado municipal](https://acessoainformacao.tangaradaserra.mt.gov.br/cidadao/outras_informacoes/acesso_automatizado) | `bloqueio_http`; 403 na ferramenta de pesquisa; não contornar | Possível acesso estruturado da transparência. Não confirma disponibilidade de alvarás, habite-se ou ITBI. |
| [Acompanhamento projetos de engenharia](https://acessoainformacao.tangaradaserra.mt.gov.br/informacao/mp/id%3D15) | `link_oficial_sem_payload`; Referência no mapa do site; payload não obtido | Link municipal para projetos de engenharia. Link não comprova base de obras privadas. |
| [Diário Oficial municipal](https://dom.tangaradaserra.mt.gov.br/) | `portal_identificado`; Validar exportação, licença, robots e extração antes de coletar | Atos que mencionem licenciamento, urbanismo e obras. Nem todo ato é publicado com campos suficientes; não é cadastro completo. |
| [DEURB: alvarás e habite-se](https://tangaradaserra.mt.gov.br/mapa-do-site/) | `dados_nao_obtidos`; Acesso/API ou exportação depende de resposta; rascunho em pedidos-dados.md | Eventos de licenciamento/ocupação e cobertura. Sem microdados obtidos; não apresentar série completa. |
| [Fazenda: ITBI anonimizado](https://tangaradaserra.mt.gov.br/portal-da-transparencia/) | `dados_nao_obtidos`; Nenhum endpoint transacional público confirmado | Transmissões e valores com semântica a validar. Receita de ITBI não permite inferir preço ou volume de vendas. |
| [Bases MCMV — Ministério das Cidades](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida/bases-de-dados-do-programa-minha-casa-minha-vida) | `pagina_verificada`; Adaptador existente no repositório; validar amostra atual/dicionário antes de ampliar | Empreendimentos subsidiados e financiamento sintético municipal. Programa não cobre todo mercado; financiamento não é preço de venda. |
| [API Obrasgov federal](https://api-publica.obrasgov.gestao.gov.br/) | `documentacao_verificada`; Landing oficial acessível; payload e cobertura regional ainda não testados | Execução física/financeira e localização. Não cobre todo mercado privado; diferente de obrasgov.com.br municipal. |
| [Portal Nacional de Contratações Públicas](https://pncp.gov.br/manual/pt-br/2.5/singlehtml/index.html) | `documentacao_identificada`; Página gov.br de manuais retornou 401 nesta conferência; usar contrato oficial de consulta validado, sem presumir parâmetros | Editais/contratos e oportunidades para construtora. Contrato público não é venda de unidade privada. |
| [GeoObras cidadão TCE/MT](https://geoobras.tce.mt.gov.br/cidadao/) | `link_oficial_sem_payload`; Referência oficial municipal e SEDEC; API/payload não validado | Contexto de execução e infraestrutura. Não é cadastro de todas as construções privadas. |
| [IBGE: malhas territoriais](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/26565-malh) | `pagina_verificada`; Homologar arquivos e correspondências por município | Geometria/códigos e denominadores estruturais. Bairro depende de cobertura; setor não equivale a bairro; censo não é demanda diária. |
| [IBGE: API de agregados / SINAPI](https://servicodados.ibge.gov.br/api/docs/agregados?versao=3) | `documentacao_identificada`; Reutilizar integração SINAPI do módulo; não presumir endpoint/campo sem teste | Contexto de custo de construção. Índice estadual não substitui orçamento, padrão, frete ou terreno. |
| [ONR: estatísticas RI Digital](https://www.onr.org.br/estatisticas/) | `pagina_verificada`; Não foi confirmada API livre de vendas municipais | Contexto de prestação de serviços registrais. Volume de solicitações não é volume de vendas; não serve para ranking de bairros. |
| [Registro de Imóveis: Portal Estatístico Registral](https://www.registrodeimoveis.org.br/servicos-interno/portal-estatistico-registral) | `pagina_verificada`; Confirmar TGA, licença e custo antes de integrar | Indicadores agregados quando região e licença permitirem. Não presumir cobertura local nem acesso gratuito a microdados. |
| [Receita: consulta CNO](https://www.gov.br/receitafederal/pt-br/assuntos/construcao-civil/cno/consultar) | `acesso_restrito`; Exige vínculo/autenticação; não incluir coleta competitiva automática | Conferência de cadastro de nossas obras. Não é feed público de obras concorrentes. |
| [Radar existente e feeds autorizados](https://github.com/rrodrigogon-byte/Imob_facil) | `integracao_existente_a_revalidar`; Reutilizar serviço; não criar scraping de OLX/Facebook ou duplicar coletor | Preços pedidos e oferta observada. Portais bloqueados/sem autorização continuam desligados; ausência de anúncio não é venda. |

## Prioridade de obtenção

1. Reusar MCMV e as fontes já autorizadas do radar, mantendo suas semânticas e limites; validar amostras correntes.
2. Obter alvarás/habite-se e geografia de bairros da Prefeitura: é a principal lacuna para o histórico privado de construção.
3. Homologar dados de obras públicas (Obras TGA, federal, GeoObras e PNCP), deduplicando contratos/projetos entre sistemas; são contexto e oportunidades próprias de contratação.
4. Obter transações agregadas autorizadas para medir vendas/liquidez; sem isso, manter preços pedidos e estoque observado claramente separados.
5. Replicar descoberta e homologação nas outras sete cidades, sem assumir que usam os mesmos sistemas, endpoints ou cobertura de TGA. O catálogo atual não comprova fonte municipal específica dessas sete cidades.

## Distinções essenciais

- Obras TGA municipal aponta a fornecedor `obrasgov.com.br`; Obrasgov federal usa `obrasgov.gestao.gov.br`. Escopo e IDs não são intercambiáveis.
- O MCMV publica dados ao menos trimestralmente; usar dados sintéticos agregados e empreendimentos permitidos, sem ingerir arquivos de pessoas físicas.
- ONR consultado informa serviços por UF/mês; isso não comprova vendas por bairro. O Portal Estatístico Registral exige confirmar cobertura local e reutilização.
- CNO exige vínculo autorizado com a obra; não é uma fonte aberta para mapear concorrentes.
- API municipal retornou 403 e uma página de manuais PNCP retornou 401 na ferramenta de pesquisa. Não houve tentativa de contorno. Validar acesso pelo canal documentado ou pedir exportação.
- Prefeituras, cartórios, anúncios e contratos não têm cobertura universal. “Todos os projetos” é objetivo de cobertura a reconciliar, não afirmação inicial do painel.

## Referências de software

Reutilizar o que já existe no repositório é a primeira aceleração: Graphology/Sigma, comparáveis do radar, SINAPI, motor financeiro e executor da Central. Para o mapa, candidato [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js), com [BSD-3-Clause](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt). Nenhuma dependência foi adicionada. Auditar versão fixada, dependências, segurança, NOTICE e licença de mapas-base antes de instalar. Não presumir que exceções de licença concedidas à integração Microsoft autorizam outro componente restrito.
