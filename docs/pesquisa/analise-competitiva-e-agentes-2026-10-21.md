# Análise competitiva e agentes — Imob_facil

**Data de corte:** 21/10/2026  
**Mercado principal:** imobiliária local em Tangará da Serra e região  
**Escopo:** Guimarães/Imob_facil, concorrentes imobiliários locais, benchmarks adjacentes de automação e repositórios open source avaliados no briefing.

> **Nota de evidência.** Este relatório usa somente os resultados estruturados fornecidos. Contagens, preços e funcionalidades de sites são retratos das páginas consultadas e podem mudar. Onde o briefing menciona o plano ou o repositório do Imob_facil, isso é tratado como contexto fornecido, não como auditoria independente do código. Recomendações de produto e arquitetura são propostas, não alegações de desempenho já obtido.

## 1. Resumo executivo e posicionamento recomendado

### Posicionamento

A Guimarães/Imob_facil deve se posicionar como **plataforma local de descoberta, comparação e atendimento imobiliário explicável**, para compra e locação em Tangará da Serra e região. O diferencial defensável não é simplesmente “usar IA”: é combinar catálogo local, busca em linguagem natural, filtros estruturados, sinais de preço/m², financiamento, favoritos, encomenda de imóvel e encaminhamento humano — com fonte, data, amostra, premissas e limites visíveis.

A Guimarães declara 355 imóveis na vitrine consultada, busca que convida o usuário a descrever o que procura, filtros por finalidade, tipo, preço, quartos, vagas, bairro, características e financiamento/MCMV, além de ordenação por relevância, data, preço e área. [1][2] Alguns anúncios exibem comparação de preço/m² do bairro, parcela estimada e imóveis parecidos. [3][4] A encomenda coleta preferências e promete aviso por WhatsApp quando surgir imóvel compatível; favoritos são informados como armazenados no aparelho. [5][6]

O briefing também descreve o plano Imob_facil com **355 imóveis, busca textual, preço/m² por bairro, financiamento, favoritos, encomendas, roteamento por regras e grafo**. Esse conjunto deve ser apresentado como escopo do produto somente depois de cada fluxo estar implementado, testado, monitorado e documentado; nesta análise não houve acesso ao repositório para confirmar implementação ou desempenho.

### Decisões executivas

1. **Fortalecer o que já é visível:** transformar busca, comparáveis, financiamento, encomenda e contato em uma jornada contínua, com explicações e encaminhamento humano.
2. **Não prometer IA onde só há interface:** busca textual, recomendação, aviso de WhatsApp e comparação própria de anúncios não provam IA, automação ponta a ponta ou resultado comercial.
3. **Fazer preço/m² ser auditável:** sempre exibir área usada, amostra, data, origem dos anúncios, faixa/mediana e aviso de que preço pedido não é preço de transação nem laudo de avaliação.
4. **Manter o atendimento humano acessível:** concorrentes locais exibem corretores, telefone, CRECI, WhatsApp, visita e/ou contatos especializados; automação deve encaminhar, não ocultar, a pessoa responsável. [7][8][11][12]
5. **Manter a arquitetura atual como centro:** estudar os repositórios avaliados, mas não adicionar outro mecanismo de busca, banco vetorial ou serviço RAG sem benchmark que demonstre necessidade concreta.
6. **Separar domínios e dados:** o benchmark de óticas é referência de automação de atendimento, não concorrência imobiliária; qualquer módulo de ótica deve ter tenant, permissões, dados e consentimento isolados.

## 2. Diagnóstico Guimarães/Imob_facil

### 2.1 O que é verificável na experiência pública

| Capacidade | Evidência observada | Leitura competitiva segura |
|---|---|---|
| Catálogo e descoberta | A página consultada informa 355 imóveis; há busca textual, filtros, ordenação e navegação por bairros. [1][2] | Sinal forte de cobertura e descoberta digital naquele retrato; não prova atualidade, exclusividade, qualidade do estoque ou conversão. |
| Consulta em linguagem natural | A interface convida a escrever o imóvel “do seu jeito”. [1][2] | Diferencia a entrada da busca; não permite concluir que exista IA generativa ou compreensão semântica avançada. |
| Preço/m² | Alguns cards e detalhes apresentam comparação com o m² do bairro; no exemplo CA2623, o site informa R$ 4.390/m² e 20% abaixo da média indicada de R$ 5.491/m² de 11 casas anunciadas no Parque do Bosque. [3] | É comparação autorreportada com anúncios da própria imobiliária e pela área construída; não é avaliação oficial, preço de fechamento ou índice independente. |
| Financiamento | Há cálculo/simulador com SAC/Price, entrada, prazo, renda e taxa de referência de 11,5% a.a.; o site ressalva seguros, taxas bancárias e aprovação pelo banco. [4] | Facilita orçamento inicial; deve ser rotulado como estimativa, com premissas editáveis e ressalva proeminente. |
| Encomenda e alerta | O formulário coleta finalidade, tipo, bairros, orçamento máximo e quartos e informa aviso por WhatsApp quando surgir perfil compatível. [5] | Fluxo de demanda e notificação prometida; não prova entrega efetiva, taxa de conversão ou automação inteligente. |
| Favoritos | A página informa armazenamento dos favoritos no aparelho. [6] | Há intenção de retenção, mas sincronização entre dispositivos e CRM não são demonstradas. |
| Atendimento | Há WhatsApp, contato e agendamento de visita/proposta/dúvidas. [1][3][5] | Caminho humano observável; deve ser preservado e receber contexto da automação. |

