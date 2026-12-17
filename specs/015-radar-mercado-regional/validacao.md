# Validação — radar regional

Verificação local aprovada: tipos e testes de 19 workspaces, arquitetura (364 módulos/1252 dependências) e licenças. Build API/site aprovados. Knip obrigatório do CI (files, dependencies, unlisted, unresolved, binaries) aprovado; exports/types opcionais conservam os oito avisos preexistentes, sem novos avisos. Nenhuma dependência nova, migration ou mudança de segredo.

Testes novos: comparabilidade, mínimo de amostra, ausência de auto-comparação/duplicação, referências antigas, idempotência concorrente, horário Cuiabá, falha sem apagar dados, lotes estritos sem campos pessoais, autorização das rotas/ferramenta, projeção idempotente, ontologia e JSON-LD, bloqueio/contrato da fonte pública e paginação. Integrações: 21 testes; API: 51 testes aprovados, sete testes de integração dependentes de ambiente não executados localmente.

Navegador local isolado 3121, memória e acervo de demonstração: login fictício, coleta real externa com 178 anúncios KCF mais 20 do acervo local, separação de locação (7 locais), filtros fonte/operação/bairro, análise e histórico do anúncio, navegação à raiz exata no grafo. Grafo local: 396 entidades e 214 relações na primeira coleta, sem rejeições, com explicação de área/m² e amostra insuficiente. Nenhuma oportunidade inventada para completar amostra.

Em 390×844, largura de conteúdo=390px, sem rolagem horizontal; captura em evidencias/radar-mobile-local.jpg. Override removido. A coleta Caixa falhou no ambiente local e o estado ficou explícito por fonte; não houve contorno de proteção. Coletor KCF real validou 178 anúncios de venda/locação com preço, 134 com área explícita em Tangará e Barra do Bugres (quantidades do momento).

Scheduler existente guimaraes-leiloes conferido habilitado: 20 6 * * *, America/Cuiaba, endpoint /leiloes/radar. Nova rotina compartilha autenticação existente e executa independente do resultado de leilões. Marketplace ainda aguarda acesso autorizado; importação manual autorizada não é conexão automática. Usuário ainda não informou feeds parceiros ou acesso Meta. Não se afirma cobertura de todos os anúncios ou vendas efetivadas.

## Ampliação solicitada durante a entrega
Usuário confirmou que não há feeds parceiros nem autorização Meta e pediu coleta diária de sites públicos, OLX e outras fontes. Mantida a importação autorizada sem exigir credenciais agora. Acrescentados coletor OLX de páginas públicas de venda/locação em TGA, regras robots por grupo/caminho/curinga e fonte Denilson de anúncios públicos recentes (recorte, não catálogo inteiro).

OLX: leitura pública de locação acessível no diagnóstico retornou três cards e parser extraiu os três fatos imobiliários. O cliente automatizado recebeu 403 no próprio robots.txt; parou sem cookies, login, troca de identidade ou contorno. A fonte fica em falha explícita e tenta novamente na próxima rotina, sem prometer conexão funcional. API oficial de anúncios OLX é para gerir inventário autorizado, não comprova permissão para ler todo o marketplace: https://developers.olx.com.br/anuncio/home.html.

Denilson: robots e feed público recente validados; cinco referências com preço, quatro venda/uma locação; bairro/área ausentes mantidos ausentes. KCF permanece com 178 referências no teste. Novos sinais incluem queda de preço observada no histórico, separada de oportunidade por comparáveis; ordenação por prioridade, preço ou referência recente. Nenhum contato automático com vendedores.

Fontes: https://www.olx.com.br/robots.txt; https://www.olx.com.br/imoveis/venda/estado-mt/regiao-de-cuiaba/outras-cidades/tangara-da-serra; https://www.denilsonimobiliaria.com.br/robots.txt; https://www.denilsonimobiliaria.com.br/.

