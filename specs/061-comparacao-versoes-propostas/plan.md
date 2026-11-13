# Plano técnico

1. Serviço do módulo construtora consulta convite e duas versões por chave, dentro da transação com tenant/empresa. Reutiliza a tabela de registros existente; sem migração ou varredura do histórico.
2. Calcula campos e deltas, distingue ausência/zero e identifica anexos por id/hash. Mantém a comparação V1/V2 existente.
3. Reutiliza o provedor GCP de comparação. Envia somente códigos, tipos e deltas, valida resposta estrita e revalida assinatura antes de persistir. Cache/deduplicação por assinatura e tenant.
4. Registra conferência humana apenas para versão vigente e análise atual, sem correção pendente ou convite revogado. Permissões distintas de leitura, IA e operação. Nenhum pedido é criado por esta ação.
5. Componente responsivo permite digitar versões e sugerir as carregadas na página, mostra diferenças e downloads protegidos. Estilos locais e controles acessíveis.
6. Testes de domínio e interface; verificação completa, CI, imagem examinada, candidata sem tráfego, IA real em registro técnico e publicação com revisão anterior preservada.