### 2.2 Forças defensáveis

- **Integração da jornada:** descoberta, filtragem, comparação, financiamento, favorito, encomenda e contato aparecem no mesmo ecossistema público.
- **Localização e cobertura:** a proposta é local, com bairros e anúncios de Tangará da Serra; o site consultado informa 355 imóveis, número útil como fotografia de catálogo, não como promessa permanente. [1][2]
- **Explicabilidade como produto:** preço/m², comparáveis, premissas de financiamento e razões da recomendação podem ser expostos de modo mais claro que simples rótulos de “ótimo preço” ou “abaixo do m²”. [3][12]
- **Continuidade humano–máquina:** WhatsApp, visita e equipe podem receber resumo do pedido, imóveis vistos, orçamento e consentimento, reduzindo repetição sem substituir o corretor.
- **Base para agentes especializados:** o briefing já prevê regras e grafo; isso oferece uma direção de produto, mas só se torna diferencial após testes de precisão, cobertura, atualização, custo e segurança.

### 2.3 Lacunas que precisam ser fechadas

1. **Prova de funcionamento ponta a ponta:** não há auditoria independente nesta tarefa do repositório, dos agentes por regras/grafo, da qualidade dos 355 registros ou da entrega de alertas.
2. **Metodologia de comparação:** o site mostra sinais de preço/m², mas a evidência disponível é estreita e baseada em anúncios da própria imobiliária, pela área construída, com ressalva de não ser avaliação oficial. [3]
3. **Estado dos dados:** falta tornar visíveis data de atualização, disponibilidade, origem do anúncio, duplicidade, área usada no cálculo e motivo de exclusão de comparáveis.
4. **Persistência e consentimento:** favoritos locais não equivalem a conta sincronizada; alertas por WhatsApp precisam de consentimento, frequência, cancelamento e histórico do que foi enviado. [6]
5. **Transição para o humano:** é necessário registrar quando um agente interpretou a intenção, quais restrições foram aplicadas e por que o lead foi encaminhado a determinada pessoa.
6. **Separação entre estimativa e decisão:** financiamento, preço/m², “similaridade” e “valor estimado” devem aparecer como apoio à decisão, nunca como aprovação bancária, preço justo garantido ou laudo.

## 3. Comparação por segmento

### 3.1 Imobiliárias locais

| Concorrente | O que foi observado | Lacuna/oportunidade relativa para Guimarães/Imob_facil |
|---|---|---|
| **Lorenzi Imobiliária** | Atua localmente em compra, venda, locação e lançamentos; a busca consultada mostrou 59 resultados, filtros por finalidade, tipo, cidade/bairro, quartos, preço e área, ordenação, favoritos, corretores identificados, CRECI e WhatsApp contextualizado. A ficha mostra recomendações “Você também pode gostar”, sem critério publicado. [7] | Não tratá-la como sem busca ou contato digital. A oportunidade é oferecer comparação de preço/m² explicável, busca por bairro mais direta e continuidade entre encomenda, favoritos, agentes e contato. Não há evidência pública explícita de IA ou automação na amostra; isso não prova ausência interna. |
| **Blessed Imóveis** | A página consultada reporta 82 imóveis à venda e 24 para aluguel; há filtros residenciais, rurais e comerciais, atributos detalhados, WhatsApp/telefone, formulário de imóvel ideal e agendamento. [8] | Preservar a amplitude rural/comercial e o atendimento humano, acrescentando busca textual combinada com filtros, comparáveis transparentes, simulação, favoritos sincronizados opcionalmente e alertas consentidos. A ausência dessas funções nas páginas examinadas não prova inexistência fora do site. |
| **Vilar Imóveis** | O domínio solicitado e um domínio alternativo não permitiram auditar a experiência; a evidência disponível ficou limitada a Facebook e resultados indexados. [9] | Diferenciar por disponibilidade operacional, catálogo funcional, atualização e rastreabilidade. Não classificar recursos da Vilar como inexistentes por causa da indisponibilidade observada. |
| **Versare Imóveis** | Redes e resultado indexado posicionam a marca em venda, aluguel, regularização e avaliação de imóveis urbanos/rurais; o domínio informado não resolveu DNS e não houve preço público verificável na consulta. [10] | Diferenciar por catálogo acessível, filtros indexáveis, atualização e transparência metodológica; tratar “avaliação por perito” como autodeclaração comercial não verificada. |
| **Golin Imobiliária** | A listagem consultada mostrou 87 imóveis em seis páginas, busca estruturada detalhada, busca por código, páginas de bairros, venda/locação/avaliação/administração e contatos separados por área. O financiamento encaminha para simuladores externos de bancos; não foi observado comparativo próprio de preço/m². [11] | Busca natural sozinha não elimina a vantagem de filtros e operação local da Golin. O diferencial deve ser a combinação: filtros robustos + texto natural + comparação auditável + encomenda/alertas + encaminhamento contextual. |
| **RE/MAX TGA Imóveis** | Perfil local com 56 anúncios vinculados, mapa, favoritos, ordenação, telefone/e-mail e 13 corretores associados mais broker. Há rótulo “Ótimo Preço”, mas sem metodologia observada. [12] | A Guimarães pode combinar escala local e atendimento rápido com explicação de preço/m², razões dos similares e agentes de encaminhamento. Não comparar contagens sem deduplicar, harmonizar escopo e fixar a data. |

