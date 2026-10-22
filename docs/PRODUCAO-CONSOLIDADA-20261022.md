# Produção consolidada — 22/10/2026

Entrada principal aprovada pelo usuário: **https://nossacasa.kytto.com.br/plataforma?locale=pt-BR**. Manter o serviço existente `casanova-teste`, os mapeamentos dos dois domínios e as referências de segredos atuais. URLs de candidatas servem apenas à validação; não substituem o endereço principal.

O usuário solicitou publicar a plataforma e manter a mesma base, com cuidados. Não criar instância adicional. A candidata reúne a main `0c6604045daee90381433c7501da97f081ab8207` (Mesa de Crédito, leilões, portal do proprietário e assistente público) com correções da auditoria, Cliente 360, Cérebro e Harvey. Checkouts paralelos preservados; nenhum merge do próprio PR realizado.

## Banco preservado

Backup sob demanda `1792691697326` concluído com `SUCCESSFUL` em 22/10/2026 17:55:58 UTC na instância `casanova-pg`. Não foi realizado ensaio de restauração desse backup. Não houve troca de senhas, usuários ou dados do acervo. A referência operacional de migração atual foi utilizada por job, sem ler ou exibir seu valor. A referência de runtime permanece distinta da conexão de migração.

A primeira tentativa de migração foi interrompida pelo checksum de `otica/0001_otica.sql`. Restaurados os bytes históricos originais (`452060b1b8555c052d247b076f14811043ac138a708dc5f723f0e46816cd1136`), sem forçar o histórico do banco. Inspeção somente leitura confirmou a mesma assinatura em produção. Em 18:17:32 UTC, o runner aplicou exatamente duas migrações novas: `c360/0001_c360.sql` e `ia/0001_registros.sql`. Não foi executado bootstrap nem recarga do acervo.

O concedente corrigido usa a lista dos módulos migrados, inclui sequências e mantém runtime sem SUPERUSER/BYPASSRLS e sem DDL. A revisão automática solicitou aprovação explícita do destinatário e alcance; o usuário autorizou o acesso interno descrito. Job `casanova-auditoria-permissoes-b9c9x` concluído com sucesso em 18:34:11 UTC, preservando RLS. Nenhum valor de credencial foi lido ou impresso.

## Endereço público

A configuração persistida apontava para `https://casanova.kytto.com.br`. O job explícito `atualizar-url-publica` altera somente `config.urlPublica` no site/tenant/empresa Casa Nova, aceitando apenas o domínio antigo conhecido ou o principal. Preserva marca, contatos, tokens, hosts e todas as outras chaves. O teste verifica preservação, repetição e recusa de endereço inesperado. Não usar bootstrap para essa atualização.

A revisão candidata deve receber `SITE_URL_PUBLICA` e `PORTAL_ORIGENS_PERMITIDAS` em `https://nossacasa.kytto.com.br`. Navegação relativa permanece no domínio principal; não trocar DNS nem os mapeamentos existentes. A query `locale=pt-BR` é a entrada de acesso indicada pelo usuário.

## Validação e promoção

`pnpm verificar` passou após a correção do domínio: tipos, testes, arquitetura (349 módulos e 1.205 dependências) e licenças. Knip passou. Sete testes adicionais com PostgreSQL real passaram no runner local, executado com `--sem-navegador`; isso não equivale a testes de navegador. A imagem anterior `2020967` passou por execução com banco restrito, acesso IA/Cliente 360, login de equipe/cliente, cookie seguro e encerramento limpo; scanner com zero HIGH/CRITICAL corrigíveis sob a política vigente. A imagem final do commit `87b5f994c8aedb99c74351a38436a48a029ff6a8` passou pelos mesmos controles no Cloud Build `559b898b-35ff-4fa9-ba56-f007919188df`. Digest final: `sha256:1a041db765ab32568b3bba0c1f592eea976014b61845c3d445b1ca4745816f3c`. Scanner: zero HIGH/CRITICAL corrigíveis; inventário: 81 componentes.

A candidata `casanova-teste-prd87b5f99` foi validada sem tráfego: prontidão persistente, 15 módulos ativos, páginas públicas e respostas 401 nas áreas protegidas sem sessão. Main e tráfego foram conferidos novamente antes da publicação, preservando as etiquetas paralelas. A revisão exata foi então promovida para 100% no mesmo serviço. Reversão de aplicação: retornar 100% à revisão `casanova-teste-mesa-20261022`, preservando os schemas adicionais. Não restaurar backup sobre operações posteriores sem avaliação específica.

