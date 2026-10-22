# Validação — radar regional

Verificação local aprovada: tipos e testes de 19 workspaces, arquitetura (364 módulos/1252 dependências) e licenças. Build API/site aprovados. Knip obrigatório do CI (files, dependencies, unlisted, unresolved, binaries) aprovado; exports/types opcionais conservam os oito avisos preexistentes, sem novos avisos. Nenhuma dependência nova, migration ou mudança de segredo.

Testes novos: comparabilidade, mínimo de amostra, ausência de auto-comparação/duplicação, referências antigas, idempotência concorrente, horário Cuiabá, falha sem apagar dados, lotes estritos sem campos pessoais, autorização das rotas/ferramenta, projeção idempotente, ontologia e JSON-LD, bloqueio/contrato da fonte pública e paginação. Integrações: 21 testes; API: 51 testes aprovados, sete testes de integração dependentes de ambiente não executados localmente.

Navegador local isolado 3121, memória e acervo de demonstração: login fictício, coleta real externa com 178 anúncios KCF mais 20 do acervo local, separação de locação (7 locais), filtros fonte/operação/bairro, análise e histórico do anúncio, navegação à raiz exata no grafo. Grafo local: 396 entidades e 214 relações na primeira coleta, sem rejeições, com explicação de área/m² e amostra insuficiente. Nenhuma oportunidade inventada para completar amostra.

Em 390×844, largura de conteúdo=390px, sem rolagem horizontal; captura em evidencias/radar-mobile-local.jpg. Override removido. A coleta Caixa falhou no ambiente local e o estado ficou explícito por fonte; não houve contorno de proteção. Coletor KCF real validou 178 anúncios de venda/locação com preço, 134 com área explícita em Tangará e Barra do Bugres (quantidades do momento).

Scheduler existente casanova-leiloes conferido habilitado: 20 6 * * *, America/Cuiaba, endpoint /leiloes/radar. Nova rotina compartilha autenticação existente e executa independente do resultado de leilões. Marketplace ainda aguarda acesso autorizado; importação manual autorizada não é conexão automática. Usuário ainda não informou feeds parceiros ou acesso Meta. Não se afirma cobertura de todos os anúncios ou vendas efetivadas.
