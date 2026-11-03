# Conferência de repasse — parcela do anexo de 03/11/2026

## Necessidade e aceite
A equipe precisa conferir como um valor informado seria dividido entre os locadores cadastrados. Taxa fixa ou percentual, primeira locação explicitamente selecionada e despesas declaradas devem ser exibidas separadamente. A soma dos centavos dos proprietários deve ser exatamente o líquido. Nenhum resultado é fechamento, autorização ou comprovante de pagamento.

## Plano e decisão
Reutilizar calcularRepasse exportado publicamente por mod-imobiliaria; sem leitura de tabelas entre módulos. Cálculo em BigInt; retorno em centavos seguros. Usar revisão do contrato persistido, permissão portal.gerenciar, resolução de empresa no servidor e auditoria transacional. Sem tabela nova, banco ou mensagem externa. Percentuais em pontos-base; arredondamento meio para cima. Rateio por maiores restos com desempate estável por identificador, independente da ordem visual. Taxa fixa integral e taxa inicial integral são hipóteses explicitamente declaradas; não inferir primeira competência ou proporcionalidade. Sem cálculo de IRRF/NFS-e nesta simulação.

## Contrato
portal.locacao.simularRepasse mutation: site, id, revisao, recebidoCentavos (0..1e12 inteiro), despesasCentavos (0..1e12 inteiro), primeiraLocacao boolean obrigatório. Obtém os termos e os proprietários da versão salva. Recusa revisão divergente, proprietários sem participação, taxa ausente, taxa inicial ausente quando selecionada, soma diferente de100% e deduções acima do valor informado. Retorno explicita simulação, valores informados não conciliados, competência não fechada, tributos não calculados e pagamento não autorizado. Registra evento simular_repasse com versão de origem; não registra lançamento financeiro.

## Testes
Antes do código: taxa percentual com centavo residual; fixa e inicial; dedução superior ao saldo; rateio inválido; ordem invariável; limite numérico; revisão e escopo. Navegador com rascunho salva e recusa dados faltantes. API e PostgreSQL seguem isolamento existente. Sem alteração em dados reais.

## Dependências das próximas etapas
Fechamento real exige vínculo inequívoco do contrato às cobranças, conciliação, competência, despesas autorizadas, estornos, conta validada e versão fiscal. BancoProvider direto continua dependente dos manuais/convênio; simulação não substitui homologação.

## Resultado da validação de 03/11/2026
pnpm verificar:40/40 tarefas; Knip obrigatório do CI aprovado; lockfile congelado offline aprovado. PostgreSQL:19 testes API+2 CRM; restauração local61tabelas. Jornada com dois proprietários fictícios:2/2 desktop/celular, centavo residual preservado, resultado limpo ao editar e dedução excedente recusada. Inspeção visual do resultado celular realizada. Primeiras tentativas do navegador falharam por seletor e texto da asserção; corrigidas sem alterar o resultado esperado do cálculo. Sem publicação GCP, emissão ou pagamento.