**Conclusão do segmento local.** A vantagem defensável não é “os outros não têm site”. Lorenzi, Blessed, Golin e RE/MAX já expõem descoberta, anúncios e contato; Blessed e Golin também mostram amplitude de categorias/serviços. [7][8][11][12] A Guimarães/Imob_facil deve ganhar em **coerência da decisão**: transformar pergunta, orçamento, localização, comparáveis, financiamento e atendimento em uma trilha explicável e mensurável.

### 3.2 Benchmark adjacente: automação para óticas

A ssOtica descreve o ssAgentes como atendimento inicial automatizado por IA via WhatsApp, com coleta de informações, triagem de intenção, dúvidas frequentes, confirmação/agendamento e transferência para humano com histórico; a página promocional também afirma disponibilidade contínua e resposta rápida. São alegações do fornecedor, não resultados medidos independentemente. [13] A ÓticaPro anuncia IA vendedora no WhatsApp, CRM, recuperação de contatos/orçamentos, campanhas, BI e assistente de recomendações, também com números comerciais que não foram verificados causalmente. [14]

Esses produtos **não são concorrentes imobiliários diretos**. Servem como referência de padrões de jornada:

- qualificar intenção antes de encaminhar;
- manter contexto no handoff humano;
- agendar e confirmar;
- fazer follow-up consentido;
- medir resposta, visita marcada, opt-out e correções;
- separar alegação promocional de resultado validado.

A oportunidade para Imob_facil é adaptar esses padrões ao imóvel: orçamento, bairros, tipo, quartos, vagas, finalidade, financiamento, imóvel específico e visita — sem copiar domínio, dados ou código de produto óptico.

## 4. Lacunas e diferenciais defensáveis

### 4.1 Matriz de claims

| Claim | Status | Formulação recomendada |
|---|---|---|
| “Temos 355 imóveis” | Observado na página consultada; dinâmico. [1][2] | “A vitrine consultada mostrava 355 imóveis em [data de atualização]”. |
| “Busca com IA” | Não comprovado apenas pelo campo de texto. [1][2] | “Busca em linguagem natural”; só usar “IA” após documentar modelo, avaliação e limites. |
| “Preço abaixo do mercado” | Não defensável como fato geral; comparação foi com anúncios próprios e não é avaliação oficial. [3] | “Comparação com a amostra de anúncios indicada, pela área informada; não é laudo nem preço de transação.” |
| “Financiamento aprovado” | Não defensável; o site ressalva que o banco aprova. [4] | “Simulação de parcela/renda com premissas de referência; aprovação e condições finais dependem do banco.” |
| “Alerta automático garantido” | Texto promete aviso, mas a execução não foi auditada. [5] | “O formulário informa que a equipe avisará por WhatsApp; monitorar entrega, opt-out e falhas.” |
| “Recomendação inteligente” | Similaridade/recomendações visíveis não revelam critério. [3][7] | Explicar atributos, restrições, amostra e data; evitar inferir IA. |
| “Agentes por regras e grafo” | Escopo fornecido, não auditado. | Liberar como claim somente após teste operacional, logs e indicadores publicados internamente. |

### 4.2 Diferenciação que pode ser sustentada

