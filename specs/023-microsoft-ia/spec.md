# Integração Microsoft: agentes e conhecimento com fontes

**Branch**: codex/microsoft-ia-20261022 · **Criada**: 22/10/2026 · **Status**: implementada e homologada tecnicamente; candidata final sem tráfego, promoção aguardando conferência visual autenticada (T014).
**Pedido**: implantar e ativar Microsoft Agent Framework e Microsoft GraphRAG na plataforma existente.

## Jornadas e testes
### P1 — equipe de análise auditável
Equipe solicita análise sobre evidências autorizadas, acompanha coleta, análise e revisão e recebe conclusão com fontes. Cada etapa tem permissão, limite e histórico. Teste: execução real da equipe, recusa de fonte ausente, resultado identificando papéis e efeitos não executados.
### P1 — consultar conhecimento com fontes
Equipe atualiza um conjunto limitado de conhecimento autorizado e pergunta sobre ele. Resposta cita documentos existentes no mesmo conjunto; sem base suficiente, informa a limitação. Teste: indexação e consulta reais, identificadores resolvidos e rejeição de citação inexistente.
### P2 — acompanhar e desativar
Administradores consultam saúde, versão, última execução, custo e estado de cada motor separadamente. Falha do novo motor não derruba as áreas existentes. Teste: motor ausente ou falho fica explicitamente indisponível; sistema atual continua funcionando.

## Casos extremos
Sem corpus; base desatualizada; falha parcial de indexação; orçamento esgotado; consulta concorrente; permissões revogadas; resposta sem fonte; prazo excedido; tentativa de reutilizar índice de outra empresa; entrada contendo dados pessoais/saúde; licença incompatível com política local.

## Requisitos funcionais
- FR001 Utilizar os projetos oficiais de fato, com versões verificadas; referências e grafo existente não contam como ativação.
- FR002 Preservar navegação, módulos, banco e trabalho paralelo; implantação somente após candidata e testes.
- FR003 Evidências, índice, cache e histórico separados por tenant, empresa e versão do conjunto.
- FR004 Começar por dados públicos e agregados autorizados; não importar automaticamente cadastros, contratos privados, contatos ou receitas oftalmológicas.
- FR005 Agentes agem apenas por ferramentas declaradas, sem concessão de crédito, pagamento, contato, compra ou alteração de negócio.
- FR006 Reutilizar modelos próprios/GCP e orçamento existente; nenhuma chave ou provedor externo adicional.
- FR007 Limites explícitos de corpus, iterações, simultaneidade e chamadas do modelo; estimativa/custo visíveis antes de indexações extensas.
- FR008 Ativação independente, saúde real, erros claros e histórico auditável; não declarar ativo apenas por URL configurada.
- FR009 Examinar dependências transitivas, artefatos e licenças antes de distribuir imagem. Gate incompatível permanece bloqueado até exceção expressa do responsável, sem alteração silenciosa da política.
- FR010 Respostas e dinheiro em português do Brasil, valores em R$ e fonte/data junto aos dados.

## Entidades
Execução de equipe (escopo, etapas, fontes, modelo, custos, estado); conjunto de conhecimento (escopo, versão, manifesto e documentos); índice (artefatos, versão, estado); consulta (pergunta minimizada, índice, resposta e citações); inventário de dependências (versões, hashes, licenças e decisão).

## Critérios de sucesso
Uma análise completa com revisão e fonte verificável; uma indexação/consulta com fontes verificáveis; nenhum resultado cruzado entre empresas; falhas isoladas; nenhuma ação comercial automática; regressões existentes aprovadas e reversão preparada antes de tráfego.

## Assunções e limites
Ativar os dois recursos conforme autorização já dada, mantendo o link principal. A solicitação de projetos MIT não é tratada como dispensa automática de restrições explícitas sobre licenças transitivas. Corpus inicial minimizado; expansão documental depende de fontes e permissões reais. Licenças e custos são decisões operacionais comprovadas, não números fictícios.
