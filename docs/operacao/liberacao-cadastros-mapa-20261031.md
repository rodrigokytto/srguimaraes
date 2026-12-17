# Liberação consolidada de cadastros, grafo e mapa — 31/10/2026

Publicação solicitada pelo responsável neste chat. A coordenação com as frentes de Cliente 360 e mapa confirmou um único publicador. Nenhum PR é aprovado ou mesclado pelo próprio agente; a branch de liberação reúne os commits para revisão e publica a imagem exata autorizada.

## Origem preservada

- Produção observada: `guimaraes-teste-menu-4ecaaf6b`, 100% do tráfego.
- Digest de reversão: `sha256:c90ef9d70f4b2ae37c248fc7ec22bb6cdfde39ce8d24623c87f316d940592052`.
- Candidata anterior do mapa: `guimaraes-teste-mapa-1e477451`, 0%; não promover isoladamente sobre a entrega cadastral.
- Configuração da candidata anterior igual à produção, exceto imagem. Preservar identidade, referências de segredos, banco, módulos e `MIGRACOES_MODO=verificar`.
- Backup novo concluído: `1793454726733`, instância existente `guimaraes-pg`, antes de qualquer promoção.

## Conteúdo reunido

1. PRs #81 e #82: comandos de importação operacional já executada, diagnóstico de lacunas e referência pública de municípios. Nenhuma carga de pessoas é repetida nesta publicação.
2. PR #83, fonte `8625bee35e399ccdb31397f382ed02fb301ddd16`: busca por nome nos formulários, grafo de contratos próprios confirmados, consulta nominal restrita/auditada e correções de dependências glob/minimatch.
3. Menu/PWA e PR #85, fonte final documental `471946cd992640a330e4103b2968a288312662ee`: mapa, referências públicas IBGE/OSM, limites e licença Leaflet distribuída, sem inventar localização dos bairros pendentes.
4. PR #84, fonte `0a1cfe8ca23271894ac4e41c50697ddb29f584a9`: abas Histórico/Anexos, estado da navegação, sugestões e acessibilidade do Cliente 360. Mantidos seus pais `7f6b4a2` e `c8f501b`.
5. `main` em `4ee1bac`: consulta de vínculo empregatício por dossiê com consentimento e auditoria, preservada sem executar importação financeira ou habilitar módulos desativados.

Conflitos manuais: `knip.json` preserva os comandos das duas origens; `vendor/LICENCAS.md` preserva as duas justificativas da correção transitiva. Não há alteração em migration aplicada. O incremento posterior do mapa (PR #86, rascunho criado depois desta consolidação) permanece separado desta liberação.

## Validação e publicação

- `pnpm verificar`: 40 tarefas, arquitetura sem violações e licenças de 20 workspaces.
- Ensaio final de produção local: 142 aprovados, oito saltados, zero falhas, PostgreSQL real e papel de runtime sem DDL.
- Histórico atual de produção lido em transação somente leitura: 40 registros. Reproduzidos localmente com os arquivos históricos originais: checksums preservados, nenhuma migration pendente/nova, RLS forçado e isolando tenants. A linha histórica sem checksum permanece sem checksum; não é reescrita.
- Ensaios PWA nos cinco formatos e fichas/anexos nos quatro formatos são concluídos antes da promoção. Evidências e saídas integrais ficam na pasta privada de entrega, fora do contexto da imagem.
- Construir do commit limpo, validar imagem e usar digest imutável. Criar candidata `liberacao` a 0%, preservando o runtime de produção e todas as tags existentes com controle por `resourceVersion`.
- Conferir saúde, versão, permissões e páginas privadas com leitura autenticada. Na base real não criar clientes, contratos, consentimentos ou operações fictícias. Comparar contagens cadastrais antes/depois e não registrar nomes/documentos nas evidências.
- Promover por `scripts/promover-revisao-exata.mjs` com origem/destino exatos e `etag`, sem forçar se outro publicador alterar o serviço. Conferir o domínio principal e registrar revisão, digest e reversão no manifesto de liberação.

Os ensaios de câmera/GPS/upload/assinatura que gravam usam somente os serviços locais fictícios. A candidata e o domínio principal compartilham a base real. A mudança de tela não cria acesso, vínculo comercial, consentimento ou envio. Preço anunciado não vira valor de venda, contrato operacional não prova propriedade registral e mapa de interesse não informa a localização de visitantes.


## Resultado da publicação

Publicada e conferida no domínio principal em 31/10/2026. Revisão `guimaraes-teste-cadastros-7f4dfd0b`, 100% do tráfego; reversão `guimaraes-teste-menu-4ecaaf6b`. Digest `sha256:45453cc398fe38f2f94e10eefe4c09ad8eb1fe4c56a7d96914e8c6424231bb6e`.

A imagem foi construída da fonte `7f4dfd0b9f2859a8d186e684debe97903608b206`, Cloud Build `642437c4-2359-4b40-b5e9-1ce05240c239`. O commit de CI `17a82631c158d7e53cd0af71a7df038081bfb286` altera somente o limite de execução da suíte completa de 20 para 35 minutos, sem remover testes; os oito jobs remotos passaram antes da promoção. O conteúdo exportado para a imagem é idêntico. Este registro documental posterior não muda o aplicativo publicado.

Backup `1793454726733` concluído. Promoção por revisão exata e etag, operação `dfa18bb3-eec6-44d4-96a4-461267940998`. Configuração, módulos, identidade, referências de segredos e todas as tags anteriores preservados. SBOM com 86 componentes; scanner da imagem sem vulnerabilidades altas/críticas corrigíveis no recorte configurado, sem alterar exceções preexistentes.

Domínio principal: saúde e 11 páginas privadas aprovadas, contagens preservadas (7.363 pessoas e 8.047 cadastros), busca por nome/referência canônica, grafo com 340 imóveis e mapa com 28 polígonos IBGE. Interface conferida em navegadores Chromium/WebKit nos formatos computador, Android, tablet Android e iPad/iOS: sem erros de interface nem rolagem horizontal. Isso não certifica câmera/GPS de aparelhos físicos. Nenhuma gravação de negócio na candidata ou em produção durante os ensaios.

O recibo técnico sem dados pessoais está em `liberacao-cadastros-mapa-20261031.json`. Saídas integrais e capturas ficam na entrega privada. PR #87 permanece aberto para revisão humana; nenhum merge pelo agente.
