# Plano: pedidos imobiliários no Cliente 360

**Data:** 2026-10-22 · **Especificação:** [spec.md](spec.md)

## Resumo
Consumir `imobiliaria.lead.recebido` no módulo Pessoas, reutilizar `identificar` e `rastrear`, publicar vínculo mínimo `pessoas.pedido.identificado` com ID determinístico. Não acessar tabelas da imobiliária pelo módulo Pessoas. Não promover consentimento do formulário a marketing.

## Contexto técnico
- TypeScript estrito, Zod existente, eventos do modulo-sdk.
- Armazém Pessoas existente: memória serializada e Postgres com comTenant/RLS.
- Vitest, teste do consumidor e teste de ligação imobiliária→Pessoas na aplicação.
- Sem dependência nova, migration ou tabela nova nesta etapa.
- Meta: replay idempotente e isolamento verificável. Sem meta de latência inventada; medir antes de otimizar.
- Interface existente: Cliente 360 mostra registro de origem e atendimento.

## Constituição
- Módulos por contratos/eventos: atendido.
- Isolamento: armazém existente por tenant, empresa parte da chave de origem.
- LGPD: não copiar mensagem livre; notificação derivada somente IDs; não conceder marketing.
- Teste antes: regressão do consumidor antes do código; integração local após ligação.
- Ferramentas de IA: nenhuma ferramenta nova.
- Licenças: nenhuma dependência nova.
- Português: nomes e mensagens em português.

## Estrutura
- `packages/mod-pessoas/src/modulo.ts`: consumidor e dependência do barramento inicializada.
- `packages/mod-pessoas/src/pedidos.test.ts`: replay, isolamento e notificação mínima.
- `packages/mod-imobiliaria/src/index.ts`: nome da empresa no evento de origem.
- `apps/api/src/pedidos-pessoas.test.ts`: contrato integrado entre módulos.
- `specs/014-integracao-pedidos-pessoas/`: pesquisa, contratos, dados, guia e tarefas.

## Sequência
1. Escrever testes e observar falha de consumidor ausente.
2. Validar payload mínimo, identificar e rastrear atendimento idempotente.
3. Publicar vínculo com chave estável e proveniência sem contatos.
4. Testar ligação real com módulos/repositórios de memória, sem mocking dos serviços de domínio.
5. Executar verificações e registrar limitações de Postgres real indisponível.

## Riscos e limites
O outbox ainda não compartilha a transação de domínio. Não declarar captura atomicamente garantida. Cadastro usa política atual de identidade, com contatos não verificados. Integração posterior com CRM deve consumir notificação idempotentemente. Consentimentos permanecem na origem até consolidar autoridade, sem concedê-los duas vezes.
