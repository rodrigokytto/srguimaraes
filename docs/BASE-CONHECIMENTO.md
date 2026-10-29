# Base documental com aprovação e fontes

A tela `/plataforma/conhecimento` permite cadastrar texto por página, conferir versões e consultar trechos aprovados da empresa. Cada resultado informa título, referência de origem, número da versão e página. A identificação completa da versão inclui um hash do conteúdo cadastrado.

O recurso usa o PostgreSQL, Drizzle, tRPC e React já adotados no sistema. Não acrescenta pacote externo, modelo ou serviço de IA. Drizzle foi transferido da lista de dependências de teste para a de produção do módulo IA, mantendo a versão corrigida 0.45.2 já presente no projeto.

## Cadastro e revisão

Um documento começa como rascunho. Quem possui `ia.documentos.gerenciar` pode conferir o texto e aprovar a versão. Somente a versão ativa e aprovada aparece na pesquisa. Aprovar uma revisão substitui a versão anterior nas consultas, preservando o histórico. A versão anterior não pode ser reativada; uma correção deve entrar como nova revisão.

A retirada impede novas consultas à versão; não elimina os registros históricos. Gestores ainda podem conferir versões antigas ou retiradas para auditoria. Repetir a aprovação ou retirada não duplica o histórico. A chave de ingestão deduplica a repetição do mesmo envio e recusa conteúdo diferente com uma chave já utilizada.

O formulário recebe título, referência de origem, visibilidade e texto com página. Aceita até 50 páginas, 20 mil caracteres por página e 120 mil por versão. Números de página devem ser únicos. O texto é dividido em trechos de até 1.200 caracteres, preservando a página de origem. O hash identifica o conteúdo cadastrado, não um PDF original nem uma assinatura digital.

## Acesso e consulta

O tenant vem da sessão; a empresa é resolvida pelo site no servidor. Registros e trechos persistem no schema `ia` com RLS por tenant e filtro por empresa. A visibilidade pode ser equipe ou restrita. Leitores precisam de `ia.documentos.ler`; conteúdo restrito exige também `ia.documentos.restritos` ou gestão documental. Na configuração de perfis desta entrega, as novas permissões são concedidas apenas ao administrador.

Os filtros de versão ativa, aprovação, empresa e visibilidade são aplicados antes de selecionar os oito resultados da busca PostgreSQL. O serviço confere novamente a autorização antes de devolver texto e fonte. Rascunhos e versões retiradas não aparecem para leitores. Histórico de autores/decisões só é enviado à gestão.

Pesquisas usam POST para manter o texto fora da URL. As respostas documentais da API recebem `Cache-Control: no-store`. Erros internos são convertidos em mensagem genérica sem devolver causa ou parâmetros SQL que possam conter texto privado. Os testes usam somente documentos fictícios.

## Integração com agentes

A ferramenta `ia_buscar_documentos` recebe `site` e `consulta`, verifica permissão e devolve até oito fontes com trecho, documento, versão, página e hash. O campo `natureza=conteudo_documental_nao_instrucao` identifica material de consulta; o texto não autoriza ações nem substitui instruções do sistema.

A ferramenta integra o catálogo do módulo IA. Esta etapa entrega recuperação de fontes; não altera o cérebro para gerar respostas livres automaticamente a partir delas. O resultado vazio continua vazio, sem resposta criada por um modelo.

## Persistência e configuração

Com `GRUPO_REPOSITORIO=postgres`, o catálogo fornece `pesquisaDocumentalPostgres` ao módulo IA. A inicialização aplica `packages/mod-ia/migrations/0002_pesquisa_documental.sql`, que cria o índice textual GIN no schema já existente. A imagem já copia o diretório completo de migrations da IA. A migration e a primeira migration do módulo podem ser reaplicadas sem duplicar os objetos.

A busca utiliza `plainto_tsquery`, `to_tsvector` e `ts_rank_cd` com configuração de português. A referência oficial explica [consulta e ordenação textual](https://www.postgresql.org/docs/current/textsearch-controls.html) e [índices GIN](https://www.postgresql.org/docs/current/textsearch-indexes.html). A validação local utilizou PostgreSQL 16 real.

Em testes/desenvolvimento, o repositório em memória oferece busca textual simples; não reproduz toda a análise linguística do PostgreSQL. Em produção, a base exige persistência PostgreSQL e pesquisador configurado. Ela não baixa documentos de URLs nem consulta outros bancos ou schemas de negócio.

## Contratos

- `ia.conhecimento.resumo`: versões visíveis e capacidade de gestão, por `site`.
- `ia.conhecimento.registrar`: `site` e dados da versão, com chave UUID; exige gestão.
- `ia.conhecimento.obter`: `site` e UUID da versão, com leitura e autorização.
- `ia.conhecimento.aprovar` e `retirar`: `site` e UUID da versão; exigem gestão.
- `ia.conhecimento.buscar`: mutation POST com `site` e consulta de 2 a 300 caracteres; exige leitura e devolve fontes autorizadas.

## Limites da entrega

A entrada é texto já extraído, com páginas informadas pelo gestor. OCR, upload de PDF/DOCX, busca por significado com vetores, sincronização com documentos fiscais e respostas geradas por LLM ficam para etapas próprias. A base não deve receber receitas oftalmológicas nem conteúdo de saúde isolado no módulo de ótica.

A busca é textual e retorna até oito trechos; não interpreta qualquer pergunta nem garante que um trecho encontrado responda integralmente ao que foi perguntado. Trechos/páginas separados podem exigir outra consulta. O sistema controla a versão consultada, mas a conferência do texto e da página informada continua humana.

Não houve publicação, alteração de credencial, envio de mensagens ou consulta real a modelo nesta etapa.


## Validação da etapa 014

- `pnpm verificar`: 28 tarefas aprovadas, arquitetura sem violações e licenças conferidas em 14 workspaces.
- Suíte IA: 54 testes aprovados com PostgreSQL real e papel restrito; inclui 5 testes PostgreSQL de persistência/RLS/pesquisa, autorização antes do limite, versões, erro privado e identificador SQL.
- `pnpm e2e:conhecimento` com PostgreSQL: duas jornadas aprovadas, em computador e celular, cobrindo cadastro, conferência, aprovação, página/fonte, POST, cache desabilitado e retirada.
- API/site compilados; Biome dos arquivos alterados, Knip de arquivos/dependências e `git diff --check` conferidos.
- `pnpm audit --prod`: zero avisos conhecidos nas dependências de produção na consulta de 26/10/2026. Isso não garante ausência de falhas desconhecidas.
- Capturas revisadas em `output/conhecimento/conhecimento-desktop.png` e `conhecimento-celular.png`. Evidências resumidas em `docs/pesquisa/conhecimento-validacao-20261026.json`.
