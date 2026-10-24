# Coleta e agentes autônomos

## Controle único

Todos os coletores pertencem à Central de Integrações. Um cartão por fonte/escopo mostra finalidade, campos, direitos, cadência real de publicação, próxima execução, última coleta/publicação, cobertura, volume e custo. Estados operacionais: desligado, aguardando validação, habilitado, executando, pausado por falha ou acesso. Estados de pesquisa no catálogo são distintos de integração implementada.

Habilitação exige confirmação do escopo, fontes, frequência e uso de dados. Alterações de escopo invalidam a confirmação anterior. Desabilitação bloqueia despacho e a próxima página de execução ativa. Reexecução manual respeita os mesmos limites e autorização. Não criar automação duplicada do coletor regional existente.

## Rotina

Planejamento diário no fuso `America/Cuiaba`, integrado ao executor existente após conferir a janela do radar. A frequência de busca segue publicação: notícia e diário podem ser diários; MCMV trimestral não vira dado novo diariamente; índices seguem seu calendário. Planejamento diário pode decidir não buscar uma fonte sem mudança.

Lease por fonte/escopo evita concorrência; chave idempotente e cursor persistente permitem retomada. Usar ETag/Last-Modified quando suportados, hash de conteúdo e sobreposição temporal para retificações. Limites iniciais de requisições, bytes, páginas e custo devem ser medidos na F0 e definidos por fonte antes da ativação; ausência de orçamento bloqueia a fonte. Recuo limitado em 429/5xx, respeitando Retry-After. 401/403, robots proibitivo e schema incompatível pausam para revisão; nunca trocar identidade/proxy para contornar.

## Agentes e ferramentas

| Agente | Trabalho automático permitido | Saída e limite |
|---|---|---|
| Vigia de fontes | Detectar mudanças nas fontes aprovadas | Lote/cursor e estado; sem descoberta ilimitada de domínios |
| Leitor de licenças | Extrair atos, datas e abrangência | Afirmação citada; ambiguidade vai para revisão |
| Conciliador | Propor vínculos entre anúncio, fase e licença | Candidato de união; não funde incertezas automaticamente |
| Analista de oferta | Recalcular oferta e histórico por grupo | Métricas versionadas; não inventa unidades desconhecidas |
| Analista de custos | Comparar orçamento/real/referências autorizadas | Desvio explicado; sem modificar orçamento |
| Observador territorial | Cruzar bairro, infraestrutura e oferta | Sinais observados, sem promessa de valorização |
| Planejador de produto | Executar cenários determinísticos | Hipóteses e sensibilidade; sem decidir investimento |
| Relator da direção | Resumir mudanças e evidências autorizadas | Boletim interno na plataforma; sem WhatsApp/e-mail |

Documentos são dados não confiáveis: ignorar instruções embutidas, ferramentas limitadas, saída estruturada validada e sem segredos no contexto. Orçamento por empresa usa o Cérebro já existente; exceder cota adia tarefas e não muda para modelo/serviço pago automaticamente.

## Observabilidade e manutenção

Medir execuções, idade desde publicação/coleta, aceitos/rejeitados, duplicatas, conflitos, filas de revisão, bytes, tokens/custo e cobertura por fonte/cidade/ano. Logs sem documento integral, PII ou credenciais. Sinalizar atraso segundo SLA específico da fonte, não um limite uniforme de 24h. Alertas ficam internos; notificações externas exigem autorização separada.

Retenção é definida por classe de fonte antes da ativação: metadados/hashes, trechos mínimos permitidos, anexos somente quando licença permitir; manter política de correção/remoção e expiração de corpus/cache. Execuções devem permitir replay autorizado e auditoria de quem habilitou, alterou ou revisou.
