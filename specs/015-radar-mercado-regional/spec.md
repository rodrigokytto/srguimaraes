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
