# Evolução integrada da operação imobiliária
Criada em 31/10/2026. Pedido: implementar o plano de 24 melhorias, validar e publicar em produção, preservando consolidação e entregas posteriores.
## Cenários
### US1 Confiança nos dados P1
Gestor consulta busca, ficha, comparáveis e mapa com a mesma definição. Eventos distintos não são agrupados; reenvio não duplica. Município e idade delimitam preços. Critério: dois eventos iguais com IDs distintos contam dois; reenvio conta um; outra cidade não entra em comparáveis.
### US2 Inteligência e origem P1
Corretor filtra tipos/período/faixa e visualiza contratos próprios confirmados por região/tipo. A origem de campanha persiste durante a navegação com controle explícito. Critério: nenhum nome de comprador ou valor sem permissão; desconhecido não vira zero.
### US3 Operação completa P1
Lead, responsável, próxima ação, seleção, visita, proposta e contrato têm estados distintos; qualidade e sincronização têm fila e histórico. Reaproveitar APIs existentes e validar com dados sintéticos.
### US4 Campo e integração P2
Corretor captura documentos e mídia com revisão de extração, recuperação e conflitos; fontes e financeiro só ficam ativos com acesso/configuração válida. Critério: ensaios negativos de permissão, idempotência e falha sem perda. Aparelhos físicos e credenciais empresariais são dependências explícitas, não presumidas concluídas.
### US5 Construtora e carteira P2
Disponibilidade, reserva, proposta, contrato, cobrança e pós-venda preservam vínculos e auditoria. Nenhuma reserva sem estado explícito pode aparentar venda confirmada.
## Requisitos
R1 mapear os 24 itens EV01–24 do relatório e registrar implementado/validado/dependente/pendente com evidências reais.
R2 nenhuma mudança pode remover menu/PWA/Estúdio/Cliente360/contratos da consolidação.
R3 isolamento por tenant/empresa e autorização de cada serviço; dados privados não entram no mapa público.
R4 testar antes dos novos comportamentos; verificar tipos, testes, arquitetura, licenças, CI, imagem e candidata antes de promover por revisão exata.
R5 manter banco histórico/migrations; somente ensaios sintéticos locais podem criar dados fictícios; produção usa leitura e contagens agregadas.
R6 estado de integrações distingue configuração/último sucesso/idade/falha; não habilitar sem credenciais ou contratos necessários.
R7 geolocalização individual, rastreadores, contatos externos e serviços pagos não são habilitados implicitamente.
R8 publicação autorizada com backup e reversão; coordenar único publicador.
## Sucesso
Mesmos filtros e dados produzem mesmo resultado, eventos idempotentes, ranking confirmado com controle de acesso, jornada sintética completa e nenhuma regressão das suítes pertinentes. Produção validada no domínio principal e evidências preservadas. Nada dependente de aparelho/acesso externo é marcado concluído por simulação.
## Premissas
Recursos existentes contam como reaproveitados apenas com contrato/teste; validação física depende de dispositivo. Expansão regional depende de fontes adequadas, sem inferir demanda municipal ou renda de moradores.