1. **Transparência local:** cada comparação deve mostrar fonte, data, amostra, área, filtros e limitações.
2. **Busca híbrida explicável:** texto livre para começar; filtros e regras duras para não retornar imóveis incompatíveis.
3. **Orçamento conectado ao catálogo:** parcela estimada e preço pedido apresentados lado a lado, com parâmetros editáveis e ressalvas.
4. **Encomenda verificável:** preferências estruturadas, status do pedido, frequência de alertas e histórico de correspondências.
5. **Grafo útil, não decorativo:** relacionar imóvel, bairro, faixa, características, demanda, corretor e evento, sempre com fonte e data.
6. **Handoff local:** encaminhar para corretor com resumo, intenção, imóvel, consentimento e próxima ação.
7. **Governança de claims:** separar “observado”, “calculado”, “declarado pelo site”, “contexto do briefing” e “resultado medido”.

## 5. Recomendações de agentes

As recomendações abaixo são desenho de produto. Não significam que os agentes já existam ou que produzam resultados comerciais.

### 5.1 Agente de preço e comparáveis

**Objetivo:** apoiar decisão com preço pedido e comparáveis, sem se apresentar como avaliador oficial.

**Entradas:** tipo, finalidade, bairro/geo, área construída, terreno, quartos, vagas, idade/estado quando disponível, data do anúncio, preço pedido e origem.

**Pipeline recomendado:**

1. validar campos e unidade de medida;
2. selecionar candidatos por tipo, finalidade, bairro/raio, faixa de área e recência;
3. deduplicar anúncios e excluir registros sem campos essenciais;
4. calcular mediana, quartis, faixa e preço/m² da amostra;
5. aplicar ajustes documentados e mostrar quais atributos alteraram a posição;
6. exibir tamanho da amostra, data, origem e confiança operacional;
7. permitir revisão humana para casos fora da cobertura.

**Saída:** “preço pedido observado”, “comparação com a amostra” e, se houver modelo validado, “estimativa” claramente separada. Não chamar a saída de valor de mercado, laudo ou aprovação. O repositório `ai-real-estate-assistant` é referência conceitual para CMA, comparáveis, ajustes, intervalo e relatório, mas o próprio briefing registra que seus valores são estimativas e que comparação lado a lado estava prevista como futura. [15]

**Guardrails:** mínimo de comparáveis, alerta de heterogeneidade, proteção contra leakage temporal, registro de versão e bloqueio de conclusão quando dados forem insuficientes.

### 5.2 Agente de similaridade e recomendação

**Objetivo:** sugerir imóveis, bairros e alternativas sem esconder o porquê.

**Camadas:**

- **Restrições duras:** finalidade, cidade, faixa máxima, quartos mínimos, financiamento, disponibilidade.
- **Similaridade estruturada:** tipo, bairro, áreas, atributos, faixa e estado.
- **Semântica opcional:** descrição e intenção textual, com embeddings versionados.
- **Grafo:** ligações imóvel–bairro–atributo–demanda–corretor–evento.
- **Diversidade:** evitar dez resultados quase idênticos; incluir alternativas próximas com explicação.

Cada resultado deve responder: “por que apareceu?”, “quais filtros foram atendidos?”, “qual diferença em relação ao pedido?”, “quando os dados foram atualizados?”. Gorse, Qdrant e Orama documentam padrões úteis de similaridade, filtros, geo e busca híbrida, mas nenhum substitui a modelagem imobiliária, os comparáveis e as regras do Imob_facil. [16][17][19]

### 5.3 Agente de bairro

**Objetivo:** orientar navegação e comparação territorial sem inventar fatos.

**Funções:**

- normalizar nomes e aliases de bairros;
- associar anúncios a bairro/geo com origem e confiança;
- produzir contagem, faixa, mediana e preço/m² por tipologia, sempre com data e amostra;
- explicar proximidade, raio e alternativa de bairro;
- gerar resumo textual somente a partir de dados aprovados e citar as fontes internas.

Não atribuir segurança, valorização, infraestrutura, qualidade de vida ou liquidez sem dados e fonte. O `ai-real-estate-assistant` demonstra uma direção de resumos de bairro e mapas, mas dados de demonstração/mock e ausência de enriquecimento imobiliário aberto não validam conteúdo local para o Imob_facil. [15]

### 5.4 Agente de monitoramento competitivo

**Objetivo:** acompanhar mudanças observáveis em sites e canais permitidos, não “vigiar” concorrentes de forma indiscriminada.

**Monitorar:** disponibilidade da URL, contagem exibida, novos/retirados anúncios, preço pedido, área, bairro, filtros, mensagens de financiamento, comparativos de preço/m², canais de contato e mudanças de posicionamento.

**Controles:** lista de fontes autorizadas, respeito a robots/ToS/rate limits, cache e identificação, nenhuma autenticação indevida, snapshots com data, diff revisado por humano, deduplicação e classificação “declaração do site” versus “cálculo próprio”.

**Saída:** boletim semanal com mudanças, evidência, impacto potencial e recomendação; não inferir conversão, estoque real ou resultado comercial a partir de uma página.

### 5.5 Agente para óticas

