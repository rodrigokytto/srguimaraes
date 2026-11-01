# Plano de autenticação em duas etapas

Branch codex/onda-0-segundo-fator-20261101. Data 01/11/2026. [Especificação](spec.md).

## Resumo

Adicionar inscrição voluntária, entrada com TOTP e recuperação descartável às contas individuais existentes. Guardar fator separado do usuário, validar senha atual nas ações sensíveis e revogar sessões por versão na mesma transação. Não impor inscrição global nesta parcela.

## Contexto técnico

TypeScript estrito, Node crypto, Fastify 5, React/Vite, Vitest, Playwright e PostgreSQL. Sem nova dependência. Reutilizar RepositorioRegistros no schema acesso, com transação serializada por tenant no PostgreSQL. Reutilizar o cofre AES-GCM/HKDF existente com finalidade segundo-fator/tenant/site/usuário. A chave estável vem de PAINEL_SEGREDO; não ler .env nem obter segredo real em testes.

TOTP: HMAC-SHA-1, segredo de 20 bytes CSPRNG, 6 dígitos e 30 segundos, tolerância de um passo em cada direção. Verificar contra vetores RFC. Consumir o contador monotonicamente. Comparação em tempo constante quando aplicável. Recuperação: dez códigos de 80 bits, hashes SHA-256, consumo único na transação; nenhum segredo na projeção de usuário.

Alvo: navegador em computador e formatos móveis, com uso em iPad/WebKit. Não há ativação offline do fator; rascunhos PWA não armazenam chaves/códigos. Metas de tarefa e teste estão em spec.md; nenhuma latência de produção é prometida.

## Conferência da constituição

- Módulos: autenticação continua na API e schema acesso; sem consulta a schema de negócio externo.
- Tenant/RLS: transação de acesso e checagem de site/usuário/versão em toda alteração.
- Privacidade: sem dados de saúde, segredo, OTP ou recuperação em logs/auditoria.
- TDD: vetores, isolamento, replay, throttling e concorrência antes da implementação.
- IA: não participa do fluxo de autenticação.
- Licenças: nenhuma dependência adicionada.
- Simplicidade: reutilizar contas, cofre e sessões; não criar outro provedor de identidade.

Conferência pré e pós desenho aprovada. Gates de implementação são os testes e o aceite; qualidade de requisitos não substitui esses resultados.

## Estrutura

- apps/api/src/segundo-fator.ts e segundo-fator.test.ts: algoritmo, registro, consumo e estado.
- apps/api/src/segundo-fator-rotas.ts e teste correspondente: rotas de inscrição e desativação.
- apps/api/src/usuarios-tipos.ts: contrato de conta sem ciclo com o serviço de fator.
- apps/api/src/usuarios.ts e usuarios.test.ts: senha, integração na autenticação e falha fechada.
- apps/api/src/catalogo.ts e servidor.ts: composição do serviço, login e rotas.
- apps/site-imobiliaria/src/plataforma/SegundoFator.tsx: configuração pessoal e códigos mostrados uma vez.
- apps/site-imobiliaria/src/plataforma/Usuarios.tsx: seção de segurança.
- apps/site-imobiliaria/src/painel/Painel.tsx e lib/api.ts: código opcional no login.
- apps/api/src/producao.integracao.test.ts e e2e/portal/segundo-fator.spec.ts: persistência real e jornada local compilada.

## Riscos e limites

Retornar falha como valor e confirmar a transação antes de produzir erro HTTP; lançar erro dentro dela apagaria os contadores. Verificação e consumo precisam usar a transação persistente para proteger contra réplicas concorrentes. Rotação sem chave anterior falha fechado e exige procedimento próprio; não remover fatores como recuperação automática. TOTP não é resistente a phishing em tempo real. Futuro: passkeys e política obrigatória após inscrição/recuperação operacional validadas.

## Entregas

Pesquisa, modelo de dados, contratos e guia de validação acompanham esta especificação. A publicação fica separada da parcela 81ce7ea9 e coordenada com o publicador. Não gerar fatores em contas reais para ensaiar o recurso.

Revisão de execução: corrigida incompatibilidade de parameter property com strip-types do modo dev; importação nativa conferida. Acrescentado limite persistente da senha primária após teste reproduzir proteção somente por IP. E2E reproduziu rótulo implícito de textarea contendo o próprio conteúdo; associação explícita corrigida. Ambiente de teste em memória compartilha a mesma instância de repositório entre conta e fator, como já acontece por persistência em produção.
