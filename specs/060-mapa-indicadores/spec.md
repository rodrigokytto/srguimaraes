# Inteligência territorial detalhada
Criado em 31/10/2026. Branch `codex/mapa-indicadores-20261031`.
## Cenários e testes
### US1 — Recortar o mercado (P1)
Corretor seleciona vários tipos, finalidade, preço, quartos e período. Oferta é o estoque atual; demanda respeita a janela selecionada. Teste independente: casa + terreno exclui apartamento; período exclui buscas antigas, sem alterar estoque atual.
### US2 — Comparar bairros e camadas (P1)
Usuário liga calor, marcadores de oferta e demanda separadamente, ordena bairros e consulta preço mediano, novas publicações, visualizações acumuladas e procura por oferta. Teste: as flags alteram marcadores sem alterar os totais; ausência de preço não vira zero.
### US3 — Conhecer os tipos e resultados (P2)
Usuário vê ranking por tipo e situação das vendas. Indicadores de vendas só usam conclusão confirmada e data efetiva. Sem esse contrato, mostrar indisponibilidade, explicando o que falta; status vendido não comprova venda no período.
## Requisitos
- FR001: filtros por vários tipos incluindo outros, finalidade, faixa de preço, quartos mínimos e período de até 180 dias.
- FR002: datas inválidas, invertidas ou futuras são recusadas com mensagem compreensível.
- FR003: flags independentes para calor, oferta e demanda, com legenda e detalhes acessíveis na lista.
- FR004: indicadores e rankings compartilham o mesmo recorte; métricas atuais, acumuladas e do período têm rótulos distintos.
- FR005: preço de venda e aluguel não se misturam; medianas ignoram valores ausentes/zero.
- FR006: tenant, empresa e permissão de pedidos permanecem obrigatórios; nenhum contato, endereço privado ou texto livre é exposto.
- FR007: vendas confirmadas exigem fonte e data confiáveis; não inferir de atualizadoEm nem de pedido ganho.
- FR008: celular e tablet sem transbordamento horizontal, controles com pelo menos 44px e lista disponível sem cartografia.
## Entidades
Recorte territorial; bairro agregado; indicador com unidade e temporalidade; distribuição por tipo.
## Critérios de sucesso
Todos os testes de isolamento e recorte passam; cinco formatos de dispositivo permitem alterar filtros, flags e detalhes sem sobreposição; nenhum indicador usa dado estimado sem identificação.
## Premissas
Não ativar rastreadores, não importar concorrentes nem inventar visitantes. Não alterar banco ou produção nesta rodada. Publicação coordenada separadamente.
