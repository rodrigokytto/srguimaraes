# Instagram e Facebook — leads por empresa

## Objetivo
Receber leads de formulários Meta autorizados para ótica, imobiliária e construtora, sem presumir permissão para coletar seguidores, dados privados ou realizar abordagens. Separar conexões de formulários, mensagens, comentários e métricas; uma não libera as demais.

## Primeira capacidade
Webhook Lead Ads assinado sobre corpo bruto, roteamento fechado por página/formulário e empresa, caixa de entrada persistente sem contato bruto, consulta oficial do lead por credencial da página, campos de contato mínimos e consentimento de atendimento explicitamente mapeado. Vínculo com Pessoas e CRM sem dados de saúde, envio ou compartilhamento entre empresas.

## Critérios
- Fonte, formulário, empresa e política configurados antes de processar.
- Assinatura inválida não acessa banco nem API. Nenhum token em URL ou log.
- Eventos duplicados produzem um único cadastro/oportunidade; falha transitória permite reprocessar.
- Campos não autorizados, respostas de saúde e payloads brutos não são persistidos nem publicados no grafo.
- Formulário não concede marketing ou compartilhamento automaticamente.
- Fonte sem credencial/homologação permanece indisponível; pausa impede ingestão e processamento.
- Conexão real exige ativos administrativos, permissões e testes do provedor. Sem esses dados, não declarar ativação.

## Pesquisa
O catálogo atual já descreve Meta Lead Ads, mas não implementava seu runtime. O usuário identificou o projeto correto como `rrodrigogon-byte/viral-gram`, privado, branch `genspark_ai_developer`. O conector GitHub tem acesso de leitura; a conta CLI escolhida para publicação não tem acesso a esse repositório. Não alterar permissões para compensar essa diferença.

O arquivo LICENSE declara MIT com termos adicionais de serviços de terceiros e uso responsável; não foi copiado código. O projeto possui agentes de conteúdo/calendário, cliente de publicação Instagram com versão Graph fixa e armazenamento JSON local. O arquivo de autenticação inspecionado mistura escopos, retorna token no objeto de conta e usa token em query. Esses trechos precisam de adaptação ao cofre, isolamento e validação de OAuth da plataforma, não incorporação direta. Nenhuma publicação, coleta ou modelo pago do Viral-gram foi executado.

A integração de conteúdo do Viral-gram é distinta da captura de leads: produzir legenda/calendário não comprova acesso a formulários, mensagens ou dados de audiência. Próxima etapa: ponte de rascunhos/editorial com revisão humana e IA já disponível no Cérebro, depois homologação das capacidades oficiais por conta.

Fontes primárias: https://developers.facebook.com/docs/marketing-api/guides/lead-ads/retrieving ; https://developers.facebook.com/docs/graph-api/webhooks/getting-started ; https://github.com/facebook/facebook-nodejs-business-sdk/blob/main/src/objects/lead.js . As páginas developers.facebook.com retornaram 429 nesta pesquisa; não tentar contornar. Campos do recurso Lead foram conferidos no código oficial, sem copiá-lo ou instalar dependência.
