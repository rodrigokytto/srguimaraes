# Produção consolidada — 22/10/2026

Entrada principal aprovada pelo usuário: **https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR**. Manter o serviço existente `guimaraes-teste`, os mapeamentos dos dois domínios e as referências de segredos atuais. URLs de candidatas servem apenas à validação; não substituem o endereço principal.

O usuário solicitou publicar a plataforma e manter a mesma base, com cuidados. Não criar instância adicional. A candidata reúne a main `0c6604045daee90381433c7501da97f081ab8207` (Mesa de Crédito, leilões, portal do proprietário e assistente público) com correções da auditoria, Cliente 360, Cérebro e Harvey. Checkouts paralelos preservados; nenhum merge do próprio PR realizado.

## Banco preservado

Backup sob demanda `1792691697326` concluído com `SUCCESSFUL` em 22/10/2026 17:55:58 UTC na instância `guimaraes-pg`. Não foi realizado ensaio de restauração desse backup. Não houve troca de senhas, usuários ou dados do acervo. A referência operacional de migração atual foi utilizada por job, sem ler ou exibir seu valor. A referência de runtime permanece distinta da conexão de migração.

A primeira tentativa de migração foi interrompida pelo checksum de `otica/0001_otica.sql`. Restaurados os bytes históricos originais (`452060b1b8555c052d247b076f14811043ac138a708dc5f723f0e46816cd1136`), sem forçar o histórico do banco. Inspeção somente leitura confirmou a mesma assinatura em produção. Em 18:17:32 UTC, o runner aplicou exatamente duas migrações novas: `c360/0001_c360.sql` e `ia/0001_registros.sql`. Não foi executado bootstrap nem recarga do acervo.

O concedente corrigido usa a lista dos módulos migrados, inclui sequências e mantém runtime sem SUPERUSER/BYPASSRLS e sem DDL. A revisão automática solicitou aprovação explícita do destinatário e alcance; o usuário autorizou o acesso interno descrito. Job `guimaraes-auditoria-permissoes-b9c9x` concluído com sucesso em 18:34:11 UTC, preservando RLS. Nenhum valor de credencial foi lido ou impresso.

## Endereço público

A configuração persistida apontava para `https://guimaraes.kytto.com.br`. O job explícito `atualizar-url-publica` altera somente `config.urlPublica` no site/tenant/empresa Guimarães, aceitando apenas o domínio antigo conhecido ou o principal. Preserva marca, contatos, tokens, hosts e todas as outras chaves. O teste verifica preservação, repetição e recusa de endereço inesperado. Não usar bootstrap para essa atualização.

A revisão candidata deve receber `SITE_URL_PUBLICA` e `PORTAL_ORIGENS_PERMITIDAS` em `https://nossaguimaraes.kytto.com.br`. Navegação relativa permanece no domínio principal; não trocar DNS nem os mapeamentos existentes. A query `locale=pt-BR` é a entrada de acesso indicada pelo usuário.

## Validação e promoção

`pnpm verificar` passou após a correção do domínio: tipos, testes, arquitetura (349 módulos e 1.205 dependências) e licenças. Knip passou. Sete testes adicionais com PostgreSQL real passaram no runner local, executado com `--sem-navegador`; isso não equivale a testes de navegador. A imagem anterior `2020967` passou por execução com banco restrito, acesso IA/Cliente 360, login de equipe/cliente, cookie seguro e encerramento limpo; scanner com zero HIGH/CRITICAL corrigíveis sob a política vigente. A imagem final do commit `87b5f994c8aedb99c74351a38436a48a029ff6a8` passou pelos mesmos controles no Cloud Build `559b898b-35ff-4fa9-ba56-f007919188df`. Digest final: `sha256:1a041db765ab32568b3bba0c1f592eea976014b61845c3d445b1ca4745816f3c`. Scanner: zero HIGH/CRITICAL corrigíveis; inventário: 81 componentes.

A candidata `guimaraes-teste-prd87b5f99` foi validada sem tráfego: prontidão persistente, 15 módulos ativos, páginas públicas e respostas 401 nas áreas protegidas sem sessão. Main e tráfego foram conferidos novamente antes da publicação, preservando as etiquetas paralelas. A revisão exata foi então promovida para 100% no mesmo serviço. Reversão de aplicação: retornar 100% à revisão `guimaraes-teste-mesa-20261022`, preservando os schemas adicionais. Não restaurar backup sobre operações posteriores sem avaliação específica.

CI remoto ainda não confirmado. Provedores fiscais, certificados e canais externos dependentes de configuração permanecem sem ativação presumida, conforme orientação do usuário. Publicar código não equivale a homologar conectores nem concluir todos os itens da auditoria.

### Endereço principal confirmado

Job `guimaraes-auditoria-url-gkjjp` concluído com sucesso em 18:20:52 UTC: somente `urlPublica` alterada. API pública confirmou `https://nossaguimaraes.kytto.com.br`; sessão existente em Site e portais exibiu o feed no mesmo domínio e 355 anúncios. Link de entrada `https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR` preservado. DNS e certificados existentes mantidos, sem mudanças de credenciais ou tráfego. Nova versão promovida após aprovação das permissões e validação da candidata.

