# Validação da agenda — 14/11/2026

Implementação: calendário mensal e lista com filtros; formulário editável, cancelamento com motivo, histórico de versões, vínculo a cliente, imóvel, atendimento e funcionário autorizado. A rota não usa mais o calendário demonstrativo. Visitas já recebidas continuam na aba própria do CRM.

Os compromissos usam o repositório CRM existente, com isolamento de tenant/empresa, controle de versão e validação de sobreposição entre compromissos operacionais do responsável. A checagem de conflitos não unifica ainda as reservas da aba de visitas legada.

## Evidências locais

- `pnpm verificar` passou: tipos, testes, arquitetura e licenças; 40 tarefas concluídas. Reexecução após preenchimento contextual também passou.
- 12 testes Playwright passaram: agenda, financeiro, portal do cliente e manutenção, desktop e Pixel 7.
- Criar, reabrir após recarregar, editar, cancelar e preservar histórico.
- Financeiro: cobrança de R$ 123,45 sem liquidação ou referência externa; solicitação de R$ 67,89 aguardando revisão; autoaprovação recusada.
- Nenhuma chamada de emitir, vincular ou conciliar realizada pelo navegador. Sem transferência real.
- Fixture financeira local altera apenas o indicador `persistente` da resposta para exercitar a tela contra o servidor local em memória. Não representa homologação bancária nem teste de persistência PostgreSQL ponta a ponta.
- Outro teste confirma que a agenda bloqueia o financeiro sem persistência, sem oferecer demonstração.
- Capturas desktop/celular revisadas; sem rolagem horizontal. Diálogo com navegação e fechamento por teclado.

## Correções da base integrada

Base main 970a5390 contém correções anteriores. A correção inicial do import de Pedidos foi substituída pela recuperação bancária integrada da main, que usa PedidosCentral nas duas rotas. A correção de tipos do dossiê foi substituída pela correção oficial da main 051b8393, preservando seu contrato de origem.

## Limites e publicação

Pagamentos são solicitações com aprovação de outra pessoa; a transferência ocorre no banco e exige comprovação externa. Concluir agenda não liquida cobrança nem pagamento. Referência da agenda acompanha texto de instrução/descrição; não há novo vínculo relacional no financeiro.

Publicação e conferência em produção pendentes. Nenhum registro ou dinheiro real foi alterado na validação.

Revisão independente encerrou bloqueador de concorrência: autorização de responsável anterior/novo agora é conferida dentro da mesma transação de gravação. Regressão reproduziu a falha anterior e passou após a correção; 7 testes de domínio/rotas passaram.

CI identificou regressões anteriores da base: detalhe de pedidos substituído pela central e arquivos órfãos. Restaurado detalhe quando há id de atendimento e preservada Central sem id; /painel/pedidos mantém editor anterior. Os 4 testes de comparação privada passaram (computador, Android, tablet e iPad). Knip com os critérios do CI passou após remover o antigo módulo ERP sem rota, já substituído pela versão ativa.

Integração posterior do PR234: adotadas as rotas /pedidos para o atendimento completo e /central-pedidos para a Central, conforme a base compartilhada; preservadas as novas buscas cadastrais. O wrapper temporário de compatibilidade foi removido.

Validação ampliada após PR234: verificação geral passou; 164 jornadas Portal passaram e 6 foram ignoradas pelas condições existentes. Os 2 casos de crédito falharam somente por renomeação do botão na base; atualizada a localização exata sem remover asserções, ambos passaram em nova execução. A busca cadastral agora limpa o cliente anterior ao digitar outro nome; 8 testes focados de busca, agenda e financeiro passaram. Nenhuma operação bancária real foi executada.
