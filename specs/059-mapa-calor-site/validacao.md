# Validação — mapa de calor

25 testes de agregação/contratos passaram, incluindo isolamento de tenant, sessão e ausência de leitura de pedidos sem permissão. Cinco testes móveis passaram em Android celular/tablet, iPad retrato/paisagem e iPhone: calor com buscas fictícias, seleção, critérios de preço, filtros, zoom/toque e lista preservada sob falha de tiles. A interceptação de falha de tiles exige bloquear o worker somente nesse teste; não muda o PWA publicado.

pnpm verificar:40 tarefas aprovadas; arquitetura sem violações (881 módulos,3019 dependências), licenças conferidas em20 workspaces. Biome dos10 arquivos de código aprovados. Leaflet1.9.4 BSD-2-Clause, importado apenas ao abrir o mapa. Sem plugin externo de calor.

Nenhum dado real, migration, serviço ou tráfego principal alterado. As coordenadas são referências aproximadas do próprio acervo, não limites oficiais ou posição de visitantes. Bairros sem coordenadas ficam na lista. Origem de visitantes permanece indisponível até a instrumentação própria. Validação física e homologação da candidata permanecem pendentes.

Base geográfica:28 testes de agregação/contratos/integridade aprovados e5 jornadas móveis aprovadas com os28 polígonos renderizados. Teste vermelho comprovou falta de referência para imóvel sem coordenada; implementação passou com fonteIBGE explícita. Nenhum dado real alterado. OSV aponta cinco alertas médios preexistentes glob/minimatch da cadeia de desenvolvimento, sem alteração dessas versões por esta PR; pnpm why --prod não apresenta esses pacotes. Não houve supressão de alertas. A imagem tem verificação Trivy própria de execução; o CI permanece em revisão.

Regressão completa com a base geográfica:160 testes PWA aprovados (4,7min). Inspeção visual encontrou o reset global de SVG estreitando o pane customizado: novo teste RED confirmou largura0 no Safari; CSS restrito ao mapa corrigiu e os cinco formatos passaram GREEN, incluindo28 polígonos e largura real maior que100px. As referências, o calor e a lista foram conferidos na prévia local fictícia.
