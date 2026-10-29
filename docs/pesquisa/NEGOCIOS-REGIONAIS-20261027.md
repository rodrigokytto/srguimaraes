# Pesquisa regional e critérios de oportunidades

## Diagnóstico observado

Em 27/10/2026, a leitura autenticada de `/plataforma/negocios` no runtime a7e3d750 mostrou 69 sinais, todos na frente Terrenos e permutas, zero qualificados/propostas/contratos e 69 sem responsável. É uma fotografia da carteira, não contagem de todo o mercado. Nenhum registro real foi criado ou qualificado durante a pesquisa.

A atualização da central consumia apenas carteira e estoques próprios. As leituras de mercado existentes em outros módulos não apareciam como diagnóstico regional na central. A nova integração usa serviço público do módulo de mercado, com escopo e autorização, e mantém a consulta sem efeitos externos.

## Concorrentes

O catálogo de pesquisa reúne 39 referências de empresas. Dez referências vêm do levantamento anterior, registrado em `apps/api/src/fonte-concorrentes.ts`; seis foram identificadas ou revalidadas em fontes públicas nesta revisão. A existência do site não comprova coleta ativa, habilitação no ambiente, cobertura completa ou anúncio disponível.

| Empresa | Município de referência | Página própria |
|---|---|---|
| Pompeu | Tangará da Serra | https://www.pompeuimobiliaria.com.br/ |
| MP | Tangará da Serra | https://mpimobiliaria.com/ |
| Golin | Tangará da Serra | https://www.golinimobiliaria.com.br/ |
| HC | Tangará da Serra | https://hcnegociosimobiliarios.com.br/ |
| Consorte | Tangará da Serra | https://consorteimobiliaria.com.br/ |
| Portal do Cerrado | Tangará da Serra | https://grupoportaldocerrado.com.br/ |
| Ramall | Tangará da Serra | https://www.ramall.com.br/ |
| KCF | Tangará da Serra | https://www.kcfimobiliaria.com.br/contato |
| Versare | Tangará da Serra | https://versareimoveistga.com.br/ |
| Kalari | Sapezal | https://kalarinegociosimobiliarios.com.br/ |
| Casarão | Sapezal | https://www.imobcasarao.com.br/ |
| Grupo Brolio | Campo Novo do Parecis | https://grupobrolio.com.br/ |
| Progresso | Campo Novo do Parecis | https://progressoimobiliaria.com/ |
| PG Empreendimentos | Campo Novo do Parecis | https://pgempreendimentos.com.br/ |
| Casa E Cia | Diamantino | https://www.imoveiscasaecia.com.br/ |
| CONTRAT/TDM | Barra do Bugres | https://www.imobiliariatdm.com/ |

Progresso declara intermediação e assessoria jurídica. Versare declara avaliação profissional e conferência documental. São declarações públicas das empresas, não verificações independentes e não podem ser tratadas como funcionalidades ausentes na concorrência. PG e CONTRAT apareceram no índice público, mas a abertura direta não concluiu nesta sessão. Permanecem catalogadas para conferência, sem novo conector ou anúncio fabricado.

## Municípios

Tangará da Serra, Barra do Bugres, Nova Olímpia, Denise, Campo Novo do Parecis, Sapezal, Diamantino, Arenápolis, Nortelândia, Santo Afonso, Nova Marilândia e Brasnorte. É um recorte comercial explícito, não uma afirmação sobre a definição geográfica oficial de região. Nortelândia, Santo Afonso, Nova Marilândia e Brasnorte passam a ser aceitas pelo filtro de importação de mercado. A ampliação do recorte não cria dados automaticamente.

## Fontes primárias complementares para ampliar a investigação

- Prefeitura de Tangará da Serra, transparência: https://tangaradaserra.mt.gov.br/servico/portal-da-transparencia-consulta-de-dados-publicos-ou-acesso-a-informacao/ . Oferece receitas, despesas, licitações, contratos e pedidos de acesso. Não assume API aberta de alvarás individuais.
- Mobilidade e expansão urbana, relatório preliminar de março/2026: https://tangaradaserra.mt.gov.br/wp-content/uploads/2026/03/RELATORIO-6_VERSAO-PRELIMINAR-PMMU_TANGARA-DA-SERRA_03-03-26.pdf . Contexto de loteamentos e planejamento, não imóvel disponível, licença vigente ou demanda contratada.
- PNCP, documentação de contratos: https://pncp.gov.br/manual/pt-br/latest/contrato_empenho/consultar_contrato_ou_empenho.html . Contratos publicados não são licitações abertas. O módulo da construtora já separa editais, contratos, PCA e propostas coletadas.
- Compras.gov, documentação oficial: https://www.gov.br/compras/pt-br/acesso-a-informacao/manuais/manual-dados-abertos/manual-api-compras.pdf . Reuso depende de recorte, paginação, atualização e validação do contrato técnico.
- Corpal, referência própria Royale Premium: https://www.corpalincorporadora.com.br/royale-premium-tangara-da-serra . Declaração do empreendedor, não comprova etapa de execução atual ou disponibilidade para contratação pela nossa empresa.

Essas referências documentais não foram apresentadas como novos conectores ativos. A entrega conecta o acervo persistido dos coletores existentes à Central, não contorna robots/login nem extrai contatos pessoais de portais.

## Regras para candidatos comerciais

1. Fonte habilitada, sucesso nas últimas 48 horas, sem tentativa posterior falha/em andamento.
2. Observação do anúncio entre agora e 30 dias atrás, município no recorte, UF MT.
3. Venda/locação convencional, três comparáveis válidos do acervo no mesmo bairro/tipo/operação/base de área, diferença por m² de pelo menos 15% abaixo da referência anunciada.
4. Possível duplicado não avança. Leilão continua no fluxo de diligência próprio.
5. Frente de parceria exige interesse, disponibilidade e documentação conferidos. Autorização de intermediação é pendência explícita. Nenhum comprador, titularidade, receita ou retorno é inferido do anúncio.
6. Snapshot derivado completo dos candidatos conhecidos retira sinais que deixaram os critérios, preservando histórico. Falha geral marca fonte indisponível e bloqueia avanço. Cobertura do mercado continua parcial.

## Próximas ampliações verificáveis

Homologar novos sites/feeds mediante acesso permitido, contrato técnico, teste de extração e observabilidade. Buscar parcerias autorizadas para lacunas de municípios. Cruzar sinais de estoque/oferta com interesse estruturado e identidade canônica antes de qualificar captação. Acompanhar prazo até ação, qualificação, proposta, contrato e receita própria, sem usar contagem de anúncios como sucesso comercial.

## Consolidação da cobertura existente

Foram incorporadas as 19 empresas citadas na relação da Câmara de 13/11/2025 (excluída a própria Casa Nova), o catálogo já existente de captura assistida e a Corpal. Com a deduplicação por nome das referências anteriores, o catálogo reúne 39 nomes comerciais de pesquisa, não 39 integrações ou pessoas jurídicas únicas comprovadas. Referência oficial: https://sapl.tangaradaserra.mt.leg.br/media/sapl/public/materialegislativa/2025/11012/mocao_imobiliarias.pdf . Datas e natureza documental permanecem visíveis. A investigação atual do Mercado do dia mostrou 328 referências externas e falhas em OLX/Consorte em 27/10/2026; nenhum bloqueio foi contornado.
