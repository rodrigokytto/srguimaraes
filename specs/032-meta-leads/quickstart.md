# Operação e homologação

## Estado desta entrega
Conector de formulários implementado e testado localmente; nenhuma conta Meta conectada. Mensagens, comentários, insights e publicação de conteúdo não são habilitados por esse conector. A entrada de um formulário vindo de anúncio no Instagram utiliza o recurso Lead Ads associado à página, com origem preservada quando informada pelo provedor.

## Pré-requisitos externos
1. Entrar no portal oficial com a conta que administra os ativos. Confirmar perfis, páginas, formulários e empresa destinatária; não presumir que todos pertencem à imobiliária.
2. Criar/configurar aplicativo e caso de uso compatível. Confirmar na documentação e no painel atuais as permissões de leitura e de assinatura de webhook. Análise do App e verificação do negócio podem ser exigidas conforme o acesso; não declarar aprovação sem evidência.
3. Definir política de privacidade e instrução de exclusão reais. Não usar política de exemplo para publicar aplicativo.
4. Mapear no formulário uma pergunta explícita de aceite de atendimento. O checkbox padrão da plataforma não é interpretado automaticamente; configurar campo e valor exatamente como retornados. Marketing e compartilhamento permanecem sem consentimento neste fluxo.
5. Guardar segredos em cofre e injetar referências na revisão candidata, sem mostrar valores. Não usar token em URL de navegador ou arquivo de configuração.

## Configuração do operador
- `META_LEADS_APP_SECRET`: segredo do aplicativo por cofre.
- `META_LEADS_VERIFY_TOKEN`: segredo de handshake por cofre.
- `META_LEADS_GRAPH_VERSAO`: versão da Graph API conferida para o aplicativo; não adivinhar a mais recente.
- `META_LEADS_WORKER_TOKEN`: segredo próprio do processador agendado, distinto do token de página.
- `META_LEADS_ROTAS_JSON`: lista de até 50 roteamentos com tenantId, empresaId, empresaNome, negocio, paginaId, formularioId, ativo, tokenRef, campoConsentimento, valorConsentimento, politicaUrl e politicaVersao. Não contém token. `tokenRef` aponta para variável `META_…` injetada do cofre, uma credencial por conexão autorizada.

Tenant/empresa são UUIDs reais da instalação; página e formulário são IDs confirmados na Meta. O mesmo par página/formulário não pode apontar para duas empresas. Não habilitar o roteamento antes de confirmar propriedade, acesso e política aplicável. Os módulos integrações, pessoas e CRM precisam estar habilitados.

## Rotas
- `GET /integracoes/meta/webhook`: handshake com hub.mode, hub.verify_token e hub.challenge; logs silenciosos.
- `POST /integracoes/meta/webhook`: assinatura SHA-256 nos bytes originais, limite de 256 KB; confirma somente após persistir metadados. Recusa de assinatura 403, formato 400 e falha de persistência 503, permitindo retentativa do provedor.
- `GET /painel/meta/leads/empresas`: estado por tenant da sessão, somente administração.
- `GET /painel/meta/leads/estado?empresaId=…`: estado da empresa, sem credenciais.
- `POST /painel/meta/leads/controle`: empresaId, habilitado, versao e confirmado=true; pausa/retomada com auditoria e versão concorrente.
- `POST /painel/meta/leads/processar`: empresaId; até cinco entradas elegíveis por chamada, com sessão administrativa.
- `POST /interno/meta/leads/processar`: processador do agendador com Bearer próprio; nunca expor segredo no comando, URL ou corpo de PR.

O webhook enfileira; o agendador processa. Preparar uma chamada protegida periódica após a habilitação, com orçamento e duração compatíveis com o volume. Nenhum agendamento GCP é criado por esta alteração. A Central distingue credencial de worker preparada de agendamento realmente verificado.

## Dados e estados
A caixa de entrada guarda IDs externos, estado, tentativas e datas; não guarda contato bruto, receita ou respostas livres. Somente full_name, email, phone_number e a resposta de aceite mapeada são interpretados, em memória. Contato autorizado segue para Pessoas e o evento de CRM contém IDs, negócio e origem, sem dados pessoais. Evidência de política/formulário fica no schema de integrações, isolada por empresa.

Estados: pendente, processando, entregue, sem_consentimento e falha. Lease de um minuto impede execução concorrente normal; chave determinística e idempotência de Pessoas/CRM toleram repetição após falha. Até cinco tentativas automáticas; falhas comuns aguardam dez minutos e 429 respeita Retry-After, com uma hora conservadora se o provedor não informar prazo válido. Tentativas esgotadas exigem intervenção operacional; não reutilizar outra credencial para contornar recusa.

A pausa bloqueia novas entradas e novas aquisições de trabalho; não cancela uma execução já iniciada. Se o provedor reenviar um lead após retomada, a chave impede duplicidade. A reativação não altera a permissão da Meta.

## Validação real antes de produção
1. Receber handshake e webhook de teste oficial do formulário autorizado.
2. Consultar o lead com a credencial da página e confirmar os campos e o formato da resposta; ajustar contrato com testes se necessário.
3. Conferir um lead fictício autorizado da ótica no funil da ótica; repetir evento e confirmar uma oportunidade.
4. Confirmar que página/formulário não mapeado não é coletado e que outra empresa não lê o registro.
5. Testar ausência de aceite, revogação, pausa/retomada e 429; não enviar mensagens durante a homologação.
6. Conferir worker e próxima execução no agendador. A frequência de processamento é diferente da recepção de webhook.
7. Cumprir o roteiro de backup/candidata sem tráfego/QA computador e celular/promoção por etag. Consolidar a fonte mais recente de produção antes do build. Não editar migrations aplicadas; não mesclar o próprio PR.

## Viral-gram
Repositório indicado pelo responsável: `rrodrigogon-byte/viral-gram`, branch `genspark_ai_developer`, commit analisado `36e31bcac02aee46f7779999720b24dfaa69a9e6`. Não é o projeto Laravel homônimo encontrado na busca inicial.

| Recurso inspecionado | Aproveitamento | Adaptação necessária |
|---|---|---|
| Agentes de conteúdo e calendário | Estratégia editorial e rascunhos por negócio | IA do Cérebro/GCP, ferramentas autorizadas, revisão humana |
| Cliente de publicação Instagram | Referência de sequência container/publicação | Autorização e versão atuais, token no servidor, erros/limites, idempotência e confirmação de publicação |
| Autenticação social | Referência de funcionalidades desejadas | Fluxos atuais, state vinculado à sessão, cofre e escopos mínimos; não retornar token ao navegador |
| Armazenamento de conteúdo | Contrato conceitual de rascunho/agendamento | PostgreSQL com RLS e auditoria; não usar JSON local como produção |
| Score viral/engajamento previsto | Estimativa editorial | Não mostrar como alcance, venda ou lead observado |

Não foram executados serviços nem copiados arquivos desse repositório. Não foram ativados modelos pagos externos, publicação automática ou coleta de seguidores. A ponte de rascunhos/editorial ainda precisa ser implementada; este PR entrega a entrada de formulários e o CRM, não essa ponte.
