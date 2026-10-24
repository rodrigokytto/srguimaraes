# Inteligência competitiva da construtora

Branch: `codex/inteligencia-construtora-20261024` · criada em 24/10/2026 · estado: primeira vertical implementada em branch, sem ativação de novos coletores ou alteração de produção.

## Resultado pretendido

Dar à direção uma visão verificável da oferta futura, licenciamento, entregas, preços e custos em Tangará da Serra e região, cruzada com o portfólio próprio. Cada oportunidade deve responder: onde, que produto, em que período, com quais concorrentes, qual faixa observada de preço e quais lacunas impedem decidir. O segundo grafo é uma visão de negócio da construtora, com seu próprio vocabulário e acesso; reutiliza a plataforma existente.

Abrangência inicial: Tangará da Serra, Barra do Bugres, Nova Olímpia, Denise, Campo Novo do Parecis, Sapezal, Diamantino e Arenápolis. A prioridade de profundidade é TGA. Histórico desejado: 2015 até o presente, somente nos períodos com dados disponíveis e direitos de uso confirmados. Não há compromisso de censo completo antes de reconciliar cobertura oficial.

## Jornadas e testes de aceitação

### US1 — Enxergar a concorrência e sua oferta futura (P1)
Como diretor, filtro cidade, bairro, produto e janela de entrega e vejo empreendimentos conhecidos, fases, unidades, estado de licenciamento e evidências.

Teste independente: carregar dois empreendimentos públicos autorizados, incluindo um com fases, e navegar do mapa ao documento original.
- Uma notícia de lançamento cria uma afirmação de anúncio, nunca uma obra em execução automaticamente.
- Um alvará emitido comprova licenciamento naquele documento, nunca venda, conclusão ou início físico.
- Fontes discordantes aparecem lado a lado; o sistema não escolhe a mais recente como verdade sem regra explícita.
- Um endereço com dois projetos não provoca fusão automática.

### US2 — Comparar nossas obras (P1)
Como gestor, comparo prazo, custo, área, produto e preço com grupos comparáveis, preservando o isolamento da empresa.

Teste independente: duas empresas de teste; uma consulta da empresa A não acessa custo, orçamento, vendas ou grafo privado da B.
- Custos e cronograma vêm do serviço da construtora, sem leitura direta de tabelas de outro módulo.
- Imóvel sem base de área conhecida fica fora de R$/m² e exibe a razão.
- A ausência de portfólio importado gera orientação de conexão; não gera obras demonstrativas.

### US3 — Entender entregas e bairros (P1)
Como diretor, vejo séries anuais separadas de alvarás, habite-se, conclusão e entrega comprovada, além de preços e estoque observado por bairro.

Teste independente: um empreendimento em duas fases, habite-se parcial, cancelamento e retificação; contar cada evento na unidade e no período corretos.
- Habite-se não é apresentado como entrega de chaves.
- Ano corrente compara acumulados com o mesmo corte temporal.
- Sem vendas verificadas, a tela diz “mais anunciados na amostra”, nunca “mais vendidos”.
- Nenhum denominador desconhecido produz participação de mercado.

### US4 — Receber inteligência diária com controle (P2)
Como operador, habilito fontes permitidas na Central de Integrações, acompanho execuções, falhas e alterações; como diretor, recebo uma fila interna de oportunidades com evidências.

Teste independente: habilitar, confirmar, executar, reexecutar e desabilitar uma fonte de teste; não duplicar fatos nem executar após desabilitação efetiva.
- Desabilitar impede novas execuções e interrompe a próxima página de uma execução ativa; dados já confirmados permanecem auditáveis.
- Uma fonte indisponível preserva o último retrato com aviso de atraso; não zera o mercado.
- Nenhum agente envia mensagens, compra terreno, altera preços, participa de licitação ou contrata crédito.

### US5 — Testar cenários de lançamento (P2)
Como diretor, simulo produto, terreno, custo, preço e prazo, com premissas editáveis e versões. O resultado separa observado, estimado e informado pelo gestor, sem previsão garantida de venda.

Teste independente: alterar preço e custo e reproduzir o mesmo fluxo de caixa com a mesma versão de premissas. A IA explica o cálculo, mas não calcula indicadores financeiros por texto livre.

## Requisitos funcionais

- FR-001: manter catálogo de fontes, cobertura territorial/temporal, cadência, direitos, responsável, execução e interruptor por empresa.
- FR-002: armazenar evidência, data do fato, publicação, observação, precisão e histórico de correções.
- FR-003: separar oferta anunciada, financiamento, transação declarada, base tributária, contrato público e custo.
- FR-004: resolver município por IBGE e bairro por geometria versionada ou correspondência revisada; “bairro desconhecido” é válido.
- FR-005: oferecer mapa, segundo grafo, tabela acessível, linha do tempo e exportação com cobertura e fontes.
- FR-006: deduplicar por identificadores e revisão de vínculos incertos, sem inflar amostras por republicação.
- FR-007: respeitar permissões de empresa em consultas, cache, exportação, busca, corpus e respostas da IA.
- FR-008: comparar estoque, fluxo e eventos separadamente e aplicar as definições de `metricas.md`.
- FR-009: preservar os módulos existentes, eventos, radar e agendamento; adotar alterações aditivas e migrações novas.
- FR-010: manter revisão humana para afirmações extraídas ambíguas e decisões comerciais.
- FR-011: permitir rastrear uma recomendação até seus dados, fórmulas e documentos.
- FR-012: não contornar autenticação, bloqueios, termos ou limites dos provedores; serviços pagos permanecem desligados.

## Entidades principais

Município, bairro versionado, terreno, empreendimento, fase, tipologia, unidade agregada, empresa, licença, evento, evidência, observação de preço/custo, obra própria, cenário e oportunidade. Definição e relações em `data-model.md`.

## Casos de borda

Licença renovada ou revogada; entrega parcial; empreendimento com múltiplos nomes; imóvel revendendo; anúncio retirado e republicado; valor ausente; área privativa confundida com terreno; bairro renomeado; projeto fora da região; fonte atrasada; texto público contendo instruções maliciosas; exclusão/correção exigida pelo provedor.

## Critérios mensuráveis de sucesso

1. 100% dos números exibidos têm natureza, período, unidade e evidência ou fórmula rastreável.
2. Zero vazamento entre duas empresas nas consultas, corpus, cache e exportações do conjunto de homologação.
3. Zero duplicação de fatos na reexecução do mesmo lote; divergências vão para revisão.
4. Todas as cidades e anos mostram cobertura conhecida ou explicitamente desconhecida.
5. Cada oportunidade apresenta ao menos uma evidência, premissas, lacunas e próximo passo interno.
6. Em teste assistido, um gestor encontra concorrentes de uma obra e abre a evidência em até três minutos; interface utilizável a 390 e 1440 pixels, com teclado e tabela alternativa.
7. Painel agregado responde em até 3 s no p95 no ensaio com 10 mil empreendimentos sintéticos e 100 mil afirmações; consultas custosas usam paginação e limites.

## Dependências e limites

O portfólio completo da construtora será conectado depois. Dados municipais de alvará/habite-se e transações por bairro ainda dependem de obtenção e validação. Nenhum endpoint não documentado é considerado integração pronta. Primeira vertical somente de leitura descrita em `implementacao.md`; não representa implantação.
