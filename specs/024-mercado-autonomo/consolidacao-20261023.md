# Consolidação mercado e Microsoft — 23/10/2026

A candidata00087-mig contém o código Microsoft mas não o merge completo af6be360 do PR24: omite o manifesto, NOTICE/SBOM e evidências finais no repositório. Consolidação por merge preserva ambos os pais e só exige resolver o documento de coordenação por união. O runtime Microsoft não mudou; não se afirma perda de funcionalidade na candidata anterior.

Validação local da união: 803 testes Node, tipos, arquitetura (499 módulos/1690 dependências), licenças dos20workspaces, knip; oito testes API/Postgres real e44jornadas de produção (quatro exclusivas de demonstração ignoradas). As quatro regressões do roteiro falham na versão antiga e passam com a correção: imagem sem main completa recusada; backup falho impede promoção; backup bem-sucedido é exigido; publicar não chama ativação de canais automaticamente. Comandos e saídas em evidencias-consolidacao/.

Nenhum deploy, backup ou alteração de tráfego executado pelo Codex nesta rodada. GCP consultado: build04392d3f-836e-40c0-af41-d5b0691f9d57 SUCCESS, candidata00087-mig Ready0%, produção00085-gux100%. Não promover a imagem anterior; o novo roteiro vincula a ancestralidade à imagem candidata, não ao HEAD da pasta, e exige nova imagem do commit consolidado. Manter15tags anteriores mais a tagmercado, banco casanova-pg e worker privado. Reversão da próxima entrega:00085-gux; referência histórica00076-mil permanece disponível.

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

O Scheduler casanova-mercado das06:40 ainda não existe. Ativos somente casanova-leiloes às06:20 e casanova-agentes a cada hora; UI corrigida para não afirmar ativação/horário sem comprovação. Rótulo183 passou a “Referências externas”, pois exclui nosso acervo. Também corrigida a regra que contava amostras espaçadas como sete dias seguidos: dois testes reproduzem a falha antes e passam após reiniciar a sequência quando falta um dia. Não muda preços nem aprova tarefas.

As correções alteram agora dois componentes e a regra de contagem; a declaração anterior de runtime idêntico descreve a etapa anterior. Nova validação:805testes Node, oito API/Postgres real e44jornadas aprovadas, quatro exclusivas de demonstração ignoradas. Prévia corrigida conferida em computador/celular com dados fictícios somente locais, memória e canais vazios. A candidata remota não foi atualizada; precisa ser reconstruída e reconferida antes da publicação. QA, capturas e hashes em evidencias-consolidacao/qa-autenticada.json e capturas.json.
