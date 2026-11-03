# Pesquisa e paginação do cadastro locatício

A equipe deve conseguir localizar contratos anteriores aos 100 registros mais recentes. A pesquisa usa a referência literal, sem diferenciar maiúsculas de minúsculas, e permite páginas de até 50 itens. A resposta contém total no escopo, página, tamanho e resumos; consulta completa e histórico continuam operações separadas. A rota legada `listar` permanece compatível.

Pesquisa, total e página são calculados no repositório, dentro da transação com tenant e empresa. PostgreSQL filtra antes de limitar; memória usa os mesmos critérios. A ordem combina atualização decrescente e identificador decrescente. Alterações entre consultas podem mover registros de página; a consulta não representa uma cópia imutável da carteira. Os caracteres `%` e `_` são literais. Não pesquisar CPF, telefone ou e-mail nem registrar o termo na auditoria.

O aceite exige localizar registros antigos, percorrer páginas sem repetição em uma base estável, manter o total restrito à empresa e tratar página vazia, entrada inválida e ausência de permissão. A interface informa carregamento, ausência de resultados e falhas, oferece nova tentativa e protege alterações nas partes. Esta parcela não acrescenta migration ou dependência.

## Como reproduzir

- `pnpm verificar`
- `pnpm exec knip --include files,dependencies,unlisted,unresolved,binaries`
- `pnpm test:prd`
- `E2E_PRD_FORMATOS=completos pnpm test:prd --grep 'cadastro locatício|alterações nas partes|pesquisa e páginas|locação integra cadastro|simulação locatícia|locação prevê mensalidades'`
- `pnpm e2e:pwa`

O formato ampliado acrescenta tablet Android, iPad em retrato e paisagem e iPhone aos formatos padrão, somente no runner local. Emulação não substitui ensaio em equipamentos físicos. Os verificadores remotos existentes permanecem habilitados.

## Evidências da revisão independente de 03/11/2026

A perda de alterações nas partes foi reproduzida antes da correção em computador e celular. A pesquisa foi validada com 121 registros em memória e 102 no PostgreSQL. Foram aprovadas 6 jornadas de cadastro com banco real e 24 jornadas ampliadas: 18 de pesquisa/cadastro e 6 de descoberta incluídas pelo filtro. A operação financeira passou em 18 jornadas nos 6 formatos. Decisões concorrentes, fechamento idempotente e revisão foram exercitados em duas conexões reais, somente com dados fictícios.

A primeira regressão concorrente teve 2 falhas porque uma reconstrução removeu arquivos da interface compartilhada. O runner agora serve sua própria cópia temporária. A repetição sequencial aprovou 172 jornadas, com 10 casos condicionais não executados, e restaurou 61 tabelas em um cluster local descartável. O teste de espera de rede foi ajustado conforme a documentação do Playwright: somente sua fixture bloqueia o service worker e verifica a interceptação da requisição, mantendo a exigência de campos bloqueados. A suíte PWA separada, com serviço offline habilitado, aprovou 180 jornadas em 5 formatos. Referência: https://playwright.dev/docs/network#missing-network-events-and-service-workers .

Não houve homologação de banco externo, uso de dados de clientes, restauração de backup real do Cloud SQL ou publicação desta parcela em produção. O escopo integral dos 14 itens do anexo continua aberto.
