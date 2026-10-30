# Plano

1. Motor puro no módulo Pessoas calcula presença e conflitos a partir dos cadastros existentes; agrega por pessoa, sem duplicar matrículas.
2. Serviço de diagnóstico usa somente transações do tenant e encerra a leitura antes da consulta externa.
3. Adaptador da API obtém municípios MT pela fonte IBGE já autorizada e pelo gateway IAM existente. Cache público, sem registros pessoais.
4. Rotas protegidas fornecem diagnóstico agregado e sugestões individuais. Telas carregam somente quando abertas.
5. Homologação local com dados fictícios e aplicação com Postgres real. Pesquisa real usa somente catálogo público; nenhuma carga ou alteração de produção.

Sem novas dependências, schema ou migration. PR encadeado ao #81, preservando a entrega anterior.
