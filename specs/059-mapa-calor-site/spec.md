# Mapa de calor do site em Tangará da Serra

**Branch**: codex/mapa-calor-site-tga-20261030
**Data**: 30/10/2026
**Status**: especificação validada
**Pedido**: avançar a análise de audiência e ter mapa da cidade interativo de calor com detalhes.

## Cenários e testes

### US1 — Entender o território (P1)
O gestor compara oferta atual, buscas e buscas sem resultado por bairro no período escolhido.
Aceite: ao trocar a camada ou período, legenda, calor, totais e lista usam o mesmo recorte. Busca em vários bairros aparece uma vez em cada bairro explicitamente escolhido; o total de buscas permanece deduplicado e a incidência por bairro é explicada.

### US2 — Investigar uma região (P1)
O corretor seleciona bairro no mapa ou lista e vê oferta, procura, pedidos quando autorizado, cobertura e atalho para o acervo.
Aceite: selecionar lista e ponto produz o mesmo detalhe; nenhum contato, endereço privado ou texto de cliente é exposto. Região sem coordenada aparece na lista sem ponto inventado.

### US3 — Usar no tablet/celular (P1)
O gestor amplia, desloca, ajusta raio do calor e seleciona bairros com toque ou teclado.
Aceite: nenhum transbordamento em390/820/1180px; controles acessíveis e mapa não captura rolagem por padrão. A lista continua disponível se a cartografia não carregar.

## Requisitos
RF01 Mapa inicial de Tangará da Serra com zoom, recentralizar e enquadrar dados.
RF02 Camadas de oferta atual, buscas, buscas sem resultado e pedidos quando permitidos.
RF03 Filtros por período, finalidade e tipo de imóvel, busca de bairro e somente falta de oferta.
RF04 Origem e precisão explícitas: centros aproximados do acervo ou de referências públicas verificadas IBGE/Censo 2022 e OpenStreetMap; fonte por bairro explícita, sem tratar pontos como localização de visitantes. Limites estatísticos de bairros IBGE 2022 podem ser ligados em camada separada.
RF05 Nunca inventar localização para bairro sem coordenada e nunca usar bairro homônimo de outra cidade.
RF06 Separar busca ampla sem bairro/cidade, bairros sem georreferência e contadores acumulados legados.
RF07 Isolar tenant/empresa e omitir leitura de pedidos sem permissão específica.
RF08 Mapa e tabela não exibem dados pessoais nem endereços privados; não ativam rastreamento ou GPS.
RF09 Estado vazio, falha de rede e erro de cartografia têm mensagens e alternativa em lista.
RF10 Escala relativa do calor e unidade por camada são visíveis; totais globais não somam buscas repetidas entre bairros.

## Entidades
Região de interesse: bairro, cidade/UF, centro aproximado opcional, ofertas, buscas, buscas sem resultado, pedidos agregados opcionais e amostras de imóveis do acervo.
Cobertura: bairros localizados/não localizados, imóveis sem coordenada, buscas amplas não localizáveis, período e fonte.

## Critérios de sucesso
CS01 As quatro camadas correspondem aos dados da lista em todos os cenários testados.
CS02 Zero dados pessoais/endereços privados no retorno do mapa.
CS03 Zero pontos gerados para regiões sem referência espacial confiável.
CS04 Navegação, seleção e leitura funcionam em todos os cinco formatos móveis do projeto.

## Premissas e limites
Esta entrega implementa o mapa de demanda e oferta usando registros reais existentes. Origem geográfica de visitantes e sessões não pode ser reconstruída a partir desses registros; permanece explicitamente indisponível até a instrumentação própria proposta na análise, sem simulação em produção. Sem inventar polígonos de bairros, nem geocodificar externamente endereços privados. Coordenadas do acervo são aproximadas por definição. A base pública foi incluída após a conferência real encontrar zero coordenadas no acervo; não altera cadastros e não escolhe referências OSM ambíguas. Não altera cadastros nem exige migração.
