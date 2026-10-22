# Próxima ação do atendimento

Uma próxima ação por pedido: descrição interna, prazo com fuso, identificador e conclusão declarada pela equipe. Mantém pedidos legados sem ação. UI na ficha do pedido; central destaca ação vencida e a que vence hoje (America/Cuiaba). Conclusão não envia mensagem nem comprova contato, não muda o status comercial. Pedido encerrado não aceita agendamento. Concluir exige o identificador atual, evitando concluir uma ação substituída. Leitura e gravação seguem permissões e escopo existentes. Datas são armazenadas como instantes, exibidas no fuso de Cuiabá na central; o editor informa explicitamente o fuso do dispositivo. Descrição não entra em logs, prompts nem auditoria; auditoria registra IDs e operação. Migração aditiva em imobiliaria.lead, preservando RLS. Persistência testada com a migration real em PGlite; Postgres real permanece na integração do repositório.

## Plano e tarefas
- [X] Testes antes da regra: isolamento, conclusão, datas e prioridade.
- [X] Contrato opcional, migration, leitura/gravação e mutation protegida.
- [X] Agenda por pedido e prioridades com prazo explícito.
- [X] Verificação e navegação com dados fictícios.

## Validação
217 testes na cópia isolada da proposta, tipos, arquitetura (194 módulos), licenças em 13 workspaces e builds aprovados. PGlite aplica migration real e verifica prazo, conclusão condicional e preservação do status. Navegador: agendamento, prazo hoje em Cuiabá, abertura pelo aviso da central e conclusão sem mudança do estágio comercial. Anonimização elimina o texto da próxima ação. Atualização da ação é parcial e condicional no repositório para não sobrescrever outros campos nessa operação. Nenhuma mensagem externa enviada. As alterações do portal do cliente da outra frente não integram esta etapa.
