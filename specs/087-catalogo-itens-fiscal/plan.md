# Implementação incremental

Reutilizar React/Vite, Fastify, sessão validada do painel e RepositorioRegistros do schema `construtora`, preservando o banco existente e RLS. Contrato browser-safe em `apps/api/src/erp-catalogo-modelo.ts`; serviço, validações e rotas em arquivos dedicados `erp-catalogo-*`; UI em `PainelCatalogoItensErp` isolada do ERP monolítico. Usar transação por tenant para item, unicidade, controle de versão e auditoria, sem novas dependências ou migrations.

Manter o tema branco/azul-marinho do ERP. Formulário dividido por assunto com labels, estado de carregamento, erros e confirmação de descarte/exclusão. As mensagens diferenciam cadastro ativo de validação fiscal externa. A loja e o PDV consomem projeções do mesmo catálogo; o serviço fiscal interno devolve parâmetros e pendências, sem transmitir documentos. Não importar funções de Node para o frontend.

Constituição: banco via `comTenant`, nenhuma exposição pública de fiscal/custo, validação estrita com testes de negócio, dados fictícios, PNPM lock preservado. Enviar branch isolada a PR; revisão humana e publicação manual são etapas posteriores. A indisponibilidade de LSP gerenciado para um projeto externo é suprida pelo `tsc --noEmit` já existente.
