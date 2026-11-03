# Projetos públicos para evoluir CRM, Cliente 360 e grafo

Pesquisa de fontes primárias em 28/10/2026. Candidatos, não funcionalidades ativadas. Licença do repositório não substitui auditoria do artefato, versões e dependências. Nenhuma dependência adicional foi instalada por esta pesquisa.

| Prioridade | Projeto e licença declarada | Aplicação proposta | Limite e critério para adotar |
| --- | --- | --- | --- |
| 1 | [Splink](https://github.com/moj-analytical-services/splink), MIT | Avaliar pares de cadastros e sugerir duplicidades explicáveis em lotes autorizados | O sistema já tem motor de identidade; comparar precisão em massa fictícia e amostra autorizada antes de substituir qualquer regra. Não unir titulares automaticamente por nome/telefone. Manter revisão, desfazer e trilha. |
| 1 | [DuckDB](https://github.com/duckdb/duckdb), MIT | Ler CSV/Parquet aprovados, medir qualidade e cruzar indicadores agregados fora do banco transacional | Processo de trabalho separado, recursos e campos limitados, sem SQL arbitrário do usuário ou URL arbitrária. Medir custo e duração antes de adotar. Não criar cópia irrestrita do cadastro de produção. |
| 2 | [GX Core / Great Expectations](https://github.com/fivetran/great_expectations), Apache-2.0 | Contratos de dados: campos obrigatórios, unicidade, completude, validade e atualização | Usar inicialmente como referência para regras já existentes; Python e dependências têm custo operacional. Importação deve recusar inconsistências, guardar relatório e permitir correção sem poluir Cliente 360. O endereço anterior redireciona para Fivetran. |
| 2 | [Presidio](https://github.com/data-privacy-stack/presidio), MIT | Identificar e ocultar dados pessoais antes de relatórios, logs ou entrada em IA | Reconhecedores de português/CPF/CNPJ precisam ser testados. Detecção probabilística não substitui minimização nem garante anonimização. Executar internamente, sem transferir documentos a serviço externo. Repositório anterior Microsoft redireciona para esta organização. |
| 3 | [OpenLineage](https://github.com/OpenLineage/OpenLineage), Apache-2.0 | Interoperabilidade da trilha fonte → coleta → transformação → insight | Começar pelo formato de metadados, sem acrescentar servidor de catálogo agora. Não colocar CPF, telefone ou conteúdo de documentos em eventos. Confirmar necessidade de integração externa antes de dependência nova. |
| Já utilizado | [Graphology](https://github.com/graphology/graphology), MIT | Algoritmos e visualização das conexões já existentes | Já consta no lock. Melhorar explicações, filtros e caminhos em vez de duplicar o motor. Relação inferida deve ter origem, data, confiança e possibilidade de revisão; não representa fato confirmado. |

## Sequência recomendada

1. Concluir a entrega integrada de crédito e a ficha comercial paralela, preservando a identidade canônica, os responsáveis e os dados privados.
2. Medir o ponto de partida: duplicidades revisadas, contatos válidos, fontes vencidas, tempo de atendimento e oportunidades com próxima ação.
3. Montar lote fictício para comparar Splink com o motor atual: precisão, falsos positivos e tempo. Só promover com resultado superior e reversibilidade demonstrada.
4. Fazer prova de DuckDB com uma fonte agregada aprovada: execução isolada, campos permitidos, inventário de licença e consumo de memória medido.
5. Incorporar os controles de qualidade e proteção; depois exportar trilha interoperável e explicar o caminho da oportunidade no grafo.

## Critérios para fonte de pessoas

A ferramenta de cruzamento não concede direito de coletar a base. Revisar finalidade, fundamento de tratamento, termos, campos mínimos, procedência, atualização, retenção e exclusão. Priorizar dados do próprio cliente e indicadores agregados de território. Não coletar pessoas indiscriminadamente para crédito, não usar dado sensível/saúde no grafo ou IA e não compartilhar entre empresas para ofertas sem a condição aplicável.

## O que está efetivamente desenvolvido nesta entrega

Andamento mínimo da mesa é conciliado com CRM e histórico 360, com marcador transacional, vínculo confirmado por empresa, idempotência e recuperação manual. Projeção não carrega renda, dívida, documentos ou decisão bancária; não altera oportunidade, responsável ou ação comercial manual. Atualização operacional não aumenta score. A ficha privada, demandas e atendimentos da entrega paralela a7bc78e foram preservados na integração.

Builds anteriores ao merge com a7bc78e não devem ser promovidos. Produção requer nova imagem integrada e validação da candidata. Pesquisa de GitHub não deve ser apresentada como implementação dos seis projetos.
