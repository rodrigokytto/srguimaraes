# Radar imobiliário regional
Pedido: central com robô diário de anúncios de venda/locação, terrenos e outros imóveis de Tangará da Serra e região; valores, comparativos com acervo, padrões, oportunidades e grafo.

## Aceite
- Cobertura explícita por fonte/cidade, sem alegação de todos os anúncios do mercado.
- Coleta diária em America/Cuiaba, com trava persistente, repetição idempotente, histórico, falhas e origem rastreáveis; leitura não dispara coleta.
- Acervo próprio, lista pública Caixa MT, KCF pública, feed recente Denilson e tentativas permitidas de páginas públicas OLX (falha explícita em bloqueio); entrada estruturada autorizada para parceiros/Marketplace, sem coletar contatos pessoais. Marketplace automático depende de acesso autorizado e não usa cookies ou senha pessoal.
- Comparação somente mesmo município/UF, bairro, operação, tipo e base de área, tamanho ±30%, referência recente <=30 dias e pelo menos três comparáveis únicos. Mediana, amostra e diferença explícitas, sem promessa de retorno nem venda confirmada.
- Histórico de preço, sinal de possível duplicidade entre fontes sem fundir indevidamente, ausência da fonte não significa vendido, oportunidade exige revisão humana.
- Persistir análise e relações ao acervo via serviço do módulo dados, sem acesso cruzado a tabelas. Agente de leitura com permissão, sem envio a modelo externo.
- Interface integrada à Central: filtros, coleta, histórico, oportunidades, cobertura e importação JSON validada. Sem dados fictícios em produção.

## Controle central de coleta (22/10/2026)
Todos os nove coletores existentes devem aparecer na Central de Integrações, com estado habilitado/desabilitado persistido por empresa, horário diário às 06:20 America/Cuiaba, última execução e falhas explícitas. Alterar estado ou solicitar a execução global exige `automacao.administrar` e confirmação explícita na interface e no servidor. Cancelar não grava. Mudanças registram usuário, data e estado anterior. Agentes desabilitados não iniciam na rotina diária nem na carga inicial; trabalhos já iniciados podem concluir. Histórico e anúncios não são apagados. Fontes concluídas no dia não repetem; falhas podem ser tentadas novamente.

Coletores: acervo, Caixa/MT, KCF, OLX, Denilson, Caixa nacional, União/SPU, IBGE e Banco Central. Facebook e parceiros permanecem pendentes de acesso autorizado; importação manual disponível. Não apresentar habilitação como prova de conectividade.

A comparação v2 colapsa assinaturas preço/área iguais entre referências próprias e sinaliza possíveis duplicatas inclusive dentro da mesma fonte externa. Não mescla registros brutos e não transforma duplicatas incertas em oportunidades. Evidências v1 permanecem consultáveis.
