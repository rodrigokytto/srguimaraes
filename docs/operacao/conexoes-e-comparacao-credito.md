# Conexões e comparação por instituição na mesa

## Evolução implementada

1. Painel “Conexões e automação de crédito” consulta o estado real de cada adaptador registrado. Uma referência de segredo não é suficiente para declarar integração ativa. Nenhuma chamada ao banco ocorre para abrir o painel.
2. O dossiê oferece comparação automática para aquisição imobiliária e empréstimo pessoal não consignado, com taxas históricas do Banco Central. A equipe escolhe modalidade, prazo, amortização e até dez instituições.
3. A API resolve o dossiê pela empresa e sessão financeira, exige a versão atual e consulta as taxas no servidor. O navegador não fornece juros em nome de um banco. Comparação não grava proposta nem muda o estado do dossiê.
4. O resultado mostra parcela inicial e final, total matemático, folga mensal e renda necessária na premissa interna. Não é CET, oferta individual, probabilidade de aprovação ou economia garantida. Seguros, IOF, tarifas e correção desconhecidos não são fabricados.
5. Home equity, construção, consignado e capital de giro não reutilizam as taxas de aquisição/pessoal indevidamente. Esses produtos continuam com análises internas próprias e precisam de condições específicas para cotação bancária.

A referência deve ser do mesmo período, modalidade e indexador, sem período futuro, com até 90 dias de defasagem. A consulta usada na comparação tem no máximo 24 horas. O serviço já limita o cache a 15 minutos. Mudança dos campos invalida o resultado na tela; mudança do dossiê exige nova versão. Dados do cliente não são enviados ao Banco Central.

## Situação dos conectores de concessão

A base atual registra Caixa/CCA, Banco do Brasil, Sicredi, Sicoob, Inter, Itaú, Bradesco e Santander como desconectados. A interface deriva isso do código de cada adaptador; não usa um booleano de interface para fabricar conexão. Nenhum conector de concessão Celcoin ou FitBank/EasyCrédito está homologado nesta entrega.

A documentação oficial Celcoin descreve simulações e o ciclo de originação. O onboarding define produtos/funding e o acesso. O FitBank/EasyCrédito descreve autenticação por credenciais, cadastro com pipeline, proposta, documentos e contrato. Documentação aberta não equivale a acesso anônimo nem garante um produto imobiliário disponível no convênio. Não misturar versões de endpoint ou supor campos ausentes da especificação.

Para cada parceiro, concluir: produto/contrato e versão da especificação, sandbox, autenticação e certificados necessários, simulação, envio idempotente por versão, protocolo, consulta/reconciliação, webhook autenticado e proteção de replay, documentos autorizados, retorno da instituição e assinatura efetiva pelo titular. Homologação precisa incluir falhas, timeout sem reenvio cego, revogação, cancelamento e comprovantes. Credenciais somente no cofre; nenhum valor vai ao frontend.

A pré-análise matemática e a revisão interna não aprovam pelo banco. O estado externo somente pode vir de resposta autêntica da instituição. A automação organiza e acompanha o processo; não assina pelo cliente nem inventa concessão. Asaas/Mercado Pago são recebimento e conciliação, não provedores deste fluxo de empréstimo.

## Validação

Os testes usam instituições e clientes fictícios, sessão financeira, isolamento de tenant/empresa, versão do dossiê, rejeição de taxa enviada pelo navegador, falha de fornecedor sem taxa substituta e ausência de mutações na comparação. A jornada visual foi verificada em computador e celular. O preload BCB em `e2e/fixtures` existe somente no executor de teste; não é carregado pelo servidor nem enviado pela lista de arquivos da imagem (que inclui apps/packages e não e2e).

Link local de validação: http://localhost:5299/plataforma/credito . Funciona neste computador enquanto os processos locais estiverem abertos. Contém três dossiês identificados como FICTÍCIO, em memória. Não deve receber documentos ou dados pessoais reais. A consulta pública, se executada pelo usuário, usa o serviço real do Banco Central; a lista e as taxas das instituições não são a fixture dos testes.

Conferência manual local: o cenário fictício de aquisição foi calculado com quatro referências reais da consulta de setembro/2026 (Caixa, XP, Santander e Poupex), sem envio a essas instituições. A data de referência está visível na tela.

A publicação no GCP permanece pendente: a autenticação administrativa expirou. Conferir primeiro a produção e integrar eventuais mudanças paralelas; não promover uma candidata antiga ou substituir o tráfego sem verificar revisão/etag. Esta etapa não fez merge, migrations nem alteração de configuração bancária.

## Fontes oficiais consultadas em 28/10/2026

- Celcoin, visão geral: https://developers.celcoin.com.br/reference/visao-geral-1
- Celcoin, simulações: https://developers.celcoin.com.br/docs/simula%C3%A7%C3%B5es
- FitBank, início rápido: https://dev.fitbank.com.br/docs/marketplace-inicio-rapido
- Banco Central, consentimento Open Finance: https://www.bcb.gov.br/meubc/faqs/p/como-levar-seus-dados-de-um-banco-para-outro


## Qualidade das fontes e piloto de homologação

A Mesa reconsulta uma vez a primeira página com contagem incoerente, dentro do orçamento original de tempo. Uma recuperação transitória volta ao fluxo normal. Persistindo a divergência, o total permanece desconhecido e os tipos recebidos são preservados. A interface identifica a confirmação da divergência somente quando a segunda resposta também é válida. Alteração de total/páginas durante a paginação é sinalizada, sem declarar completude.

Em 10/11/2026 as APIs públicas de empréstimos retornaram Mercantil 1 registro para 4 declarados e PAN 3 para 1 declarado. Isso exige correção pelo publicador. Não se converte a amostra em total por suposição. O botão de evidências exporta apenas produtos públicos, contagens, URLs e horários, sem dados do dossiê.

O roteiro dos oito canais prioriza Santander. Solicitar ao gerente/equipe de integração: credenciamento e PGCom; modalidades Crédito Imobiliário/Usecasa autorizadas; contrato vigente e OpenAPI/Postman; URLs e acesso de testes; escopos e requisitos de certificado; casos fictícios e critérios de aceite. Ser correntista não comprova habilitação da API de originação. A referência Corbans pública foi localizada, mas seu download retornou 403 na conferência; a versão vigente precisa ser confirmada pelo banco.

Antes da liberação: simulação com CET e condições completas; envio idempotente e protocolo; checklist e documentos privados; pendências e decisão de origem bancária; aceite/assinatura do titular; histórico e permissões no CRM e Cliente 360; timeout, duplicidade, credencial expirada e suspensão do canal. Baixar o roteiro não envia solicitação ao banco nem muda o estado do adaptador.
