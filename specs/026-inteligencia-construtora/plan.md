# Plano de implementação

Base analisada: `main` no commit `47c6c5dad7b62cc96f7ba1d39ae81630a083ac06` (PR #33). Esta branch acrescenta desenho e primeira vertical de leitura; nenhum comportamento de produção foi alterado.

## Decisões

Reutilizar módulos de construtora, radar regional, SINAPI, executor de integrações, auditoria, PostgreSQL/RLS, Graphology/Sigma disponíveis para evolução e orçamento do Cérebro. MAF/GraphRAG explica e recupera evidências; cálculo e autorização permanecem determinísticos. Sem segundo operador no GCP e sem infraestrutura nova por padrão.

MapLibre GL JS é candidato BSD-3-Clause para mapa: https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt . Antes de instalar, fixar versão, auditar dependências/NOTICE e contratar ou hospedar mapas-base compatíveis com o orçamento. Licença do motor não concede direitos sobre tiles, geocodificação ou dados. Não copiar código de repositório sem rastrear licença. PostGIS/Neo4j não são dependências deste desenho.

## Fases e critérios de passagem

### F0 — Contratos, fontes e prova de cobertura

Auditar adaptadores atuais e obter amostra autorizada por fonte. Resolver códigos IBGE das oito cidades. Catalogar direitos, schema, cadência e datas. Registrar bloqueios sem contorná-los. Solicitações municipais em `pedidos-dados.md` são rascunhos. Saída: uma amostra válida para cada fonte incluída no MVP e lista explícita do que ainda não se sabe.

### F1 — Valor inicial verificável

Adicionar serviço tipado entre radar e construtora; projeções e migrações novas; importar MCMV já permitido, referências IBGE/SINAPI e portfólio próprio autorizado. Entregar Hoje, comparativo básico e evidências. A notícia agregada de alvarás pode contextualizar a cidade, mas não gera 252 obras artificiais. Saída: US1/US2 parciais com limites visíveis, isolamento e idempotência comprovados.

### F2 — Licenciamento, obras públicas e histórico

Homologar cada adaptador municipal/federal antes de ativá-lo. PNCP/Obrasgov/GeoObras mostram contexto e oportunidades públicas; não substituem licenciamento privado. Alvarás e habite-se municipais só entram após arquivo/API efetivamente obtido. Backfill por mês/ano com limite e checkpoint. Saída: séries por tipo de evento e matriz de cobertura; mapa/grafo com evidências.

### F3 — Transações e inteligência competitiva

Habilitar transações somente com base autorizada, sem dados pessoais desnecessários e com semântica validada. Implementar liquidez/rankings apenas onde houver denominador e amostra adequados. Cenários e comparação de margem usam dados próprios restritos. Saída: US3/US5, sem rankings simulados em produção.

### F4 — Agentes operacionais e liberação

Ativar controles e agentes descritos em `operacao.md`, testes de falha, observabilidade e UX. Homologação com duas empresas sintéticas e corpus público pequeno; consulta cruzada deve falhar. Candidata sem tráfego, backup novo, revisão/digest exatos, conferência computador/celular, promoção controlada e registro de reversão conforme roteiro vigente do repositório. Não mudar migration aplicada ou conceder IAM amplo para acelerar.

## Riscos e mitigação

Cobertura incompleta → medir e rotular; PDF ambíguo → revisão; bloqueio → pausa e exportação autorizada; limite/custo → cadência e orçamento; duplicidade → IDs e reversão de vínculos; dados pessoais → minimização e rejeição; fonte maliciosa → extração isolada sem ferramentas externas; outro trabalho concorrente → branch própria e revisão de main antes de integrar.

## Estimativa responsável

Sequenciar por fonte e vertical funcional; medir esforço após amostras F0. Não há prazo fechado para dados municipais/cartorários que ainda não foram disponibilizados. Não comprar acesso nem serviços nesta etapa. Toda nova despesa exige previsão e decisão própria.
