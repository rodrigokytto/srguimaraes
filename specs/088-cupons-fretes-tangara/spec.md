# Cupons e fretes regionais de Tangará da Serra–MT

Solicitação de Rodrigo em 18/11/2026: ampliar o PR #252 nas subabas `promocoes_cupons` e `entregas_fulfillment`.

Cupons devem permitir incluir, consultar, modificar, salvar, cancelar, duplicar, pausar/ativar e excluir com confirmação. Cadastro comercial completo: código único, título/descrição, tipo e valor de desconto, pedido mínimo/teto, datas, limites, bairros/categorias e canais. Persistência real por empresa da sessão/tenant, versões e auditoria; sem singleton importado no navegador e sem métricas ou disparos fictícios. Simulações não consomem usos nem comprovam primeira compra ou identidade.

Entregas devem mapear Tangará da Serra–MT por regiões logísticas editáveis e manter tabela completa de frete/deslocamento: região, bairros/localidades, CEP opcional conferido, modalidade, cálculo fixo/por km/combinado/sob consulta, tarifas, limites de distância/peso, gratuidade condicional, prazos, dias/janelas, veículo, prioridade, vigência e fonte. Incluir, editar, salvar, cancelar, duplicar, pausar/ativar e excluir com confirmação. Região é organização operacional, não zoneamento legal nem geocerca homologada.

A base inicial de cobertura deve ser baseada no mapa municipal oficial e ser revisável; importação explícita de rascunhos sem criar valores/preços ou distâncias presumidos. Tarifas ausentes permanecem null/a configurar. Links oficiais para conferir bairros; não considerar os CEPs sobrepostos e tarifas mockadas anteriores como fonte homologada. Exibição e consulta/cotação protegida ou pública comercial não cobram, não contratam frete e não despacham entregas reais.

Usar RepositorioRegistros existente, autenticação, empresa da sessão e validação Zod estrita; CRUD com versão otimista, soft-delete e auditoria transacional. Estados de carregamento, erro/retry, acesso somente leitura e proteção de respostas após troca de empresa. Reutilizar identidade visual do ERP. Não modificar infra, ler .env, reduzir testes, emitir/disparar ou publicar.

Entrega adicional na branch do PR #252. CI, revisão IA e aprovação humana; sem self-merge/deploy. Evidências de tipos, testes, builds e jornadas locais.
