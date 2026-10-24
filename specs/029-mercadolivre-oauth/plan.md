# Plano

1. Testar protocolo contra fixtures oficiais; manter endpoints fixos.
2. Serviço na composição API sobre repositório declarado integracoes, sem ler outro schema.
3. Rotas privadas de início/status, callback com estado/cookie, UI de conexão no domínio principal.
4. Expor análise IA como pendente quando moderação faltar; não enfraquecer política.
5. Validar, revisar e publicar candidata, preservando 00119-vec para voltar.
6. Retomar cadastro com URI implementado; só então pedir confirmação dos termos e escopos finais.

Configuração: Client ID e Client Secret exclusivamente no Secret Manager, referenciados pelo servidor como MERCADO_LIVRE_CLIENT_ID e MERCADO_LIVRE_CLIENT_SECRET. O segredo de cifragem deriva do cofre existente com finalidade distinta. MERCADO_LIVRE_COTACOES_HOMOLOGADAS permanece ausente/0 até teste real de itens e frete; autenticar a conta não equivale a habilitar o coletor. IA_COMPRAS_HOMOLOGADA permanece ausente/0 até modelo e moderação passarem na homologação. Não modificar ou rebaixar a moderação para produzir uma resposta.
