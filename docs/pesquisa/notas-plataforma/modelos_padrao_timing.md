# Modelos de padrão de cliente, timing de compra e next-best-action (NBA) — métodos e ferramentas open source (out/2026)

Escopo: grupo multi-negócio (imobiliária, óticas, construtora) que vai construir um SaaS próprio em Postgres/BigQuery + Python/TypeScript no GCP. Pergunta central: "quem vai comprar o quê, quando, e por qual oferta e canal".

Método de verificação de licença: arquivo LICENSE lido direto de raw.githubusercontent.com e metadados do PyPI (pypi.org/pypi/<pkg>/json). Estrelas e data do último push vêm da API do ecosyste.ms (espelho de metadados do GitHub), consultada em 21/10/2026. A API do GitHub (gh) estava bloqueada nesta sessão, então as estrelas são do ecosyste.ms e podem ter alguns dias de atraso.

---

## 1. Timing de compra: sobrevivência, BTYD (BG/NBD, Pareto/NBD), Gamma-Gamma e CLV — o que serve para casa e o que serve para óculos

### Takeaway
Para recompra recorrente e não contratual (óculos/lentes a cada 1–2 anos, reformas, manutenção), os modelos BTYD (BG/NBD, Pareto/NBD e MBG/NBD, mais Gamma-Gamma para valor) do PyMC-Marketing (Apache-2.0, ativo) são o padrão. Para eventos raros e de alto valor (compra ou venda de imóvel, contratação de obra), BTYD quase não tem sinal (de 0 a 1 transação por cliente), e o certo é tratar como tempo até o evento: Cox/AFT no lifelines (MIT), modelos de sobrevivência com GBM (XGBoost AFT, pycox BSD-2) ou um classificador "vai converter em N dias" com LightGBM/XGBoost. O scikit-survival é **GPL-3.0** e fica fora.

