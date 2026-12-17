# Fase1 — Hoje com decisões e evidências

Base consolidada31f51c32b68676b8abeaff827f6c298d1fff31a8, descendente da produção9a353b2a. Sem migração, nova dependência, coleta ou mensagem externa.

## Implementado
Fila de seis cartões por página com filtros e motivo; disponibilidade nunca conferida distinta de vencida; pedidos priorizados pelo motor existente; resumo mínimo de dossiês sem partes/título privado; fontes com última tentativa e sucesso; erro parcial visível sem zero enganoso; links diretos ao imóvel/dossiê/fonte e retorno. Conferência e conclusões usam os fluxos existentes. Dossiês decididos/arquivados não aparecem como pendência aberta.

## Validação local
- pnpm verificar:40/40tarefas, arquitetura e licenças20workspaces.
- Knip obrigatório aprovado; avisos antigos de exports permanecem consultivos.
-16jornadas aprovadas em computador, Android, tablet Android e iPad/WebKit: estoque, falha parcial, dossiê/teclado e diagnóstico específico de fonte.
- PostgreSQL descartável compilado:12integrações e4jornadas da fase1 aprovadas;2documentais não aplicáveis porque esse runner não habilita Documentos. Jornada documental aprovada no runner específico em4formatos.
- Testes unitários de fonte pausada, falha, data futura/inválida, coleta vazia válida, execução demorada, estoque/tenant/permissões, dossiê sem PII e decisão concluída.
- Primeira execução restrita não abriu portas locais; repetida com permissão de execução local. Simulação inicial de falha interceptava somente a primeira consulta duplicada do StrictMode; corrigido o ensaio para interceptar todas, sem alterar a regra do produto.

## Limites e próximas fases
Fila derivada; não é novo motor de workflow. Documentos limitados aos100dossiês abertos mais antigos, estoque1000itens/auditoria20mil, pedidos50prioridades; limites expostos. Não confirma imóveis sem ação da equipe. Conferência operacional não certifica regularidade. Formulários/estados de ausência, comparação, grafo, cenário, IA e60meses ainda serão entregas próprias. Testes de navegador não certificam aparelhos físicos.

## Publicação
PR, CI, candidata e produção pendentes; preencher recibo externo após publicação. Nunca executar testes mutáveis contra produção.

## Aceite de produção — fase 1, 01/11/2026
Publicador confirmou 100% na revisão guimaraes-teste-hoje-a90df8a6, fonte a90df8a636b646cb19af8fdd41b39863257a3b06. Backup 1793546353167 concluído; reversão guimaraes-teste-analise-9a353b2a disponível. Domínio principal aprovado em quatro formatos, 15 módulos e contagens preservados, zero gravações de negócio nos ensaios. Recibo em entregas/jornadas-conectadas-20261101/fase1-publicacao-codex/relatorio-validacao.txt no workspace; manifesto SHA256 16c5d63a0b349ef3160ff509bcf9e9c95e6ebf04fc5b276be16cb0d452610959. PR94 aguarda merge humano; nenhuma aprovação/merge pelo autor.
