# Mercado Livre como vendedor (ERP item 13): como ligar

O código está pronto e desligado. Sem a aplicação de vendedor, `GET /api/erp/vendas/marketplaces/hub` responde
503 com o motivo e nenhum número. Depois de seguir os passos abaixo, cada empresa conecta a própria conta.

## 1. Criar (ou ajustar) a aplicação no Mercado Livre

Entre com a **conta de vendedor da empresa** em https://developers.mercadolivre.com.br/devcenter e crie a aplicação.
Também dá para reaproveitar a aplicação de compras (`MERCADO_LIVRE_CLIENT_ID`), desde que receba o retorno e os
tópicos abaixo.

| Campo | Valor |
|---|---|
| URI de redirect | `https://guimaraes.kytto.com.br/integracoes/mercadolivre/vendedor/callback` |
| PKCE | Ligado (o código manda `code_challenge` S256) |
| Escopos | Leitura, escrita e `offline_access` (renovação do token) |
| URL de notificações | `https://guimaraes.kytto.com.br/integracoes/mercadolivre/notificacoes?chave=<MERCADO_LIVRE_NOTIFICACOES_SEGREDO>` |
| Tópicos | `orders_v2`, `items`, `questions` |

O redirect cadastrado precisa ser igual, caractere por caractere, ao de `MERCADO_LIVRE_VENDEDOR_REDIRECT_URI` (ou
ao padrão acima).

## 2. Variáveis (Secret Manager → Cloud Run)

| Variável | Obrigatória | Uso |
|---|---|---|
| `MERCADO_LIVRE_VENDEDOR_CLIENT_ID` | Sim | App ID numérico da aplicação |
| `MERCADO_LIVRE_VENDEDOR_CLIENT_SECRET` | Sim | Chave secreta da aplicação (só no cofre) |
| `MERCADO_LIVRE_NOTIFICACOES_SEGREDO` | Sim, para notificações | Valor aleatório com 24 caracteres ou mais (`openssl rand -hex 24`). Sem ele, as notificações respondem 503 e só a sincronização manual funciona |
| `MERCADO_LIVRE_VENDEDOR_REDIRECT_URI` | Não | Troca o retorno padrão. Precisa ser HTTPS público, senão a integração fica desligada |
| `MERCADO_LIVRE_VENDEDOR_SITES` | Não | Sites (empresas) que podem conectar conta, separados por vírgula. Padrão: `IMOB_SITE_PADRAO` ou `guimaraes` |

Os tokens ficam cifrados (AES-256-GCM, mesmo cofre de Integrações, chave derivada de `AVISOS_SEGREDO` ou
`PAINEL_SEGREDO`) e nunca vão para log, URL ou resposta. A aplicação de compras (`MERCADO_LIVRE_CLIENT_ID` e
`MERCADO_LIVRE_CLIENT_SECRET`) continua separada e não muda.

## 3. Conectar e conferir

1. Um administrador da empresa entra no painel e chama `POST /api/erp/vendas/marketplaces/mercadolivre/conectar`
   com `{ "confirmado": true }`, a partir de `https://guimaraes.kytto.com.br`. Ele é levado ao Mercado Livre,
   autoriza e volta para `/plataforma/erp?marketplaces=mercadolivre&situacao=conectado`.
2. `POST /api/erp/vendas/marketplaces/mercadolivre/sincronizar` com `{ "confirmado": true, "completo": true }`
   traz pedidos e anúncios. As próximas leituras são incrementais e as notificações mantêm tudo em dia.
3. `GET /api/erp/vendas/marketplaces/hub` mostra estado, conta, último sincronismo, contagens e erros.
4. Estoque e preço: `POST /api/erp/vendas/marketplaces/mercadolivre/estoque-preco` com `{ "simular": true }` mostra o
   plano (por SKU do catálogo do ERP). Para aplicar, envie `{ "simular": false, "confirmado": true }` e, para mexer
   também no preço, `"atualizarPreco": true`.

## Como o pedido entra no ERP

- O pedido é gravado uma vez por situação (pendente, paga, cancelada), sem nome, documento ou contato do comprador.
- Pago: o evento `erp.venda.marketplace.atualizada` vai para o outbox. O consumidor `erp.razao.marketplace` lança no
  razão a receita "Venda de mercadorias" e a despesa "Comissões de marketplace", as duas pendentes. A baixa vem
  na conciliação do extrato do Mercado Pago. As chaves são únicas, então notificação repetida não duplica.
- Cancelado depois de pago: cancela a receita e a comissão que ainda estiverem pendentes. Se já tiverem sido
  baixadas, o estorno fica com o financeiro.

## Origem das notificações

O Mercado Livre não assina as notificações. Por isso a rota confere três coisas: o segredo da URL,
`application_id` igual ao da aplicação e `user_id` igual a uma conta conectada. Mesmo assim, o conteúdo do corpo
não é usado: o pedido, o anúncio ou a pergunta é relido na API com o token da empresa dona da conta.

## Limites conhecidos

- Anúncio com variações não recebe estoque nem preço automáticos e aparece como pendência.
- A busca por página do Mercado Livre para em 1.000 resultados. Acima disso, o hub mostra `pedidosTruncados`.
- O pedido do Mercado Livre não baixa o estoque do ERP, porque o catálogo ainda não tem movimentação de estoque.
- A nota fiscal do pedido ainda não é emitida por aqui; isso depende do item 8 (Focus NFe).
- Shopee e Magalu aparecem como `sem_integracao`.
