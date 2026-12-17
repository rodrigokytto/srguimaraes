# Inteligência regional da NossaGuimaraes

## Como usar
1. Abra **Construtora → Inteligência → Decisões e comparativos**.
2. Confira a referência e o último sucesso de cada fonte; a atualização depende da permissão de integrações.
3. Colete Obrasgov, Contratos PNCP, Planejamento PCA e Propostas Transferegov separadamente.
4. Filtre a cidade e, na tabela de projetos, a fonte, etapa e objeto. Abra a evidência original antes de decidir.
5. No grafo, use **Obras públicas** para explorar município, projeto, etapa e fonte. A ficha do nó mostra valores, datas e execução declarada. O limite visual é de 400 nós; a tabela preserva os registros coletados.
6. Use **Exportar diagnóstico e fontes** para guardar o recorte com sua procedência.

## Cobertura implementada
Oito municípios: Tangará da Serra, Barra do Bugres, Nova Olímpia, Denise, Campo Novo do Parecis, Sapezal, Diamantino e Arenápolis.

| Integração | O que entra | Janela e limites | Uso competitivo |
|---|---|---|---|
| Obrasgov | Projeto, município associado à geometria, situação, investimento previsto, execução física | Até três páginas de 200 geometrias por município e 96 projetos distribuídos entre os municípios; detalhe indisponível torna a coleta parcial | Antecipar impacto de infraestrutura e identificar frentes de obra |
| Contratos PNCP | Objeto, órgão, valor global, assinatura, vigência e identificadores oficiais | Publicação nos últimos 90 dias; oito prefeituras, até três páginas de 50 por órgão; não inclui autarquias | Conhecer escopos contratados e potenciais serviços complementares |
| PCA PNCP | Item planejado, órgão, estimativa e data desejada | Planos atualizados em 365 dias; até três páginas de 200 itens por órgão | Preparar equipe, documentação e estudos antes do edital |
| Transferegov Parcerias | Proposta, objeto, município recebedor, valor e situação | Referência própria; até três páginas de 200 por município | Acompanhar projetos ainda em formação |
| Censo IBGE | População municipal | Censo 2022 | Comparar dimensão territorial, sem inferir compradores |
| SINAPI | Custo médio de MT e variação | Mês informado pela fonte | Referência de custo, sem terreno, BDI e especificidades |
| Editais PNCP | Engenharia com prazo futuro | Próximos 90 dias | Avaliar participação após leitura dos requisitos |
| Operação própria | Orçamento aprovado, compras recebidas documentadas, pedidos pendentes e medições aprovadas/pagas | Empresa autorizada e obras do recorte; indicador no nó da obra | Comparar consumo registrado do orçamento e compromissos de compras |

Uma obra pode aparecer em mais de uma fonte. As tabelas contam **registros documentais**, não obras únicas. Só há ligação entre registros quando o identificador oficial é informado. Não somar investimentos previstos, propostas e contratos. Execução física não é calculada por média entre instrumentos; quando há vários instrumentos, o percentual fica não consolidado. A situação literal é preservada mesmo que um percentual informado pareça contraditório.

Coleta parcial não prova cobertura completa. Ausência de registros não prova ausência de mercado. Falhas preservam o último resultado válido e registram a tentativa. Ler o painel não consulta as APIs externas.

A ficha do projeto Obrasgov consulta também a primeira página de empenhos pelo identificador oficial. Os totais de empenhado, liquidado e pago são calculados separadamente quando a resposta cabe em uma página e cada empenho é identificado sem ambiguidades. Ausência de registros, cobertura parcial, indisponibilidade e campos sem valor aparecem separadamente. A ficha mantém a URL de evidência e os valores não são combinados com o investimento previsto ou com os contratos do PNCP.

## Fontes consultáveis e dependências pendentes
| Fonte | Entrega disponível | Dependência para integrar dados |
|---|---|---|
| Obras TGA | Acesso ao portal municipal pelo catálogo | Exportação estável e conciliação dos identificadores locais |
| TCE-MT / Geo-Obras | Referência institucional | Validar extração direta, datas e identificadores |
| SINFRA | Catálogo oficial e mapas de infraestrutura | Homologar extração de geometrias e evolução das obras |
| SAMAE | Portal de editais | Identificação da autarquia e conciliação de contrato, projeto e execução |
| Zoneamento | Consulta prévia municipal e indicação de acesso autenticado | Camada oficial, legislação vigente e geometria do terreno |
| SEMA-MT | Portal geográfico ambiental | Camadas com licença, vigência, escala e interseção espacial validada |
| Novo Caged / RAIS | Fonte oficial no catálogo | Importação e revisão da série municipal/setorial; nenhuma série foi fabricada |
| Alvarás e habite-se | Serviço municipal identificado | Extração agregada por competência, bairro, tipologia e área, sem dados pessoais |
| Demanda comercial do grupo | Dados existentes nos módulos próprios | Serviço agregado e regras de consentimento; não foi realizado cruzamento nominal |

Para alvarás e habite-se, o conjunto mínimo a solicitar é: código IBGE, mês do evento, bairro padronizado, tipo de ato, tipologia, área e quantidade de unidades. Retificações e cancelamentos precisam de identificador estável e data de atualização. A solicitação à prefeitura não foi enviada automaticamente.

## Decisões que o painel apoia
- Selecionar municípios para estudo comparando oferta observada, população, infraestrutura e contratos.
- Preparar uma lista de editais/planos compatíveis com a capacidade técnica e financeira da construtora.
- Acompanhar mudanças de etapa nas próximas coletas e conferir a evidência antes de mobilizar recursos.
- Identificar despesas recebidas sem documento e compromissos de compras nas próprias obras.

