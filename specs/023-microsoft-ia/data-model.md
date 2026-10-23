# Modelo de dados proposto
- ExecucaoEquipe: id, tenant_id, empresa_id, solicitante, fonte_snapshot, versao_workflow, estado, etapas, chamadas_modelo, teto_custo, uso_efetivo, iniciado_em/finalizado_em. Estado: criada→executando→concluida/falhou/cancelada; repetição idempotente não duplica chamadas.
- SnapshotConhecimento: id aleatório, tenant_id, empresa_id, versao, manifesto_fontes, quantidade_documentos, bytes, hash, criado_em, validade, estado. Sem texto de cliente/receita/contatos; fontes minimizadas permitidas explicitamente.
- IndiceConhecimento: snapshot_id, versao_motor, hashes_artefatos, namespace, estado, etapa, erro_publico, custo, publicado_em. criado→indexando→validando→pronto; erro não substitui índice anterior válido.
- ConsultaConhecimento: id, tenant_id, empresa_id, snapshot_id, solicitante, consulta_minimizada, estado, resposta, citacoes_resolvidas, modelo, custo, data. Identificadores desconhecidos ou escopo divergente impedem publicar resposta como fundamentada.
- InventarioRuntime: pacote, versão, hashes, arquivos_license, expressão_spdx, avisos, decisão e referência da exceção. Ausente/incompatível impede distribuir/ativar.
Persistência de negócio usa schema ia e comTenant/RLS; serviço isolado não escolhe tenant a partir de texto livre nem consulta índice compartilhado.

## Persistência implementada

Índices usam chave imutável empresa:execução em microsoft_indice, além do apontador empresa:atual. Ao atualizar, a versão anteriormente existente é preservada na mesma transação, inclusive quando foi criada antes deste versionamento. A consulta registra indiceId e a interface apresenta essa referência no histórico; uma atualização concorrente não troca retroativamente a base daquela execução. As versões e artefatos permanecem sob tenant/RLS e filtro de empresa. Nenhuma tabela ou migration nova.
