# Diagnóstico remoto e correção das fontes

Em 24/10/2026, a execução temporária guimaraes-fontes-diagnostico-2xnzg consultou somente dois endereços públicos na região da produção, sem banco nem segredos montados. Registrou apenas status e formato.

- Caixa MT: HTTP 406 com HTML. O arquivo funcionou no computador local; não se contorna a recusa do servidor.
- SGS/BCB: HTTP 200, JSON com um registro. A conferência autenticada do resultado salvo mostrou vigência futura, corretamente recusada pelo validador.

Correção:
- O recorte Caixa usa oportunidades públicas ativas do mesmo tenant já importadas pelo módulo de leilões. Preserva a data de geração da fonte. Exige importação recente (36h), referência de até três dias, código público numérico e UF MT. Não lê endereço nem responsável do imóvel. A fonte passa a ser rotulada como base oficial já importada. Não há requisição ao arquivo regional recusado.
- A Selic consulta os vinte últimos registros oficiais (limite máximo declarado pela API), escolhe o mais recente com vigência até o dia da consulta e recusa futuro isolado, data inválida e referência vencida. Não usa taxa anunciada para data posterior.
- OLX 401/403 continua explícita e sem contorno. Captura assistida autorizada é alternativa operacional, sem alegar integração automática ativa.

Verificação: 888 testes, tipos, arquitetura e licenças aprovados. Testes de regressão reproduziram as falhas antes da correção. Nenhuma mensagem ou operação financeira real executada.

Na validação real, os sete últimos registros tinham vigência de 29/10 a 04/11/2026, todos posteriores à consulta. A janela oficial de vinte registros incluiu a referência vigente de 24/10/2026. Nenhuma data futura foi aplicada. A Caixa foi confirmada em produção com seis referências no recorte regional.

A decisão de vigência usa o dia civil em America/Cuiaba; a virada de UTC não antecipa uma taxa do dia seguinte. A API declarou limite máximo de vinte registros.
