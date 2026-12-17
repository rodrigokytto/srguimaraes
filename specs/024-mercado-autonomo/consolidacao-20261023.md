# Consolidação mercado e Microsoft — 23/10/2026

A candidata00087-mig contém o código Microsoft mas não o merge completo af6be360 do PR24: omite o manifesto, NOTICE/SBOM e evidências finais no repositório. Consolidação por merge preserva ambos os pais e só exige resolver o documento de coordenação por união. O runtime Microsoft não mudou; não se afirma perda de funcionalidade na candidata anterior.

Validação local da união: 803 testes Node, tipos, arquitetura (499 módulos/1690 dependências), licenças dos20workspaces, knip; oito testes API/Postgres real e44jornadas de produção (quatro exclusivas de demonstração ignoradas). As quatro regressões do roteiro falham na versão antiga e passam com a correção: imagem sem main completa recusada; backup falho impede promoção; backup bem-sucedido é exigido; publicar não chama ativação de canais automaticamente. Comandos e saídas em evidencias-consolidacao/.

Nenhum deploy, backup ou alteração de tráfego executado pelo Codex nesta rodada. GCP consultado: build04392d3f-836e-40c0-af41-d5b0691f9d57 SUCCESS, candidata00087-mig Ready0%, produção00085-gux100%. Não promover a imagem anterior; o novo roteiro vincula a ancestralidade à imagem candidata, não ao HEAD da pasta, e exige nova imagem do commit consolidado. Manter15tags anteriores mais a tagmercado, banco guimaraes-pg e worker privado. Reversão da próxima entrega:00085-gux; referência histórica00076-mil permanece disponível.

## Publicação pelo operador responsável
1. Interromper o prompt antigo sem confirmar PROMOVER. Atualizar a branch com a consolidação e revisar o PR; agente não faz merge.
2. Construir imagem do commit consolidado e registrar digest. Criar candidata sem tráfego com configuração preservada.
3. Conferir com login da equipe, em computador e formato de celular: Mercado, Microsoft/Automações, grafo e módulos anteriores. A URLmercado tem sessão separada; até essa conferência não marcar aceite visual.
4. Roteiro corrigido exige main completa na imagem e backup novo bem-sucedido antes da promoção exata/etag. Confirmar origem imediatamente antes; preservar tags.
5. Conferir domínio principal, banco persistente, módulos e worker privado; registrar revisão/digest/backup/reversão. Canais e infraestrutura de Workflows são etapa separada, com suas configurações; nenhuma chave ou destinatário deve ir ao repositório.

O radar autônomo desenvolvido na frente do Claude é reutilizado integralmente. Um protótipo alternativo de agenda ficou isolado, sem publicação, para evitar dois executores concorrentes. A fase seguinte do Harvey precisa de fonte/runtime autorizado para descoberta; importação manual e triagem não são apresentadas como prospecção autônoma completa.

## Atualização da main durante a conferência
Preservados também os PR29/PR30, main86b4c17, que corrigem diagnóstico e permissão de comentários do revisor Vertex. Merge sem conflitos; runtime de mercado/Microsoft permanece igual à candidata anterior. Testes do revisor e das travas de publicação executados novamente. PR31 segue rascunho, sem merge, sem publicação GCP.

## Conferência autenticada e correções — 23/10/2026, Cuiabá
Login confirmado pelo responsável. Candidata00087-mig conferida em1440x900 e390x844, sem transbordamento da página ou erros no console. Rotina real concluiuHTTP200 em37,18s sobre dados públicos:183referências externas,72unidades acima da faixa calculada,10alertas (Caixa/OLX falharam, oito fontes sem coleta hoje),zero tarefas novas. Snapshot diário e projeção do grafo gravados no banco compartilhado; nenhum preço ou cadastro comercial alterado. Nenhum canal configurado na revisão imutável, verificado somente pelos nomes das variáveis; não houve envio. Análise por regras, não inferência do Microsoft/LLM. Comparativo abriu pelo imóvel no grafo em formato móvel; saúde Microsoft confirmada às16:20:19.

O Scheduler guimaraes-mercado das06:40 ainda não existe. Ativos somente guimaraes-leiloes às06:20 e guimaraes-agentes a cada hora; UI corrigida para não afirmar ativação/horário sem comprovação. Rótulo183 passou a “Referências externas”, pois exclui nosso acervo. Também corrigida a regra que contava amostras espaçadas como sete dias seguidos: dois testes reproduzem a falha antes e passam após reiniciar a sequência quando falta um dia. Não muda preços nem aprova tarefas.

As correções alteram agora dois componentes e a regra de contagem; a declaração anterior de runtime idêntico descreve a etapa anterior. Nova validação:805testes Node, oito API/Postgres real e44jornadas aprovadas, quatro exclusivas de demonstração ignoradas. Prévia corrigida conferida em computador/celular com dados fictícios somente locais, memória e canais vazios. A candidata remota não foi atualizada; precisa ser reconstruída e reconferida antes da publicação. QA, capturas e hashes em evidencias-consolidacao/qa-autenticada.json e capturas.json.

## Publicação das correções — 23/10/2026, após 18h20 Cuiabá

