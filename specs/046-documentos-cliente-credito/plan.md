# Plano

Adaptador HTTP na API consome serviço público da central de documentos e painel individual do portal. O wrapper do portal já aplica CSRF/cookie e não-cache. Novas rotas repetem autenticação, vínculos e estado antes de listar/receber. Usar sessões reais revogáveis e callback de pessoaNaEmpresa existente. UI carrega por ação explícita, com cancelamento e estados de erro; não processar documentos ao abrir a página.

Reutilizar validação, antivírus, armazenamento, trilha e retenção de mod-documentos. Corrigir deduplicação entre cadastros (etapa anterior). Nenhuma migration, dependência ou infraestrutura nova. Sem adaptador de leitura real, informar não configurado; não inventar extração.

Speckit/superpowers indisponíveis no catálogo; fluxo de especificação e teste antes seguido manualmente.
