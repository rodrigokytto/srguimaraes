# Produção consolidada — 22/10/2026

**Decisão posterior do usuário:** manter a mesma base, com cuidados. Não criar instância adicional. A atualização seguirá na base `casanova-pg`, com backup prévio e candidata sem tráfego no serviço atual, preservando os domínios. O bloqueio de cópia descrito abaixo é histórico, não uma autorização pendente atual.

O usuário solicitou colocar a plataforma em produção. A candidata reúne a main `0c66040` (Mesa de Crédito, leilões, portal do proprietário e assistente público) com as correções da auditoria, Cliente 360, Cérebro e Harvey. Checkout paralelo preservado; nenhum merge do próprio PR foi executado.

## Imagem verificada

Commit da aplicação: `7e41532958301d79c04f0c15ad537971692f5dcd`.

Imagem: `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao@sha256:2fd2a83d0a75167d21512e540f23ad3bc3f1d4c5c30552e66b4d5efe3fb74664`.

[Cloud Build aprovado](https://console.cloud.google.com/cloud-build/builds/91fe2f23-d7bd-4763-9ffd-0517212b8f7d?project=avd-uisa-sistema-vision). Compilação, execução da própria imagem e scanner concluídos. A execução usa PostgreSQL descartável, rede Docker sem saída e papel sem DDL; verifica prontidão, acesso da equipe/cliente, cookie de produção e encerramento limpo. Scanner Trivy: zero HIGH/CRITICAL com correção disponível sob a política existente; não significa ausência de toda vulnerabilidade. SBOM: 81 componentes.

Tipos, 437 testes locais, arquitetura, licenças em 19 workspaces e Knip passaram. Seis testes adicionais com PostgreSQL real passaram, incluindo persistência e migrações. Dois testes do gerador de plano passaram. Testes condicionais dependentes de infraestrutura não foram contados como aprovados. O runner local foi executado com `--sem-navegador`; jornadas de navegador não foram anunciadas como executadas por esse comando. Mesa e Cérebro foram conferidos na prévia local por navegação, sem gravações reais. CI remoto deste commit não foi confirmado.

Manifesto com hashes dos relatórios: [liberacao-20261022.json](../infra/gcp/producao/liberacao-20261022.json).

## Banco e promoção pendentes

O destino observado continua sendo `casanova-teste`, revisão `casanova-teste-mesa-20261022`, com os dois domínios apontando para esse serviço. A criação de `casanova-pg-producao` por cópia de `casanova-pg` foi bloqueada pela revisão automática antes de executar: ela provisiona recurso persistente cobrado e duplica dados potencialmente sensíveis. Foi solicitada autorização específica ao usuário; a solicitação permanece pendente.

Nenhuma cópia, migração de base real, implantação de serviço, troca de domínio ou promoção de tráfego foi feita nesta rodada. A imagem está pronta para prosseguir após a autorização do banco. As próximas etapas são recuperação em destino isolado, conferência dos dados, migrations e permissões, candidata autenticada e validação antes da promoção da revisão exata. A configuração e o tráfego devem ser relidos imediatamente antes da mudança para detectar trabalho de outra frente.

Provedores fiscais, certificados e canais externos dependentes de configuração continuam sem ativação presumida, conforme orientação do usuário. A implantação do código não transforma conectores planejados em conexões homologadas.

## Preparação sobre a mesma base

Backup sob demanda `1792691697326` concluído com `SUCCESSFUL` em 22/10/2026 17:55:58 UTC, antes de qualquer migração. Nenhuma nova instância criada. A referência atual de migração é `casanova-database-url:2`; a antiga versão está desabilitada e não foi reativada. Inspeção operacional por job somente leitura, sem exibir valores de conexão ou dados de clientes.

A revisão final identificou que o concedente de permissões não incluía IA e Cliente 360. A concessão passa a usar a lista de módulos migrados, incluindo sequências e preservando a restrição de SUPERUSER/BYPASSRLS e ausência de DDL. Sete testes de PostgreSQL real passaram. O teste da imagem passa também a consultar IA e Cliente 360 com o usuário restrito; uma nova imagem deve passar antes da implantação.

### Integridade do histórico antes da migração
A primeira tentativa foi interrompida pelo checksum de `otica/0001_otica.sql`, antes de chegar aos novos schemas. A alteração antiga de reaplicação de políticas foi removida do arquivo histórico, restaurando exatamente os bytes presentes na main e na entrega em uso (`452060b1b8555c052d247b076f14811043ac138a708dc5f723f0e46816cd1136`). Nenhum checksum da base foi forçado ou ignorado. O teste de bootstrap agora usa o runner de migrações, que aplica uma vez e não reexecuta arquivos históricos. Nova regressão fixa a assinatura do arquivo já publicado. Não foi necessário introduzir alteração de estrutura na Ótica; apenas os novos schemas IA/C360 continuam pendentes. A imagem anterior não será promovida.
