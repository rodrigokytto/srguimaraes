# Cobertura progressiva e prioridades de acompanhamento

## Resultado
Permitir continuar coletas parciais do Obrasgov e PCA, sem repetir indefinidamente o primeiro lote. Acrescentar uma fila explicável de acompanhamento baseada em prazos, etapas e qualidade de dados, sem probabilidade de venda ou receita.

## Critérios
- Continuação usa somente estado persistido da empresa autorizada; não aceita cursor ou URL do usuário.
- Obrasgov deduplica por ID oficial, revalida os vínculos municipais e coleta os projetos ainda sem detalhe em lotes de 96.
- PCA mantém a janela inicial e avança até três páginas por município por lote. Datas de observação são individuais.
- Falhas preservam dados e progresso. Continuação obsoleta não sobrescreve outra coleta concluída em paralelo.
- Progresso distingue projetos/páginas, pendências conhecidas e outros limites de cobertura; nenhum contador afirma cobertura do mercado completo.
- Prioridades distinguem prazo de edital, planejamento futuro, obra paralisada, execução sem atualização e vigência prevista encerrada. Sem inferir obra atrasada, pagamento ou oportunidade contratável.
- Dados antigos ficam identificados e cada item tem evidência e ação sugerida. Filtros e paginação acessíveis em computador e celular.
