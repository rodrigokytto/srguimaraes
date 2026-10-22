# Produção consolidada — 22/10/2026

Entrada principal aprovada pelo usuário: **https://nossacasa.kytto.com.br/plataforma?locale=pt-BR**. Manter o serviço existente `casanova-teste`, os mapeamentos dos dois domínios e as referências de segredos atuais. URLs de candidatas servem apenas à validação; não substituem o endereço principal.

O usuário solicitou publicar a plataforma e manter a mesma base, com cuidados. Não criar instância adicional. A candidata reúne a main `0c6604045daee90381433c7501da97f081ab8207` (Mesa de Crédito, leilões, portal do proprietário e assistente público) com correções da auditoria, Cliente 360, Cérebro e Harvey. Checkouts paralelos preservados; nenhum merge do próprio PR realizado.

## Banco preservado

Backup sob demanda `1792691697326` concluído com `SUCCESSFUL` em 22/10/2026 17:55:58 UTC na instância `casanova-pg`. Não foi realizado ensaio de restauração desse backup. Não houve troca de senhas, usuários ou dados do acervo. A referência operacional de migração atual foi utilizada por job, sem ler ou exibir seu valor. A referência de runtime permanece distinta da conexão de migração.

A primeira tentativa de migração foi interrompida pelo checksum de `otica/0001_otica.sql`. Restaurados os bytes históricos originais (`452060b1b8555c052d247b076f14811043ac138a708dc5f723f0e46816cd1136`), sem forçar o histórico do banco. Inspeção somente leitura confirmou a mesma assinatura em produção. Em 18:17:32 UTC, o runner aplicou exatamente duas migrações novas: `c360/0001_c360.sql` e `ia/0001_registros.sql`. Não foi executado bootstrap nem recarga do acervo.

O concedente corrigido usa a lista dos módulos migrados, inclui sequências e mantém runtime sem SUPERUSER/BYPASSRLS e sem DDL. **Sua execução no banco real foi bloqueada pela revisão automática por exigir aprovação explícita do destinatário e do alcance de DML.** Solicitação encaminhada ao usuário; não contornar nem promover uma candidata que dependa dessas permissões antes da resposta.

## Endereço público

A configuração persistida apontava para `https://casanova.kytto.com.br`. O job explícito `atualizar-url-publica` altera somente `config.urlPublica` no site/tenant/empresa Casa Nova, aceitando apenas o domínio antigo conhecido ou o principal. Preserva marca, contatos, tokens, hosts e todas as outras chaves. O teste verifica preservação, repetição e recusa de endereço inesperado. Não usar bootstrap para essa atualização.

A revisão candidata deve receber `SITE_URL_PUBLICA` e `PORTAL_ORIGENS_PERMITIDAS` em `https://nossacasa.kytto.com.br`. Navegação relativa permanece no domínio principal; não trocar DNS nem os mapeamentos existentes. A query `locale=pt-BR` é a entrada de acesso indicada pelo usuário.

## Validação e promoção

`pnpm verificar` passou após a correção do domínio: tipos, testes, arquitetura (349 módulos e 1.205 dependências) e licenças. Knip passou. Sete testes adicionais com PostgreSQL real passaram no runner local, executado com `--sem-navegador`; isso não equivale a testes de navegador. A imagem anterior `2020967` passou por execução com banco restrito, acesso IA/Cliente 360, login de equipe/cliente, cookie seguro e encerramento limpo; scanner com zero HIGH/CRITICAL corrigíveis sob a política vigente. A imagem final do commit `87b5f994c8aedb99c74351a38436a48a029ff6a8` passou pelos mesmos controles no Cloud Build `559b898b-35ff-4fa9-ba56-f007919188df`. Digest final: `sha256:1a041db765ab32568b3bba0c1f592eea976014b61845c3d445b1ca4745816f3c`. Scanner: zero HIGH/CRITICAL corrigíveis; inventário: 81 componentes.

Antes da promoção: confirmar imagem final, autorização de permissões, endereço persistido, saúde da candidata sem tráfego, estado de main e tráfego concorrente. Só então promover a revisão exata no mesmo serviço. Reversão de aplicação: retornar 100% à revisão `casanova-teste-mesa-20261022`, preservando os schemas adicionais. Não restaurar backup sobre operações posteriores sem avaliação específica.

CI remoto ainda não confirmado. Provedores fiscais, certificados e canais externos dependentes de configuração permanecem sem ativação presumida, conforme orientação do usuário. Publicar código não equivale a homologar conectores nem concluir todos os itens da auditoria.

### Endereço principal confirmado

Job `casanova-auditoria-url-gkjjp` concluído com sucesso em 18:20:52 UTC: somente `urlPublica` alterada. API pública confirmou `https://nossacasa.kytto.com.br`; sessão existente em Site e portais exibiu o feed no mesmo domínio e 355 anúncios. Link de entrada `https://nossacasa.kytto.com.br/plataforma?locale=pt-BR` preservado. DNS e certificados existentes mantidos, sem mudanças de credenciais ou tráfego. Nova versão completa ainda não promovida por depender da aprovação das permissões.
