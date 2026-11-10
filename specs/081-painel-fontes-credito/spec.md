# Painel de fontes públicas da Mesa

A equipe financeira consulta as fontes públicas em uma ação e compara a disponibilidade dos dois catálogos por instituição. O painel mostra o horário de cada resultado, preserva a leitura individual existente e permite repetir apenas instituições com pendências.

## Critérios de aceite

- A consulta começa por ação explícita e usa as rotas GET autenticadas existentes.
- Até duas instituições são consultadas ao mesmo tempo. A equipe pode parar a execução e conservar resultados concluídos.
- Resposta parcial, total divergente, recusa da fonte e erro de acesso são apresentados sem classificar a fonte como completa.
- A repetição de pendências consulta somente instituições já verificadas com pendência.
- Cada resultado informa seu horário em America/Cuiaba e oferece acesso às fontes oficiais.
- O painel não cria dossiês, altera CRM ou habilita envio de propostas.
