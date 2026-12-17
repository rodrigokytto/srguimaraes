# Evolução de Site e portais: audiência, território e conversão

Data: 30/10/2026. Escopo: análise do painel /plataforma/site e do código versionado da Guimarães, pesquisa em fontes oficiais e definição da evolução. Nenhum rastreador foi ativado, nenhuma dependência instalada e nenhuma publicação ou alteração de dados realizada nesta análise. O painel no domínio NossaGuimaraes exigiu autenticação nesta sessão; os achados funcionais abaixo vêm do código, não de uma leitura de números de produção.

## Resultado esperado

Responder: quem chega em termos de audiência agregada, de onde chega, quais imóveis e bairros procura, por que não faz contato, qual campanha traz atendimento qualificado e onde captar imóveis. O foco territorial inicial é Tangará da Serra e região. Não confundir origem geográfica do acesso, cidade declarada pelo cliente e localização do imóvel desejado.

## Diagnóstico comprovado no código

| Item | Situação atual | Consequência |
|---|---|---|
| Procura × oferta | Buscas por texto/filtros e resultado disponível | Base útil para identificar falta de oferta; não representa visitantes únicos |
| Qualidade | Fotos, descrição, preço, consistência do acervo/feed | Reaproveitar; ligar problemas à perda de conversão quando houver eventos |
| Imóveis vistos | Contador acumulado por anúncio | Não pode virar contagem de pessoas, sessões ou visitas no período |
| Período | Buscas/pedidos filtrados; contador de visualizações sem data | Comparação mistura janelas; separar acumulado de período até haver eventos datados |
| Funil | Contagens de estágios; taxas retornam null | Não há funil de sessão ou coorte demonstrado; não calcular percentuais sobre bases incompatíveis |
| Campanhas | Formulário lê UTM apenas da URL atual | Origem pode se perder após navegar; falta primeira entrada e último canal conhecido |
| Deduplicação | Busca igual suprimida por site/filtro em 30 segundos | Duas pessoas podem virar uma busca; controle de abuso não deve definir audiência |
| Geografia | Registro de busca sem cidade do visitante/sessão | Não existe histórico suficiente para desenhar mapa de visitantes retroativo |
| Privacidade | Página declara ausência de rastreadores de terceiros | Qualquer futura integração externa exige atualizar configuração e informação ao visitante antes da ativação |

Evidências: packages/mod-imobiliaria/src/plataforma.ts:402–440; inteligencia.ts:18 e241; index.ts:773–800; repositorio-pg.ts:270; apps/site-imobiliaria/src/components/FormularioPedido.tsx:31–35; pages/Privacidade.tsx:14–18; plataforma/SitePortais.tsx.

## Referências de mercado verificadas

- Jetimob documenta integração GA4/GTM para análise de atividades e Search Console/sitemap para indexação e desempenho orgânico.
- Kenlo documenta leads por mídia, desdobramento por canal, período e intenção venda/locação, além de acompanhamento no CRM.
- Usar essas capacidades como referência, sem afirmar que esta pesquisa cobriu todos os produtos do mercado ou que a ferramenta já os supera.

O diferencial proposto da Guimarães é integrar audiência própria, procura × oferta, mapa de interesse em TGA, qualidade do anúncio e resultado no CRM numa mesma decisão verificável.

## Painel proposto

