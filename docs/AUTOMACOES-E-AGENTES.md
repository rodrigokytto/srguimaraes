# Agentes e automações operacionais

A tela `/plataforma/automacoes` permite iniciar um plano, acompanhar etapas, consultar resultados/fontes, aprovar ações externas e pausar a fila. O módulo novo não substitui `/plataforma/agentes`, que continua com os seis agentes da imobiliária e suas regras de autonomia.

| Plano | O que executa | Autonomia |
|---|---|---|
| Analista da diretoria | Coleta indicadores agregados e solicita síntese ao modelo do grupo | Depende de modelo configurado; usa a moderação existente e não executa recomendações |
| Sentinela dos dados | Mede o grafo, projeta o acervo e mede novamente | Atualização interna idempotente; registra variações reais |
| Sentinela das integrações | Verifica IBGE/BCB e resume dependências | Consulta somente leitura, sem enviar dados de clientes |
| Auditor documental | Conta rascunhos/documentos e pendências de NFS-e | Somente leitura; não emite nem declara pagamentos |
| Coordenador da imobiliária | Mede, roda os seis agentes existentes, atualiza o grafo e confere | Rodada dos agentes exige aprovação, pois pode alterar anúncios conforme a configuração existente |

## Execução e histórico

Cada execução fixa a empresa, o responsável, a versão do plano e as permissões originais. Antes de cada etapa a conta e suas permissões são conferidas novamente, com domínio resolvido para a chave canônica da empresa. Usuário bloqueado não inicia uma etapa pendente. Só ferramentas registradas são executadas; não existe shell, download de código, URL arbitrária ou ferramenta fiscal de transmissão neste catálogo.

Checkpoints são gravados após cada etapa. Uma reserva expira após 60 segundos; cada ferramenta tem limite de resposta de 25 segundos. O token da reserva descarta conclusões antigas. Leitura e atualização interna idempotentes podem repetir com espera progressiva, até três tentativas. Efeito não idempotente sem confirmação de sucesso vira `incerta`; precisa ser conferido antes de qualquer nova execução. Isso não oferece garantia genérica de exactly-once para sistemas externos.

Pausar impede reservar próximas etapas. Uma etapa em andamento pode concluir; cancelar não desfaz alterações já feitas. Histórico e resultados mínimos permanecem na execução. Erros externos são substituídos por mensagem operacional, sem copiar detalhes privados para a fila.

## Ativação persistente e agendada

A imagem inclui `migrations/automacao`. O servidor aplica a migration se `GRUPO_REPOSITORIO=postgres` e DATABASE_URL estiver configurada pelo cofre. Sem banco, a interface sinaliza modo temporário e a fila não sobrevive a reinícios; requisições em instâncias diferentes também não compartilham memória.

A entrada `/agentes/rodar` conserva a proteção `AGENDADOR_TOKEN` e o comportamento original da imobiliária. Os novos planos agendados exigem também `AUTOMACAO_AGENDADA=1` e Postgres. São criados com uma chave por empresa/plano/hora e processados com limite de cinco etapas e janela de 30 segundos por rodada (a última etapa pode concluir depois da janela). O agendador recebe apenas ferramentas internas/leitura. O coordenador que pode alterar anúncios não é iniciado automaticamente por essa inclusão.

A execução manual pela interface processa até seis etapas por rodada. Fechar a aba pode interromper as próximas chamadas; o checkpoint permite continuar com Processar fila ou pelo agendador. Não há temporizador em segundo plano que dependa de uma instância Cloud Run permanentemente acordada.

## Próximas capacidades com dependências reais

- Modelos LLM e memória do módulo IA: preservados; precisam de configuração, avaliação e preços para medir custo real.
- WhatsApp oficial: aplicação Meta, webhook e credenciais; nenhum envio simulado é contado como entregue.
- Óticas/construtora: conectar sistemas e definir ferramentas específicas quando as fontes forem fornecidas.
- Fiscal: provedor/certificado existentes serão configurados depois, conforme pedido do usuário.
- Processos longos, cron frequente, retenção de histórico e alta escala: avaliar Temporal ou uma fila dedicada com dados de carga. O catálogo atual consulta os registros por empresa e ainda não é uma fila de alta escala.

## Desenvolvimento em paralelo e Git

Nesta etapa os agentes antigos e o módulo de IA foram preservados. Integrações ocorrem em apps/api/src/automacao.ts, catálogo, permissões, migrations, rota de interface e módulo novo. Conciliação de alterações usa hashes de arquivo antes de sincronizar com o checkout compartilhado. A branch/PR deve ser revisada pelo responsável; o agente não faz merge.

## Consolidação de IA e PRs

A branch incorpora main 0808cad (fundação de IA auto-hospedada e moderação do Claude, PR #3 já integrado) e o commit 025e2a5 do PR #2 (Docker Node 26), preservando seus históricos. O analista usa a rota copiloto existente, com no máximo uma chamada ao modelo por execução e sem repetição automática se não houver confirmação. O prompt contém somente contagens, estados e pendências previamente agregados, não nomes de pessoas/pagadores. O modelo não recebe ferramentas de execução neste plano. A existência de um provedor configurado não comprova disponibilidade, qualidade ou homologação de suas respostas.
