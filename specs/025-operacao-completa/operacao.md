# Uso e dependências da operação

## Caminho comercial

1. Um pedido identificado no site gera pessoa e oportunidade. CRM e Cliente 360 preservam os IDs de origem.
2. Em Portal e financeiro → Fechamentos, selecione o pedido e confira a pessoa e o histórico no Cliente 360.
3. Se necessário, gere um acesso vinculado à pessoa da oportunidade; entregue o código em canal privado.
4. Publique o contrato na aba Contratos para o cliente correto. Registre a conferência administrativa com data e evidência.
5. Vincule a oportunidade ao contrato. A API recusa outra pessoa, empresa ou tenant.
6. Classifique cada cobrança: comissão, taxa da empresa ou valor de terceiros. A classificação não emite boleto.
7. Após a conciliação, consulte o fechamento. Só comissão/taxa recebida entra na receita líquida; estornos diminuem o valor.

O vínculo não comprova assinatura eletrônica, não muda o negócio para ganho e não concede crédito.
Clientes antigos sem pessoa canônica precisam de revisão da operação antes de vincular.

## Recuperação e fontes

A rotina de mercado permanece às 06h40 America/Cuiaba. Falhas de Caixa e OLX não são contornadas.
Amostras insuficientes ou com áreas incompatíveis não geram faixa de preço. Índices históricos sem base de área
não sustentam tendências novas. A ausência da estimativa indica necessidade de dados melhores.

A recuperação de pedidos usa fluxo separado a cada dez minutos, depois de homologado. Respostas contêm só
contagens. O destino é fixo, o token permanece no Secret Manager e os logs de chamadas ficam desligados.
Ela não chama um canal de envio nem altera preços, contratos ou pagamentos. Outros eventos ficam fora desse agendamento.
Falhas são registradas no estado da execução do Workflows, sem configurar envio de alertas a pessoas.

## Ativações que dependem do titular

- Ótica: informar loja, estoque, equipe e regras reais nas telas existentes. Não há carga fictícia de produção.
- Portal: cadastrar clientes, contratos e cobranças reais; convites não são enviados automaticamente.
- Asaas e Mercado Pago: cadastrar conta/credencial no cofre e homologar cobrança, consulta, conciliação e estorno.
- Celcoin/FitBank: APIs públicas documentam integração, mas não substituem contratação, produtos habilitados e homologação.
- WhatsApp: conta Meta, número e templates homologados; consentimentos e limites do grupo continuam obrigatórios.
- Assinatura eletrônica: confirmação administrativa não substitui assinatura verificável do provedor contratado.

## Limites técnicos preservados

Outbox geral conserva envelopes pessoais e ainda requer política completa de retenção/expurgo e backups.
O replay garante recuperação com efeitos idempotentes nos consumidores auditados; não é garantia global de exactly-once.
Submissões HTTP repetidas do cliente ainda exigem uma chave própria para evitar criar pedidos distintos.
Não foi realizado backfill automático de pessoas ou eventos antigos.