CI remoto ainda não confirmado. Provedores fiscais, certificados e canais externos dependentes de configuração permanecem sem ativação presumida, conforme orientação do usuário. Publicar código não equivale a homologar conectores nem concluir todos os itens da auditoria.

### Endereço principal confirmado

Job `casanova-auditoria-url-gkjjp` concluído com sucesso em 18:20:52 UTC: somente `urlPublica` alterada. API pública confirmou `https://nossacasa.kytto.com.br`; sessão existente em Site e portais exibiu o feed no mesmo domínio e 355 anúncios. Link de entrada `https://nossacasa.kytto.com.br/plataforma?locale=pt-BR` preservado. DNS e certificados existentes mantidos, sem mudanças de credenciais ou tráfego. Nova versão promovida após aprovação das permissões e validação da candidata.

## Publicação concluída

Revisão `casanova-teste-prd87b5f99` com 100% do tráfego. URL principal preservada, referências de segredos e base `casanova-pg` mantidas. Saúde e prontidão verificadas no domínio real após promoção. Sessão preexistente continuou funcionando; painel Hoje exibiu a versão `87b5f994`, 355 imóveis e armazenamento no banco; Cliente 360 abriu vazio, sem dados fictícios ou erro de permissão. Nenhuma gravação operacional fictícia em produção. Novos agendamentos continuam desligados. Nenhum erro de severidade ERROR observado na consulta de logs imediata após a promoção; isso não constitui monitoramento contínuo nem garantia de disponibilidade futura.

As etiquetas de Cérebro, Harvey, integrado, integrado2, Mesa e a prévia paralela `completa` foram preservadas. A prévia `completa` já estava sem tráfego e com falha de inicialização antes desta publicação; não foi removida nem promovida. A versão consolidada em uso inclui as funcionalidades de portal, documentos e Mesa através do módulo portal, conforme o catálogo efetivo da aplicação.

Conferência autenticada adicional: Cérebro abriu visão geral persistente sem erro de acesso; Mesa de Crédito exibiu a fila real vazia e os documentos associados ao portal. Nenhuma avaliação financeira, execução de IA paga, envio, dossiê ou cliente fictício criado nessa conferência.


## Integração final — candidata preparada, promoção pendente

