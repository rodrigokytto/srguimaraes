# Validação em 31/10/2026
## Implementado
Múltiplos tipos combináveis, finalidade, quartos e preços; período de 7/30/90/180 dias ou duas datas UTC inclusivas até 180 dias, sem futuro. Janelas anteriores consultadas para comparação de buscas. Estoque, medianas separadas e views acumuladas identificados como atuais/acumulados. Flags independentes de calor, oferta e demanda; novas camadas de publicação, visualizações e preços. Ordenação de bairros, distribuição por tipo e detalhes com procura/oferta (não conversão). Filtros avançados recolhíveis, mapa antes dos indicadores e cartões compactos no celular.
## Evidências
- Teste vermelho reproduziu falta de agregação dos novos filtros/medianas; depois 31 testes de agregação, período e endpoint passaram.
- pnpm verificar: 40 tarefas passaram; arquitetura sem violações, 886 módulos/3027 dependências; licenças de 20 workspaces conferidas.
- 10 testes PWA finais passaram (37,6s): Android smartphone/tablet, iPad retrato/paisagem, iPhone; controles, combinações, flags, canvas, geografia, datas e ausência de transbordamento.
- Inspeção visual em navegador da prévia local, com dados demonstrativos. Capturas dos cinco formatos em pasta externa da entrega.
## Limitações e publicação
Não publicado nesta rodada; não alterar o link da candidata 1e47745 como se contivesse este incremento. Outro chat conduz a consolidação e publicação única. Sem escrita de banco, nova dependência ou rastreador. Não houve teste em aparelho físico.
Mais vendidos permanece explicitamente indisponível: no checkout não há transação datada. PR83 tem serviço de contratos de venda confirmados, ainda em consolidação; conectar por serviço injetado depois, respeitando dados.ler e portal.financeiro para valores. Não inferir de status vendido, atualizadoEm ou pedido ganho; locações exigem fonte própria.
A procura refere-se aos bairros desejados, não à origem do visitante. Preço é anunciado, não preço efetivo de transação. Buscas de vários bairros/tipos contam incidências; resumo deduplica buscas. Busca nominal de bairro e opção falta de oferta restringem mapa/lista; indicadores gerais mantêm filtros de tipo/finalidade/período/faixa/quartos, como explicado na tela. Comparações pressupõem histórico coletado/retido, não cobertura de todo mercado.
