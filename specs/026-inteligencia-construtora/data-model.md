# Modelo do segundo grafo

## Arquitetura

```mermaid
flowchart LR
  F[Fontes públicas e exportações autorizadas] --> C[Central de Integrações]
  C --> E[Evidências e afirmações datadas]
  E --> R[Normalização e revisão de vínculos]
  R --> G[Grafo da construção e geografia]
  O[Serviço das nossas obras] --> P[Camada privada por empresa]
  G --> M[Métricas reproduzíveis]
  P --> M
  M --> A[Agentes e cenários com evidências]
  A --> U[Mapa, comparativos e decisões da direção]
```

Grafo lógico independente do grafo de relacionamento comercial. Reutilizar PostgreSQL, Graphology/Sigma e o isolamento existente; não introduzir banco de grafos adicional nesta fase. MapLibre é opção de mapa, sujeita à decisão de engenharia e licença dos mapas-base.

## Nós e relações

| Nó | Identidade e campos mínimos | Relações |
|---|---|---|
| Município | código IBGE, nome, UF | contém bairro/empreendimento |
| Bairro | ID interno, município, fonte, vigência, geometria opcional | contém localização; substitui bairro anterior |
| Terreno/localização | ID, geometria e precisão, área de terreno opcional | recebe empreendimento; afetado por infraestrutura |
| Empreendimento | ID canônico, nomes, fonte, tipologia | situado em; desenvolvido por empresa; possui fases |
| Fase | ID próprio, empreendimento, unidades previstas/conhecidas | possui licenças e eventos |
| Empresa | identidade pública empresarial mínima autorizada | desenvolve empreendimento; executa obra pública |
| Licença | órgão, número, tipo, emissão, validade, cancelamento | refere-se a fase/empreendimento |
| Evento | tipo, data/intervalo, precisão, objeto | sustentado por evidência; corrige evento |
| Observação de valor | natureza, BRL centavos, data, área/base, origem | observa unidade/tipologia/contrato |
| Evidência | URL, editor, trecho mínimo, página, hash, datas, direitos | sustenta afirmação |
| Obra própria | ID do serviço, escopo privado, empresa | corresponde a empreendimento; compara com grupo |
| Oportunidade | regra/versão, fatores, evidências, lacunas | refere-se a região/produto/obra |

Não criar pessoas físicas, compradores, contatos, responsáveis técnicos pessoais ou documentos de cliente no grafo público. Unidades podem ser agregadas por tipologia; não presumir autorização para coletar matrículas completas.

## Afirmação, identidade e tempo

Toda relação material é uma afirmação: `id`, `sujeitoId`, `predicado`, `objetoIdOuValor`, `fonteId`, `evidenciaId`, `dataFatoInicio`, `dataFatoFim`, `precisaoData`, `publicadoEm`, `observadoEm`, `validoDesde`, `validoAte`, `substituiId`, `metodoExtracao`, `estadoRevisao`. Precisão: dia, mês, ano ou intervalo; data ausente não vira data de coleta.

Chave idempotente: fonte + identificador nativo + versão/hash do fato. Reimportar o mesmo documento não duplica eventos. Uma retificação encerra a validade da afirmação anterior e acrescenta a nova. Exclusão legal pode exigir remover conteúdo; manter somente metadados de auditoria permitidos.

Identificação canônica usa município, identificadores oficiais e fase; endereço e nome geram candidatos, nunca fusão certa. Guardar decisão de vínculo, evidências e possibilidade de desfazer. Anúncios repetidos podem apontar para um imóvel sem perder suas observações de preço. Empresas homônimas não são fundidas por nome.

## Estados independentes

1. Comunicação: anunciado, não confirmado, retirado da fonte.
2. Licenciamento: solicitado, emitido, renovado, suspenso, revogado.
3. Execução física: desconhecida, em andamento, paralisada, concluída, com data e evidência.
4. Ocupação: habite-se parcial/integral e abrangência.
5. Entrega: prevista ou comprovada, por fase/unidade.
6. Comercial: anunciado, reservado, contrato de venda, cancelado, registro verificado.

O status operacional existente de nossas obras continua com suas próprias transições. O grafo externo não altera uma obra nem declara venda por desaparecimento de anúncio.

## Dinheiro e geografia

`naturezaValor`: oferta, venda_contrato, transacao_registrada, valor_declarado_itbi, base_calculo_itbi, financiamento, contrato_publico, custo_referencia, custo_real. Nunca misturar em uma série. Valor nominal original é preservado; atualização monetária é uma transformação com índice/data/versão explícitos.

`baseArea`: terreno, construida, privativa, util ou desconhecida. Comparar somente bases compatíveis e conhecidas. Coordenada indica precisão: exata autorizada, aproximada, centroide de bairro, centroide municipal ou desconhecida. Setor censitário não equivale a bairro sem correspondência documentada. Dados de endereço privado não são enviados a geocodificador público.

## Armazenamento e segurança

Novas projeções no domínio `construtora`, com migrações aditivas e RLS via `comTenant`; integração consome contratos, nunca tabelas de `leiloes`. Todo registro derivado usado pela empresa carrega tenant/empresa resolvidos no servidor. Eventual cache compartilhado só contém artefatos públicos autorizados, sem chaves ou conteúdo privado, e exige revisão própria antes de existir.

Índices planejados: empresa/município/período, fonte/identificador/hash único e relações por sujeito/objeto. Geometria inicial com limites simples e pré-processamento; nenhuma nova extensão de banco pressuposta. Histórico particionado somente após medir volume.

Corpus GraphRAG separado por tenant e empresa, com namespace derivado no servidor, documentos públicos inicialmente, exclusão e reconstrução por versão. Custos, compradores e contratos privados não entram no corpus público. Cache de resposta inclui empresa, permissão, filtros e versão. A IA só recebe o subconjunto autorizado e cita os IDs de evidência.
