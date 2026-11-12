# Coleta das fontes do Mercado do dia

## Correção de 26/10/2026

Portal do Cerrado e Grupo Brolio possuem anúncios públicos acessíveis, mas respondem 404 no arquivo robots.txt. O leitor passa a distinguir ausência confirmada (404 ou 410) de indisponibilidade, conforme RFC 9309 §2.3.1.3. Continua interrompendo a leitura em 401/403, 429, falha de rede ou 5xx; regras explícitas de robots continuam sendo respeitadas. Não se usa login, troca de identidade, proxy ou contorno de bloqueios.

Amostras públicas foram aceitas pelo contrato do radar: HC 3/3, Portal do Cerrado 3/3 e Brolio 2/2, com limite de três candidatos por fonte na validação. Isso não representa cobertura completa dos respectivos estoques.

A fonte Caixa do mercado reutiliza a base oficial importada pelo módulo de leilões. A seleção agora aceita o aviso exato de arquivo idêntico como releitura válida; qualquer erro de conteúdo continua impedindo seu uso. A data de geração original e os limites de atualização permanecem preservados. O arquivo público geral respondeu HTTP 200 com data de geração 26/10/2026 na verificação; o endereço regional MT previamente recusado não foi retomado.

## Operação

1. Atualizar a base oficial Caixa pelo radar de leilões; a importação pode registrar eventos e alertas internos de buscas configuradas.
2. Executar a coleta do mercado para a empresa. A rotina completa pode enviar avisos se já houver canais e chave geral habilitados; a consulta do painel apenas lê o histórico.
3. Conferir o estado e a data da execução de cada fonte. Concluída indica coleta aceita, não cobertura integral nem venda confirmada.
4. Dados anteriores são preservados em falha; não tratá-los como reobservados hoje.

A coleta diária evita repetir fontes já concluídas no mesmo dia e permite nova tentativa nas que falharam. Em Cloud Workflows, o catálogo de fontes é enumerado pela rota do agendador. No rodízio horário, entre as fontes elegíveis, a prioridade é de quem está há mais tempo sem tentativa. Isso evita que falhas recorrentes tomem a vez de fontes ainda não consultadas.

O coletor da Golin inclui os catálogos públicos de venda e locação. Índices XML podem apontar para sitemaps da própria origem, sujeitos às regras de robots e aos mesmos limites de páginas, anúncios e tempo. Confira a cobertura e o horário da última execução por fonte. O estado de uma fonte depende da resposta real do site no executor, que pode diferir do navegador da equipe.

## OLX

A resposta 401/403 impede a coleta pública atual. O portal oficial de integração documenta anúncios, leads e chat, mas não comprova disponibilidade de API para consultar todo o estoque de terceiros. Para ativar uma alternativa são necessários escopo autorizado, acesso concedido e contrato de dados verificado. Uma credencial de anúncios próprios não deve ser apresentada como acesso ao mercado concorrente.

Fontes: https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1.3 e https://developers.olx.com.br/.
