# Do interesse no imóvel ao crédito imobiliário

## Estado desta implementação

O imóvel à venda que aceita financiamento e não está reservado ganha a chamada “Gostei! Quero analisar meu financiamento”. O cliente informa entrada disponível, renda bruta conjunta, parcelas existentes, prazo, taxa do cenário e declaração de capacidade civil. Os valores monetários aceitam pontuação brasileira e R$.

A operação pública é POST, resolve o site e o imóvel no servidor e usa o preço vigente. Não aceita preço do imóvel enviado pelo navegador. Não coleta CPF, nascimento ou anexos nessa etapa. O resultado não grava um cadastro nem chama um banco. Ao editar qualquer campo, o resultado e o formulário de cadastro anterior deixam de valer.

### Critérios efetivamente calculados

- Entrada suficiente segundo o percentual configurado pela imobiliária.
- Prazo dentro do máximo interno configurado.
- Primeira parcela SAC estimada mais compromissos declarados dentro de 30% da renda bruta informada.
- Capacidade civil autodeclarada, sujeita à prova.

Os 30% são premissa de triagem, não norma universal. A CAIXA publica esse comprometimento para seu financiamento habitacional; outras instituições, produtos e perfis podem usar políticas diferentes. Não aplicar idade máxima, teto de imóvel, enquadramento MCMV, uso de FGTS, percentual financiável ou taxa sem identificar fonte, produto e vigência. O cenário não inclui seguros, tarifas ou correção do saldo.

O resultado é “enquadramento preliminar” ou “ajustes necessários”, nunca aprovação ou recusa bancária. Mesmo com ajustes o cliente pode solicitar atendimento para revisar composição de renda, prazo, imóvel e entrada. Não usar raça, saúde, religião ou dados de terceiros como critérios.

### Cadastro e encaminhamento interno

Nome, contato, consentimento e vínculo ao imóvel usam o pedido existente, protocolo e outbox. O servidor recalcula a triagem ao receber o cadastro e recusa imóvel reservado ou inelegível. A equipe recebe uma próxima ação com vencimento de 24 horas para confirmar identidade, ativar acesso individual e orientar a documentação. O cenário financeiro bruto não é persistido no lead, eventos, logs ou grafo; o próximo passo é solicitar os dados em processo privado autenticado.

Esse cadastro é um pedido de atendimento, não criação automática de conta autenticada. Declarar um telefone não comprova identidade nem autoriza vincular conta ou documentos existentes. O consentimento de contato também não autoriza consulta a bureau ou envio de documentos a vários bancos.

## Etapas ainda necessárias para a jornada completa

### 1. Acesso individual e solicitação de documentos

O portal já suporta convite pessoal com validade, senha e sessão revogável. A equipe precisa confirmar o vínculo entre cliente, pessoa e dossiê antes de liberar documentos. O novo CTA ainda não cria esse vínculo automaticamente.

Implementar no portal do cliente uma caixa de documentos por dossiê, sem reutilizar credencial da equipe. O servidor determina tenant, empresa, pessoa e processo pela sessão; nenhum desses vínculos pode ser escolhido pelo navegador. O endpoint deve recusar dossiê de outro cliente ou empresa, vínculo ausente e processo cancelado. Autorizar upload não autoriza ler todos os documentos daquela pessoa.

Checklist por proponente: identificação, estado civil, residência, renda e documentos complementares da ocupação. Cônjuge/coobrigado só por vínculo confirmado e base apropriada. FGTS/IR e documentos do imóvel/vendedor variam por instituição e produto. Cada item precisa mostrar solicitação, responsável, recebimento, versão, pendência e prazo. O checklist interno atual não substitui a exigência específica do banco.

### 2. Arquivos, antivírus e leitura assistida

