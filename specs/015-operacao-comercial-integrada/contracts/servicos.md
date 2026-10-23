# Serviços internos
- `pessoas.identidade`: resolver tenant/pessoa → canônica + aliases; decisões atuais por pessoa, sem contato/documento.
- `core.consentimentos.possuiBase(tenant, pessoa, finalidade, empresa?)`: decisão única que agrega fontes por serviços.
- `crm.contatos`: consultar; reservar com pessoa/empresa/chave/canal; confirmar; cancelar quando comprovadamente não enviado. Resultados incluem permitido, motivo e estado.
- `pessoas.pedido.identificado`: consumidor CRM cria oportunidade/funil de entrada idempotente; não é oferta cruzada.
- `canais.contatos`: histórico mínimo de envios ativos anteriores para reconciliação do limite global, sem conteúdo/telefone.

APIs de reserva manual exigem `crm.contato.gravar`; consultas `crm.ler`; ingestão via eventos internos somente.
