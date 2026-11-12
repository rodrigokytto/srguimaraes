# Operação de Meta e WhatsApp no Casa Nova

## WhatsApp Cloud API

1. No portfólio empresarial da Meta, confira o aplicativo, a conta WhatsApp Business (WABA), o número e o vínculo do usuário de sistema com esses ativos. Gere a credencial com as permissões exigidas pela operação: `whatsapp_business_messaging` para mensagens e `whatsapp_business_management` para administração da conta e modelos, quando aplicável.
2. No Secret Manager, configure `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` e o token de acesso por referência do canal. Vincule as versões dos segredos à revisão do Cloud Run. No Atendimento, associe a empresa, o Phone Number ID e a referência do token. O teste no painel consulta o número pela Graph API. Ele não grava o token nem verifica entrega.
3. Em WhatsApp → Configuração do aplicativo Meta, configure `https://<domínio-oficial>/canais/whatsapp/webhook` e o mesmo token de verificação. Inscreva o aplicativo na WABA e no campo `messages`. O GET deve devolver o desafio como texto. O POST deve rejeitar uma assinatura ausente ou inválida e aceitar eventos com HMAC dos bytes originais.
4. No WhatsApp Manager, submeta os modelos com a categoria e idioma adequados. Depois da aprovação, registre os modelos no canal correspondente. Revise os registros criados pela ação antiga de homologação local e confronte cada um com a situação real no WhatsApp Manager antes de usá-lo. Use texto livre dentro da janela de atendimento e modelo aprovado quando exigido. A existência de um lead não autoriza automaticamente o envio.
5. Em um número de homologação, envie uma mensagem de entrada e confirme empresa, contato e atendimento. Responda pela plataforma e confira o ID retornado pela Meta e os estados enviado, entregue e lido quando disponibilizados. Repita o evento de entrada e confira que o mesmo ID não duplica a conversa. Teste mensagem fora da janela, modelo aprovado e descadastro. Concilie respostas de envio inconclusivas antes de reenviar.

## Leads de anúncios do Facebook e Instagram

1. Confirme o aplicativo, o acesso à Página, o formulário de cadastro, a permissão `leads_retrieval` e os acessos aos leads para a credencial usada pelo Casa Nova. Confira os requisitos de revisão e do modo do aplicativo no painel da Meta.
2. Configure `META_LEADS_ROTAS_JSON` com o vínculo entre Página, formulário, tenant e empresa. Cada rota tem referência do token, campo e valor de consentimento e versão/URL da política. Configure também `META_LEADS_APP_SECRET`, `META_LEADS_VERIFY_TOKEN` e `META_LEADS_GRAPH_VERSAO`. Mantenha tokens e App Secret no Secret Manager.
3. Inscreva a Página no campo `leadgen` e use `https://<domínio-oficial>/integracoes/meta/webhook`. O processamento pode ser iniciado pelo painel. Para o agendador, configure `META_LEADS_WORKER_TOKEN` e o POST autenticado em `/interno/meta/leads/processar`.
4. Crie um lead de teste no formulário vinculado, processe a fila e confirme a entrada no CRM da empresa correta. Repita o evento e confirme a deduplicação. Envie um teste sem consentimento e confira que não é entregue ao CRM. Acompanhe pendentes, falhas e entregues pelo painel.

## Evidências de produção

Registre o commit, digest e revisão do Cloud Run, as duas verificações de callback, a empresa de homologação, o identificador de cada evento de teste e o resultado da fila. Use identificadores técnicos e omita tokens, telefones e conteúdo de clientes das evidências. Promova a revisão homologada por nome. Se for necessário retornar, restaure a distribuição de tráfego anterior por revisão e confira novamente os callbacks.