**Este é o estado mais recente desta entrega; as seções anteriores registram publicações históricas.** O PR único é [#21](https://github.com/rrodrigogon-byte/Imob_facil/pull/21), `integracao-final-20261022` → `main`. O PR #18 foi mesclado na base original conforme autorização expressa do usuário; a integração final permanece aberta para revisão humana.

| Item | Evidência |
|---|---|
| Código da imagem final | `246e4d9621d8fb1ba830e3e501be875cfe8b5846` |
| Cloud Build | `9dcd84a1-5e68-4273-9557-90d79a89c5f3`, SUCCESS |
| Digest | `sha256:84ec3ee70cfe0b6f6821f8b9defa2fb55423898f07bb45660da4a16263491a07` |
| Backup | `1792710141853`, SUCCESSFUL, `casanova-pg` |
| Candidata, sem tráfego | `casanova-teste-00070-fen`, tag `unificada` |
| Revisão promovida por esta entrega | **Nenhuma** |
| Produção atual e reversão | `casanova-teste-00066-bul`, 100% |

A conferência encontrou uma publicação paralela b748895 (imagem 5d2f918…) já atendendo o domínio. Essa linha foi incorporada antes de prosseguir, preservando taxas públicas por instituição/modalidade e a comparação limitada ao período atual. As quatro branches do pedido foram incorporadas na ordem indicada; mesa, multimodal e reais já eram ancestrais após o primeiro merge. Plataforma completa e Ótica inteligente também estão contidas. A revisão antiga `cold457bce` não é mais a referência de reversão.

Foram corrigidos: entrada idempotente de leads em Pessoas e CRM, reconciliação pela rotina horária existente, eventos do grafo alinhados aos publicados (empresa, IDs e centavos), decisão de consentimento combinando Core e Pessoas sem ampliar autorização, fila unificada do crédito por serviço declarado, mercado em Leilões e doze coletores na Central com controles por empresa. Receitas permanecem restritas à Ótica. Documentos e Crédito documental ficam desligados sem bucket privado; a mesa do portal permanece disponível.

A origem dos dados do radar continua em `integracoes.registro`. A migration 0005 cria o destino e conserva a origem; a conta real respeita FORCE RLS, por isso a 0006 adicional declara explicitamente o tenant Casa Nova para completar a cópia e verifica chaves ausentes. Nenhuma migration aplicada foi alterada. Execuções `casanova-unificada-migrar-xkcxt` e `casanova-unificada-migrar-j2f5h` aplicaram somente os três arquivos novos listados no manifesto. Acesso interno foi conferido em `casanova-unificada-permissoes-7q9j6`, mantendo runtime sem DDL. O job `casanova-unificada-dominio-gzw25` confirmou somente a URL pública canônica, preservando as demais chaves.

### Verificações e limites

- `pnpm verificar`: 710 testes aprovados; tipos, arquitetura sem violações (451 módulos), licenças em 20 workspaces.
- `KNIP_DISABLE_RAW_TRANSFER=1 pnpm codigo-morto`: aprovado; sintaxe dos dois roteiros e diff conferidos.
- E2E site: 6/6, incluindo regressão de largura/menu; portal: 40/40, computador e celular.
- `pnpm test:prd`: Postgres real, papel restrito, 14 módulos reais, 7 testes de API e 36 de navegador aprovados; quatro testes exclusivos de exemplos não executados.
- Postgres 16: histórico real inicial de 31 entradas, 30 arquivos originais reproduzidos e um marcador legado sem checksum preservado. Os três novos arquivos são aplicados com papel de migração sem SUPERUSER/BYPASSRLS. Verificação de 30 arquivos atuais, cópia preservada, RLS forçado e segunda execução sem alterações. O conteúdo original do marcador legado nulo não foi atestado; o ensaio não é uma restauração do backup e não copia dados de clientes.
- Imagem final: execução com banco restrito, autenticação, privacidade, mesa/parcelas, IA/Pessoas/Canais e radar aprovados; zero HIGH/CRITICAL corrigíveis no scanner. Relatórios no bucket do Cloud Build, com resumos em `specs/016-integracao-final/evidencias/`.
- Candidata pronta e persistente; API privada retorna 401 sem sessão, candidatos permanecem sem indexação e 362 endereços do sitemap usam `nossacasa.kytto.com.br`. O cabeçalho público foi conferido visualmente em 1280 px e corrigido de 1331 px para 1280 px, sem erros de console. Não atribuir essa conferência pública às telas internas.

**Falta concluir o item 5.7 do pedido:** entrar com o usuário normal da equipe na [candidata](https://unificada---casanova-teste-nedqnqyahq-uc.a.run.app/plataforma) e conferir Hoje, Cliente 360, Cérebro, Construtora, Atendimento, Radar, Portal e Mesa em computador e celular. O pedido de login foi apresentado ao usuário; nenhuma senha foi solicitada na conversa nem autenticação contornada. Não houve criação fictícia de dados em produção. A indexação pública comercial só recebe a nova regra após promoção; áreas privadas permanecem bloqueadas.

Depois da homologação e de conferir novamente a revisão atual, promover a revisão exata com o roteiro e `REVISAO_ANTERIOR=casanova-teste-00066-bul`. A promoção exige origem exata/etag e preserva tags; se outra sessão publicar, interromper e incorporar a nova entrega antes de continuar. Registrar a revisão promovida de volta neste documento e no manifesto. Não promover automaticamente nem mesclar este PR.

As quatro propostas da onda A estão abertas como especificações, planos e tarefas em `specs/019-proxima-melhor-acao`, `020-cabe-no-meu-bolso`, `021-encomenda-compativel` e `022-recompra-otica`; não estão implementadas por esta entrega. Bucket privado, Meta/feeds, fiscal e bancos continuam sujeitos a configuração/homologação explícita. A credencial Gemini de revisão foi adiada pelo usuário.

No commit exato da imagem (`246e4d9`), os três workflows remotos concluíram com sucesso: [CI](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808477), [Qualidade](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808397) e [Segurança](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808654). O commit posterior contém somente relatório, manifesto e evidências; não altera o código ou o digest da candidata.
