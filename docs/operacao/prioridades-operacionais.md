# Prioridades operacionais: fontes, negócios e fiscal

## Mercado do dia

A seção **Saúde das fontes** consulta apenas catálogo, estado habilitado, última tentativa e último sucesso por fonte. Não carrega anúncios nem inicia coleta. Expanda **Ver fontes e próximos passos** para conferir data, volume aceito, motivo da falha e acesso às configurações.

Falha recente permanece visível mesmo quando há sucesso anterior. Sucesso com mais de 36 horas é apresentado como coleta desatualizada. Execução aberta há mais de cinco minutos pede conferência. Importações manuais e captura assistida são identificadas como registros de importação, sem promessa de coleta diária. Seus dados mantêm os critérios de validade já aplicados pelo radar. O diagnóstico não comprova cobertura completa nem agenda externa ativa.

## Central de negócios

A seção **Próximas ações comerciais** mostra até dez oportunidades, mantendo a contagem total. A ordem começa por fonte/evidência a revisar, proposta ou prazo vencido, vencimento no dia, ausência de responsável e demais ações comerciais. Contratos confirmados pedem acompanhamento de recebimentos e custos; seu prazo comercial não é tratado como vencimento de cobrança. Recebidas, perdidas e melhorias concluídas não entram nessa fila.

**Trabalhar esta oportunidade** abre o registro e limpa filtros que poderiam escondê-lo. A lista não altera responsáveis, etapas, valores ou contratos. Os critérios continuam sendo aplicados pelo servidor. Datas comerciais usam America/Cuiaba; preços de imóveis, VGV e investimentos públicos não definem prioridade nem receita.

## NFS-e e recibos

A seção **Conferência fiscal e de entregas** reúne armazenamento, consulta cadastral, perfil do emitente e remetente de e-mail. Mostra requisitos de NFS-e fornecidos pelo servidor e permite abrir as abas de notas e entregas. Configuração técnica não comprova homologação municipal.

O painel separa entregas pendentes, entregas com falha/resultado incerto, aceite pelo servidor e entrega confirmada pelo provedor. Aceite não comprova recebimento ou leitura pelo cliente. Notas rejeitadas, em processamento ou com resultado incerto exigem conferência antes de nova tentativa. Abrir a tela não dispara envio, processamento ou emissão. Quando uma rodada produz documentos e também encontra vínculos pendentes, a tela atualiza os documentos criados e apresenta o resultado como concluído com pendências. Falha de comunicação continua sendo apresentada como erro.

## Integração e limites

Endpoint novo `integracoes.mercado.saude`, protegido por `integracoes.ler`, resolve empresa no servidor e lê somente registros do tenant e empresa autorizados. Retorna evidências reduzidas, sem anúncios, autor de importação ou contatos. Negócios e fiscal reutilizam respostas autorizadas existentes. Não há nova migration, dependência, serviço pago, canal ou agendamento.

Credenciais de remetente, acesso autorizado à OLX e homologação fiscal continuam dependendo dos respectivos responsáveis e provedores. Esses painéis tornam as pendências visíveis; não simulam habilitação ou envio.
