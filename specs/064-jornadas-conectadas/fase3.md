# Fase 3 — grafo com relações explicáveis

## Especificação
A equipe seleciona um terreno e percorre projetos, documentos e oportunidades autorizadas. Cada ligação explica motivo, origem, data conhecida e estado. Sugestão não comprova identidade, propriedade, competência registral ou aprovação legal. Ausência de evidência fica explícita. A lista acessível deve alcançar todas as relações, sem limite silencioso de 80.

## Plano
Preservar o componente de grafo e os serviços existentes. Evoluir a projeção de relações com evidências, usar vínculos explícitos e revisões para terreno/projeto, restringir custos operacionais pela permissão de orçamento. Não consultar dados privados de outro módulo diretamente. Não criar relações confirmadas por semelhança de nome ou bairro. Datas de coleta e atualização são separadas. Projeções antigas permanecem compatíveis.

## Tarefas e aceite
- [x] F3-01 Reproduzir e corrigir acesso a totais financeiros operacionais sem permissão.
- [x] F3-02 Projetar motivo, fonte, referência/data e estado em todas as ligações.
- [x] F3-03 Integrar terreno autorizado e vínculo explícito com projeto, revisão e histórico.
- [x] F3-04 Exibir evidências e perguntas estruturadas, estados textuais e distinção visual.
- [x] F3-05 Remover truncamento silencioso, testar teclado, foco e quatro formatos.
- [x] F3-06 Testar isolamento, vínculos, concorrência, indisponibilidade e preservar os módulos existentes.
- [ ] F3-07 Verificar completo, CI, revisão, candidata, produção e recibo após fase 2 aceita.

Sem dependência/migração nova prevista. A fase 2 permanece congelada em e51c4cc para publicação independente. Fase 3 não está publicada.

## Parcela local de evidências — 01/11/2026
Metadados por chave origem/relação/destino, sem propagar confirmação a relações vizinhas. Documentos e custos trazem referência/registro; empreendimentos distinguem coleta de atualização. Fontes/datas ainda não projetadas são explicitamente ausentes. Interface mostra evidência, filtros por pendência/documento, estados textuais e todas as ligações disponíveis, sem corte de 80. Nenhuma coleta ou escrita ao navegar.

Validação desta parcela: 4 testes de evidência e 4 testes de acesso; jornada documental em computador, Android, tablet Android e iPad 4/4; verificar 40/40; arquitetura 950 módulos/3228 dependências; 20 workspaces com licenças conferidas; Knip obrigatório aprovado. Knip completo mantém avisos herdados de exports/tipos, sem novos arquivos sem uso. Vínculo de terreno, cobertura das fontes restantes, revisão visual final e publicação continuam pendentes. Esta parcela não constitui a entrega completa da fase 3.

## Vínculo explícito e validação integrada — 01/11/2026
A projeção de terrenos vem do serviço público do acervo na composição da API, validando o tenant do site e incluindo só imóveis publicados/reservados do tipo terreno. Endereço privado, proprietário e documentos não são projetados. Falha da projeção é indicada como indisponível, sem transformar ausência em acervo vazio.

A alteração exige construtora.planejar, terreno disponível na projeção atual, justificativa de 10–1000 caracteres e revisão atual do projeto. O snapshot público e cada alteração/remoção são registrados com autor, data e revisão em registros do módulo, sem migration. Edição cadastral preserva o vínculo. Histórico é consultado com construtora.ler no escopo da empresa. Associação declarada não comprova propriedade ou aprovação legal; referência fora do recorte permanece identificada como tal.

Red/green do serviço e das rotas; 4 jornadas terreno→projeto→documento em computador, Android, tablet Android e iPad/WebKit; histórico e 81 referências por projeto. PostgreSQL descartável com duas conexões concorrentes: só uma edição aceita, histórico persistido, tenant e empresa cruzados recusados. A aplicação compilada passou em 8 jornadas de grafo/comparação desktop/celular. Os primeiros ensaios preservados mostraram localizador de rótulo inadequado e nomes repetidos das fixtures; os cenários agora têm nomes únicos e usam papéis acessíveis, sem alterar proteção de dados para passar testes.

Fonte do Estúdio incorporada: c18164a (cherry-pick a0cb311). A mesma empresa conserva o limite de exportação em curso e de 30 exportações na janela diária; outra empresa não consome o limite. Nenhuma compra, publicação ou mensagem comercial automática. CI, candidata, promoção e recibo desta fase ainda pendentes.

## Regressão encontrada na revisão independente
Um vínculo intermunicipal usava o snapshot histórico quando o filtro territorial ocultava o terreno da lista, apesar de o cadastro atual continuar autorizado. A resolução agora usa uma projeção separada dos terrenos vinculados atuais, mantendo o filtro só na listagem territorial. Preço atual e link são preservados; snapshot e histórico não são reescritos. Quando o cadastro atual não puder ser conferido, a referência é rotulada como histórica, sem afirmar indisponibilidade. Teste vermelho reproduziu100mil→150mil com projeto em Tangará e terreno em Nova Olímpia; o mesmo teste passou após a correção. Área/preço não positivos do acervo público permanecem ausentes na projeção, conforme a convenção do anúncio, sem ofertar imóvel por valor zero.