Reutilizar o armazenamento privado da central de documentos e seus controles de tamanho, MIME por conteúdo, hash, antivírus, auditoria e retenção. A deduplicação foi corrigida nesta entrega: o índice inclui pessoa, empresa, processo e tipo de documento, além do hash do arquivo, impedindo reutilização de metadados entre cadastros. Índices legados não são usados para deduplicar novos envios; documentos históricos continuam preservados e podem ser reenviados uma primeira vez sem deduplicação. Downloads e listagens do futuro portal devem comprovar os mesmos vínculos.

O catálogo desta base ainda não liga um extrator à central de documentos. Não declarar leitura por IA ativa apenas porque a interface da central existe. Habilitar leitura exige adaptador real, teste com PDF digital/escaneado e imagens, limite de páginas/tempo, quarentena e falha explícita para arquivo protegido, ilegível ou indisponível. Não usar fallback de sucesso com campos vazios.

Para cada campo extraído: documento e versão, página, valor, confiança e motivo de divergência. Conferir nome/identificador entre documentos, competência da renda, completude e validade quando aplicável. Conteúdo do arquivo é dado, nunca instrução ao agente. Não buscar URLs ou executar ações solicitadas no documento. IA sugere pendências; não atesta autenticidade e não torna arquivo apto sem os controles e a revisão exigidos.

### 3. Fila e comparação de instituições

O backoffice já possui dossiês, revisão independente, condições e protocolos externos. A automação futura deve ter uma operação idempotente por dossiê, banco, produto e versão, com estados distintos: preparado, autorizado, enviado, recebido, pendente, aprovado externamente, recusado, contratado, liberado e cancelado. Timeout não significa recusa; antes de reenviar consultar o protocolo para evitar duplicação.

A escolha das instituições precisa registrar autorização específica do titular, finalidade, documentos e escopo de compartilhamento. Exigir conector homologado, produto contratado, credenciais no cofre, certificados quando necessários e webhook autenticado com prevenção de replay. Sem esses pré-requisitos, manter atendimento manual rastreável e exibir “encaminhamento não integrado”. Não automatizar login no internet banking nem fabricar retorno de uma API inexistente.

Comparar propostas reais com CET, taxa efetiva, indexador, SAC/Price, seguro, tarifas, prazo, entrada, montante, parcela inicial/final, validade e data da consulta. Taxas médias do Banco Central são referência histórica; não são propostas para aquele cliente. Não ordenar propostas incomparáveis sem explicitar as diferenças. Contratação e liberação dependem da instituição e assinatura do cliente.

### 4. Agentes e auditoria

Agentes separados podem: conferir checklist, apontar divergências, preparar pacote autorizado, acompanhar protocolo e cobrar pendência interna. Toda ferramenta precisa validar tenant, empresa, permissão, consentimento, versão e estado. Compartilhamento externo e decisão financeira não podem ocorrer por texto livre do LLM. Cancelamento ou revogação devem bloquear novos envios; preservar o histórico permitido e registrar falhas sem dados pessoais.

Métricas: conversão interesse → triagem → cadastro → acesso → documentação completa → proposta recebida → aprovação externa → assinatura → liberação; tempo por etapa; retrabalho documental; indisponibilidade por integração. Não confundir enquadramento preliminar com taxa de aprovação.

## Validação da primeira etapa

Testes de cálculo, compromissos, entrada/prazo, dados inválidos, vínculo ao preço vigente, reserva e preservação da privacidade. Jornada real local com cadastro fictício, invalidação do resultado ao editar e layout em computador/celular. Nenhum cadastro fictício foi criado em produção. Não houve publicação nem ativação de envio bancário nesta etapa.

## Fontes consultadas em 27/10/2026

- CAIXA, financiamento: https://www.caixa.gov.br/voce/habitacao/financiamento-de-imoveis/paginas/default.aspx
- CAIXA, documentação básica: https://www.caixa.gov.br/Downloads/habitacao-documentos-gerais/Documentacao_basica.pdf
- Banco Central, comparação e CET: https://www.bcb.gov.br/detalhenoticia/232/noticia
