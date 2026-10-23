# Pesquisa de integração

## Decisões e evidências
- Microsoft Agent Framework: fixar `agent-framework-core==1.23.0` (MIT), sem metapacote `agent-framework` que ativa `core[all]` e conectores preview. API publicada: Executor + @handler + WorkflowBuilder(start_executor=..., output_from=[...], max_iterations=...). `workflow.run` devolve WorkflowRunResult e get_outputs(); não usar set_start_executor de exemplos antigos. Callback ao Cérebro atual preserva modelo, moderação, orçamento e auditoria.
- Microsoft GraphRAG: `graphrag==3.3.0` (MIT), Python>=3.11,<3.14. Alvo proposto Linux x86_64/Python3.12 separado do serviço Node. API oficial build_index retorna lista de resultados: verificar error de todas as etapas. global_search retorna resposta e contexto; resolver citações do snapshot efetivamente consultado. local_search exige embeddings/vetores e não pode ser declarado ativo sem esses serviços testados.
- FastGraphRAG não elimina todos os custos de LLM; relatórios de comunidades continuam usando modelo e pipeline padrão gera embeddings. Não usar NLP inglês como se estivesse validado para documentos pt-BR.
- GraphRAG está em manutenção e não é oferta oficialmente suportada; fixar versões, medir pequeno corpus e manter reversão independente.

## Gate comprovado: licença
Resolução conjunta Linux/Python3.12 gerou 141 pacotes em requirements.lock, com hashes. Metadados de todas as versões em evidencias/licencas-metadados.json. Pacotes oficiais MIT não tornam todas as transitivas MIT.

Confirmados por inspeção dos LICENSE dos wheels na pesquisa: certifi2026.10.19 MPL-2.0; tqdm4.70.1 MPL-2.0 AND MIT; orjson3.13.0 MPL-2.0 AND(Apache-2.0 OR MIT). O menor orjson permitido3.11.6 também contém MPL; não há solução por pinning dentro do contrato. MAFcore também traz PSF-2.0 e regex Apache-2.0 AND CNRI-Python, fora da enumeração estrita local, embora permissivas. pypdfium2 acrescenta licenças incorporadas: não presumir cobertura apenas pelo metadata. Azure-core/search têm metadata vazio e precisam LICENSE do wheel, não rejeição automática do projeto sem consultar o artefato.

**Decisão:** não instalar dependências no runtime, modificar allowlist ou ativar serviços enquanto a exceção expressa não for decidida. Até aqui houve resolução/metadados, sem instalação ou transferência de dados do cliente. Não remover dependências nem criar shims para aparentar conformidade. Não chamar o grafo existente de Microsoft GraphRAG.

## Alternativas consideradas
1. Instalar tudo no serviço Node atual: recusado para evitar dependências nativas/custos afetarem produção.
2. Substituir por busca no grafo próprio e rotular GraphRAG: recusado, não atende ao pedido.
3. Serviço Python isolado, pacote real e exceção limitada: proposta adequada, condicionada ao gate e à auditoria final dos wheels/SBOM.
4. Manter licença só permissiva sem exceção: mantém componentes atuais; não permite a implantação íntegra do GraphRAG pedido.

## Fontes primárias
- https://github.com/microsoft/agent-framework
- https://pypi.org/pypi/agent-framework-core/1.23.0/json
- https://github.com/microsoft/graphrag
- https://pypi.org/pypi/graphrag/3.3.0/json
- https://microsoft.github.io/graphrag/config/models/
- https://microsoft.github.io/graphrag/index/methods/
- https://microsoft.github.io/graphrag/query/global_search/
- https://pypi.org/pypi/certifi/2026.10.19/json
- https://pypi.org/pypi/tqdm/4.70.1/json
- https://pypi.org/pypi/orjson/3.13.0/json
