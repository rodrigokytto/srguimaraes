# Pesquisa — 22/10/2026
- BCB432: meta Selic, diária, %a.a.; catálogo https://dadosabertos.bcb.gov.br/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom (atribuição BCB/SGS; ODbL do conjunto).
- BCB433: IPCA, variação mensal, pode ser negativo. Fonte original IBGE https://www.ibge.gov.br/indicadores/indicadores-ipca.html . API oficial respondeu 01/09/2026=0.82. Exibir origem e competência; não replicar base integral.
- ultimos/1 da432 retornou 04/11/2026 (futuro). Usar dataFinal=hoje, rejeitar futuros e escolher observação válida mais recente. Sem números fixos alternativos.
- INCC192 sem variante confirmada: excluir para não confundir INCC-DI/M/10 ou aplicar correção indevida.
- Especialistas reutilizam modelo já configurado. Criar agentes adicionais não comprova implantação de modelos novos; interface informa a diferença.
