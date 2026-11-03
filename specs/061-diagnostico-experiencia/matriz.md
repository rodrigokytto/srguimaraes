# Matriz integral do diagnóstico

Cada linha registra a resposta ao relatório. “Dependência externa” não significa entregue ou coletado.

| Área | Tratamento | Evidência/aceite |
|---|---|---|
| Acesso equipe/público | Implementar identificação, POST, CTA Ver imóveis e orientação de acesso | Teste de atributo e rota pública; Mercado continua privado |
| Divergência 99/118 | Identificar duas consultas, impedir prévia antiga e preservar filtros | Mesmo filtro interpretado no total e na aplicação, sem fixar contagens históricas |
| Localidade/finalidade/tipo | Preservar finalidade/tipo, acrescentar cidade compartilhável | URL reflete seleção; não inferir cobertura regional |
| Grade/lista/mapa | Modos equivalentes; mapa da página, lista mantida | Pontos aproximados existentes e cobertura explícita |
| Área CA2660 | Detectar divergência descrição/cadastro | Não alterar 130 para 129,88 sem conferência da origem |
| Custos e completude | Mostrar desconhecido versus zero; total apenas completo | Teste de null, zero, valores não finitos e deduções |
| Atualização e anunciante | Mostrar dado cadastral e acervo de origem | Não rotular edição como disponibilidade confirmada |
| Simulação | Premissas, estimativa, data, tabela alternativa | Não prometer oferta, aprovação ou validade comercial |
| Banner/assistente/anti-spam | Ajustar empilhamento, área segura e foco | Formulário acessível em 360/480/760 e tablets |
| Qualidade e duplicação | Reutilizar diagnóstico de estoque/reconciliação existente | Não reescrever origem; divergências encaminhadas à equipe |
| Indicadores próprios | Mediana de anúncios ativos com n, base e data | Sem “média do mercado”, vendidos ou preço transacionado |
| Indicadores multifuente | Dependência externa: amostra autorizada e homogênea | Proposta n≥20, ≥3 agências/≥2 fontes exige calibração; não aplicar isso como lei a todo indicador interno |
| Liquidez | Manter ausência explícita | Saída de anúncio não gera venda; série precisa snapshots comparáveis |
| Cenário de investimento | Especificar receita líquida e sensibilidade antes de implementar | Custos, vacância, horizonte, impostos e financiamento; sem taxa de retorno inventada |
| Dados IBGE | Reutilizar conector territorial já existente | CSV citado não anexado; narrativa não é snapshot exportável |
| Território e IDs | Reusar geocódigo 5107958 e IDs de fontes existentes | Bairro/zona/lote não compartilham identidade municipal |
| Feed autorizado | Dependência externa: parceiro e licença de mídia | Identificador original, retirada, conflito e validação auditáveis |
| Snapshot/lineage | Contrato descrito abaixo | Hash/versão/data não viram “negócio” |
| INEP/CNES | Dependência externa: exportação/licença/data verificados | Presença não promete capacidade ou qualidade |
| Zoneamento/Consulta Prévia | Dependência externa: acesso e camada oficial | PDF, malha IBGE e OSM não viram zoneamento legal |
| Mobilidade/saneamento/obras | Dependência externa: formato/versão e status vigente | Proposta de obra não vira serviço existente |
| Risco/ambiente | Dependência externa: licença, escala e período | Triagem municipal não determina risco de lote |
| Expansão regional | Especificação de municípios candidatos | Sem anunciar “região oficial” ou parceria inexistente |
| Instrumentação | Reutilizar buscas/visualizações atuais; não ampliar rastreamento pessoal | Taxas futuras precisam denominador, janela e versão, não métricas inventadas |
| LGPD e contratos | Preservar separação lead/agregado e consentimentos | Sem importar contatos de portais nem usar RH para prospecção |
| Benchmark | Usar como padrões de jornada | Contagens históricas não são estoque fixo nem participação de mercado |

## Contrato para a próxima fonte de anúncios

Antes de habilitar: source_id estável, provedor, responsável, contrato/licença, escopo, mídia, finalidade, retenção, cadência e retirada. Chave de ingestão `source_id + agency_id + provider_listing_id`. Anúncio e imóvel possuem IDs próprios; snapshot imutável com hash, parser, capturado_em, referencia_em, URL, unidade e erros. Revisões preservam concorrentes e revisor. Negócio exige evidência autorizada independente do status do anúncio.

Falhas: rejeitar preço não positivo, área/unidade incompatível e cidade divergente; quarentena para conflito, fonte vencida e URL indisponível. Reexecução idempotente, limites/timeout, revisão de mudanças, nenhum merge automático por nome/foto. Retirada propaga sem apagar evidência. Operador deve conseguir pausar a fonte e ver última tentativa/sucesso, volume e conflitos. Sem ativar fontes apenas por estarem públicas.

## Cadência proposta

Diária para preço/disponibilidade de fontes autorizadas; snapshot semanal, conflitos em até dois dias úteis e revisão mensal de direitos/qualidade. São metas propostas que dependem de acordo. Alertas de oportunidade exigem comparáveis e evidência vigente; sem alerta vermelho baseado em anúncio fictício ou amostra insuficiente.


## Conferência oficial executada nesta rodada

As cinco rotas do conector IBGE responderam e passaram no parser existente: município, distritos, população, Censo e malha. Foram exportados quatro indicadores agregados, com variável, unidade, período, URL e captura, na entrega local `ibge-indicadores-validados.csv`; isso não é o CSV de 14 linhas mencionado pelo relatório. Nenhuma escrita em produção foi feita para essa conferência. Os períodos recebidos são 2026 para estimativa e 2022 para Censo/área/densidade. A coleta não comprova preço, demanda ou propriedade de pessoas.
