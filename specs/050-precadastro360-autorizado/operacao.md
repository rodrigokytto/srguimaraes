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

## Evolução de UX solicitada na homologação

- Código da interface: 13443263ff215ae312689b658a40b700745178ae.
- Cadastro incorporado, com empresa inicialmente selecionada, sem alterar os padrões das demais telas.
- Fila vazia orienta o primeiro atendimento, com três passos concretos. Origens técnicas foram substituídas por nomes compreensíveis.
- Resumo explícito da página atual, busca local por nome, filtro de pendências, limpeza imediata e botão para abrir a ficha.
- Busca fica no estado da tela, evitando registrar nomes na URL. Empresa selecionada fica na URL. Contagens e filtros não representam toda a base.
- Contatos mascarados, pendências operacionais, estados textuais e foco visível. Autorizações não são concedidas automaticamente.
- Estilos responsivos, quebra de texto longo e controle de autorização preservado no formulário.
- Dois cenários desktop/celular aprovados, incluindo cadastro, alternância da autorização, busca sem resultados, limpeza de filtros e navegação.
- Dez jornadas compiladas com PostgreSQL real aprovadas para pré-cadastro, CRM 360 e captação; verificações completas de tipos, testes, arquitetura e licenças também aprovadas.
- Build final c51b9664-9bbd-49f7-bf38-649cfe7bb528: SUCCESS.
- Digest final: sha256:a734d6489b604d6e9f71029305ca6912f0f466f9c5c8cb53b24cf3bc1e2a47e9.
- Destino de homologação: https://precadastro360---casanova-teste-nedqnqyahq-uc.a.run.app/plataforma/cliente-360/pre-cadastros.
- Publicação no endereço principal continua dependente da revisão do PR e validação autenticada. Não promover as imagens intermediárias.

### Conferência autenticada definitiva

- Interface do código 3770ecb3f7c9889611a5eb7f4cc75a933c71c3b3, com modo essencial somente na fila. Demais cadastros mantêm modo completo.
- Build 37703836-5d3a-49f5-8ad1-2a413fbfe3db: SUCCESS. Digest sha256:da7f842f259de804ee7e77ff9ec01e55e761f0c3d68024a64f2ad04449f35e8f.
- Candidata casanova-teste-precad-3770ecb: Ready=True, prontidão persistente confirmada, tag precadastro360, zero tráfego percentual.
- Sessão autenticada conferida no navegador: empresa Casa Nova Imóveis, resumo real com zero cadastros dessas fontes, orientação para começar, formulário básico sem exigir documento e autorização desmarcada. Nenhum cliente de teste foi criado em produção.
- Formulário aberto e fechado sem preencher dados, conceder autorização ou pedir localização. Documentação opcional permanece recolhida na fila.
- Dois cenários específicos e dez jornadas compiladas com banco real aprovados após o modo essencial; verificação completa também aprovada.
- Durante a conferência, a publicação paralela promoveu casanova-teste-pwa-c9a5920c a 100%. Ela foi preservada. Antes de qualquer promoção, conciliar a base da entrega com a revisão que estiver efetivamente em produção e respeitar a revisão independente.

## Publicação consolidada concluída

- Solicitação do responsável: publicar a experiência homologada em produção. Nenhum merge do próprio PR.
- Código publicado: 6b5dd25827692b2d2b3e46d2d091d75a9db1c630, contendo como ancestral o PWA c9a5920c que estava em produção.
- Consolidação preserva rascunhos cifrados, instalação móvel, Estúdio e conexões sociais por empresa. Inclui correção comprovada por teste na leitura de HTML malformado de paginação de concorrentes.
- CI 41091839406, Qualidade 41091839680 e Segurança 41091839705: SUCCESS no código publicado.
- Revisão consultiva Vertex 41091834639: SUCCESS na segunda tentativa após HTTP 429; cobertura parcial de 209/672 arquivos. Hipóteses conferidas no backend e testes; correção confirmada incorporada. Não representa auditoria completa ou aprovação automática.
- Build 70a195f7-794f-4649-834e-a81c522197b6: SUCCESS. Imagem us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao@sha256:a17173a1be9cb3e6572c28a8ca312ffd00b20dc27098e13379d4e3bedc1a4432.
- Revisão casanova-teste-precad-6b5dd25 publicada com 100% do tráfego, por troca mínima de revisão e etag. As 53 candidatas foram preservadas.
- Reversão disponível: casanova-teste-pwa-c9a5920c. Backup 1793376887869: SUCCESSFUL. Sem migration, alteração de credenciais, IAM ou esquema nesta entrega.
- Endereço definitivo: https://casanova.kytto.com.br/plataforma/cliente-360/pre-cadastros . Conferência autenticada concluída: empresa Casa Nova, fila real sem cadastros próprios, cadastro essencial, rascunho protegido e documentação opcional. Nenhum registro fictício criado em produção.
- Prontidão persistente 200; manifesto application/manifest+json 200; consulta anônima ao pré-cadastro 401. Agenda diária confirmada ENABLED às 04h30 America/Cuiaba.
- Evidências e triagem das recomendações preexistentes: entregas/precadastro360-prd-20261030 no workspace do responsável. As recomendações de acompanhamento não foram declaradas todas corrigidas.
- As imagens intermediárias deste histórico não devem ser promovidas sobre a versão publicada. Uma futura reversão exige conferência do tráfego atual pelo roteiro de revisão exata.
