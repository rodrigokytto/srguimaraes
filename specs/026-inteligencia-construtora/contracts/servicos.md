# Contratos propostos e compatibilidade

Este arquivo define contratos de desenho. Não declara rotas ou eventos novos já implementados.

## Fronteiras existentes a preservar

- `leiloes.mercado.construtoras.consultar` / `atualizar`: coleta regional existente; adicionar serviço público do módulo para consumo interno tipado, sem importar repositórios ou ler schema de leilões.
- Eventos existentes: `construtora.obra.salva`, `construtora.obra.status_alterado`, `construtora.unidade.salva`, `construtora.orcamento.aprovado`, `construtora.medicao.aprovada`, `construtora.medicao.paga`, `construtora.custo.lancado`, `construtora.venda.fechada`.
- Validar payloads reais antes de assinar; consumir IDs e recarregar projeção pelo serviço autorizado. Não inventar aliases de eventos. A venda fechada não substitui a modelagem de distrato/reversão que precisa ser explicitada na implementação.

## Operações novas propostas — versão 1

| Operação lógica | Entrada validada | Saída |
|---|---|---|
| inteligencia.resumo | município, período, produto | indicadores com cobertura e mudanças |
| inteligencia.empreendimentos | filtros, cursor, limite até 100 | empreendimentos e próxima página |
| inteligencia.grafo | foco, profundidade até 2, limite até 200 | nós, relações e evidências autorizadas |
| inteligencia.historico | evento/natureza, período, granularidade | série com unidade e cobertura |
| inteligencia.compararObra | obraId, critérios | grupo comparável e exclusões |
| inteligencia.oportunidades | filtros, cursor | regras, evidências, lacunas e tarefas |
| inteligencia.cenarios.simular | obra/candidato, premissas versionadas | cálculo determinístico reproduzível |
| inteligencia.evidencia | evidenciaId | metadados e conteúdo permitido |
| inteligencia.vinculos.revisar | candidatoId, decisão, justificativa | revisão auditada e projeção recalculada |

Tenant e empresa não são aceitos como autorização do cliente; resolver no servidor e validar acesso ao objeto. Permissões propostas: leitura por `construtora.ler`, custos por nova `construtora.inteligencia.custos`, revisão por `.revisar`, simulação por `.simular`. Permissão de ler não habilita coletor; controlar fontes pelas permissões atuais da Central, sem relaxá-las.

Envelope de indicador: `valor|null`, `unidade`, `natureza`, `periodo`, `n`, `cobertura:{territorio,periodos,universoConhecido,limitacoes}`, `atualizadoEm`, `regraVersao`, `evidenciaIds`. Valores monetários inteiros em centavos; identificadores e datas validados; limites e filtros no servidor.

## Entrada de fontes

Adaptador retorna observações tipadas, sem HTML arbitrário no frontend. Cada lote contém fonte, intervalo, cursor, hash e contagens de aceitos/rejeitados. Atualização parcial transacional por lote; watermark avança após persistência bem-sucedida. Correções reprocessam as projeções afetadas. Validar tamanho, MIME, redirecionamentos e destinos permitidos contra SSRF. Nenhuma URL arbitrária fornecida pelo usuário é buscada pelo servidor.

## Importação própria futura

CSV/JSON em área privada: obraId/código, município IBGE, bairro, tipo, área e base, unidades, datas previstas/reais, orçamento/custo e vendas agregadas. Empresa é atribuída no servidor. Rejeitar compradores, CPF, telefones e nomes pessoais no fluxo de inteligência pública. Prévia valida erros e não confirma linhas inválidas silenciosamente.