O painel não produz previsão de valorização, parecer de viabilidade, ranking de compradores ou promessa de receita. Não há busca nominal de proprietários nem disparo de contato comercial.

## Continuação de coleta e acompanhamento

Em **Decisões e comparativos**, use **Continuar coleta Obrasgov** para detalhar mais 96 projetos conhecidos por tentativa, preservando os anteriores. A geometria municipal é conferida novamente. **Continuar coleta Planejamento PCA** avança até três páginas por município pendente e conserva a janela de datas do início do ciclo. Contratos PNCP e Propostas Transferegov também avançam até três páginas por município pendente. Bases antigas sem progresso precisam de uma nova coleta para registrar a paginação.

O botão **Coletar** inicia outro ciclo e substitui o anterior somente após sucesso. Uma falha preserva dados e progresso. Coletas concorrentes não podem fazer uma continuação antiga apagar um ciclo mais recente. Cada registro novo guarda sua própria data de observação; o último sucesso da fonte não representa a atualização simultânea de todos os registros.

O progresso mostra projetos detalhados ou páginas consultadas e pendências conhecidas. Zero pendências não prova cobertura de todo o mercado: continuam os limites de municípios, órgãos, janela, geometrias e detalhes da API. Obrasgov consulta até três páginas de geometrias por município; detalhes com mais de uma página de execução continuam sinalizados como cobertura parcial. PCA mantém até 5.000 itens triados por ciclo; a janela fixa reduz, mas não elimina alterações na paginação de uma fonte viva.

**O que acompanhar agora** aplica regras verificáveis ao recorte selecionado:
- Edital com encerramento futuro em até 15 dias: conferir prazo, retificações e habilitação.
- Projeto declarado paralisado ou inacabado: verificar situação atual e eventual contratação para retomada.
- Projeto em execução sem data de execução consolidada ou com referência há mais de 90 dias: buscar atualização documental.
- Contrato com fim previsto de vigência anterior ao dia atual: conferir aditivos e situação; não representa conclusão ou atraso físico.
- PCA com contratação desejada em até 180 dias: verificar demanda, orçamento e edital antes de mobilizar recursos.

A ordem é prazo, conferência de situação e planejamento, seguida da data mais antiga dentro de cada grupo. Não há pontuação de rentabilidade ou probabilidade de contratação. Coletas antigas recebem aviso (um dia para editais; 30 para projetos). Os filtros, evidências e a exportação do diagnóstico incluem o acompanhamento; abrir o painel não faz coleta externa nem envia mensagens.

Validação em produção em 26/10/2026: 235 registros documentais (175 Obrasgov, 10 contratos, 48 PCA, 2 propostas), 30 verificações sugeridas e grafo histórico com 333 nós e 834 ligações. PCA: 23 páginas consultadas, sem pendências conhecidas no ciclo iniciado às 16h38 de Mato Grosso. Os totais são uma fotografia da coleta, sujeitos à atualização e aos filtros.

Na Central de Integrações, os coletores `construtora_pncp`, `construtora_obrasgov`, `construtora_contratos`, `construtora_pca` e `construtora_transferegov` podem ser habilitados para execução pelo agendador existente. Configure os IDs no agendador da instalação. A execução agendada retoma pendências registradas antes de iniciar outro ciclo. O agendamento depende da configuração da instalação.

## Projetos privados, documentos e custos
Em **Projetos privados e documentos**, cadastre nome, município, empresa atribuída pela fonte, origem, etapa declarada e data de observação. O vínculo com uma obra própria é opcional e validado na empresa da sessão. O período de empreendimentos MCMV não é aplicado a estes dossiês; eles acompanham o filtro de cidade e têm datas próprias.

**Adicionar 4 referências privadas verificadas** importa, uma única vez por empresa, o levantamento oficial de 26/10/2026: Royale Premium e Boulevard Tancredo (Tangará da Serra), Boulevard Campo Novo (Campo Novo do Parecis) e Flamboyant Sapezal (Sapezal). Não consulta os sites novamente nem comprova aprovação, entrega ou disponibilidade comercial. O mapa de implantação divulgado do Royale entra como referência pendente de conferência. Os custos permanecem vazios, porque não foram disponibilizados orçamentos internos dessas empresas.

O dossiê aceita **referências HTTPS** de projetos, implantação, memoriais, licenças, cronogramas, orçamentos, contratos e comprovantes. Informe a versão e a data. Arquivos continuam no endereço original: não há cópia, upload, sincronização com Drive/SharePoint ou extração automática de conteúdo por esta funcionalidade. Use referências restritas para documentos internos. Os arquivos reais e sua localização ainda precisam ser fornecidos pela equipe.

Os custos documentados distinguem estimativa, orçamento, contratado e pago. Cada referência de custo exige documento do mesmo projeto; confirmação exige que a evidência esteja marcada como conferida. O cadastro não realiza pagamento nem movimenta o financeiro e não soma naturezas ou versões diferentes. Para controlar orçamento, compras, medições e pagamentos operacionais, use os módulos existentes da obra vinculada.

A leitura dos custos e documentos financeiros exige `construtora.orcar`; o cadastro e os documentos técnicos exigem `construtora.planejar`. Tenant e empresa são resolvidos no servidor. Grafo e exportação recebem somente o recorte autorizado, sem conteúdos de arquivos ou contatos pessoais. Alterações do cadastro exigem revisão vigente; versões documentais repetidas são recusadas.
