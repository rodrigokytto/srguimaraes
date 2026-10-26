# Pesquisa complementar — entrega e recuperação de documentos fiscais

Consulta em 26/10/2026, com leitura de repositórios públicos, manifests e documentação oficial. Objetivo: melhorar a automação já integrada, preservando cadastros, documentos e isolamento por empresa.

| Projeto público | Evidência e utilidade | Decisão nesta revisão |
| --- | --- | --- |
| [resend/resend-node](https://github.com/resend/resend-node) | SDK oficial; manifest 6.34.1, licença MIT; envio com chave idempotente e verificação de webhook | Avaliado, mas **não incluído**: dependências transitivas postal-mime 2.7.6 (MIT-0) e fast-sha256 1.3.0 (Unlicense) falharam na lista de licenças existente. Integração própria pela API HTTP oficial, sem novo pacote. |
| [standard-webhooks/standard-webhooks](https://github.com/standard-webhooks/standard-webhooks) | Especificação de assinatura; pacote JS standardwebhooks 1.1.1 declara MIT, mas depende de fast-sha256 | Referência de protocolo. Implementação com `node:crypto`, sem copiar a biblioteca: HMAC-SHA256, corpo original, identificador, timestamp de até 5 minutos, comparação em tempo constante e deduplicação persistente. |
| [resend/resend-webhooks-ingester](https://github.com/resend/resend-webhooks-ingester) | Referência para recebimento e armazenamento de eventos | Referência arquitetural; não importar uma aplicação Next separada para o backend Fastify existente. |
| [useinvio/nfse-sdk](https://github.com/useinvio/nfse-sdk) | SDK TypeScript de NFS-e Nacional; manifest consultado 3.0.0, licença MIT | Candidato para uma etapa própria de homologação. Não instalado nem anunciado como emissor disponível. Exige mapeamento fiscal, certificado e validação do emitente antes de substituir ou ampliar o adaptador atual. |
| [nodemailer/smtp-server](https://github.com/nodemailer/smtp-server) | Servidor SMTP para cenários de integração; MIT | Candidato para testes futuros de SMTP; não necessário para o envio HTTP desta revisão. |

## O que foi construído

- Resend opcional, selecionado explicitamente no servidor; SMTP existente permanece disponível.
- Mesmo conteúdo, destinatário, anexos e chave de envio nas repetições. Limite de 5 tentativas e janela de 23 horas, com margem sobre as [24 horas documentadas pelo provedor](https://resend.com/docs/dashboard/emails/idempotency-keys). Mudança de conta/remetente bloqueia a repetição.
- Endpoint de notificações assinadas com tenant e empresa determinados no servidor; JSON não controla o escopo. Corpo bruto não é armazenado. [Verificação documentada pela Resend](https://resend.com/docs/webhooks/verify-webhooks-requests) e [especificação Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md).
- Eventos persistentes deduplicados; evento antecipado aguarda o identificador retornado no envio e é conciliado na rodada. Eventos antigos não regridem o estado, e notificações de aceite/atraso não apagam um resultado final.
- Situações entregue, devolvido, reclamado e atrasado; filtros e contagens na interface. Nenhum rastreamento de abertura/clique.
- Nenhuma dependência nova permaneceu e a lista de licenças aceitas não foi ampliada. Nenhum serviço foi contratado ou ativado em produção.

Contrato de envio: [API oficial de envio](https://resend.com/docs/api-reference/emails/send-email). Anexos seguem em memória com conteúdo base64. O endereço da API é fixo e redirecionamentos são recusados.

## Limites

“Entregue” significa confirmação pelo servidor do destinatário, sem comprovar leitura. SMTP continua exibindo apenas aceite, pois resultado incerto não pode ser repetido automaticamente com segurança. Habilitar a integração requer domínio/remetente verificado, credencial e segredo do webhook no servidor, seguidos de teste controlado. NFS-e continua no adaptador existente; o candidato nacional não foi homologado nesta revisão.
