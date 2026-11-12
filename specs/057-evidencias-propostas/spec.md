# Leitura privada de anexos e evidências de propostas

Objetivo: ler PDFs e imagens já recebidos no portal de fornecedores, extrair total, frete e prazo com página/trecho, confrontar com o cadastro e incorporar divergências à recomendação, mantendo aprovação humana.

Plano: tarefa privada `leitura_propostas` no Cérebro (limites, uso e custo sem documento/resultado em logs), leitor de visão existente no GCP, saída JSON fechada. Serviço por anexo com cache por empresa/convite/hash/política, integridade do arquivo, isolamento e auditoria. Leitura fora da transação; revalidar vínculo antes de salvar. Texto do arquivo é dado não confiável, nunca instrução. Nenhuma ferramenta disponível ao extrator.

Evidências transcritas por IA não equivalem a certificação. Validar tipos, limites, presença literal dos números no trecho, natureza do campo e base do prazo. Diferenciar dias úteis/corridos e referência (aprovação/pagamento). Mostrar ausências, ambiguidade, leitura indisponível e divergências entre anexos. Não substituir cadastro automaticamente.

Recomendação: excluir propostas com divergência documental conhecida; falta de leitura/evidência reduz a pontuação documental e aparece como pendência. Conferência humana permanece obrigatória, inclusive para documentos ainda não analisados. Nova evidência altera assinatura e invalida aprovações anteriores; pedidos já emitidos preservam snapshot.

Tarefas: testes de contrato e divergência; serviço/cache/confronto; integração privada; interface por anexo e evidências no ranking; testes reais PDF/imagem, divergência e documento ambíguo; regressão, CI, candidata e publicação preservando revisão ativa.

Não habilitar ações financeiras, enviar pedidos ou alterar arquivos dos fornecedores. Não afirmar que o texto/página extraídos são verificados independentemente: disponibilizar download e exigir conferência da equipe.

Revisão manual: leitura incorreta ou arquivo substituído pode ter sua extração retirada do ranking por usuário identificado, com justificativa de pelo menos20 caracteres. Arquivo e extração permanecem no histórico. A retirada invalida análise/aprovação anterior, não edita valores e não pontua confirmação documental. A conferência humana passa a ser responsável por essa evidência.
