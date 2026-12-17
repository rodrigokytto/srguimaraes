# Mercado Livre — autorização da conta

Preparar Authorization Code com PKCE S256 e renovação, por tenant/empresa construtora derivada no servidor. Conta já vinculada; logotipo público autorizado e enviado. Aplicação ainda não criada. Não aceitar termos, resolver CAPTCHA ou conceder acesso sem confirmação na etapa. Não reutilizar aplicações Mercado Pago.

Retorno fixo: https://nossaguimaraes.kytto.com.br/integracoes/mercadolivre/callback. Início autenticado exige orçamento, administração e confirmação. Estado assinado, TTL dez minutos, cookie HttpOnly/Secure/SameSite=Lax, vínculo à empresa, uso único e geração vigente. Query/códigos não entram em logs; credenciais cifradas com finalidade própria; tokens nunca voltam ao navegador ou mensagens de erro. Renovação com lease e compare-and-swap; falha preserva configuração, revogação exige reconexão.

Cadastro/autorização não habilita coleta: homologação de itens/frete continua separada, por controle operacional. Sem escrita comercial, mensagens, webhooks, pedidos ou dados privados de concorrentes. Sem migration ou nova dependência. Sem acesso real enquanto Client ID/secret e autorização não forem configurados no cofre.

Validação: tokens fora de respostas/erros, estado adulterado/expirado/repetido e cookie incorreto rejeitados, isolamento entre empresas, refresh concorrente e falha, status sem segredo; testes de rotas/permissões e jornadas desktop/celular. CI e candidata antes da publicação.
