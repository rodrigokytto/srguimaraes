# Contratos propostos

Todos passam pela sessão da plataforma; tenant/empresa derivados da autorização e não aceitos diretamente do navegador. Sem endpoint público de execução, URL arbitrária ou comando de shell.

- motores.consultar: permissão ia.ler. Retorna versão instalada, estado configurado/verificado/indisponível/bloqueado, última verificação e motivo seguro. Verificado exige execução real, não flag/URL.
- equipes.executar: permissão ia.usar + permissões de cada fonte. Entrada: site, tema permitido, chave de idempotência. Fonte obtida por ferramentas declaradas; limite de iterações/chamadas/custo por empresa. Retorno: id de execução; leitura de resultado exige mesmas fontes.
- conhecimento.preparar: permissão administrativa/ia de indexação + permissões das fontes. Entrada: site, conjunto permitido, teto de documentos/custo. Retorno: snapshot e estimativa/limites; não importar texto de cliente arbitrário.
- conhecimento.indexar: mesmas permissões, snapshot pronto e orçamento reservado. Retorno: job assíncrono e etapas; erro de qualquer etapa impede publicar novo índice.
- conhecimento.consultar: ia.usar + permissões de todas as fontes do índice. Entrada: site, snapshot autorizado, pergunta limitada. Retorno: resposta, contexto e citações resolvidas para manifesto da versão. Sem índice pronto ou fonte insuficiente retorna pendência explícita.
- execucoes.obter/cancelar: escopo e permissões por fonte; cancelamento impede novas etapas mas não promete reverter chamadas feitas. Erros não contêm credenciais, prompts ou dados privados.

Transporte interno privado autentica identidade e job com TTL, orçamento e idempotência. Namespace é gerado pelo backend por tenant/empresa/snapshot. Índices, caches, vetores, logs e artefatos têm o mesmo isolamento. Ativação inicial inclui somente operações de leitura/análise; não permite pagamentos ou decisões de crédito.
