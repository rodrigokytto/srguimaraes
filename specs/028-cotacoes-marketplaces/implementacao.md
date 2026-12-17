# Implementação

Nova vertical sobre a main do merge do PR37 (344fb76). Preserva a imagem vigente guimaraes-teste-00112-gap. Ainda sem publicação desta vertical.

Monitoramentos Mercado Livre/Magalu por empresa: até dez códigos/destinos, confirmação administrativa, permissão de orçamento, auditoria das alterações e remoções. Não executa consulta ao salvar. Dados são persistidos no repositório existente com tenant/empresa; nenhum DDL ou migration. A interface explica a pendência de acesso.

Hiperliga integrado ao despachante diário existente, habilitável/desabilitável na Central, com coleta pública homologada. Referências exibem SKU, disponibilidade anunciada e origem; sem frete ou prazo confirmado. Histórico diário pelo fuso de Cuiabá e variação somente para identidade igual (id/SKU/descrição/unidade/CEP). Fontes com falha preservam o último retrato válido. Catálogo e contratos públicos anteriores continuam funcionando.

O Mercado Livre tem adaptador de leitura testado com fixtures: token somente no servidor, item compatível, frete estimado de um artigo/embalagem e destino validado. Continua indisponível sem credencial e homologação. Magalu tem preparação de monitoramentos, estado e checklist de conexão, sem falso adaptador seller para compras.

Testes reproduziram ausência do adaptador e a colisão de dia UTC no histórico; regras implementadas e corrigidas. O teste de celular inicialmente encontrou duas linhas deixadas pela jornada desktop no banco temporário; isolamento de estado de teste corrigido, sem alteração de dados reais. Resultados finais serão anexados antes da publicação.

## IA e validação adicional
Análise de evidências conectada à rota copiloto do Cérebro existente, com tenant/empresa derivados do servidor e permissões cumulativas construtora.orcar/ia.usar. Resumo calculado separa anúncios, quedas, observações antigas e frete desconhecido. O modelo recebe no máximo 15 evidências públicas com origem/data; nenhuma configuração de conta, token, contato ou dado de cliente. Não há ação comercial automática. Sem anúncios não chama modelo, sem IA configurada responde indisponível.

A inspeção GCP de 24/10 às 21h26UTC detectou alteração concorrente: candidata mercado 00114-lad promovida e depois tráfego 100% revertido para 00079-4dv às 21h21UTC. Nenhuma publicação ou alteração de tráfego executada por esta vertical; aguarda coordenação do operador antes de publicar. As referências anteriores 00112-gap e seu digest permanecem preservadas.

## Publicação concluída
PR40 integrado em 30b9428 e imagem ae59268 promovida na revisão 00119-vec, 100% do tráfego. O nome antigo 00079-4dv foi conferido por digest: usava a mesma imagem 744d4f9 da candidata de mercado 00114-lad, sem retirada daquele código. Configuração/14 módulos preservados; candidato e principal privados aprovados em 1365/390 px. Coleta real Hiperliga com 36 registros. Análise IA bloqueada por moderação obrigatória ausente, sem contorno; Mercado Livre/Magalu ainda não ativos. Manifesto e resultados finais em docs/PRODUCAO-COTACOES-20261024.md.