## Publicação concluída

Revisão `guimaraes-teste-prd87b5f99` com 100% do tráfego. URL principal preservada, referências de segredos e base `guimaraes-pg` mantidas. Saúde e prontidão verificadas no domínio real após promoção. Sessão preexistente continuou funcionando; painel Hoje exibiu a versão `87b5f994`, 355 imóveis e armazenamento no banco; Cliente 360 abriu vazio, sem dados fictícios ou erro de permissão. Nenhuma gravação operacional fictícia em produção. Novos agendamentos continuam desligados. Nenhum erro de severidade ERROR observado na consulta de logs imediata após a promoção; isso não constitui monitoramento contínuo nem garantia de disponibilidade futura.

As etiquetas de Cérebro, Harvey, integrado, integrado2, Mesa e a prévia paralela `completa` foram preservadas. A prévia `completa` já estava sem tráfego e com falha de inicialização antes desta publicação; não foi removida nem promovida. A versão consolidada em uso inclui as funcionalidades de portal, documentos e Mesa através do módulo portal, conforme o catálogo efetivo da aplicação.

Conferência autenticada adicional: Cérebro abriu visão geral persistente sem erro de acesso; Mesa de Crédito exibiu a fila real vazia e os documentos associados ao portal. Nenhuma avaliação financeira, execução de IA paga, envio, dossiê ou cliente fictício criado nessa conferência.


## Integração final — publicada e conferida