1. Visão geral: sessões elegíveis, visualizações no período, sessões engajadas, contatos enviados, taxa de sessão com contato, variação contra período anterior equivalente e cobertura da coleta.
2. Origem e campanhas: canal, domínio de referência, origem/mídia/campanha normalizadas, primeira entrada, último canal conhecido, página de chegada e conversões. Mostrar direto/desconhecido quando não houver evidência; não atribuir origem por adivinhação.
3. Mapa de audiência: cidades/regiões aproximadas de origem, proporção em Tangará e fora da cidade, sessões e contatos. Escala Brasil/MT/região, sem marcar pessoas individuais.
4. Mapa de demanda de Tangará: bairros e regiões dos imóveis pesquisados, filtros de preço, tipo e finalidade, buscas sem resultado, oferta elegível e pedidos. Clique abre imóveis/necessidades daquele recorte.
5. Imóveis: impressão em listagem, abertura de detalhe, favoritos, uso de comparação, fotos/vídeos, clique WhatsApp, formulário iniciado/enviado, pedido de visita e proposta. Cliques e início de formulário não equivalem a lead confirmado.
6. Conversão e operação: sessão → anúncio → contato confirmado → atendimento → visita → proposta → fechamento, com modelo de atribuição e janelas explícitos. Visitas/propostas/fechamentos usam eventos do CRM, não cliques do navegador.
7. Qualidade e desempenho: erros de formulário, páginas lentas, falhas de mídia, acervo incompleto, falta de resultado e problemas de feed. Não armazenar o conteúdo digitado nos campos nem reproduzir sessões sensíveis.
8. Decisões: oportunidades de captação por bairro/faixa, anúncios com interesse e poucos contatos, canais com volume mas baixa qualificação e imóveis com boa conversão. Mostrar a evidência, o período e a ação; nenhuma mudança automática de preço ou envio de oferta ao cliente.

Filtros comuns: site/empresa, 7/30/90 dias, período personalizado, comparação equivalente, venda/locação, tipo, faixa, cidade/bairro procurado, canal/campanha e aparelho. Usar fuso de Cuiabá na exibição local e UTC no armazenamento, com limites do período explícitos.

## Mapas: três informações distintas

| Camada | Fonte | Precisão e regras |
|---|---|---|
| Origem de acesso | Geolocalização aproximada de rede ou cidade fornecida voluntariamente | Cidade/região, proveniência explícita, categoria desconhecida e cobertura; nunca residência exata |
| Interesse em TGA | Bairro/cidade do filtro ou do imóvel consultado | Interesse por região do imóvel; não local de onde o visitante acessa |
| Cliente identificado | Cidade declarada no cadastro/formulário | Exibir no CRM autorizado; não presumir que representa a localização atual |

Começar com visão de Tangará e permitir sair para região/MT/Brasil para enxergar audiência externa. Não forçar toda visita para o centro de Tangará. Se não houver geolocalização, mostrar sem localização; se não houver coordenada de bairro validada, oferecer tabela acessível, sem inventar polígono. Pontos de cidade representam centroides, não pessoas. Agregar células geográficas pequenas abaixo de um limiar configurado (proposta inicial:5 sessões), sem dados pessoais em popups.

Bairros precisam de base validada, aliases de grafia e revisão de duplicidades. Coordenadas de imóveis devem respeitar a opção de ocultar endereço do proprietário. O mapa público de imóveis e o mapa administrativo de audiência têm finalidades diferentes.

## Dados e eventos necessários

Contrato mínimo proposto: id único do evento; versão do esquema; tenant/empresa/site resolvidos pelo servidor; evento; recebidoEm; ocorridoEm limitado a uma janela válida; caminho público normalizado; código interno do imóvel quando aplicável; sessão pseudonimizada, quando permitida; canal e campanha sanitizados; tipo de aparelho; geografia aproximada e método; versão da preferência de medição. Não aceitar tenant arbitrário enviado pelo navegador.

Eventos iniciais: pagina_vista, busca_realizada, busca_sem_resultado, imovel_aberto, whatsapp_clicado, formulario_iniciado e contato_confirmado. Favoritos, comparação, etapas de vídeo e erros sanitizados entram depois. Confirmar envio de contato no servidor, usando id do pedido como chave idempotente; o navegador não decide que uma conversão aconteceu.

Não enviar nome, CPF, telefone, e-mail, renda, texto livre, URL completa com query/token, coordenadas precisas, conteúdo de documentos ou campos de formulário para a telemetria. Sanitizar UTM e referência para evitar dados pessoais colocados indevidamente em campanhas. Não identificar visitante anônimo comparando IP/CPF ou dados importados da Empresa Fictícia. Sessão pseudonimizada continua sujeita a controles; não chamá-la de pessoa anônima identificada.

