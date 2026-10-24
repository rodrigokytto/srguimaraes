# Fontes verificadas

Documentação oficial de [autenticação](https://developers.mercadolivre.com.br/autenticacao-e-autorizacao), [quickstart interno](https://developers.mercadolivre.com.br/desenvolvimento-in-house) e [gestão de identidade/tokens](https://developers.mercadolivre.com.br/pt_br/publicacao-de-produtos/gestao-de-identidades-e-acessos-oauth-e-tokens), consultadas em 24/10/2026.

Authorization Code server-side, URI exato/fixo, state imprevisível vinculado à sessão e PKCE S256. Troca e refresh em https://api.mercadolibre.com/oauth/token com formulário; renovação devolve refresh token novo e o anterior deixa de servir. Segredos cifrados com AES-256 em repouso e controle de acesso. Não usar fluxo implícito, PKCE plain ou token em navegador.

Portal autenticado apresentou Authorization Code/Client Credentials/Refresh Token, seleção de negócio ML/VIS e permissões funcionais. Usuários aparece inicialmente como leitura/escrita; conferir a configuração final e apresentar o alcance ao responsável antes de criar a aplicação. Não habilitar faturamento, campanhas, mensagens ou webhooks sem necessidade. Para esta fase: leitura de itens/frete; VIS fica para homologação posterior.

Cadastro contém aceite dos termos/privacidade e reCAPTCHA. Ambos aguardam confirmação na etapa final; o envio do logotipo público foi autorizado e realizado. URI só será cadastrado depois do handler seguro estar publicado.
