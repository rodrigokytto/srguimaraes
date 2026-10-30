# Liberação da prospecção de empresas — 30/10/2026

A revisão `casanova-teste-prospeccao-219c447` está em 100% do tráfego do serviço `casanova-teste`, no projeto `avd-uisa-sistema-vision`, região `us-central1`. O domínio principal foi conferido com a sessão da equipe.

- Tela: https://nossacasa.kytto.com.br/plataforma/integracoes#prospeccao
- Central comercial: https://nossacasa.kytto.com.br/plataforma/negocios
- PR para aprovação humana: https://github.com/rrodrigogon-byte/Imob_facil/pull/74 — não mesclado pelo agente.
- Commit da imagem: `219c447e1e8420198b78cc4adedbb7e776ea286f`.
- Imagem: `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao@sha256:0b252794187c7b49dcd81120318851a020055d5b00f6692af84e1d3abeff0586`.
- Cloud Build: `e0f41b27-ca00-4d02-986a-96a120acd144`, concluído com sucesso.
- Backup novo do mesmo `casanova-pg`: `1793373771464`, SUCCESSFUL, de 15:22:51 a 15:23:52 UTC.
- Promoção por etag: operação `2f72fe9f-8858-447a-8fae-c78b506159a9`, concluída; 100% conferido às 15:24:56 UTC.
- Reversão imediata de tráfego: `casanova-teste-prospeccao-9c073ff`. Referência anterior à entrega: `casanova-teste-estudio-gpu-2e93857e`. Não restaurar banco automaticamente.

## Resultado real

A coleta de 15:17 UTC salvou 512 estabelecimentos de Tangará da Serra, com competência 2026-10. A página seguinte respondeu HTTP 429. O lote válido permaneceu salvo, foi projetado no grafo com fonte e situação e gerou 248 sinais de empresas ativas na frente **Atender empresas** da Central de negócios. Nenhuma pessoa, contato comercial ou cliente foi criado automaticamente. Não houve mensagem ou compra.

A cobertura é parcial. A próxima tentativa é permitida a partir de 16:17:11 UTC (13:17:11 de Brasília), sem garantia de disponibilidade da API comunitária. O agente Empresas de TGA foi habilitado com confirmação auditada na agenda já existente, às 06h20 de America/Cuiaba, mantendo pausa por empresa. Não foram habilitados todos os 52 agentes: 37 estão habilitados na empresa conferida.

## Validação

- `pnpm verificar`: 40 tarefas aprovadas; arquitetura com 842 módulos e 2.900 dependências sem violações; licenças conferidas em 20 workspaces.
- `pnpm test:prd`: 122 aprovados, 4 opcionais ignorados, PostgreSQL real, usuário de runtime restrito e configuração preservada.
- Estúdio: 10 testes de ponta a ponta aprovados, 6 opcionais ignorados; 15 testes Python aprovados na consolidação.
- Prospecção e dossiê: jornadas em computador, Android, tablet Android e iPad/WebKit aprovadas.
- Contas sociais: regressão comprovou colisão entre empresas; seis testes passaram após correção, incluindo preservação de autorização legada.
- Imagem final: smoke aprovado, SBOM distribuído e nenhuma vulnerabilidade HIGH/CRITICAL com correção disponível no relatório Trivy.
- CI do commit 219c447: [tipos, arquitetura e E2E](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/41077806424), [qualidade](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/41077806416), [segurança](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/41077807099) e [revisor consultivo](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/41077805322) aprovados. O revisor precisou de uma retomada após HTTP 429; nenhum controle foi removido.
- Domínio principal: saúde e prontidão HTTP 200, persistência confirmada e 15 módulos. Tela autenticada com 512 registros, sem rolagem horizontal em 1280, 390 e 820 pixels; ajuste de tamanho removido após a conferência. Isso não substitui teste físico de câmera/GPS.

## Preservação e limites

Main `92fce873`, Estúdio `2e93857e` e dossiê `d3f11451` são ancestrais da imagem publicada. Os três projetos existentes no Estúdio e a numeração de dossiês (último 2682, próximo 2683) foram preservados. Não houve migration nova, ampliação de IAM, nova instância de banco ou merge do próprio PR.

O certificado ICP real, SMTP, antivírus e GPS real não foram declarados homologados. Mercado Livre conectado não comprova catálogo/frete homologados; Magalu e demais habilitações comerciais continuam com as respectivas dependências. A publicação não transforma dados empresariais públicos em compradores confirmados nem autoriza abordagem automática.

O manifesto JSON, SBOM, relatórios da imagem, saídas dos testes e capturas da produção estão na entrega local `entregas/prospeccao-empresas-tga-20261030`. Este registro posterior documenta a publicação; não altera o código da imagem 219c447.