## Dicionário de métricas

| Métrica | Definição proposta |
|---|---|
| Visualizações | Eventos válidos de página/detalhe no período; distinta do contador legado acumulado |
| Sessões | Sessões pseudonimizadas com coleta permitida; encerramento após inatividade definida (proposta:30 minutos) |
| Visitantes recorrentes | Apenas com identificador persistente permitido; não prometer pessoas únicas entre aparelhos |
| Conversão de contato | Sessões elegíveis com ao menos um contato confirmado / sessões elegíveis do mesmo recorte |
| WhatsApp | Clique no botão; conversa recebida é outra métrica, apenas com integração oficial comprovando-a |
| Busca sem resultado | Evento de busca com zero ofertas; deduplicação por sessão/evento, separada de proteção de abuso |
| Falta de oferta | Demanda agregada por filtro/bairro menos cobertura elegível; não subtrair diretamente buscas de imóveis como se fossem a mesma unidade |
| Cobertura geográfica | Sessões geolocalizadas / sessões elegíveis; desconhecido continua no denominador do total |
| Custo e retorno | Só com gasto confirmado da conta de anúncios e resultados atribuídos; não estimar ROAS sem receita compatível |

A data inicial da nova coleta deve aparecer no painel. Não existe reconstrução confiável da cidade de acessos antigos a partir do contador atual. Comparar janelas de mesma duração e explicar atraso do CRM/coortes; não somar finalidades venda e locação duplicando leads no total geral.

## Arquitetura recomendada

- Coleta própria primeiro, restrita às páginas públicas. Plataforma administrativa, Cliente360, crédito, documentos e cofre offline ficam fora da instrumentação de visitantes.
- Ingestão com esquema fechado, limite de payload/lote, validação de origem, antispam e rate limit separados das métricas. Eventos com id repetido não contam de novo.
- Persistência no módulo imobiliário ou módulo de audiência definido por contrato, com tenant_id, empresa_id, RLS e índices por período. Agregações diárias evitam varrer todo o histórico a cada abertura.
- Transações curtas, conexão limitada, consulta paginada e purga por lotes. Não reutilizar lock integral de Pessoas para coleta de audiência, nem gravar um estado global inteiro por visualização.
- Política de retenção proposta para decisão do controlador:90 dias para eventos pseudonimizados e13 meses para agregados efetivamente não identificáveis; suporte a expurgo e retirada de preferências. Prazos precisam de justificativa e registro antes da ativação.
- Geolocalização por uma fonte validada de borda ou base local licenciada. Não confiar em header geográfico enviado diretamente pelo cliente. No GCP, cabeçalhos geográficos exigem configuração de balanceador apropriado; Cloud Run sozinho não prova que cidade foi fornecida.
- Mapa com biblioteca permissiva e fornecedor de cartografia definido; atribuição e termos da base respeitados. Não tratar servidor público de tiles OSM como serviço ilimitado ou com SLA, nem incluir tiles em cache offline em massa.
- Integrações GA4/GTM, Search Console, Google Ads e Meta opcionais e com credenciais empresariais. Não ativar pixels ou conceder acessos automaticamente. Não enviar identificadores pessoais ao GA4. Consentimento e configuração devem corresponder ao aviso de privacidade.
- A falha de telemetria nunca deve bloquear a busca, fotos, formulário ou captação. Sem fila offline persistente de navegação sensível.

## Privacidade e vínculo com o CRM

A base legal e a informação ao visitante devem corresponder às finalidades de medição; configurar preferências e consentimento quando aplicáveis antes de identificar sessões ou ativar terceiros. Oferecer recusa e revogação claras. GPS só por ação específica solicitada pelo visitante, sem acesso obrigatório para navegar; não é a fonte do mapa gerencial de audiência.

