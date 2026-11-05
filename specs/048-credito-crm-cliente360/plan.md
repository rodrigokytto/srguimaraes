# Plano

Registros do portal guardam marcador de entrega na mesma transação do dossiê. Reconciliação lê a última versão, valida cliente ativo vinculado e usa serviços públicos dos módulos. Destinos idempotentes permitem repetir falha parcial. Marcador só avança após ambos concluírem; não faz chamada externa dentro da transação. Reconciliação ocorre após mutações e no botão de sincronização; não há novo agendamento nesta entrega.

CRM mantém projeção operacional separada das oportunidades. Consulta exige crm.ler, empresa autorizada e identidade vigente; aliases de unificação são resolvidos pelo serviço público de Pessoas. Cliente 360 guarda atendimento com referência opaca. Scores ignoram canal mesa_credito. Nenhuma migration ou dependência nova.

Bases futuras precisam de inventário, finalidade, base de tratamento, licença/termos, minimização, retenção e revisão antes de coleta. Disponibilidade pública não autoriza enriquecimento irrestrito nem concessão de crédito.


## Continuidade implementada em 05/11
Reutilizar o serviço Cliente360 para criar vínculo explícito em sua transação serializada, sem nova tabela. O registro mantém a pessoa canônica, julgamento e evento de atendimento; não herda contatos ou consentimentos. ConfigNegocios fornece callback entre módulos e valida as empresas disponíveis ao usuário. Rotas de ficha exigem leitura, gravação e acesso completo para inclusão; a interface consulta áreas autorizadas, navega à ficha existente e mantém histórico/anexos. Consolidar apresentação com PR125 sem modificar a origem persistida. Validar testes de serviço/rota, persistência SQL, navegador desktop/celular e PostgreSQL real antes de encaminhar ao publicador.
