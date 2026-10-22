# Conectores de crédito com contratos explícitos
Data: 22/10/2026. Prioridades: imobiliário, home equity e pessoal.

## Objetivo
Implementar comunicação documentada de originação Celcoin e consulta FitBank, preservando estados externos e bloqueando produção/fluxos não homologados. Não converter cadastro aprovado, documento validado ou HTTP 200 em concessão.

## Jornadas e aceite
P1: operador consulta produtos licenciados e simula na Celcoin com produto identificado; valores em centavos são convertidos na borda, taxa mensal percentual é convertida em decimal. Uma resposta divergente não é usada.
P1: cliente técnico cria proposta Celcoin com produto, tomador, funding e simulação UUID, após autorização da camada orquestradora; timeout torna o resultado incerto e não gera retry automático.
P1: consulta estados de proposta Celcoin/FitBank por identificador externo, sem converter desconhecidos em aprovado. Consultar assinaturas não assina contratos.
P2: autenticação Celcoin legado sandbox é perfil explícito; não substitui V5/mTLS produtivo. FitBank recebe token por fornecedor de credencial autenticado, sem adivinhar formato de token/TTL.

## Dependências bloqueadoras
Onboarding confirma hosts, certificados/IP, perfil de autenticação, produtos e garantias, idempotência, autenticação de callback, schemas atuais de token e simulação FitBank. Solicitação enviada ao titular; não há credenciais reais na sessão. API de CCB genérica não prova modalidade imobiliária contratada.

## Segurança e escopo
Implementação é cliente técnico testável; não ativa originação real nem expõe assinatura/desembolso automáticos. Sem retry de POST bancário. Não coleta CPF nem envia dados reais em testes. Estados de aprovação externa não derivam de cálculo local.

## Mudança de direção pelo titular
Em 22/10/2026, o titular informou que não possui contratos e pediu APIs abertas. Pesquisa preservada; os clientes experimentais ficam fora do pacote publicado. Execução comercial adiada, sem solicitação pendente ao titular. A entrega ativa segue na spec017.