**Objetivo:** usar o benchmark para uma linha separada, se o produto realmente incluir óticas.

**Fluxo:** captar intenção, identificar se o cliente tem receita válida ou precisa de atendimento/exame, responder dúvidas aprovadas, agendar, registrar consentimento, transferir para humano e executar follow-up controlado. O padrão é inspirado nas descrições públicas de ssOtica e ÓticaPro, não copiado nem validado como resultado. [13][14]

**Separação obrigatória:** tenant, esquema, índices, prompts, permissões, políticas de retenção e painéis separados dos dados imobiliários. Receita e dados de saúde não devem entrar no mesmo grafo de imóveis. Manter a receita oftalmológica fora dos fluxos imobiliários e dos repositórios avaliados.

### 5.6 Agente para construtora

**Objetivo:** atender pré-venda e pós-venda de empreendimentos sem confundir unidade, estoque e condição comercial.

**Fluxo recomendado:**

1. capturar perfil, orçamento, entrada, prazo, tipologia e localização;
2. filtrar empreendimento/unidade por disponibilidade confirmada;
3. mostrar memorial comercial, fase, regras e data de atualização;
4. simular cenários financeiros com ressalvas;
5. agendar visita/stand e encaminhar a consultor;
6. registrar proposta, documentos solicitados e consentimento;
7. exigir confirmação humana antes de reservar, prometer condição ou afirmar aprovação.

O agente deve tratar estoque de construtora como domínio próprio, com versionamento de tabela, campanha e unidade; não reutilizar automaticamente o comparável de imóvel usado para revenda.

## 6. Decisões sobre repositórios

| Repositório | Decisão | Justificativa e uso permitido |
|---|---|---|
| `AleksNeStu/ai-real-estate-assistant` | **Estudar; não incorporar agora** | MIT compatível. Útil como referência para busca semântica, MMR, comparáveis/CMA, estimativas, previsões e resumos de bairro. Arquitetura Python/FastAPI/ChromaDB não é drop-in para TypeScript + Postgres/pgvector + graphology/Sigma; dados demo e APIs configuráveis não comprovam qualidade local. [15] |
| `gorse-io/gorse` | **Estudar; não incorporar agora** | Apache-2.0 compatível. Oferece recomendação genérica e similaridade, mas exige serviço Go e modelo próprio; não conhece preço, geo, bairro ou comparáveis. Só reavaliar com volume real de interações e caso comprovado de recomendação personalizada. [16] |
| `qdrant/qdrant` | **Estudar como alternativa; não incorporar agora** | Apache-2.0 compatível, com vetores, filtros, geo e cliente TS. Duplicaria indexação e operação ao lado de Postgres/pgvector sem benchmark de escala/latência que justifique. Reavaliar se limites concretos do pgvector forem demonstrados. [17] |
| `HKUDS/LightRAG` | **Estudar; não adotar no núcleo** | MIT compatível. Pode inspirar experimento isolado de Q&A documental, mas adiciona Python, segundo pipeline RAG e risco de duplicidade. Não substitui filtros, GIS, comparáveis ou cálculo determinístico. [18] |
| `OramaSearch/orama` | **Estudar UX/capacidades; não incorporar como datastore paralelo** | Apache-2.0 indicado nos arquivos consultados. Referência para facets, typo tolerance, híbrida e geo; mantém índice próprio e não integra nativamente à fonte Postgres/pgvector. Implementar as necessidades no stack existente ou provar vantagem por benchmark. [19] |
| `TonyAssi/product-recommendation` | **Recusar incorporação e cópia** | Não há licença declarada; não atende à política de licenças permitidas. Pode inspirar conceitualmente feedback visual, mas não importar código, dataset ou imagens. Implementar do zero somente se houver caso imobiliário validado. [20] |

**Regra de incorporação futura:** somente após revisão de licença/dependências, threat model, benchmark de qualidade/latência/custo, plano de sincronização, observabilidade, backup e decisão explícita sobre fonte de verdade. Preservar avisos e atribuições das licenças Apache/MIT/BSD/ISC/PostgreSQL quando aplicável.

## 7. Roadmap de 30/60/90 dias

### Dias 0–30 — Fundamentos, confiança e medição

- congelar o contrato de dados de anúncio: preço pedido, área, tipo, finalidade, bairro, geo, fonte, atualização, disponibilidade e ID deduplicado;
- instrumentar funil: busca, resultado, detalhe, favorito, encomenda, WhatsApp, visita, proposta, financiamento e fechamento informado;
- publicar rótulos de evidência: anúncio, cálculo, estimativa, comparação própria, declaração do site e contexto não auditado;
- revisar preço/m² atual com amostra, data, área, faixa/mediana e ressalva;
- implementar consentimento, opt-out, frequência e histórico de alertas;
- criar handoff humano com resumo da intenção e logs de decisão;
- desenhar holdout e congelar baseline antes de alterar ranking;
- fazer auditoria inicial de licenças, dependências, ToS, robots, fontes e retenção;
- manter ótica fora do grafo imobiliário e definir fronteira para construtora.

