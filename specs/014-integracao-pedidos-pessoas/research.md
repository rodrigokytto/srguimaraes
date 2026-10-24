# Decisões

## Reutilizar identificação e histórico
Decisão: usar `ServicoCliente360.identificar` por empresa/sistema/idExterno e `rastrear` com chave estável.
Motivo: já possuem normalização, revisão de identidade e persistência segregada. Alternativa descartada: criar pessoa por telefone no legado, pois força identidade inadequada e duplicaria regras.

## Consentimento fora da ingestão automática
Decisão: não enviar concessões de consentimento a `identificar`.
Motivo: replay de evento antigo não pode reautorizar contato revogado. Não interpretar consentimento de atendimento como marketing. A autoridade Core/360 será reconciliada em especificação própria.

## Notificação mínima
Decisão: publicar IDs de pessoa, registro, pedido e empresa com identificador determinístico por pedido.
Motivo: permite recuperação e futura oportunidade sem replicar contato na nova notificação. Alternativa descartada: acoplar Pessoas diretamente às tabelas CRM.

## Ambiente
Dependências instaladas com lockfile congelado. Docker não está disponível (`command not found`); testes PGlite existentes não equivalem à validação com Postgres externo.