Produção encontrada em `guimaraes-teste-00088-jac`, digest11f355, código `c3a08d6`. A frente paralela já havia integrado o manifesto Microsoft e acrescentado `MERCADO_AVISOS=ligado` como condição explícita para avisos. Ambos os commits foram preservados por merge, sem alterar a branch da outra frente.

O CI de914d707 encontrou uma falha real: Sigma recebia largura zero durante ocultação do painel. A regressão foi reproduzida nos dois aparelhos ocultando o canvas e disparando resize; a opção própria para contêiner transitório permite recuperar o desenho, cuja largura foi conferida após reaparecer. O limite do teste PGlite do endereço público passou a30 s, sem remover asserções: inicialização concorrente excedia5 s. Corrigido também o horário fixo06h20 na Central, pois há agendas distintas. Código final `b6a263f625a3cdc5335fe33c59cc07e9c65574e6`.

Validação:805 testes,8 API/PostgreSQL real,44 jornadas,4 exclusivas de demonstração ignoradas,4 travas de publicação; arquitetura499 módulos / 1690 dependências e licenças20 workspaces. CI40032161537, Qualidade40032161545 e Segurança40032161968 SUCCESS. Imagem final Cloud Build `b16eebbe-aeee-49b8-85e4-80a138e08d03` SUCCESS, smoke aprovado, SBOM guardado e zero vulnerabilidades HIGH/CRITICAL corrigíveis. Não houve migration nova nem DDL.

A revisão automática inicialmente bloqueou a criação da identidade gerenciada do Workflows. Rodrigo autorizou explicitamente sua criação e o papel padrão; foi criada `service-108835006988@gcp-sa-workflows.iam.gserviceaccount.com`, com `roles/workflows.serviceAgent`. A conta já existente da aplicação foi mantida, sem novos papéis. Workflows `guimaraes-mercado`, fonte versionada no repositório, agora revisão `000002-aa6`, LOG_NONE para não gravar payloads/cabeçalhos nas chamadas. Histórico de execução e métricas continuam disponíveis.

Ensaio real `0d90e769-2a4d-4c16-b379-5d7613e053ef` SUCCEEDED em 407,90 s:11 fontes concluídas, Caixa/OLX com falha identificada, zero envios, mudanças ou tarefas novas. Foram incorporadas111 referências externas: total 294. Ensaio na candidata00091; o backend é byte a byte igual ao da imagem final (última mudança só no texto da Central). Candidata final00092 conferida autenticada em 1440×900 e 390×844, incluindo controles individuais dos 22 agentes, confirmação de desabilitar e cancelamento sem salvar. Tela, grafo e Microsoft preservados; sem erros no console ou transbordamento da página.

Publicada revisão `guimaraes-teste-00092-sox`, 100%, digest `sha256:0926d1bd6e201386bc26dffa6d9a5ab37a64ff885037f10d770c38473c32fd86`, por revisão exata/etag, operação354b5aeb-ddbe-4a6d-bbed-b5dac0ba91f4. Backup final `1792793801841` SUCCESSFUL, após o ensaio (backup1792792996222 protege o estado anterior ao ensaio).16 tags preservadas, incluindo00085 e00076. Reversão imediata00088-jac. Configuração preservada, salvo `MERCADO_ETAPAS=workflows`; nenhum canal de aviso configurado ou ativado.

Scheduler `guimaraes-mercado` ENABLED às 06h40 em America/Cuiaba, alvo domínio principal. Disparo real pela agenda aceito em22:21:27Z, execução `b1b9776e-a392-43a3-b035-2496896705d0` na revisão000002-aa6 (concluída SUCCEEDED em 2026-10-23T22:28:04.089545814Z). As agendas anteriores não foram alteradas. O domínio principal respondeu saudável/persistente com 14 módulos e 24 ferramentas; a sessão privada principal expirou e foi solicitado login ao responsável para completar essa última conferência. Não declarar essa parte concluída sem evidência.

### Reversão operacional

Se houver falha desta entrega, pausar a agenda `guimaraes-mercado`, conferir origem atual e executar `scripts/promover-revisao-exata.mjs` da00092-sox para00088-jac com `--executar`. A ferramenta recusa mudança paralela por origem/etag e preserva tags. Conferir saúde persistente no link principal. Não reverter nem reescrever migrations; não houve alteração estrutural nesta entrega. A revisão00088 mantém o caminho anterior do radar 06h20.

PR31 continua para aprovação humana, sem merge pelo agente. Harvey permanece importação/triagem, e não prospecção autônoma completa. Marketplace/feeds dependem de acesso autorizado; não foi feita conexão fictícia nem contorno de acesso.

### Conferência principal encerrada — 23/10/2026, 20h13 Cuiabá

Rodrigo renovou o login. Domínio principal conferido autenticado em 1440×900 e 390×844: versão b6a263f6/00092-sox, mercado com 294 referências externas e 111 novas, Central com 22 coletores, grafo/comparativo regional com canvas móvel de 356px e saúde Microsoft confirmada às20:12:44. Sem erros no console, transbordamento ou ação comercial. Pendência visual encerrada; evidências qa-principal.json e capturas em specs/024-mercado-autonomo/evidencias-consolidacao. CI40033909122, Qualidade40033909278 e Segurança40033909836 aprovados no registro25fce52. Não houve novo deploy nem merge pelo agente nesta conferência.
