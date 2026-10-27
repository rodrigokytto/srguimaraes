# Base documental autorizada com fontes

Permitir cadastrar texto já extraído por página, revisar versões e buscar trechos com fonte verificável. Reutilizar PostgreSQL/Drizzle e a autorização da IA. Somente repositórios públicos e componentes confiáveis; nenhuma dependência externa nova nesta etapa.

Critérios: tenant da sessão e empresa pelo site; gestão separada de leitura; visibilidade equipe/restrito; rascunhos não aparecem na busca; aprovação ativa uma versão; retirada/sucessão impede novas consultas à versão anterior; ingestão idempotente e conflitante detectada; citações com documento, versão, hash e página; nenhuma resposta inventada quando não há fonte; consulta por POST sem texto sensível na URL; ferramenta de busca para agentes; persistência e índice textual PostgreSQL em português; teste de reinício, RLS, restrições, versões, permissões e interface desktop/celular.

Fora do escopo: OCR/PDF binário, busca vetorial/pgvector, geração livre por LLM, emissão/pagamento automático, ingestão de receitas oftalmológicas, publicação e alteração de credenciais.