**Critério de saída:** baseline reproduzível, dashboards funcionando, claims aprovados e nenhuma automação sem trilha de auditoria.

### Dias 31–60 — Piloto controlado dos agentes imobiliários

- lançar agente de similaridade híbrida com restrições duras e explicações;
- lançar agente de preço em modo assistido, com revisão humana e bloqueio de baixa cobertura;
- lançar agente de bairro com contagens e comparáveis rastreáveis;
- conectar encomenda, favoritos, alerta e WhatsApp com consentimento;
- iniciar monitoramento competitivo apenas em fontes permitidas, com diff e revisão semanal;
- executar holdout em busca/ranking e alertas, estratificado por compra/locação, bairro, tipo e faixa;
- comparar qualidade de resultados e tempo de atendimento contra baseline;
- não liberar “IA”, “valor de mercado”, “automático” ou “garantido” em marketing sem evidência correspondente.

**Critério de saída:** qualidade mínima definida para cada agente, taxa de erro conhecida, opt-out controlado e correção humana operacional.

### Dias 61–90 — Escala, integração e novos verticais

- expandir ranking e comparáveis somente se o holdout mostrar benefício sem deteriorar guardrails;
- adicionar grafo para explicação de relações e encaminhamento por regras, com versionamento;
- conectar simulador, orçamento e encomenda em uma única linha de atendimento;
- testar piloto separado para óticas, se houver decisão comercial, com dados e prompts isolados;
- desenhar fluxo de construtora com estoque/unidade/campanha e aprovação humana;
- reavaliar Qdrant/Gorse/Orama somente com resultados do benchmark e custo operacional real;
- concluir revisão de ToS/licenças/privacidade e documentação de incidentes;
- publicar internamente scorecard de claims e relatório de métricas.

**Critério de saída:** agentes com métricas, logs, rollback, dono operacional e decisão explícita de continuar, ajustar ou desligar.

## 8. Métricas de vendas e testes holdout

### 8.1 Funil comercial

Medir por coorte, fonte e finalidade:

- **Descoberta:** taxa de busca que retorna resultado, zero-result rate, uso de filtros, profundidade de resultados e clique em detalhe.
- **Interesse:** detalhe → favorito, detalhe → WhatsApp, detalhe → encomenda e envio de pedido completo.
- **Atendimento:** tempo até primeira resposta, taxa de contato qualificado, taxa de handoff aceito, visita agendada e visita realizada.
- **Conversão:** proposta, aprovação documental informada, contrato/locação/venda registrada, valor e ciclo — sem atribuir causalidade automática ao agente.
- **Retenção:** retorno, reabertura de alerta, opt-out, reclamação, frequência de contato e imóveis ignorados.
- **Qualidade e segurança:** correção humana, falso positivo de compatibilidade, dado desatualizado, explicação ausente, incidente de acesso e custo por atendimento.

### 8.2 Métricas por agente

- **Preço:** erro absoluto e percentual contra um alvo claramente definido; preferir preço pedido observado quando não houver preço de fechamento; cobertura, intervalo calibrado, taxa de revisão e casos bloqueados por falta de dados.
- **Similaridade:** precisão@k por avaliação humana, cobertura, diversidade, clique, visita e taxa de “não se aplica”.
- **Bairro:** completude de fonte/data, factualidade revisada, consistência de contagens e taxa de correção.
- **Alertas:** entrega, abertura/clique, visita/proposta assistida, opt-out, duplicidade e atraso.
- **Monitor competitivo:** disponibilidade de fonte, recall de mudanças conhecidas, falsos positivos, tempo de detecção e evidência preservada.
- **Handoff:** resumo suficiente, tempo de aceite, repetição de perguntas, resolução e avaliação do corretor.

### 8.3 Desenho de holdout

1. Definir uma **unidade de randomização** por sessão, lead ou pedido; não alternar tratamento no meio da mesma jornada.
2. Manter grupo controle com busca/ranking/alerta atual e grupo tratamento com agente; começar com 80/20 ou 90/10, sujeito à avaliação de risco.
3. Estratificar por compra versus locação, bairro, tipo, faixa de preço, origem e dispositivo; registrar exposição real.
4. Congelar versões de dados, prompts, modelo, regras e ranking; evitar que o mesmo imóvel ou lead vaze entre treino, ajuste e avaliação.
5. Definir primária antes do lançamento: por exemplo, contato qualificado por sessão ou visita agendada por lead entregue; não escolher depois do resultado.
6. Definir guardrails: opt-out, reclamações, resposta incorreta, dado desatualizado, custo, tempo de resposta e correções do corretor.
7. Usar split temporal e, para preço, separar propriedades/endereços para impedir memorização; nunca tratar preço pedido como verdade de mercado.
8. Encerrar ou reverter automaticamente se guardrails cruzarem limiar pré-definido.
9. Relatar intervalo de incerteza, tamanho da amostra, exclusões e perdas; não usar um aumento observado como prova causal sem desenho e análise adequados.