### Cited Findings
- O BG/NBD (Fader, Hardie & Lee, *Marketing Science*, 2005) é uma alternativa ao Pareto/NBD com uma "pequena variação" na história comportamental. É muito mais simples de estimar (dá até no Excel) e, numa ampla variedade de contextos de compra, os dois produzem resultados muito parecidos. — [Penn Repository: "Counting Your Customers" the Easy Way](https://repository.upenn.edu/marketing_papers/282/)
- Modelos de CLV no PyMC-Marketing:
  - BG/NBD (não contratual, contínuo). Clientes sem recompra recebem P(vivo)=1, uma peculiaridade do `BetaGeoModel`.
  - Pareto/NBD (não contratual, contínuo). Aceita covariáveis e é sugerido quando os clientes sem recompra importam.
  - Shifted Beta-Geometric (contratual, discreto). Aceita coortes e covariáveis.
  - BG/BB (contratual, discreto).
  - MBG/NBD. Assume que quem não recomprou continua ativo.
  - Gamma-Gamma (valor monetário). Exige ao menos 1 recompra e assume que não há relação entre valor monetário e frequência. O notebook verifica isso com correlação de Pearson < 0,3; no CDNOW deu ~0,05.
  — [PyMC-Marketing CLV Quickstart](https://www.pymc-marketing.io/en/latest/notebooks/clv/clv_quickstart.html)
- O PyMC-Marketing também traz MMM, Customer Choice (escolha discreta, MaxDiff, BLP bayesiano), Bass Diffusion e "Predicted Incrementality by Experimentation (PIE)". — [README pymc-marketing](https://github.com/pymc-labs/pymc-marketing)
- O `lifetimes` está arquivado: "This codebase has moved to 'archived-mode'. We won't be adding new features, improvements, or even answering issues". O próprio README indica o PyMC-Marketing como sucessor. Última versão no PyPI: 0.11.3 (06/07/2020). Repo arquivado, último push em 28/06/2024, ~1,48k estrelas. — [README lifetimes](https://github.com/CamDavidsonPilon/lifetimes); [PyPI lifetimes](https://pypi.org/project/lifetimes/)
- O fork `btyd` declara "Apache 2.0" no campo de licença do PyPI, mas o classificador diz "Other/Proprietary License". A última versão é a 0.1b3, de 08/11/2022, ou seja, beta abandonado. — [PyPI btyd](https://pypi.org/project/btyd/)
- O scikit-survival (Random Survival Forest, Cox com penalização, GBM de sobrevivência) é **GPL-3.0**. O arquivo COPYING é "GNU GENERAL PUBLIC LICENSE Version 3" e o PyPI declara `GPL-3.0-or-later` (v0.28.0, 05/07/2026). Está ativo: ~1,3k estrelas, push em 12/10/2026. **Excluído.** — [COPYING scikit-survival](https://github.com/sebp/scikit-survival/blob/master/COPYING); [PyPI scikit-survival](https://pypi.org/project/scikit-survival/)
- O lifelines (Kaplan-Meier, Cox PH, AFT Weibull/LogNormal/LogLogistic, covariáveis variando no tempo) é MIT. Versão 0.30.3 de 05/03/2026, ~2,6k estrelas, último push em 07/03/2026. Ritmo de manutenção baixo, mas não está arquivado. — [LICENSE lifelines](https://github.com/CamDavidsonPilon/lifelines/blob/master/LICENSE); [PyPI](https://pypi.org/project/lifelines/)
- O pycox (DeepSurv, DeepHit, CoxTime, redes neurais de sobrevivência) é BSD-2-Clause, com última versão 0.3.0 em 04/09/2024 (parado). O auton-survival (CMU) é MIT, com última versão 0.1.0 em 10/2023 (parado). — [LICENSE pycox](https://github.com/havakv/pycox/blob/master/LICENSE); [LICENSE auton-survival](https://github.com/autonlab/auton-survival/blob/master/LICENSE)
- O xgbse (XGBoost Survival Embeddings, da Loft, uma proptech brasileira) teve a última versão 0.3.3 em 10/2024. A licença não aparece nos metadados do PyPI e o LICENSE não foi encontrado no raw. **Não verificado.** — [PyPI xgbse](https://pypi.org/project/xgbse/)
- julianspaeth/random-survival-forest: MIT, só ~65 estrelas (projeto pequeno). — dados do ecosyste.ms (repo [julianspaeth/random-survival-forest](https://github.com/julianspaeth/random-survival-forest))

### Inferences
- **Óticas**: o ajuste é muito bom. Há recompra observável, ciclo aproximadamente regular (receita/grau, troca de armação, lentes de contato com reposição frequente) e muitos clientes. Ordem sugerida: (a) BG/NBD ou Pareto/NBD com covariáveis para P(ativo) e o número esperado de compras em 12 meses; (b) Gamma-Gamma para o ticket; (c) como os ciclos são quase periódicos (validade da receita, por exemplo), um modelo de tempo até a próxima compra (AFT Weibull no lifelines ou `survival:aft` do XGBoost) com features como "dias desde o último exame" costuma captar a regularidade melhor que o BG/NBD, que assume compras Poisson sem memória. Lentes de contato com plano de reposição se comportam como contrato, e aí vale o sBG.
- **Imobiliária e construtora**: compra de casa ou contratação de obra é um evento quase único por cliente. BTYD não identifica parâmetros individuais. O melhor é modelar como "evento-gatilho": tempo até o próximo negócio (Cox ou AFT, com covariáveis variando no tempo como mudança familiar, fim de aluguel, crescimento de renda, visitas ao site e simulações de financiamento), ou um classificador de horizonte fixo (P(converter em 90/180 dias)) com LightGBM/XGBoost. Em imóveis, o lead está mais para um funil (lead → visita → proposta → contrato) do que para uma recompra. Um modelo de sobrevivência por etapa do funil ou de "hazard de conversão" é mais útil.
- **Entre os negócios**, um mesmo cliente que comprou imóvel ou obra é um gatilho natural para venda cruzada. A probabilidade de "compra de móveis, reforma ou óculos nos 6–12 meses seguintes" vira feature de propensão (ver seção 2).
- O XGBoost (Apache-2.0) tem objetivos nativos `survival:cox` e `survival:aft`, o que permite usar a mesma pilha de GBM para propensão e timing, sem depender de biblioteca GPL. (Conhecimento da documentação do XGBoost, não verificado nesta sessão.)

### Gaps
- Não encontrei estudo público comparando BG/NBD e sobrevivência especificamente em ótica. A afirmação sobre a regularidade dos ciclos de troca de óculos é inferência.
- Licença do xgbse não verificada.
- Não confirmei nesta sessão as funcionalidades mais recentes de CLV do PyMC-Marketing 1.2.0 (09/2026) além das listadas no quickstart.

---

## 2. Propensão, churn, uplift e causal, recomendação e cross-sell, segmentação

### Takeaway
O núcleo prático é um classificador de propensão por (cliente × produto × horizonte) com LightGBM, XGBoost ou CatBoost (todos permissivos e muito ativos), mais modelos de uplift (CausalML, Apache-2.0; EconML, MIT) para decidir quem contatar, e não só quem compra. A evidência pública mais forte de ganho vem de uplift em Uber e Booking.com. Para cross-sell entre os negócios, com poucos itens e alto valor, a propensão multi-rótulo com GBM costuma bastar. Recomendadores como implicit (MIT) e microsoft/recommenders (MIT) entram quando o catálogo cresce (armações, imóveis do estoque).

### Cited Findings
- **CausalML (Uber)**: Apache-2.0 (LICENSE: "Copyright 2019 Uber Technology, Inc. Licensed under the Apache License, Version 2.0"). v0.18.0 de 12/10/2026, ~6,0k estrelas, ativo. — [LICENSE causalml](https://github.com/uber/causalml/blob/master/LICENSE); [PyPI](https://pypi.org/project/causalml/)
- O paper do CausalML (Chen, Harinen, Lee, Yung, Zhao, Uber) descreve 8 algoritmos de uplift (Uplift Random Forests, R-learner, meta-learners com múltiplos tratamentos). Uma análise interna da Uber indicou que "targeting only 30% of users with uplift modeling could achieve the same increase in conversion" que oferecer a promoção a todos. Os detalhes do experimento não foram publicados. — [arXiv 2002.11631](https://ar5iv.arxiv.org/html/2002.11631)
- **Booking.com, "Free Lunch! Retrospective Uplift Modeling for Dynamic Promotions Recommendation within ROI Constraints"**: trata a alocação de promoções (upgrade, refeição grátis, transfer) como um problema da mochila sob restrição de ROI não negativo. A estimativa retrospectiva usa só os compradores, com modelos XGBoost treinados em mais de 100 milhões de interações e validação cruzada temporal mais calibração dinâmica. Comparado com Two-Models e Transformed Outcome, o resumo relata aumento significativo do objetivo em RCTs online dentro das restrições financeiras. Os números exatos não foram extraídos. — [arXiv 2008.06293](https://ar5iv.labs.arxiv.org/html/2008.06293)
- **EconML (PyWhy/Microsoft)**: MIT. v0.17.0 de 31/07/2026, ~4,8k estrelas, ativo. — [LICENSE EconML](https://github.com/py-why/EconML/blob/main/LICENSE); [PyPI](https://pypi.org/project/econml/)
- **DoWhy**: MIT. v0.14 de 08/11/2025, ~8,4k estrelas, push em 20/10/2026. — [PyPI dowhy](https://pypi.org/project/dowhy/)
- **scikit-uplift**: o LICENSE é MIT, mas a última versão é a 0.5.1 (11/08/2022) e o último push foi em 10/2023. ~814 estrelas. Está **efetivamente sem manutenção**, mas ainda serve para métricas de uplift (Qini, uplift@k). — [LICENSE scikit-uplift](https://github.com/maks-sh/scikit-uplift/blob/master/LICENSE); [PyPI](https://pypi.org/project/scikit-uplift/)
- pylift: última versão 0.1.5 em 12/2019. Abandonado. — [PyPI pylift](https://pypi.org/project/pylift/)
- **LightGBM**: MIT ("The MIT License (MIT) Copyright (c) Microsoft Corporation"). O repositório mudou para `lightgbm-org/LightGBM` (URLs do projeto no PyPI). v4.7.0 de 18/07/2026. — [LICENSE LightGBM](https://github.com/lightgbm-org/LightGBM/blob/master/LICENSE); [PyPI lightgbm](https://pypi.org/project/lightgbm/)
- **XGBoost**: Apache-2.0, v3.4.1 de 15/08/2026, ~28,9k estrelas. **CatBoost**: Apache-2.0, v1.2.10 de 02/2026, ~9,1k estrelas, push em 16/10/2026. — [PyPI xgboost](https://pypi.org/project/xgboost/); [PyPI catboost](https://pypi.org/project/catboost/)
- **SHAP** (explicabilidade dos scores): MIT, v0.54.1 de 16/10/2026. **Optuna** (tuning): MIT, v5.0.0 de 09/2026. — [PyPI shap](https://pypi.org/project/shap/); [PyPI optuna](https://pypi.org/project/optuna/)
- **Recomendação**:
  - recommenders-team/recommenders (antes microsoft/recommenders): MIT, ~22k estrelas, push em 19/10/2026, mas a última versão no PyPI é a 1.2.1, de 12/2024.
  - implicit (ALS/BPR para feedback implícito): MIT, v0.7.3 de 05/2026, ~3,8k estrelas.
  - LightFM (híbrido com features de usuário e item, bom para cold start): o LICENSE é **Apache-2.0**, mas o PyPI diz "MIT"; última versão 1.17 em 03/2023 (parado).
  - RecBole: MIT, v1.2.1 de 02/2025.
  - TorchRec: BSD-3, ativo.
  — [LICENSE recommenders](https://github.com/recommenders-team/recommenders/blob/main/LICENSE); [PyPI implicit](https://pypi.org/project/implicit/); [LICENSE lightfm](https://github.com/lyst/lightfm/blob/master/LICENSE); [PyPI lightfm](https://pypi.org/project/lightfm/); [PyPI recbole](https://pypi.org/project/recbole/)
- **Previsão de demanda e séries** (agregado por loja/empreendimento):
  - sktime: BSD-3, v1.2.0 de 09/2026, ~10k estrelas.
  - darts: Apache-2.0, v0.48.1 de 16/10/2026, ~9,5k estrelas.
  - statsforecast (Nixtla): Apache-2.0, v2.1.1 de 07/2026.
  — [LICENSE sktime](https://github.com/sktime/sktime/blob/main/LICENSE); [LICENSE darts](https://github.com/unit8co/darts/blob/master/LICENSE); [PyPI statsforecast](https://pypi.org/project/statsforecast/)
- **Segmentação**: o scikit-learn (BSD-3, v1.9.1 de 09/2026) cobre K-means, GMM, HDBSCAN e outros. — [PyPI scikit-learn](https://pypi.org/project/scikit-learn/)

### Inferences
- **Desenho da propensão**: tabela de treino com um ponto de corte temporal (snapshot em t, rótulo = comprou o produto P em (t, t+H]), uma linha por cliente × snapshot, com features de RFM por negócio, recência de interações (WhatsApp, site, visitas), eventos de vida e saídas dos modelos BTYD e de sobrevivência como features. A validação cruzada deve ser temporal, como no Booking. Evite vazamento de dados.
- **Uplift só faz sentido com dados de tratamento aleatorizado** (grupo de controle). A recomendação prática é reservar desde o dia 1 um holdout aleatório de 5–10% em cada campanha. Sem isso, CausalML e EconML viram propensão disfarçada.
- **Segmentação**: RFM por negócio (quantis) para operação e relatórios. Clusters (K-means/GMM sobre RFM + CLV + embeddings) para criar personas. Embeddings de cliente (por exemplo, do ALS do implicit ou de texto de interações via Vertex AI embeddings) para similaridade e cross-sell.
- **Cross-sell entre negócios**: com poucos "produtos" de alto valor (imóvel, obra, reforma, óculos, lentes), um GBM multi-alvo (um modelo por produto) é mais robusto e explicável do que um recomendador colaborativo. O implicit e o LightFM entram para catálogos maiores (armações, unidades do estoque imobiliário).

### Gaps
- Não encontrei estudo público e independente de uplift ou propensão em varejo óptico.
- Números finais do experimento do Booking não extraídos (o texto foi cortado antes da seção de resultados).

---

## 3. Motor de next-best-action: scores + regras + limites de contato + canal; bandits contextuais; LLM usando scores como ferramenta

### Takeaway
O padrão de mercado (Pega CDH e similares) é um pipeline em etapas: **elegibilidade → aplicabilidade/adequação (regras de negócio e LGPD/consentimento) → políticas de contato (limites de frequência e supressão) → arbitragem/priorização (propensão × valor × alavancas de negócio) → escolha de canal e horário**. Os bandits contextuais (Vowpal Wabbit BSD-3, MABWiser Apache-2.0, contextualbandits BSD-2, OBP Apache-2.0 para avaliação off-policy) entram para aprender qual oferta, canal e horário funcionam melhor por contexto. O LLM deve consumir os scores via ferramentas (function calling ou MCP), nunca "chutar" propensões.

### Cited Findings
- No Pega, a arbitragem acontece depois das regras de engagement policy, porque "After applying engagement policy rules, a customer may still qualify for more than one action". A arbitragem pondera as necessidades do cliente contra objetivos de negócio e prioriza ações "using AI alone and using AI together with business levers". Esse módulo da Pega Academy está arquivado. — [Pega Academy, Arbitrating between actions](https://academy.pega.com/pt-br/module/arbitrating-between-actions/v3)
- Release notes do Pega CDH falam em "Increased flexibility and accuracy for next-best-action arbitration". — [Pega docs](https://docs.pega.com/pega-customer-decision-hub-financial-services-85-release-notes/85/increased-flexibility-and-accuracy-next-best-action-arbitration)
- **Amazon, "Contextual Multi-Armed Bandits for Causal Marketing"** (Sawant, Namballa, Sadagopan, Nassif): bandit contextual que otimiza o efeito causal (incremental) em vez do resultado bruto, com Thompson sampling, contrafactuais a partir de registros históricos semelhantes e avaliação off-policy em logs. O paper só traz experimentos offline preliminares (moda), sem números. — [arXiv 1810.01859](https://ar5iv.labs.arxiv.org/html/1810.01859)
- **Vowpal Wabbit** (bandits contextuais, `--cb_explore_adf`): BSD-3-Clause, v9.11.9 de 27/09/2026, ~8,7k estrelas, push em 15/10/2026. — [LICENSE VW](https://github.com/VowpalWabbit/vowpal_wabbit/blob/master/LICENSE); [PyPI vowpalwabbit](https://pypi.org/project/vowpalwabbit/)
- O serviço gerenciado da Microsoft baseado em VW, o **Azure AI Personalizer**, foi anunciado para aposentadoria em **1º de outubro de 2026** (título do anúncio oficial; o conteúdo da página não carregou). Isso reforça a ideia de rodar VW auto-hospedado e não depender de SaaS. — [Azure Updates](https://azure.microsoft.com/en-ca/updates/ai-services-personalizer-will-be-retired-on-1-october-2026/)
- **MABWiser** (Fidelity): Apache-2.0, v2.7.4 de 08/2024, ~294 estrelas (manutenção lenta). **contextualbandits** (David Cortes): BSD-2, v0.3.30 de 02/2026. **Open Bandit Pipeline** (`obp`, ZOZO, avaliação off-policy): Apache-2.0, v0.5.7 de 04/2023 (parado, mas útil). **River** (ML online): BSD-3, v0.26.1 de 08/2026, ~6,1k estrelas. — [LICENSE mabwiser](https://github.com/fidelity/mabwiser/blob/master/LICENSE); [LICENSE contextualbandits](https://github.com/david-cortes/contextualbandits/blob/master/LICENSE); [LICENSE zr-obp](https://github.com/st-tech/zr-obp/blob/master/LICENSE); [LICENSE river](https://github.com/online-ml/river/blob/main/LICENSE)
- Artigos de fornecedores (Braze) e uma case da Sigmoid ("7% sales uplift using 1:1 personalized email marketing", QSR) existem, mas são material de marketing, não estudos independentes. — [Braze](https://www.braze.com/resources/articles/contextual-bandits); [Sigmoid](https://sigmoid.com/case-studies/qsr-personalized-marketing)

### Inferences
- **Arquitetura recomendada** (inferência a partir do padrão Pega e dos papers):
  1. **Feature/score store** (BigQuery) com scores em lote diários: P(compra produto X em H dias), CLV, P(ativo), uplift por tratamento e risco de churn.
  2. **Catálogo de ações/ofertas** no Postgres, com regras de elegibilidade (por exemplo, "lentes só se a receita tiver mais de 10 meses", "imóvel só na faixa de renda compatível com o financiamento") e consentimento LGPD por canal.
  3. **Políticas de contato**: no máximo N contatos por semana somando os 3 negócios, cooldown por oferta recusada, horário de silêncio e supressão depois de reclamação.
  4. **Arbitragem**: priority = P(resposta | ação) × valor esperado (margem × CLV incremental) × alavanca de negócio. Se houver uplift, troque P(resposta) por uplift. Uma forma comum, inspirada no Pega, é "propensão × contexto × valor × alavanca"; a fórmula exata do Pega não foi verificada nesta sessão.
  5. **Canal e horário**: bandit contextual (VW) entre {WhatsApp, e-mail, ligação do corretor, SMS} × {janela de horário}, com exploração epsilon pequena e logging de probabilidades para avaliação off-policy (OBP).
  6. **Aprendizado**: o resultado (conversão) volta para o retreino.
- **LLM ou agentes** (stack de Vertex AI/Gemini): o agente chama ferramentas determinísticas (`get_customer_scores(customer_id)`, `get_next_best_actions(customer_id, channel)`, `check_contact_policy(...)`), que devolvem scores, explicações SHAP e a ação escolhida. O LLM redige a mensagem e conversa, mas não decide sozinho quem contatar nem inventa probabilidades. Isso também facilita a auditoria (LGPD, art. 20: revisão de decisões automatizadas).
- Para uma equipe pequena, comece com regras + propensão GBM + arbitragem simples. Bandits e uplift entram depois que houver volume e holdouts.

### Gaps
- Não obtive a fórmula oficial de prioridade do Pega CDH (a página atual da Academy falhou no fetch).
- Não há estudo público robusto de bandits para timing de contato em imóveis ou óticas.
- Não encontrei um repositório open source maduro de "motor de NBA completo" com licença permissiva. O que existe são componentes, então o motor de arbitragem tende a ser código próprio (TypeScript/tRPC ou Python).

---

## 4. Resolução de entidades / cliente 360, feature store e MLOps para equipe pequena

### Takeaway
Splink (MIT, ativo, backends DuckDB/Spark/Postgres) é a escolha clara para unificar o mesmo cliente entre os 3 negócios (CPF nem sempre presente, nomes e telefones com variação). Feast (Apache-2.0) é a feature store permissiva viável; Hopsworks e Featureform ficam fora por licença. MLflow (Apache-2.0) para registro de modelos e Evidently (Apache-2.0) ou NannyML (Apache-2.0) para monitoramento de drift. Zingg (AGPL) está excluído.

### Cited Findings
- **Splink**: linkage probabilístico (Fellegi-Sunter, ajuste por frequência de termos, fuzzy matching), "capable of linking a million records on a laptop in approximately one minute", com Spark para mais de 100 milhões de registros. Backends: DuckDB, Spark, PostgreSQL (`pip install 'splink[postgres]'`) e SQLite. Usado por ONS (Censo 2021), NHS England, Australian Bureau of Statistics (National Linkage Spine 2024), Destatis, EMA e US Defense Health Agency. A ONG Marie Curie usou para o "single customer view" de captação. — [Splink docs](https://moj-analytical-services.github.io/splink/index.html); [README splink](https://github.com/moj-analytical-services/splink)
- O LICENSE do Splink é MIT ("Copyright (c) 2020 Ministry of Justice"). v5.0.0 de 28/09/2026, ~2,5k estrelas, push em 16/10/2026. — [LICENSE splink](https://github.com/moj-analytical-services/splink/blob/master/LICENSE); [PyPI](https://pypi.org/project/splink/)
- **dedupe**: MIT, v3.0.3 de 08/2024, ~4,5k estrelas, push em 07/2025 (manutenção lenta). **Zingg**: **AGPL-3.0**, excluído. — [LICENSE dedupe](https://github.com/dedupeio/dedupe/blob/main/LICENSE); [LICENSE zingg](https://github.com/zinggAI/zingg/blob/main/LICENSE)
- **Feast**: Apache-2.0, v0.67.0 de 13/10/2026, ~7,3k estrelas, ativo. — [LICENSE feast](https://github.com/feast-dev/feast/blob/master/LICENSE); [PyPI](https://pypi.org/project/feast/)
- **Featureform**: o LICENSE é **MPL-2.0** (copyleft fraco por arquivo, não está na lista de permissivas pedida) e o último push foi em 07/2025. **Hopsworks** (logicalclocks/hopsworks): **AGPL-3.0**, excluído. Observação: o SDK `hopsworks` no PyPI declara Apache-2.0, mas a plataforma é AGPL. — [LICENSE featureform](https://github.com/featureform/featureform/blob/main/LICENSE); ecosyste.ms ([logicalclocks/hopsworks](https://github.com/logicalclocks/hopsworks)); [PyPI hopsworks](https://pypi.org/project/hopsworks/)
- **MLflow**: Apache-2.0 ("Copyright 2018 Databricks, Inc. ... Apache License"), v3.17.2 de 21/10/2026, ~28,4k estrelas. — [LICENSE mlflow](https://github.com/mlflow/mlflow/blob/master/LICENSE.txt); [PyPI](https://pypi.org/project/mlflow/)
- **Evidently**: Apache-2.0, v0.7.23 de 11/09/2026, ~8,0k estrelas. **NannyML**: Apache-2.0, v0.13.1 de 07/2025, último push em 07/2025 (desacelerou). **whylogs**: Apache-2.0, última versão 1.6.4 em 12/2024 (parado). — [LICENSE evidently](https://github.com/evidentlyai/evidently/blob/main/LICENSE); [LICENSE nannyml](https://github.com/NannyML/nannyml/blob/main/LICENSE); [PyPI whylogs](https://pypi.org/project/whylogs/)
- **Orquestração**: Dagster (Apache-2.0, v1.13.26 de 10/2026), Prefect (Apache-2.0, v3.9.0 de 21/10/2026), ZenML (Apache-2.0, v0.98.0 de 10/2026). — [PyPI dagster](https://pypi.org/project/dagster/); [PyPI prefect](https://pypi.org/project/prefect/); [PyPI zenml](https://pypi.org/project/zenml/)
- **Dados**: BigQuery DataFrames (`bigframes`, Apache-2.0, v2.51.0 de 12/10/2026), DuckDB (MIT, v2.0.0 de 21/10/2026), Polars (MIT, v2.0.0 de 10/2026). — [PyPI bigframes](https://pypi.org/project/bigframes/); [PyPI duckdb](https://pypi.org/project/duckdb/); [PyPI polars](https://pypi.org/project/polars/)

### Inferences
- **Cliente 360 entre negócios**: chave determinística quando há CPF, Splink no restante (nome normalizado, telefone E.164, e-mail, endereço/CEP, data de nascimento). Os clusters viram `golden_customer_id` no BigQuery. Rodar Splink com DuckDB em um job do Cloud Run é suficiente para milhões de registros. Isso tem impacto de LGPD: compartilhar dados entre empresas do grupo exige base legal e transparência (inferência; validar com o DPO).
- **Feature store**: para uma equipe pequena, o mais simples é que as tabelas do BigQuery (views versionadas via dbt/SQL) sejam a "feature store offline", e o Postgres ou um cache sirva os scores pré-calculados online. O Feast só vale quando houver necessidade real de consistência entre treino e serving com features online em tempo real.
- **MLOps mínimo**: treino agendado (Cloud Scheduler + Cloud Run Jobs ou Dagster), MLflow para tracking e registro, relatório semanal do Evidently sobre drift de features e scores, e um holdout permanente para medir ganho incremental real.

### Gaps
- Não confirmei nesta sessão se o Splink 5.x tem backend oficial para BigQuery (o README atual cita só DuckDB, Spark e Postgres).
- Não verifiquei se o Feast tem pasta "ee" ou módulos com outra licença (nenhum indício encontrado).

---

## 5. Evidência de resultados reais (imóveis, ótica, varejo de alto valor ou recompra)

### Takeaway
Existe evidência pública de ganho com uplift e targeting em grandes plataformas (Uber: mesmo ganho de conversão atingindo só 30% dos usuários; Booking: ganho significativo em RCT sob restrição de ROI). Em imóveis, scores de "probabilidade de mudar" têm acurácia modesta mas muito acima da prospecção fria: ~19,5% de acerto em 6 meses contra ~1% no cold calling. Não encontrei estudo independente para varejo óptico.

### Cited Findings
- Revaluate "Likely-To-Move": um estudo independente da Altos Research com amostra de 5% dos leads de 2017 mostrou que **19,5%** dos sinalizados venderam o imóvel em até 6 meses (cerca de 1 em 5). A empresa alega 36,4%, número não verificado pela Altos. Referências citadas: cold calling ~1% e leads de portais (Zillow, Trulia, realtor.com) ~10%. — [Inman, 26/03/2019](https://inman.com/2019/03/26/revaluates-likely-to-move-score-is-right-1-in-5-times)
- Uber: uplift permitiu "targeting only 30% of users" com o mesmo ganho de conversão. — [arXiv 2002.11631](https://ar5iv.arxiv.org/html/2002.11631)
- Booking.com: uplift retrospectivo sob ROI com XGBoost e mais de 100 milhões de interações, validado em RCT online. — [arXiv 2008.06293](https://ar5iv.labs.arxiv.org/html/2008.06293)
- Existem outras alegações de fornecedores em imóveis (BatchData "sale propensity", uma ferramenta no Reino Unido que alega "86% accuracy", a case de list stacking da Intelliarts), mas são materiais comerciais sem metodologia auditável. — [BatchData](https://batchdata.io/blog/science-behind-sale-propensity-scoring); [The Negotiator](https://thenegotiator.co.uk/news/proptech/will-a-property-sell-new-ai-tools-claims-to-predict-it-with-86-accuracy/); [Intelliarts](https://intelliarts.com/success-stories/predictive-model-for-real-estate/)

### Inferences
- Em imóveis, a expectativa realista é um lift de 2–20x sobre a base no decil superior, e não uma "previsão certeira". O valor está em priorizar a fila do corretor.
- Em ótica, o maior ganho provável vem de lembretes acionados por tempo (validade da receita, recompra de lentes) refinados por propensão e canal. É um caso de uso parecido com o recall de consultório.
- Meça tudo com holdout aleatório. Os números de fornecedores não são transferíveis.

### Gaps
- Nenhum estudo independente ou acadêmico encontrado sobre NBA ou propensão em ótica ou construtoras.
- Os números de recall de ótica nos sites encontrados (schedulingkit, doctorconnect, ciela) são de fornecedores e não foram verificados nem usados.
- Não encontrei estudo brasileiro publicado sobre propensão imobiliária.

---

## Tabela-resumo de licenças (verificadas)

| Componente | Licença (fonte) | Última versão / atividade | Status |
|---|---|---|---|
| PyMC-Marketing | Apache-2.0 (LICENSE + PyPI) | 1.2.0, 29/09/2026; ~1,3k estrelas | Recomendado (BTYD/CLV) |
| lifetimes | MIT | 0.11.3 (2020); **arquivado** | Não usar (substituído pelo PyMC-Marketing) |
| btyd | Ambígua (Apache 2.0 vs classificador Proprietary) | 0.1b3 (2022) | Não usar |
| lifelines | MIT | 0.30.3, 03/2026; ~2,6k | Recomendado (Cox/AFT) |
| scikit-survival | **GPL-3.0** | 0.28.0, 07/2026 | **Excluído** |
| pycox | BSD-2 | 0.3.0 (2024) | OK, parado |
| auton-survival | MIT | 0.1.0 (2023) | OK, parado |
| xgbse | não verificada | 0.3.3 (2024) | Verificar antes |
| XGBoost | Apache-2.0 | 3.4.1, 08/2026; ~28,9k | Recomendado |
| LightGBM (lightgbm-org) | MIT | 4.7.0, 07/2026 | Recomendado |
| CatBoost | Apache-2.0 | 1.2.10, 02/2026; ~9,1k | Recomendado |
| CausalML | Apache-2.0 | 0.18.0, 10/2026; ~6,0k | Recomendado (uplift) |
| EconML | MIT | 0.17.0, 07/2026; ~4,8k | Recomendado |
| DoWhy | MIT | 0.14, 11/2025; ~8,4k | OK |
| scikit-uplift | MIT | 0.5.1 (2022) | Só métricas; sem manutenção |
| Vowpal Wabbit | BSD-3 | 9.11.9, 09/2026; ~8,7k | Recomendado (bandits) |
| MABWiser | Apache-2.0 | 2.7.4 (2024) | OK |
| contextualbandits | BSD-2 | 0.3.30, 02/2026 | OK |
| Open Bandit Pipeline (obp) | Apache-2.0 | 0.5.7 (2023) | OK para OPE, parado |
| River | BSD-3 | 0.26.1, 08/2026 | OK |
| recommenders | MIT | PyPI 1.2.1 (12/2024); repo ativo | OK |
| implicit | MIT | 0.7.3, 05/2026 | OK |
| LightFM | Apache-2.0 (LICENSE; PyPI diz MIT) | 1.17 (2023) | OK, parado |
| RecBole | MIT | 1.2.1 (2025) | OK |
| sktime | BSD-3 | 1.2.0, 09/2026 | OK |
| darts | Apache-2.0 | 0.48.1, 10/2026 | OK |
| statsforecast | Apache-2.0 | 2.1.1, 07/2026 | OK |
| Splink | MIT | 5.0.0, 09/2026; ~2,5k | Recomendado (cliente 360) |
| dedupe | MIT | 3.0.3 (2024) | OK, lento |
| Zingg | **AGPL-3.0** | ativo | **Excluído** |
| Feast | Apache-2.0 | 0.67.0, 10/2026; ~7,3k | OK |
| Featureform | **MPL-2.0** | push em 07/2025 | Excluído (fora da lista permissiva) |
| Hopsworks (plataforma) | **AGPL-3.0** | — | **Excluído** |
| MLflow | Apache-2.0 | 3.17.2, 21/10/2026; ~28,4k | Recomendado |
| Evidently | Apache-2.0 | 0.7.23, 09/2026; ~8,0k | Recomendado |
| NannyML | Apache-2.0 | 0.13.1 (07/2025) | OK, desacelerou |
| whylogs | Apache-2.0 | 1.6.4 (12/2024) | Parado |
| Dagster / Prefect / ZenML | Apache-2.0 | todos ativos em 10/2026 | OK |
| SHAP / Optuna / scikit-learn | MIT / MIT / BSD-3 | ativos | OK |
| bigframes / DuckDB / Polars | Apache-2.0 / MIT / MIT | ativos | OK |
