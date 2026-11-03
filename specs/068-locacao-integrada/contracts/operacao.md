# Contrato → mensalidade → recebimento → fechamento

## Aceite
Publicar no portal uma cópia conferível da revisão do cadastro locatício, com locatário Cliente360 coincidente, condições completas e texto revisado pela equipe. Repetição deve devolver o mesmo contrato, divergência deve ser recusada. Publicação não confirma assinatura nem emite boleto.
Mensalidades vinculadas usam aluguel/dia da cópia salva. Não permitir trocar esses valores pelo formulário. Competência deve estar dentro da vigência; proporcionalidade continua sujeita a revisão.
Fechamento por competência usa somente movimentos existentes da cobrança recorrente, desconta estornos e conserva centavos. Só fechar competência integralmente liquidada, sem despesas não integradas ou tributo presumido; não executar Pix. Mudanças nos movimentos após fechamento tornam o fechamento desatualizado, sem apagar a versão anterior.

## Plano
Reaproveitar registros e auditoria do módulo portal; sem nova tabela. Fonte do cadastro normalizado é copiada com id/revisão e termos em contrato publicado, dentro da transação do portal. Cadastro permanece rascunho editável para revisão; publicação por origem é única e imutável, sem editar cópia já publicada. Confirmação é etapa humana existente.
Idempotência de publicação por origem/revisão/cliente/texto; conflito se tentar republicar com dados diferentes. Bloquear edição de contrato publicado por origem.
Recebimentos já usam referência única e evidência no serviço existente. Apuração identifica manual/provedor, não apresenta entrada manual como confirmação bancária automática. Snapshot de fechamento recebe hash dos movimentos, versão e taxa. Sem autorizar distribuição, tributos, despesas, D+1 ou comprovante.
Auditoria tenant/empresa/ator existente; direitos portal.gerenciar/financeiro existentes. Proteções MFA/G04 preservadas.

## Limites explícitos desta implementação
Primeira competência é informada na publicação e delimita a aplicação da taxa inicial. Para contratos vinculados, API recusa alteração do aluguel/dia pela geração de mensalidades. A cópia interna não é exposta no painel do locatário.
O fechamento desta parcela é PRELIMINAR: captura recebimentos existentes e termos, mas permanece aguardando fiscal, despesas e autorização. Não autoriza repasse, não afirma disponibilidade bancária, não calcula IRRF e não gera NFS-e. Movimentos manuais são identificados como manuais. Após mudança dos movimentos, preservar o fechamento anterior e impedir novo fechamento até fluxo de ajuste (pendente).
Publicação mantém duas transações no mesmo módulo: trava revisão do cadastro enquanto copia no portal. Se a resposta/auditoria do cadastro falhar depois da cópia, repetir devolve a mesma publicação; não duplicar contrato. Não declarar atomicidade entre repositórios.

## Revisão antes da publicação
Não habilitar bancos nem transferências. Consolidar as parcelas com a base efetiva vigente, preservar MFA/G04/Estúdio e passar revisão independente. O pedido do usuário é desenvolver e validar o escopo antes da publicação, portanto esta parcela isolada não determina liberação automática.

## Evidências de validação
03/11/2026: verificar40/40, Knip obrigatório e Biome aprovados. PostgreSQL19API+2CRM, restauração61tabelas. Regressão completa:168 jornadas aprovadas e10condicionais não executadas. Depois da regressão foi acrescentada a minimização de locacaoOrigem no painel do locatário: teste primeiro reproduziu exposição, correção passou na verificação geral; jornadas afetadas são reexecutadas antes do commit. Sem aceite de banco/fiscal real e sem alteração de produção.
Reexecução final após correção de privacidade:6/6 jornadas afetadas aprovadas (portal, manutenção e operação locatícia em desktop/celular), com PostgreSQL19+2 e restauração local preservados.
