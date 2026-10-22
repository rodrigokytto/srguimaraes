# Validação — radar regional

Verificação local aprovada: tipos e testes de 19 workspaces, arquitetura (364 módulos/1252 dependências) e licenças. Build API/site aprovados. Knip obrigatório do CI (files, dependencies, unlisted, unresolved, binaries) aprovado; exports/types opcionais conservam os oito avisos preexistentes, sem novos avisos. Nenhuma dependência nova, migration ou mudança de segredo.

Testes novos: comparabilidade, mínimo de amostra, ausência de auto-comparação/duplicação, referências antigas, idempotência concorrente, horário Cuiabá, falha sem apagar dados, lotes estritos sem campos pessoais, autorização das rotas/ferramenta, projeção idempotente, ontologia e JSON-LD, bloqueio/contrato da fonte pública e paginação. Integrações: 21 testes; API: 51 testes aprovados, sete testes de integração dependentes de ambiente não executados localmente.

Navegador local isolado 3121, memória e acervo de demonstração: login fictício, coleta real externa com 178 anúncios KCF mais 20 do acervo local, separação de locação (7 locais), filtros fonte/operação/bairro, análise e histórico do anúncio, navegação à raiz exata no grafo. Grafo local: 396 entidades e 214 relações na primeira coleta, sem rejeições, com explicação de área/m² e amostra insuficiente. Nenhuma oportunidade inventada para completar amostra.

Em 390×844, largura de conteúdo=390px, sem rolagem horizontal; captura em evidencias/radar-mobile-local.jpg. Override removido. A coleta Caixa falhou no ambiente local e o estado ficou explícito por fonte; não houve contorno de proteção. Coletor KCF real validou 178 anúncios de venda/locação com preço, 134 com área explícita em Tangará e Barra do Bugres (quantidades do momento).

Scheduler existente casanova-leiloes conferido habilitado: 20 6 * * *, America/Cuiaba, endpoint /leiloes/radar. Nova rotina compartilha autenticação existente e executa independente do resultado de leilões. Marketplace ainda aguarda acesso autorizado; importação manual autorizada não é conexão automática. Usuário ainda não informou feeds parceiros ou acesso Meta. Não se afirma cobertura de todos os anúncios ou vendas efetivadas.

## Ampliação solicitada durante a entrega
Usuário confirmou que não há feeds parceiros nem autorização Meta e pediu coleta diária de sites públicos, OLX e outras fontes. Mantida a importação autorizada sem exigir credenciais agora. Acrescentados coletor OLX de páginas públicas de venda/locação em TGA, regras robots por grupo/caminho/curinga e fonte Denilson de anúncios públicos recentes (recorte, não catálogo inteiro).

OLX: leitura pública de locação acessível no diagnóstico retornou três cards e parser extraiu os três fatos imobiliários. O cliente automatizado recebeu 403 no próprio robots.txt; parou sem cookies, login, troca de identidade ou contorno. A fonte fica em falha explícita e tenta novamente na próxima rotina, sem prometer conexão funcional. API oficial de anúncios OLX é para gerir inventário autorizado, não comprova permissão para ler todo o marketplace: https://developers.olx.com.br/anuncio/home.html.

Denilson: robots e feed público recente validados; cinco referências com preço, quatro venda/uma locação; bairro/área ausentes mantidos ausentes. KCF permanece com 178 referências no teste. Novos sinais incluem queda de preço observada no histórico, separada de oportunidade por comparáveis; ordenação por prioridade, preço ou referência recente. Nenhum contato automático com vendedores.

Fontes: https://www.olx.com.br/robots.txt; https://www.olx.com.br/imoveis/venda/estado-mt/regiao-de-cuiaba/outras-cidades/tangara-da-serra; https://www.denilsonimobiliaria.com.br/robots.txt; https://www.denilsonimobiliaria.com.br/.

## Compatibilidade de execução remota
CI do código eef7e26 detectou ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX ao iniciar o servidor do portal com Node 22 em strip-only: parâmetro readonly no construtor de ErroFonteMercado. Corrigido para campo declarado e atribuição explícita. Nenhum teste desativado. A imagem e os checks desse código não autorizam promover sem validar a correção posterior.
