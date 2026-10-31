# Execução

- [x] Ler integralmente o diagnóstico e confrontar a versão anterior com os contratos atuais.
- [x] Isolar a entrega da liberação já publicada; preservar módulos, dados e migrations.
- [x] Reproduzir por teste a inclusão incorreta de vendido no comparativo.
- [x] Corrigir busca natural, filtros-base, resposta antiga e distinção das contagens.
- [x] Criar modos públicos Grade/Lista/Mapa, cobertura explícita e fallback.
- [x] Corrigir contexto da entrada e envio POST; orientar recuperação sem inventar serviço.
- [x] Expor áreas, custos ausentes, conflito de descrição, origem e atualização.
- [x] Expor premissas da parcela, cálculo datado e tabela acessível.
- [x] Corrigir semântica/recorte dos comparáveis do acervo.
- [x] Ajustar foco, formulários, anti-spam e sobreposições em telas pequenas.
- [x] Validar as cinco rotas públicas do conector IBGE e exportar quatro indicadores reais com lineage, somente localmente.
- [x] Mapear integralmente fontes e dependências externas sem marcá-las como ativas.
- [x] Verificação de tipos, testes, arquitetura e licenças (40 tarefas).
- [x] Regressão com PostgreSQL real local: 142 aprovados, oito ignorados da suíte.
- [x] Jornadas públicas: 33 aprovados, um caso não aplicável fora de celular.
- [x] Finalizar a última execução de quatro formatos, capturas e recibo de verificação: 35 aprovados, um caso não aplicável acima de 900 px; inclui redimensionar entre 834/900/901 px.
- [x] Preparar a branch/PR separado, preservando a dependência da consolidação #87. O link e o estado remoto ficam no recibo da entrega.

## Próximos incrementos com dependência externa

Não estão habilitados por este PR: ingestão de feed parceiro ainda não contratado, bases autenticadas municipais/cartorárias, indicadores de negócios fechados sem evidência, CSV de 14 linhas não anexado, análise de risco por lote e cenários completos de investimento. Critérios e contratos estão em `matriz.md`. Essas pendências não devem aparecer na plataforma como coleta realizada, métrica local ou recurso ativo.

- [x] Backup novo, candidata corrigida, CI completo e promoção por revisão exata/etag.
- [x] Conferência pública e privada no domínio principal, nos quatro formatos, com dados preservados.
