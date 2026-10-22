# Cérebro e IA — tela de governança dos modelos e agentes

## Objetivo
Dar à diretoria e à equipe técnica uma tela única (`/plataforma/cerebro`) para ver gasto, qualidade e segurança da IA do grupo e para mudar rotas e instruções com histórico, sem tocar em código. Levantamento aprovado em 21/10/2026 (pacote "Cérebro e IA", itens I1–I16), implementado sem dependência nova de backend e só com `diff` (BSD-3) no site.

## Aceite
- Visão geral: gasto × limite por provedor e por empresa (alerta a partir de 80%), chamadas, tokens, latência p50/p95, erros, % de reserva e série diária por modelo. Chamadas de teste (playground, avaliações, bateria) não entram nos números de produção.
- Rotas e modelos: principal, reserva, limite e instrução ativa por tarefa; alterar rota por tenant exige motivo e grava histórico (quem, quando, antes/depois); reserva acionada nas últimas 24 h com o motivo (falha do principal).
- Instruções: versões numeradas por tarefa com autor e nota, ambientes teste/produção, promover e reverter, diff entre versões, exportar/importar no estilo dotprompt. O cérebro usa a versão em produção.
- Playground: mesma tarefa em 2 a 4 alvos lado a lado, com texto, custo, tokens, tempo e moderação; não grava aprendizado nem uso de produção; salvar como caso de teste.
- Avaliações: conjuntos e casos, experimentos em fila no processo, notas automáticas (igual, contém, não contém, regex), juiz opcional pela rota copiloto, nota humana, arena com voto cego e ranking Elo.
- Aprovações: fila única com prazo, evidência, diff e trilha; Aprovar, Editar ou Rejeitar (motivo obrigatório na rejeição). Aprendizados propostos entram na fila; outros módulos usam o serviço `ia.aprovacoes`. Etapas do mod-automacao aparecem na mesma caixa, decididas pelo próprio módulo.
- Rastros: spans no padrão OpenTelemetry GenAI (tarefa → tentativas de modelo → moderação; ferramentas registradas pelo chamador), árvore com tokens, custo e entrada/saída mascaradas.
- Modelos e saúde: catálogo de `vendor/modelos.tsv` com licença dos pesos, estado dos servidores próprios, métricas do vLLM e do dcgm-exporter, llama-swap, benchmarks registrados e tabela de preços (vazia por padrão).
- Moderação: decisões gravadas com trecho mascarado, contagem por categoria e ação, marcar falso positivo, bateria adversarial embutida e importação do relatório do garak.
- Nenhum CPF, CNPJ, telefone, e-mail ou cartão guardado em claro em rastros, decisões ou casos salvos.

## Plano
- `packages/mod-ia`: módulos puros (`mascara`, `prometheus`, `telemetria`, `uso`, `dotprompt`) e serviços com `RepositorioRegistros` no schema `ia` (`configuracao`, `avaliacoes`, `aprovacoes`, `moderacao`, `saude`). Alto volume (usos e spans) em buffer circular; agregados diários persistidos com histograma de latência.
- `CerebroIA` ganha resolvedor de rota e de preço por tenant, contexto de rastro, alvo e instrução avulsos (playground) e motivo da reserva.
- Router `ia` estendido mantendo os procedimentos atuais; permissões `ia.usar`, `ia.administrar` e `ia.aprovar`.
- `apps/api`: lê `vendor/modelos.tsv`, liga o schema `ia` quando `GRUPO_REPOSITORIO=postgres`.
- Site: `Cerebro.tsx` com nove abas, gráficos SVG simples, diff com jsdiff.

## Fora desta entrega
Monaco, ai-elements, agent-prism e Laminar como pacotes; FastChat; jobs de garak/giskard/lm-eval (rodam fora e têm os resultados importados); gpustack; exportador OTLP para o Cloud Trace.

## Tarefas
- [X] Testes de máscara, Prometheus, rastros, uso agregado, dotprompt, configuração, avaliações, aprovações, moderação e saúde.
- [X] Cérebro com rota por tenant, rastros e playground.
- [X] Router e serviço `ia.aprovacoes`.
- [X] Tela e documentação.
