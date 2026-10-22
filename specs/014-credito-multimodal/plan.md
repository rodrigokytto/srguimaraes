# Plano: crédito multimodal
TypeScript estrito, Zod existente, React/Vite, Fastify; sem dependências novas. Schema e repositório do portal existentes; sem migrações. Novos cálculos puros no módulo portal, rotas autenticadas e painel de empréstimos. Consulta Mercado Pago integrada ao mecanismo de vínculo/conciliação atual, por domínio fixo e validação estrita da resposta. Diagnóstico do dossiê somente leitura.

## Constituição
Isolamento via repositório existente; sem acesso entre módulos; sem dados pessoais externos; revisão independente mantida; testes antes do código; nenhuma licença nova. Gates antes/depois do desenho aprovados.

## Sequência
Teste de cálculos e validações → implementação pura → testes dos conectores → conector → testes HTTP → rotas → UI → testes E2E → verificar → revisão/deploy com conferência de publicação paralela.
