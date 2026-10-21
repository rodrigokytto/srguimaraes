# Execução verificável dos agentes

O usuário pediu automações mais completas, pesquisa de repositórios consolidados e atualização detalhada do Git, preservando a frente paralela de Claude. Não foram alterados os agentes de domínio existentes em mod-imobiliaria nem o módulo de provedores de Claude. O aplicativo conecta ferramentas públicas desses módulos a um novo mod-automacao.

## Resultado desta etapa

Quatro planos operacionais: sentinela dos dados, sentinela das integrações, auditor documental e coordenador da imobiliária (que usa os seis agentes existentes). A sentinela e o coordenador medem antes e depois para registrar variação real de entidades/relações; isso não é uma previsão de vendas. Novos modelos, sistemas ou canais não são declarados conectados.

A máquina de estados XState controla enfileiramento, reserva, aprovação, nova tentativa, conclusão, falha, cancelamento e resultado incerto. Checkpoints usam o schema automacao, por tenant/empresa. Chave idempotente impede duplicar um plano; alteração da definição exige nova execução. Há uma reserva por etapa com validade e token que impede uma conclusão antiga de sobrescrever uma reserva nova. Rede é chamada fora da transação.

Tentativas de ferramentas idempotentes: no máximo três, com espera progressiva. Falha ou interrupção em ferramenta não idempotente vira resultado incerto e não é reenviada automaticamente. Ferramenta externa requer aprovação para a etapa. Permissões são verificadas ao enfileirar e revalidadas contra a conta ativa antes de cada execução. Pausa impede novas etapas; cancelamento não desfaz um efeito que já aconteceu.

## Agendamento

A entrada protegida do Cloud Scheduler existente é preservada. Os três planos internos novos só são agendados com AUTOMACAO_AGENDADA=1 e repositório Postgres. A rodada tem chave por hora e limites de etapas/tempo. Nenhuma emissão fiscal, envio WhatsApp, mudança de preço ou nova integração com outros negócios é liberada por esse agendamento.

## Aceite e limites

Testar idempotência, isolamento, concorrência, checkpoint, recuperação de reserva, conclusão atrasada, aprovação, erro sanitizado, limite de tentativas, bloqueio do usuário e pausa. Teste SQL de RLS e retomada usa PGlite. A integração com Postgres real/Docker permanece uma verificação separada.

O produto não é apresentado como uma frota completa de agentes LLM ativos. Esta etapa entrega execução operacional e integra o que já existe. Modelos/provedores têm a configuração própria; as bases das outras empresas, mensageria externa, SSO e emissão fiscal real seguem os limites confirmados pelo usuário. Execução durável em produção exige o banco ainda em provisionamento na frente de infraestrutura.