## 9. LGPD, licenças e Termos de Uso

### 9.1 LGPD e governança operacional

- mapear dados coletados em formulário, favoritos, WhatsApp, financiamento, visita, proposta, documentos, receita médica e CRM;
- definir finalidade, base legal aplicável, controlador/operadores e responsável interno antes de ativar cada agente; validar com jurídico/encarregado;
- coletar somente o necessário, separar dados de saúde/ótica, restringir acesso por tenant e aplicar retenção e eliminação documentadas;
- explicar ao usuário quando há automação, quais dados foram usados, como cancelar alertas e como falar com humano;
- registrar consentimento e opt-out de WhatsApp; não disparar mensagem fora da finalidade ou frequência informada;
- criptografar em trânsito/repouso, proteger secrets, limitar logs e remover dados sensíveis de prompts e telemetria;
- permitir correção, revisão humana e tratamento de incidentes; manter trilha de acesso, decisão, versão de modelo e fonte;
- testar prompt injection, vazamento entre imóveis/tenants, inferência de orçamento, exposição de documentos e respostas sobre crédito/saúde;
- submeter novos fluxos a avaliação de impacto e revisão humana antes de produção.

### 9.2 Licenças de software e ativos

- manter inventário de dependências, versão, licença e avisos de atribuição;
- MIT, Apache-2.0 e licenças permitidas no briefing não dispensam preservação de copyright, NOTICE e licença aplicável;
- não incorporar `product-recommendation`: a ausência de LICENSE torna o uso/cópia/derivação não autorizado de forma clara. [20]
- revisar dependências transitivas, modelos, datasets, imagens, mapas, SDKs e fontes de embedding separadamente;
- preferir reimplementação de ideias a copiar código incompatível; para qualquer port, fazer revisão de compatibilidade e obrigações;
- manter a receita oftalmológica isolada e não misturar dados ou ativos com o domínio imobiliário.

### 9.3 Termos de Uso, robots e monitoramento competitivo

- monitorar somente páginas públicas e fontes cujo uso automatizado seja permitido;
- respeitar Terms of Service, robots.txt quando aplicável, limites de requisição, autenticação, copyright e restrições de redistribuição;
- armazenar apenas o necessário para evidenciar uma mudança, com timestamp e URL; oferecer remoção quando juridicamente aplicável;
- não contornar bloqueios, CAPTCHA, login, paywall ou controles técnicos;
- revisar diariamente erros de coleta e evitar transformar indisponibilidade de um site em alegação de ausência de capacidade;
- registrar se o dado é declaração comercial, cálculo próprio ou inferência, e nunca apresentar snapshot como estoque atual garantido.

## 10. Limitações e ressalvas

- As contagens de Guimarães (355), Lorenzi (59), Blessed (82 venda/24 aluguel), Golin (87) e RE/MAX (56) são números mostrados em momentos e páginas específicas; não são auditoria de estoque, qualidade, unicidade ou conversão. [1][7][8][11][12]
- Preços publicados são preços pedidos; parcelas são estimativas; nenhum dado apresentado comprova preço final, transação, aprovação de crédito ou valor de mercado. [3][4][12]
- Comparações de preço/m² da Guimarães usam amostra da própria imobiliária e são explicitamente não oficiais; não devem ser apresentadas como avaliação independente. [3]
- Busca textual, recomendações, WhatsApp e alertas não provam IA, automação ponta a ponta ou causalidade comercial.
- A indisponibilidade observada em Vilar e Versare limita a comparação; não permite concluir que recursos não existam fora das páginas acessadas. [9][10]
- Recursos internos, qualidade dos dados, eficácia dos agentes por regras/grafo e operação do repositório Imob_facil não foram auditados nesta tarefa.
- ssOtica e ÓticaPro são benchmarks de automação em óticas, não concorrentes imobiliários diretos; alegações de desempenho permanecem alegações dos fornecedores. [13][14]
- Repositórios públicos mudam; versões, tags, dependências e licenças devem ser reconferidas antes de qualquer incorporação. O estudo fornecido não substitui revisão jurídica, de segurança ou de engenharia.

## References