Vínculo com lead/Cliente360 somente após identificação voluntária e dentro da finalidade informada, sem ampliar autorização de marketing. Dados de funcionário/importação não viram autorização para publicidade. Compartilhamento entre empresas mantém a autorização explícita já exigida na constituição. Perfil de navegação não determina automaticamente crédito, elegibilidade ou tratamento discriminatório.

## Recursos adicionais de um bom site imobiliário

Avaliar e evoluir sobre o que já existe: busca por mapa e filtros compartilháveis; favoritos/comparação; fotos leves e vídeos com carregamento sob demanda; agendamento com confirmação; páginas de bairro com conteúdo próprio; simuladores com premissas claras; alertas de imóveis com opt-in; painel do proprietário; sitemap/canonical/dados estruturados; acessibilidade; metas de desempenho móvel; recuperação de formulário. Não criar páginas duplicadas de bairros/cidades apenas para SEO.

Integração de rotina: relatório semanal por canal/região, alerta de queda sustentada de contato, anúncio com muito detalhe aberto e pouca conversão, alta demanda sem oferta e falha de formulário. Alertas inicialmente internos e agregados, sem envio automático a clientes.

## Sequência de entrega

### Onda1 — medição confiável

Separar acumulado/período no painel atual; definir consentimento e contrato de eventos; criar persistência com RLS; instrumentar eventos essenciais; preservar primeira entrada e canal do contato; cartões por canal/aparelho; cobertura e início da coleta. Corrigir a deduplicação de audiência mantendo proteção de abuso. Sem mapa preenchido com dados inventados.

### Onda2 — território e decisão

Geolocalização aproximada validada; mapa de origem cidade/região e tabela equivalente; mapa de interesse por bairro de Tangará; procura × oferta e conversão por recorte; filtros e comparação de períodos; exportação apenas dos agregados.

### Onda3 — receita e evolução contínua

Integrações empresariais autorizadas; SEO/Search Console; custo por contato qualificado; atribuição até visita/proposta/fechamento; alertas internos; melhorias de busca, mídia, velocidade e testes de conversão com volume suficiente. Resultados de experimentos devem mostrar amostra e incerteza.

## Critérios de aceite antes de publicação

- Eventos reais datados, sem histórico sintético; mesma janela em numerador/denominador.
- Recusa/revogação respeitadas; sem rastreamento em áreas privadas ou dados pessoais no payload/log.
- RLS e empresa isoladas; cabeçalho geográfico falso não altera origem confiável.
- Duas sessões com filtros iguais contam separadamente; envio duplicado do mesmo evento não duplica.
- Contato confirmado só após persistência; clique WhatsApp não vira mensagem ou venda.
- Localização desconhecida explícita e excluída apenas da camada localizada, não ocultada do total.
- Base cartográfica com fonte, precisão e atribuição; popup sem localização individual.
- iPad retrato/paisagem, iPhone e Android: nenhum transbordamento, controles de toque, tabela como alternativa, teclado/foco e contraste; mapa não prende rolagem.
- Coleta falhando não afeta navegação/formulário; agregações sob volume e retenção por lotes testadas.
- Migração ensaiada fora da base real; evitar simulação com lock longo na produção; candidata sem tráfego, conferência e promoção coordenada após aceite.

## Fontes oficiais consultadas

- Jetimob: https://ajuda.jetimob.com/como-integrar-site-jetimob-google-analytics-via-gtm
- Jetimob: https://ajuda.jetimob.com/como-submeter-meu-sitemap-google-search-console
- Kenlo: https://fresh.kenlo.com.br/support/solutions/articles/156000019990-imob-l-indicador-leads-por-m%C3%ADdia-de-origem-
- Google: https://support.google.com/analytics/answer/12017362?hl=pt
- GCP: https://docs.cloud.google.com/load-balancing/docs/https/custom-headers-global
- OSM: https://operations.osmfoundation.org/policies/tiles/
- LGPD: https://presidencia.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- Checklist UX: https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md

Estado final desta entrega: diagnóstico e plano detalhados; mapa de visitantes, novos eventos e integrações ainda não implementados/ativados.
