# Operação verificada em 30/10/2026

O usuário definiu formulários próprios, CRM e integrações autorizadas existentes como fontes. O horário pedido é 04h30 em America/Cuiaba.

A fila é uma projeção dos registros canônicos existentes: não duplica pessoas nem cria oportunidades. Permite completar o interesse declarado na ficha comercial existente. O encaminhamento comercial continua pelos processos já disponíveis no CRM. Não importa parentes, patrimônio, veículos ou transações particulares de fontes públicas, nem estima renda, poder de compra ou crédito.

## Agenda ativa

- Projeto: avd-uisa-sistema-vision; região: us-central1.
- Agenda: casanova-precadastro360-0430, ENABLED, `30 4 * * *`, America/Cuiaba.
- Primeira execução programada: 31/10/2026 às 04h30 local (08h30 UTC).
- Destino: workflow existente casanova-pedidos-recuperacao; conta existente 108835006988-compute@developer.gserviceaccount.com. Nenhuma alteração de IAM.
- A agenda anterior de dez minutos foi preservada.
- Execução direta 4ced4e42-516b-4e89-a903-dd5c03478f57: SUCCEEDED; zero eventos pendentes e zero falhas.
- Invocação pela nova agenda 1692ecd0-cfbf-4a71-b807-18c43ce488e4: SUCCEEDED; status da agenda sem erro.
- A rotina recupera eventos próprios pendentes dos pedidos e de seu barramento; não é coleta de pessoas externas nem atualização indiscriminada de todos os cadastros. Os canais próprios continuam publicando seus eventos durante a operação.
- Pausa reversível: `bash infra/gcp/producao/precadastro360-diario.sh pausar`.

## Estado da interface

Nova rota: /plataforma/cliente-360/pre-cadastros. Ainda não publicada no endereço principal ao registrar este documento. Exige acesso ao CRM e dados completos de Pessoas, com empresa autorizada. A resposta lista apenas contatos mascarados e campos de interesse selecionados, sem notas privadas ou documentos.

## Homologação final

- Código baseado diretamente em 9c073ff, revisão que recebia 100% do tráfego na conferência. PR 77 separado da entrega paralela.
- `pnpm verificar`: tipos, testes, arquitetura e licenças aprovados. Nenhuma nova dependência.
- `pnpm build`: aprovado.
- Jornada específica: desktop e celular aprovados, inclusive contato longo para verificar quebra de linha.
- `pnpm test:prd`: 124 jornadas aprovadas, quatro condicionais ignoradas pelo cenário da suíte. PostgreSQL real, runtime restrito sem DDL, bootstrap preservado e aplicação compilada em modo production.
- Build GCP final: 023498b5-34d3-4285-8e2c-22f636f259c8, SUCCESS, commit 847c395adfeafc61c22d2056cdca875ef74633a0.
- Imagem auditada: us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao@sha256:0b0453e58a785f2007ebdacf4a575916fcc38162ce0fdc55d0475ae3f53bf229.
- A primeira rodada ampla detectou texto longo excedendo a largura no celular. Corrigido por quebra de linha no escopo da nova tela; rodada final ampla aprovada. Imagem anterior não deve ser promovida.
- CI externo, revisão e homologação autenticada da candidata continuam requisitos antes de publicar no link principal. Nenhum merge do próprio PR.

Não promover uma imagem anterior sobre a produção atual. Conferência encontrou tráfego na revisão casanova-teste-prospeccao-9c073ff e template mais recente casanova-teste-menu-d00445e; a publicação requer conciliação e homologação da versão consolidada.
