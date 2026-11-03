# Pesquisa técnica

Decisão: Leaflet1.9.4 estável, BSD-2-Clause, repositório oficial Leaflet/Leaflet. Calor próprio em canvas, sem plugin adicional antigo; DPR limitado a2, camada sem captura de ponteiro e seleção por circleMarker; mesma informação acessível em lista. Alternativas: MapLibre/WebGL (mais pesado para este recorte) e plugin externo de calor (desnecessário).

Mapa inicial: centro da sede aproximado [-14.62,-57.49], referência IBGE mapa municipal2020. Não é coordenada de visitante. Pontos de bairro derivados exclusivamente do acervo da mesma cidade e arredondados; não são polígonos oficiais.

Ciclo React: criar/remover mapa no efeito, liberar ResizeObserver e eventos, invalidateSize quando o contêiner muda. Isolar CSS/panes, preservar teclado e botão explícito de toque para não prender rolagem. Falha de tiles mantém dados/lista. Sem prefetchar tiles ou registrá-los no cache PWA. Pesquisa delegada de leitura confirmou essas recomendações e a política OSM.

Fontes: https://leafletjs.com/reference.html ; https://leafletjs.com/examples/map-panes/ ; https://leafletjs.com/examples/accessibility/ ; https://raw.githubusercontent.com/Leaflet/Leaflet/main/LICENSE ; https://operations.osmfoundation.org/policies/tiles/ ; https://react.dev/reference/react/useEffect ; https://geoftp.ibge.gov.br/cartas_e_mapas/mapas_municipais/colecao_de_mapas_municipais/2020/MT/tangara_da_serra/5107958_MM.pdf

Sem hooks de extensão registrados. Sem mudanças de infraestrutura, dados reais ou migrations.

A conferência da candidata com dados reais encontrou73 bairros/339 imóveis e nenhuma coordenada. Integramos então28 polígonos públicos IBGE/Censo2022 e130 referênciasOSM dentro do limite municipalIBGE5107958, com prioridade nominalIBGE e rejeição de duplicidadesOSM sem decisão automática. Correspondência nominal conservadora cobre35 bairros/202 imóveis; os demais continuam visíveis sem ponto. Fontes, hashes e licença de dados em docs/BASE-GEOGRAFICA-TGA.md. Sem envio de endereços privados a geocodificador.