**Estado final desta entrega; as seções anteriores registram publicações históricas.** A plataforma está em [nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR](https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR), no mesmo serviço `guimaraes-teste` e banco `guimaraes-pg`. O [PR único #21](https://github.com/rrodrigogon-byte/Imob_facil/pull/21), `integracao-final-20261022` → `main`, permanece aberto para revisão humana, sem auto merge. O PR #18 foi mesclado na base original conforme autorização expressa do usuário e está incorporado nesta entrega.

| Item | Evidência |
|---|---|
| Código exato da imagem | `246e4d9621d8fb1ba830e3e501be875cfe8b5846` |
| Cloud Build | `9dcd84a1-5e68-4273-9557-90d79a89c5f3`, SUCCESS |
| Digest | `sha256:84ec3ee70cfe0b6f6821f8b9defa2fb55423898f07bb45660da4a16263491a07` |
| Backup | `1792710141853`, SUCCESSFUL, `guimaraes-pg` |
| Revisão promovida | **`guimaraes-teste-00070-fen`, 100%** |
| Reversão de aplicação | `guimaraes-teste-00066-bul` |
| Operação de promoção | `690693a5-5902-4ae7-a025-92b3f4ebdd59` |

A conferência encontrou uma publicação paralela b748895 já atendendo o domínio. Essa linha foi incorporada antes da publicação, preservando taxas públicas por instituição/modalidade e a comparação limitada ao período atual. As quatro branches do pedido foram incorporadas na ordem indicada; mesa, multimodal e reais já eram ancestrais após o primeiro merge. Plataforma completa e Ótica inteligente também estão contidas. A referência antiga `cold457bce` foi substituída como reversão pela revisão efetivamente em uso, `00066-bul`.

### Correções publicadas

Entrada idempotente de leads em Pessoas e CRM, reconciliação pela rotina horária existente, eventos do grafo alinhados aos publicados (empresa, IDs e centavos) e decisão de consentimento combinando Core e Pessoas sem ampliar autorização. A fila unificada de crédito usa serviço declarado. O mercado pertence a Leilões e a Central reúne doze coletores com controles por empresa. Receitas continuam restritas à Ótica; nenhuma mensagem, aprovação financeira ou emissão fiscal foi executada durante a homologação.

Documentos e Crédito documental ficam desligados sem bucket privado, conforme o pedido. A Mesa do portal permanece disponível e explica a dependência da análise documental. Ótica e Construtora mantêm os módulos e os fluxos aprovados nos testes, com estados vazios reais em produção, sem criar clientes ou obras fictícios.

A origem dos dados do radar continua em `integracoes.registro`. A migration 0005 cria o destino e conserva a origem; como o migrador real respeita FORCE RLS, a 0006 adicional declara o tenant Guimarães para completar a cópia e verifica chaves ausentes. Nenhuma migration aplicada foi editada. As execuções `guimaraes-unificada-migrar-xkcxt` e `guimaraes-unificada-migrar-j2f5h` aplicaram somente os três arquivos novos do manifesto. O acesso interno foi conferido em `guimaraes-unificada-permissoes-7q9j6`, mantendo runtime sem DDL. O job `guimaraes-unificada-dominio-gzw25` confirmou somente a URL pública canônica, preservando as demais configurações.

### Saídas das verificações

- `pnpm verificar`: 710 testes aprovados; tipos, arquitetura sem violações (451 módulos) e licenças em 20 workspaces.
- `KNIP_DISABLE_RAW_TRANSFER=1 pnpm codigo-morto`: aprovado; sintaxe dos roteiros e diff conferidos.
- `pnpm e2e`: 6/6, com regressão da largura/menu; `pnpm e2e:portal`: 40/40 em computador e celular.
- `pnpm test:prd`: Postgres real, papel restrito e os 14 módulos efetivos; 7 testes de API e 36 de navegador aprovados, quatro testes exclusivos de exemplos não executados.
- Postgres 16: 31 entradas históricas reais, 30 arquivos originais reproduzidos e um marcador legado sem checksum preservado. Os três arquivos novos foram ensaiados com papel sem SUPERUSER/BYPASSRLS. Verificação de 30 migrations atuais, cópia preservada, RLS forçado e segunda execução sem alterações. O conteúdo original do marcador nulo não foi atestado; esse ensaio não equivale à restauração do backup e não copia dados de clientes.
- Imagem final: execução com banco restrito, autenticação, mesa/parcelas, IA/Pessoas/Canais e radar aprovados; zero HIGH/CRITICAL corrigíveis no scanner. Relatórios completos no bucket do Cloud Build e resumos em `specs/016-integracao-final/evidencias/`.
- [CI](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808477), [Qualidade](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808397) e [Segurança](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39871808654) aprovados no commit exato da imagem `246e4d9`. Os commits posteriores contêm somente documentação e evidências, sem mudar o código ou digest implantados.

### Homologação e promoção

Depois de o usuário confirmar o login, a sessão normal foi localizada na aba aberta pela equipe. Foram conferidas **nove telas em 390 px e 1440 px (18 conferências)**: Hoje, Cliente 360, Cérebro, Construtora, Atendimento, Radar de oportunidades, Integrações/radar regional, Portal e Mesa de crédito. Nenhuma excedeu a largura. As nove seções do Cérebro e as seções do Atendimento foram abertas sem executar chamadas de IA, envios ou aprovações. Não houve erro de console observado; o radar de leilões precisou de uma nova leitura de estado após o primeiro prazo de carregamento, sem erro de aplicação.

A interface confirmou preservação de **524 anúncios regionais, 183 referências externas, seis sinais de revisão e 23.099 oportunidades de leilões**. A Central exibe doze coletores e deixa acesso Meta/feeds pendente. A Mesa inclui a fila unificada e as taxas por instituição, com dependências explícitas. O site público também foi conferido: cabeçalho corrigido de 1331 px para 1280 px em uma janela de 1280 px, sem erros de console.

Só depois dessas conferências foi chamado o roteiro de promoção com `REVISAO_ANTERIOR=guimaraes-teste-00066-bul` e destino exato `guimaraes-teste-00070-fen`. A atualização usou origem/etag, sem forçar mudanças paralelas. O serviço ficou pronto, **100% do tráfego na revisão homologada e 14 tags preservadas**. Conta de serviço, Cloud SQL e referências de segredos permaneceram iguais. A navegação autenticada no domínio principal foi recarregada e confirmou novamente os doze coletores e os mesmos totais do radar, sem erros de console observados.

No domínio principal, prontidão persistente aprovada, site comercial indexável, área privada com `noindex`, robots sem bloqueio global e 362 URLs do sitemap no domínio canônico. Candidatas continuam bloqueadas para indexação. Nenhum dado fictício foi criado em produção.

### Reversão e pendências

Se necessário, conferir a revisão ativa e retornar **somente o tráfego** de `00070-fen` para `00066-bul`, preservando todas as tags e o banco. Não desfazer migrations nem restaurar automaticamente o backup por cima de operações posteriores. O manifesto `infra/gcp/producao/liberacao-20261022.json` registra o estado final; o manifesto anterior foi preservado em `liberacao-20261022-auditoria-original.json`.

As propostas da onda A estão abertas com especificação, plano e tarefas em `specs/019-proxima-melhor-acao`, `020-cabe-no-meu-bolso`, `021-encomenda-compativel` e `022-recompra-otica`; não são apresentadas como funções já implementadas. Permanecem pendentes o bucket privado para Documentos/Crédito, o acesso autorizado Meta/feeds e a configuração/homologação de fiscal e bancos. A credencial Gemini do revisor foi adiada pelo usuário. Essas pendências não foram simuladas como integrações ativas.

## Atualização — onda A publicada às 21:45 de Cuiabá

A referência atual passa a guimaraes-teste-00076-mil, código 132ed662, preservando a consolidação acima e os especialistas até 3a60290. Backup final 1792719552110; digest 0a550fecde2c8fe82d59122a6cc863a54cbd57b43daa049a4ec2ac1676d04c16. Reversão guimaraes-teste-espdd27db6. Uma migration nova crm/0002 aplicada, reexecução final 0. Relatório completo: ONDA-A-COMERCIAL-20261022.md. Manifesto atual liberacao-20261022.json; o registro anterior foi preservado em liberacao-20261022-consolidacao.json. Nenhum merge próprio do PR #21.
