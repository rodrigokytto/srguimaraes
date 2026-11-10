# Catálogos públicos de crédito

A equipe financeira consulta na Mesa os tipos de financiamento e empréstimo publicados por treze instituições no Diretório do Open Finance Brasil. A seleção inclui as oito instituições do diagnóstico e cinco fontes adicionais de consulta pública. A tela identifica as modalidades imobiliárias SFH e SFI, empréstimo com garantia de imóvel, crédito pessoal, consignado e financiamento de veículos. Para cada família, a tela mostra a fonte, o horário da consulta e quantos registros foram lidos. Uma falha em uma família preserva o resultado da outra.

A consulta pública recebe somente o código da instituição. O fluxo de concessão permanece separado do catálogo, com requisitos próprios de credenciamento, consentimento e homologação.

## Critérios de aceite

- A equipe com permissão financeira pode consultar os dois catálogos por instituição.
- A consulta usa GET em endereços oficiais fixos, preserva a verificação TLS e rejeita redirecionamentos.
- A tela distingue lista completa, parcial, vazia, indisponível e resposta incompatível. Quando a primeira página contém tipos válidos com um total inconsistente, a tela mostra os registros recebidos e sinaliza a divergência.
- Nenhum retorno do catálogo altera o status de envio integrado ou preenche condições individuais.