## Compatibilidade de execução remota
CI do código eef7e26 detectou ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX ao iniciar o servidor do portal com Node 22 em strip-only: parâmetro readonly no construtor de ErroFonteMercado. Corrigido para campo declarado e atribuição explícita. Nenhum teste desativado. A imagem e os checks desse código não autorizam promover sem validar a correção posterior.

## Primeira publicação e revisão de qualidade
Código a852e20 publicado com CI/Qualidade/Segurança aprovados (39857400415/39857400718/39857401251), imagem b0a0b54e, revisão rada852e20, mesma base/ambiente/segredos, 11 tags. Primeira coleta pela tela: 524 anúncios, 341 próprios e 183 externos (178 KCF/5 Denilson); grafo sincronizado. OLX falhou 401/403 sem contorno; Caixa falhou, demais fontes preservadas. Ao conferir os oito sinais iniciais, foram observadas duas referências com assinatura de preço/área/bairro/tipo idêntica na mesma fonte. Nova regra conservadora sinaliza possível republicação também na mesma fonte (sem fundir registros), exige amostra sem assinaturas repetidas e tira essas dúvidas da contagem de oportunidades. Método passa a mediana_acervo_v2, com identidade de análise versionada; v1 permanece aceito como histórico. Teste primeiro reproduziu ambos os problemas. Oito não é a contagem final homologada.

## Controles por agente — validação local
- Nove agentes listados na Central; rotina diária 06:20 America/Cuiaba.
- Navegador: abrir desabilitação KCF e cancelar preserva habilitação. Confirmar desabilitação altera para 8/9; recarregar preserva configuração e auditoria com usuário/data. Reabilitar confirmado retorna a 9/9. Ambiente local isolado, sem alteração da configuração de produção.
- Testes cobrem confirmação obrigatória, isolamento entre empresas, rejeição de agente desconhecido, permissão administrativa, bloqueio de coleta desabilitada e execução diária concorrente/idempotente.
- `pnpm verificar`, builds API/site e Knip obrigatório aprovados. Testes do módulo integrações após conciliação: 35 aprovados.
- Duplicatas conservadoras e projeção v2 reduzem falsos sinais; os oito sinais da primeira coleta não constituem homologação final.

- A sentinela horária também passa pelo controle central para IBGE/BCB; teste reproduziu o desvio antes da correção e comprova que não há chamada direta ignorando configurações. A tentativa de viewport móvel manteve 1280px no navegador; a evidência nova é desktop, sem alegar homologação móvel dos controles.
- Conciliação integral da entrega de crédito/reais `f224f16`, já em produção durante esta atualização.

## Homologação publicada — controles consolidados
- Código `d457bcebd4eaa222dc081ca726bee5be3c85c0c6`, imagem/build e checks registrados em `infra/gcp/producao/liberacao-20261022-radar.json`. CI, Qualidade e Segurança aprovados. Revisor Gemini segue adiado pelo usuário, sem remoção do check.
- Revisão `guimaraes-teste-cold457bce` pronta e com 100% do tráfego, promoção condicionada por etag. Preservadas 12 tags, mesma conta, Cloud SQL e variáveis/referências de segredos. Sem migração, nova dependência ou dados fictícios em produção.
- Agendamento `guimaraes-leiloes` ENABLED, `20 6 * * *`, America/Cuiaba, endpoint protegido existente.
- Navegador no domínio principal: 9/9 habilitados, nove botões individuais, execução global com confirmação; nenhuma configuração de produção alterada no teste. Captura `evidencias/coletas-producao.jpg`.
- Reanálise real concluída, 524 anúncios preservados (183 externos: 178 KCF e 5 Denilson), 6 sinais para revisão humana. Caixa/MT e OLX mantêm falhas explícitas; não são conexões validadas.
- Navegação do sinal Jardim Tanaka ao grafo verificou método `mediana_acervo_v2`, seis comparáveis, mediana R$ 4.952,70/m² e relações de evidência. Visão do grafo: 1572 entidades, 2257 relações, zero rejeitados e zero isolados; preserva versão anterior.
- Domínio principal `/saude/pronto`: HTTP 200, persistente true após promoção.
