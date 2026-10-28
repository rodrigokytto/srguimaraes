# Crédito, CRM e fontes de cadastro

## Operação

Criar ou atualizar um dossiê tenta atualizar o histórico 360 e o contexto do CRM. O cliente do portal precisa estar ativo e vinculado a uma pessoa cadastrada na mesma empresa. A fila informa quantos processos aguardam vínculo ou reprocessamento. Use **Sincronizar** para recuperar falhas e conciliar dossiês antigos. Sem agenda nova: não há promessa de recuperação periódica autônoma nesta versão.

No perfil do Cliente 360, **Consultar andamento no CRM** consulta o contexto autorizado da empresa. A linha do tempo mostra a evolução. Nenhum desses destinos recebe anexos, renda, dívida, CPF, parecer, taxa, valor solicitado ou decisão da instituição. A oportunidade e a próxima ação manual do corretor permanecem preservadas. Para documentação ou decisão, abrir a mesa com a permissão específica.

Estados da mesa se tornam documentação, revisão, acompanhamento ou encerrado. Acompanhamento é apenas etapa interna. Não prova envio bancário nem concessão. Repetir uma entrega não duplica o evento; versões antigas não substituem a projeção mais recente. Após união de pessoas, consulta considera aliases. Pessoa anonimizada não pode receber novo andamento nem ser consultada por essa integração.

## Registro obrigatório para avaliar uma fonte nova

Antes da importação, registrar: URL e mantenedor; natureza PF/PJ/agregada; finalidade concreta de atendimento; fundamento de tratamento e evidência; licença e termos; campos necessários e proibidos; abrangência territorial; data da consulta e referência; periodicidade e limites; qualidade/verificação; retenção e exclusão; responsável e decisão de revisão.

Prioridade: dados fornecidos pelo próprio cliente, cadastro empresarial oficial estritamente necessário e indicadores agregados de território/mercado. Não importar listas de CPF, telefone, endereço residencial ou dados sensíveis para maximizar cadastros. Não incluir dados de saúde no CRM, grafo ou IA. Dados públicos não dispensam finalidade e necessidade. Consentimento para atendimento não equivale a oferta cruzada nem consulta bancária.

Uma fonte aprovada ainda exige conector, campos permitidos, teste de qualidade e escopo de coleta. O formulário acima é um roteiro de avaliação, não um coletor ativo. Nenhuma base adicional de pessoas foi ativada nesta entrega.

## Validação reproduzível

`pnpm build` e depois `pnpm exec playwright test --config playwright.credito.config.ts` executam os três fluxos novos em computador e celular, com dados fictícios e respostas determinísticas do BCB. O preload só é usado pelos executores locais e não entra na imagem exportada. `pnpm test:prd` usa Postgres temporário, verifica RLS e cobre também o bloqueio de anexos quando não existe armazenamento privado. O teste de recebimento positivo permanece no perfil local específico; um ambiente sem bucket não deve aceitar documentos.
