# Plano — Inteligência territorial
## Contexto técnico
React/Vite, TypeScript e Leaflet existentes. Agregação pura em mod-imobiliaria; endpoint tRPC protegido. Sem dependência nova, migração ou escrita de negócio.
## Constituição
Aprovado: isolamento tenant/empresa; dados apenas agregados; sem contato pessoal; módulo próprio; testes antes; licença inalterada; nenhuma consulta cruzada entre módulos.
## Pesquisa
Pesquisa delegada conforme skill: estoque não tem data de venda; atualizadoEm e lead ganho não comprovam transação. Manter resultado comercial indisponível até fonte confirmada; não importar contratos ainda em consolidação de outro chat.
## Design
Entrada mantém tipo legado e aceita tipos múltiplos, datas ISO opcionais, preço e quartos. Datas customizadas exigem par válido, até 180 dias e limite atual. Endpoint busca demanda desde o início e função pura limita também o fim. Comparação com período anterior consulta até 360 dias, mas janela visível segue 180 no máximo.
Cada bairro recebe preços medianos separados, novidades, visualizações acumuladas e tipos. Resumo distingue estoque de incidências. Distribuição por tipo não espalha busca genérica para tipos não informados; busca multi-tipo é incidência, não visitante único.
Flags independentes para calor e pontos de oferta/demanda. Preservar importação tardia de Leaflet, rolagem por toque e fallback textual. UI usa filtros em grade responsiva e tipos em expansão.
## Verificação
Testes de função pura antes da implementação, contratos de período e autorização, PWA cinco formatos e pnpm verificar. Revisão visual antes da entrega. Sem publicação concorrente.
