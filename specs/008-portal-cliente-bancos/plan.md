# Plano

Preservar alterações em andamento do atendimento contextual. Criar módulo portal com schema próprio, repositório transacional existente, autenticação independente com scrypt e sessões revogáveis. Adaptador HTTP da aplicação resolve site/tenant e exige sessão da equipe para administração. Cookies HttpOnly e SameSite; mutações exigem cabeçalho próprio e origem compatível.

Frontend React carregado sob demanda em /cliente e gestão /plataforma/portal-clientes. Registro de conexões por empresa e catálogo de capacidades; primeiro adaptador de consulta Asaas com homologação/produção explícitos, extensível sem dependência do fornecedor na regra de domínio. Pagamentos e crédito guardam solicitações e evidências; não fazem transferências sem adaptador homologado.

Validar domínio, HTTP, persistência/RLS, integração Postgres se Docker estiver disponível e E2E com dados fictícios. Executar verificar e build. Publicação/infra não autorizadas explicitamente: entregar código local verificável.
