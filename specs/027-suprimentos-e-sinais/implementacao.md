# Primeira versão funcional — suprimentos

## Entregue nesta branch

Rota privada `/plataforma/construtora/suprimentos`, com entrada pela tela de obras para perfis que podem orçar. API `construtora.compras.comparar` exige `construtora.orcar`, tenant e empresa resolvida no servidor. Dados comerciais seguem no corpo da requisição, sem preço/CEP em URL; nenhuma cotação é persistida, enviada a fornecedor ou usada para comprar automaticamente.

O motor compara até 50 cotações por demanda (a tela limita a dez), com mesma referência técnica/marca/modelo/unidade, CEP e condição de pagamento. Usa conteúdo/mínimo de embalagem, quantidade, estoque declarado, data de validade, entrega e custos confirmados. Valores ausentes não viram zero; cotações incompatíveis ficam fora do ranking com motivos. Cálculo monetário intermediário usa inteiros grandes para evitar estouro antes da checagem de limite.

Resultado editado é invalidado, inclusive quando uma resposta antiga chega depois de alteração do formulário. Datas e unidades aparecem em português. Computador e celular têm formulário responsivo e resultado com custo, embalagens, excedente e pendências. Não faz conversão entre marcas/modelos nem confirma disponibilidade real.

## Pesquisa incorporada

25 fontes/canais em `fontes.json`, com estado real, cobertura e limitações. OpenAPI oficial Compras.gov.br acessível e documentado; chamada pequena de catálogo HTTP 200, mas sem amostra de produto para a descrição testada. Duas observações de preços em anúncios indexados estão em `evidencias/precos-observados.json`, explicitamente sem frete/estoque/validade para TGA e inelegíveis para compra.

O plano prevê APIs/feeds permitidos de fornecedores, catálogo técnico, referência pública, logística, cronograma/estoque e eventos territoriais compartilhados por serviços declarados. Não há novas fontes ativas, agentes de coleta novos, segredos, IAM, migration, dependência ou produção alterados. Sem cotação enviada a fornecedor.

## Validação

- Testes antes da regra: falha inicial pela ausência do motor, seguida de implementação e 18 testes aprovados (17 regras/casos + um contrato de acesso).
- Playwright dedicado: duas jornadas aprovadas, computador e celular. Frete desconhecido exclui proposta e alterações invalidam o resultado.
- `pnpm verificar`: aprovado, 40 tarefas de tipos/testes; 878 testes aprovados nas saídas da suíte, além dos testes de integração condicionalmente desativados sem sua configuração.
- Arquitetura: 517 módulos e 1.779 dependências analisados, sem violações. Licenças conferidas em 20 workspaces.
- `pnpm test:prd`: aprovado com PostgreSQL real temporário, papel runtime restrito, bootstrap preservado, imagem compilada e 48 jornadas de navegador; quatro cenários preexistentes desativados. Inclui o comparador em computador/celular.
- Biome aprovado e `knip --include files,dependencies,unlisted,unresolved,binaries` sem achados. Nenhuma dependência adicionada.
- Compatibilidade com PR #36: simulação `git merge-tree --write-tree` com `6a050d492237a669ad7557b8f427b99efe980eb8` aprovada sem conflitos; árvore `d4673eaec5e9281827d427bab5bc4649ebcbe31f`. Conferidos os dois caminhos, links e procedimentos no resultado. Não houve merge real nem teste de execução dessa árvore combinada.

Os dados dos testes são fictícios. Preços reais de anúncios foram mantidos apenas no pacote de pesquisa e não carregados como propostas na plataforma.

Saída final da simulação:

```json
{"ok":true,"postgresReal":true,"runtimeRestrito":true,"imagemEstruturaValidada":true,"bootstrapPreservaConfiguracao":true,"modo":"production","portalDesktopCelular":true,"em":"2026-10-24T19:14:04.427Z"}
```

Validação documental: 25 fontes únicas/desligadas; dois JSON válidos; duas observações explicitamente inelegíveis como cotação e vinculadas ao catálogo; links relativos resolvidos. O teste inicial de domínio falhou pela ausência do motor e depois passou; não houve falha final de código. Sem merge/deploy e sem contato com fornecedores. A evolução de coleta automática abaixo substitui o estado inicial de conectores planejados.


