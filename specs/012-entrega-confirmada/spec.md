# Confirmação e recuperação de e-mail fiscal

Ampliar a caixa de saída existente pela API oficial Resend e protocolo Standard Webhooks, usando HTTP e criptografia nativos do Node. O SDK foi avaliado e removido porque suas dependências transitivas não passam na lista de licenças do projeto. SMTP permanece disponível e não ganha repetição automática de envio incerto.

Critérios: provedor opcional, sem ativação de conta ou envio real; payload e destino preservados; chave idempotente estável; novas tentativas somente dentro de 23 horas (margem sobre a retenção documentada de 24 h); mudança de credencial/remetente impede repetição silenciosa; notificações assinadas verificadas sobre os bytes originais, sem tenant no corpo controlando o destino; eventos deduplicados, mínimos e recuperáveis quando chegam antes da resposta de envio; estados entregue/devolvido/reclamado/atrasado sem rastrear abertura ou clique; registro persistente e filtros na tela; testes de transporte, assinatura, ordenação, isolamento e HTTP.

Fora do escopo: contratação, alteração de credenciais reais, publicação, NF-e/NFC-e e emissão nacional com certificado não homologado. O registro mínimo de eventos é persistente; a tela apresenta a última confirmação e filtros de situação.
