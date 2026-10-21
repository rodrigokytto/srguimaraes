# Validação desta revisão

- Data: 21/10/2026.
- Testes: 116 testes em 15 arquivos, aprovados com Vitest; 13 novos cenários de busca, agrupamento e agenda.
- Tipos: verificados nos nove pacotes do workspace.
- Build: Vite em modo produção, aprovado; central, atendimento e editor carregados por rota, com a biblioteca de tabelas fora do arquivo inicial.
- Navegador: login local, central vazia, pedido de visita fictício autorizado pelo usuário, protocolo, chegada ao funil, alteração para atendimento, recarga para conferir persistência, confirmação de visita, histórico do cliente, ordenação por preço e segunda página de imóveis.
- Evidência: `telas-gestao/agenda-validada.png`.
- Ambiente: servidor local isolado com `IMOB_ACERVO=demonstracao`, repositório em memória; o dado de teste desaparece ao reiniciar. Sem envio de WhatsApp/e-mail e sem publicação.
- Responsividade: regras para 900/480 px implementadas. A ferramenta de navegador não aplicou a redução solicitada para 390 px (a largura medida continuou 1280 px); validação visual em celular permanece pendente.
- Não validado: integrações externas, migrations numa instância Postgres operacional, operação multiusuário em produção e os módulos ainda não implementados.

- Integração paralela: commit `3b93e9f` preservado; navegação das telas do piloto para funil, pedidos, edição e importação usa o mesmo shell. Critérios de grupo e período cobertos pelos testes adicionais.
