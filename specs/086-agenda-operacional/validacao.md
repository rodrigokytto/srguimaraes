# Validação da agenda — 14/11/2026

Implementação: calendário mensal e lista com filtros; formulário editável, cancelamento com motivo, histórico de versões, vínculo a cliente, imóvel, atendimento e funcionário autorizado. A rota não usa mais o calendário demonstrativo. Visitas já recebidas continuam na aba própria do CRM.

Os compromissos usam o repositório CRM existente, com isolamento de tenant/empresa, controle de versão e validação de sobreposição entre compromissos operacionais do responsável. A checagem de conflitos não unifica ainda as reservas da aba de visitas legada.

## Evidências locais

- `pnpm verificar` passou: tipos, testes, arquitetura e licenças; 40 tarefas concluídas. Reexecução final após preenchimento contextual em andamento.
- 4 testes Playwright passaram: agenda e financeiro, desktop e Pixel 7.
- Criar, reabrir após recarregar, editar, cancelar e preservar histórico.
- Financeiro: cobrança de R$ 123,45 sem liquidação ou referência externa; solicitação de R$ 67,89 aguardando revisão; autoaprovação recusada.
- Nenhuma chamada de emitir, vincular ou conciliar realizada pelo navegador. Sem transferência real.
- Fixture financeira local altera apenas o indicador `persistente` da resposta para exercitar a tela contra o servidor local em memória. Não representa homologação bancária nem teste de persistência PostgreSQL ponta a ponta.
- Outro teste confirma que a agenda bloqueia o financeiro sem persistência, sem oferecer demonstração.
- Capturas desktop/celular revisadas; sem rolagem horizontal. Diálogo com navegação e fechamento por teclado.

## Correções da base integrada

Base main 970a5390 contém correções anteriores. Restaurado import da tela legada Pedidos ainda usada em App. Origem documental adicionada ao contrato de eventos sem converter silenciosamente para outra origem, com teste.

## Limites e publicação

Pagamentos são solicitações com aprovação de outra pessoa; a transferência ocorre no banco e exige comprovação externa. Concluir agenda não liquida cobrança nem pagamento. Referência da agenda acompanha texto de instrução/descrição; não há novo vínculo relacional no financeiro.

Publicação e conferência em produção pendentes. Nenhum registro ou dinheiro real foi alterado na validação.