## Evolução: coleta diária de suprimentos

Implementados dois adaptadores públicos de Compras.gov.br: CATMAT grupo 56 e amostra de contratos públicos de MT/Brasil. Conectados ao despachante existente `integracoes.coletas.executarAdicionais`, chamado pelo radar diário protegido. A ativação no ambiente publicado depende da liberação desta branch; não houve alteração no agendamento GCP nem execução em produção.

Coleta real de homologação em 24/10/2026, somente leitura: 3.203 materiais técnicos em sete páginas; 59 referências únicas de contratos para os códigos iniciais 454500, 441241 e 216954. A amostra de preços é parcial: seis consultas, 693 ocorrências informadas com sobreposição e 92 registros rejeitados. Não são 693 propostas nem preços de loja. Unidades de fornecimento são preservadas; preço sem unidade/data válida não entra. Marca ausente continua não informada.

Central permite habilitar/desabilitar com confirmação e auditoria, no máximo uma conclusão por dia/agente/empresa, com retentativa de falha. Fontes sem adaptador homologado aparecem como aguardando conexão e não podem ser habilitadas: Nota MT, Todimo, Bigolin, fabricantes, Diário TGA e SEMA. Nenhuma dessas seis foi conectada. Fontes existentes de outros módulos permanecem preservadas.

Administrador pode escolher de um a dez códigos presentes no catálogo coletado, por empresa. A confirmação registrada vale para a próxima coleta; não dispara coleta ou compra. A consulta de configuração e referências exige permissão de orçamento; alteração também exige administração de automações. Retratos são persistidos no repositório existente da construtora, isolados por empresa/tenant, sem migration. Falha não substitui o último retrato válido. A tela mostra data, cobertura parcial, total e amostra limitada a 30 registros por fonte.

A API usa somente domínio público fixo, sem redirecionamentos, com timeout, tamanho e paginação limitados. Dados de fornecedor e documentos pessoais do retorno são descartados por lista branca; texto é higienizado. Nenhum corpus de clientes, contato comercial ou reserva de produto. Preços públicos não alimentam automaticamente o ranking de cotações entregues.

Testes adicionados para disponibilidade dos agentes, preservação do retrato em falha, isolamento, autorização e confirmação de configuração, filtros e campos dos adaptadores. Homologação real não grava no banco. O arquivo de pesquisa `fontes.json` é inventário de oportunidades, não configuração de agentes ativos.


### Aceite local da coleta automática

`pnpm verificar` aprovado (40 tarefas; arquitetura sem violações e licenças em 20 workspaces). `pnpm test:prd`: 50 jornadas aprovadas em computador/celular, quatro cenários preexistentes desativados, PostgreSQL temporário real e runtime sem DDL. Resultado de 24/10/2026 às 19:39:10 UTC. O teste novo de controles inicialmente falhou por seletor ambíguo do próprio teste; seletor corrigido, confirmação/cancelamento/desabilitação/reabilitação aprovados. Nenhuma chamada a fornecedor ou coleta externa é disparada por esses testes.

Após reorganizar somente os contratos/importações, a simulação com o PR #36 voltou a concluir sem conflitos: árvore `365c9a08f23f5c535091da497fcb02136a8c2b96`, contraparte `6a050d492237a669ad7557b8f427b99efe980eb8`. Não é merge real nem validação funcional da árvore combinada. O CI remoto da nova cabeça ainda precisa concluir; nenhuma produção alterada.


## Publicação integrada — 24/10/2026

Primeira vertical do grafo (PR36) e confiabilidade vigente (f961c493022a) incorporadas ao PR37. Revisão guimaraes-teste-00112-gap promovida para 100% por etag, imagem do commit 6f1f4c307afab6236ab9bc7ec31de41d41ab335a, backup 1792873156538 e reversão guimaraes-teste-00109-vij. Correções de embalagem ambígua e largura com nomes extensos testadas antes de promover. Conferência privada no domínio principal concluída em computador/celular; demais evidências estão em ../../docs/PRODUCAO-CONSTRUTORA-20261024.md e no manifesto de liberação. O estado publicado substitui as notas históricas de ausência de deploy acima.
