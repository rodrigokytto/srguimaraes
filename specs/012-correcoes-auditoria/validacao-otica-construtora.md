# Validação autorizada de Ótica e Construtora

Data: 22/10/2026. Build: `3725644`. Instância: `http://127.0.0.1:3117`.
O usuário autorizou expressamente os testes fictícios locais após a solicitação de confirmação. Execução pela interface, com armazenamento em memória. Nenhum canal externo, cobrança, transmissão fiscal ou sistema real foi acionado.

## Construtora

| Operação pela interface | Resultado observado |
| --- | --- |
| Criar “Obra fictícia UX 22-10”, casa para venda, custo previsto R$ 100.000 | Obra em planejamento; previsto R$ 100.000; realizado R$ 0 |
| Criar “Fundação fictícia”, ordem 1, orçamento R$ 40.000 | Etapa disponível para seleção na medição da obra |
| Registrar compra de material fictício de R$ 5.000 | Compra solicitada; realizado continua R$ 0 |
| Enviar medição de 50%, valor R$ 20.000 | Medição enviada, com ação explícita de aprovação |
| Aprovar a medição | Medição aprovada, ação de aprovação removida, obra em execução; realizado R$ 20.000 |
| Recarregar a página | Uma obra, compra solicitada e medição aprovada permanecem; realizado R$ 20.000 |

A compra solicitada não foi somada como medição aprovada. A atualização da página não repetiu o custo.
Este teste não valida reinício do servidor, recuperação de banco, documentos/anexos, atribuição de responsável, recebimento/aprovação da compra ou publicação de unidade.

## Ótica

Loja Centro e produto ARM-001 são exemplos carregados na instância local. Cliente fictício: identificador terminado em `0099`.

| Operação pela interface | Resultado observado |
| --- | --- |
| Consultar estoque antes da venda | ARM-001: 7 unidades; LEN-001: 18 unidades |
| Registrar uma venda de uma armação ARM-001 | Venda V-2026-000005, R$ 320, forma Pix, aberta com pagamento pendente |
| Consultar estoque após a venda | ARM-001: 6; LEN-001: 18; demais produtos sem alteração |
| Recarregar e consultar novamente | ARM-001 permanece em 6; venda continua registrada |
| Conferir histórico de movimentos | Um movimento de -1 associado à nova venda; saldo após o movimento: 6 |

Não foi confirmado pagamento. Não foram criadas receitas, realizadas consultas de saúde, emitidas notas ou enviadas mensagens. O teste não prova proteção contra reenvio de uma mesma requisição; comprova que navegar/recarregar não repete a baixa observada. Laboratório e fluxo completo de atendimento ainda precisam de validação própria.

## Evidências visuais

Capturas incluídas neste repositório:
- [Construtora: medição aprovada](evidencias/construtora-teste-aprovado.jpg)
- [Ótica: saldo após a venda](evidencias/otica-teste-saldo.jpg)

Os resultados concluem os cenários expressamente autorizados, sem encerrar todos os critérios de A17/A18 ou os 27 itens da auditoria.