[1] Guimarães, página inicial: https://nossaguimaraes.kytto.com.br/  
[2] Guimarães, listagem de imóveis: https://nossaguimaraes.kytto.com.br/imoveis  
[3] Guimarães, anúncio CA2623: https://nossaguimaraes.kytto.com.br/imovel/casa-venda-parque-do-bosque-tangara-da-serra-ca2623  
[4] Guimarães, financiamento: https://nossaguimaraes.kytto.com.br/financiamento  
[5] Guimarães, encomenda de imóvel: https://nossaguimaraes.kytto.com.br/encomendar  
[6] Guimarães, favoritos e privacidade: https://nossaguimaraes.kytto.com.br/favoritos ; https://nossaguimaraes.kytto.com.br/privacidade  
[7] Lorenzi Imobiliária, páginas oficiais: https://www.lorenziimoveis.com/ ; https://www.lorenziimoveis.com/imoveis ; https://www.lorenziimoveis.com/imovel?slug=casa-lz0073 ; https://play.google.com/store/apps/details?id=com.lorenziimoveis.app&hl=pt_BR  
[8] Blessed Imóveis, páginas oficiais: https://www.blessedimoveis.com.br/ ; https://www.blessedimoveis.com.br/venda/ ; https://www.blessedimoveis.com.br/aluguel/ ; https://www.blessedimoveis.com.br/imovel/apartamento-residencial-de-2-quartos-para-aluguel-no-jardim-acacia/237  
[9] Vilar Imóveis, fontes consultadas: https://vilarimoveis.com/ ; https://www.facebook.com/vilarimoveis/ ; https://www.vilarimobiliaria.com/  
[10] Versare Imóveis, fontes consultadas: https://versaremoveistga.com.br/ ; https://www.instagram.com/versare_imoveis/ ; https://www.facebook.com/versaremoveistga/  
[11] Golin Imobiliária, páginas oficiais: https://www.golinimobiliaria.com.br/ ; https://www.golinimobiliaria.com.br/buscar ; https://www.golinimobiliaria.com.br/financiamento ; https://www.golinimobiliaria.com.br/contato  
[12] RE/MAX TGA Imóveis, perfil e anúncio: https://www.remax.com.br/pt-br/escritorios/mato-grosso/tangara-da-serra-centro/remax-tga-imoveis/72238 ; https://www.remax.com.br/listings?OfficeID=72238&TransactionTypeUID=-1&ListingClass=-1 ; https://www.remax.com.br/pt-br/imoveis/casa/venda/tangara-da-serra/s-n-rua-vereador-ramon-sanches-marques/722381026-11  
[13] ssOtica, agente e planos: https://ssotica.com.br/blog/agente-de-ia-para-otica-atenda-e-agende-clientes-no-automatico/ ; https://promo.ssotica.com.br/lp-trial-ssagentes ; https://ssotica.com.br/planos-e-precos/  
[14] ÓticaPro, produto e posicionamento: https://www.otica.pro/sobre-nos ; https://otica.pro/  
[15] `ai-real-estate-assistant`, README, API e releases: https://github.com/AleksNeStu/ai-real-estate-assistant/blob/dev/README.md ; https://api.github.com/repos/AleksNeStu/ai-real-estate-assistant ; https://github.com/AleksNeStu/ai-real-estate-assistant/releases ; https://github.com/AleksNeStu/ai-real-estate-assistant/blob/dev/apps/api/api/routers/cma.py  
[16] Gorse, repositório, licença e documentação: https://github.com/gorse-io/gorse ; https://raw.githubusercontent.com/gorse-io/gorse/master/LICENSE ; https://gorse.io/docs/concepts/recommenders/item-to-item.html ; https://gorse.io/docs/api/restful-api.html  
[17] Qdrant, repositório, licença e documentação: https://github.com/qdrant/qdrant ; https://github.com/qdrant/qdrant/blob/master/LICENSE ; https://qdrant.tech/documentation/concepts/payload/ ; https://qdrant.tech/documentation/search/search/ ; https://qdrant.tech/documentation/search/explore/  
[18] LightRAG, repositório, licença e documentação: https://github.com/HKUDS/LightRAG ; https://github.com/HKUDS/LightRAG/blob/main/LICENSE ; https://github.com/HKUDS/LightRAG/blob/main/README.md ; https://github.com/HKUDS/LightRAG/blob/main/docs/LightRAG-API-Server.md  
[19] Orama, repositório, licença e documentação: https://github.com/OramaSearch/orama ; https://raw.githubusercontent.com/OramaSearch/orama/main/LICENSE.md ; https://docs.orama.com/docs/orama-js/search/vector-search ; https://docs.orama.com/docs/orama-js/search/geosearch  
[20] `product-recommendation`, repositório, licença e código consultado: https://github.com/TonyAssi/product-recommendation ; https://api.github.com/repos/TonyAssi/product-recommendation/contents/LICENSE ; https://github.com/TonyAssi/product-recommendation/blob/main/README.md  
[21] Briefing do projeto Imob_facil fornecido pelo solicitante: escopo, resultados estruturados e decisões de licença; **sem URL e não auditado independentemente**.
