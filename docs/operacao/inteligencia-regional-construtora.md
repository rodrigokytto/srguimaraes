# Inteligência regional da NossaCasa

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
