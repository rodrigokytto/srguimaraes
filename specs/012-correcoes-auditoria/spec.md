# Correções da auditoria da plataforma

Origem: análise de 22/10/2026, itens A01–A27. Preservar Portal, Construtora, Ótica, Oportunidades, fiscal e ponte Harvey. Base consolidada 60426e0 + 6c6ebc2; Mesa de Crédito não comitada é outra frente.

## Requisitos verificáveis
- A01: abrir aplicativo ou copiar mensagem não aprova nem registra envio. Aprovar rascunho não muda atendimento nem registra contato. Confirmação humana é declaração explícita, distinta de retorno do provedor.
- A02: consultas não executam agentes. Rodada explícita continua protegida e auditada.
- A03: contatos não vão para URL da página ou GET da API; logs de requisição não retêm parâmetros, cabeçalhos ou corpo.
- A04: decisão atômica por tenant/empresa, status esperado e assinatura do conteúdo que originou a sugestão. Alterações de visualização não invalidam conteúdo. Aprovação concorrente tem um único efeito. Desfazer exige que o conteúdo ainda seja o publicado pela sugestão.
- A05: reconciliar commits e identificar release/commit/módulos na API e interface sem credenciais.
- A06: menu móvel transfere/restringe foco, fecha por Escape e devolve foco; menu fechado não recebe Tab no celular.
- A07: mostrar armazenamento real, sem afirmar retenção ilimitada.
- A08–A13/A20/A24/A25: fluxo manual com consentimento, responsável e próxima ação; métricas com unidades honestas, bairro não informado fora da vitrine, fila e revisão úteis.
- A14–A16/A22: separar conexões e referências, explicar executor e termos técnicos, apresentar somente ações permitidas.
- A17–A19: preservar e validar interfaces completas já presentes na base consolidada, sem configurar provedor fiscal ou dados das outras empresas agora.
- A21/A26/A27: cartões móveis, importação com revisão e evidência de desempenho em vez de nota inventada.

## Limites
Não ativar contratos externos, A1 ou transmissão fiscal. Dados de saúde isolados. Não executar contatos reais para testar. Não mesclar PR próprio no main nem substituir produção sem validação da imagem e das integrações.
