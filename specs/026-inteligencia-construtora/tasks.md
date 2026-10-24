# Tarefas de execução futura

A primeira vertical de leitura está implementada conforme `implementacao.md`. As tarefas abaixo abrangem o escopo completo: permanecem desmarcadas quando o aceite integral ainda não foi atingido. Desenvolver testes antes da regra de negócio e demonstrar cada vertical isoladamente.

- [ ] **T001 (F0)** — Auditar contratos e fontes existentes; amostra atual de MCMV/SINAPI, direitos e custos por fonte. Aceite: Amostras/dicionários com hash e decisão de inclusão.
- [ ] **T002 (F0)** — Resolver códigos IBGE e cobertura de bairros das oito cidades. Aceite: Município não é inferido por nome livre; setor não vira bairro.
- [ ] **T003 (F0)** — Obter/homologar dados municipais e transacionais por canais públicos/autorizados. Aceite: Registrar lacuna ou amostra válida; não simular disponibilidade.
- [ ] **T004 (F1)** — Escrever fixtures e testes de idempotência, tempo, fases e naturezas monetárias. Aceite: Reimportação e retificação sem inflação de eventos.
- [ ] **T005 (F1)** — Definir serviço público tipado do radar e projeções aditivas da construtora. Aceite: Sem leitura de outro schema; migration nova e ensaio de histórico.
- [ ] **T006 (F1)** — Implementar RLS, permissões e isolamento de cache/exportação/corpus. Aceite: Duas empresas, acesso cruzado negado em todas as superfícies.
- [ ] **T007 (F1)** — Conectar portfólio próprio por serviço/importação com prévia. Aceite: Dados pessoais rejeitados; custo só por permissão específica.
- [ ] **T008 (F1)** — Entregar Hoje, grupo comparável e painel de evidências. Aceite: US1/US2 demonstráveis sem exigir fontes ainda não obtidas.
- [ ] **T009 (F2)** — Homologar um adaptador de cada vez: município, PNCP, Obrasgov e GeoObras. Aceite: Contrato testado, cobertura e custo aprovados antes de habilitar.
- [ ] **T010 (F2)** — Implementar backfill com checkpoint e projeções anuais distintas. Aceite: Entrega parcial, habite-se, cancelamento e ano parcial corretos.
- [ ] **T011 (F2)** — Entregar mapa/grafo/tabela, filtros e geografia versionada. Aceite: Teclado e celular equivalentes, limites de nós e paginação.
- [ ] **T012 (F3)** — Implementar métricas transacionais apenas para bases autorizadas. Aceite: Sem ranking de vendas com anúncios ou base tributária misturada.
- [ ] **T013 (F3)** — Implementar comparação de custos, cenários e regras de oportunidades. Aceite: Resultados determinísticos reproduzíveis com premissas.
- [ ] **T014 (F4)** — Conectar agentes limitados, confirmação e interruptores na Central. Aceite: Desligar impede novos lotes; sem executor duplicado.
- [ ] **T015 (F4)** — Ensaiar falhas, orçamento, prompt injection e recuperação. Aceite: 401/403 pausa; 429 recuo; sem ações externas.
- [ ] **T016 (F4)** — Executar testes locais/PRD/CI e conferência UX. Aceite: Saídas registradas, desktop/celular e duas empresas.
- [ ] **T017 (F4)** — Publicar candidata e homologar antes da promoção autorizada. Aceite: Backup, digest, revisão exata, rollback e domínio principal conferidos.

Dependências: T001–T003 precedem ativação de fontes; T004 antes de T005; T006 antes de qualquer corpus/consulta privada; T007/T008 formam primeiro valor; T009/T010/T011 dependem de amostras próprias; T012 depende de transações obtidas; T013 não depende de transações quando cenário é explicitamente hipotético; T014/T015 precedem autonomia; T016/T017 concluem publicação. Trabalho entre frentes deve evitar os mesmos arquivos e manter um único operador no GCP.

## Progresso da primeira vertical

T004/T005/T006/T008/T010/T011/T013/T016 têm partes implementadas: projeção descartável, serviço declarado regional, permissão de leitura, isolamento de portfólio e fonte, lista branca de campos, série anual própria, grafo limitado/tabela, referências e sinais determinísticos. Ainda faltam persistência de afirmações, histórico municipal, mapa geográfico, custos privados, cenários novos e coletores adicionais. T001/T002/T003 e as homologações de fontes não estão dispensadas por essa entrega.
