# Fontes e operação regional — 27/10/2026

## Verificado diretamente no navegador
- App Meta RR Social Publisher 1111696947748598: publicado, administrador, caso de uso Instagram existente. Não foi revelada chave nem gerado token.
- Instagram Guimarães: https://www.instagram.com/guimaraesimoveistga/ . Nome Guimarães Imobiliária | Tangará da Serra MT, CRECI J6949; link de apresentação aponta a guimaraesimoveistga.com.br/imoveis-venda. A vinculação administrativa à conta atual ainda não foi comprovada.
- Facebook público localizado: https://www.facebook.com/guimaraesimoveistga/ . Resultado de pesquisa aponta Tangará da Serra e o domínio oficial; não aparece na lista administrada desta sessão.
- Páginas administradas na sessão: Rodrigo Ribeiro Gonçalves. Não presumir que seja a Guimarães nem escolher como destinatária de leads imobiliários.
- Caso de uso Lead Ads disponível no app: “Capturar e gerenciar leads de anúncios com a API de Marketing”. Salvo após autorização específica do responsável em 27/10/2026; confirmado na lista de casos de uso. Permissão leads_retrieval aparece como Pronto para teste; pages_manage_metadata ainda mostra Adicionar. Nenhum token, assinatura de página ou webhook ativado. Não interpretar o caso de uso salvo como acesso concedido aos ativos dos negócios.

## Grupos descobertos, não conectados
Pesquisa autenticada por “compra venda Tangará da Serra”; visibilidade pública informada pela interface. Links canônicos sem rastreamento:
- Vendas em Tangará da Serra - MT: https://www.facebook.com/groups/678313962283114/
- Compra e Vendas Tangará da Serra - MT: https://www.facebook.com/groups/651533469018490/
- Compra e Venda Marketplace Tangará: https://www.facebook.com/groups/716895115128661/
- Bom Negócio Tangará da Serra: https://www.facebook.com/groups/1502851989968331/
- Tangará da serra compra venda aluga: https://www.facebook.com/groups/2396515573850815/
- TANGARÁ DA SERRA/MT & REGIÃO - CLASSIFICADOS I: https://www.facebook.com/groups/220793564639260/

Nenhuma solicitação de participação, mensagem, publicação ou coleta de membros realizada. Os grupos não são parceiros confirmados. A lista permite abrir e conferir uma oferta; não oferece uma API de varredura. Não reutilizar cookies do navegador em robôs de produção.

## Fluxos operacionais
| Negócio | Sinal útil | Transformação autorizada | Limite |
| --- | --- | --- | --- |
| Imobiliária | imóvel à venda/locação, redução de preço | oferta pública normalizada → radar → análise → grafo da empresa | anúncio não prova venda; autor não vira contato |
| Construtora | terreno, infraestrutura anunciada, empreendimento, oferta de material | comparar área/base, localização, custo total e data; revisão por comprador | não misturar terreno com área construída ou preço sem frete com custo entregue |
| Ótica | pedido explícito de orçamento/atendimento em formulário próprio | Meta webhook → fila → Pessoas → CRM da ótica | sem receita, diagnóstico ou inferência de saúde |
| Outros negócios | formulário administrado da empresa correta | rota por página/formulário/empresa | sem compartilhamento entre empresas por inferência |

## Sequência para ativar com segurança
1. Confirmar administrador e ativos de cada negócio; identificação pública de perfil não concede acesso.
2. Habilitar apenas casos de uso e permissões necessários, sem contratar anúncios ou ampliar escrita de campanhas.
3. Configurar segredos no cofre e rotas por formulário na candidata consolidada; o webhook Lead Ads é de página/leadgen, não de mensagens do Instagram.
4. Cadastrar URL real de política e pergunta explícita de autorização para atendimento.
5. Testar assinatura, lead oficial de teste, empresa A/B, repetição, pausa, retomada, revogação e acesso negado.
6. Configurar rotina autenticada, rate limit e observabilidade sem conteúdo pessoal. Hoje não há agendador Meta ativado.
7. Para grupos: obter meio de acesso efetivamente suportado/autorizado; enquanto não existir, usar conferência assistida e importador de ofertas. Não afirmar que grupos estão sincronizados.
8. Promover somente candidata consolidada com produção atual, backup e validação. Não publicar esta branch antiga sobre trabalho paralelo.

## Alerta vermelho
É uma prioridade interna, nunca “compra garantida”. Regras, validade e limitações estão na spec. Relações BASEIA_SE mostram comparáveis; a projeção preserva empresa e origem. Validade é conferida no cliente a cada 30 segundos. Atualizar o radar após alterações de preço: o alerta não rastreia mudanças da fonte em tempo real.

## Limites da entrega
Classificação atual é de imóveis de venda; não criar prioridade vermelha de materiais ou produtos ópticos usando comparáveis imobiliários. Outros modelos exigem produto/SKU, quantidade, tributos, frete, prazo e dados próprios validados. Sem avaliação financeira, promessa de valorização ou abordagem automática.

## Direcionamento confirmado pelo responsável
Em 27/10/2026 o responsável definiu foco em oportunidades de sites, marketplaces e publicações gerais de TGA/região, sem solicitar administração das páginas Guimarães. Outro agente está publicando: não alterar serviço ou tráfego até coordenação explícita. A CLI GitHub foi autorizada com workflow e a árvore preservada foi enviada no PR #64.

Rodada local real de 27/10: 23 anúncios em Pompeu (6), MP (6), Kalari (5) e Casarão (6), 12 de Tangará da Serra e 11 de Sapezal. São 18 com área informada. Limite de seis detalhes por fonte, com robots e pausas. Nada gravado em produção; não representa cobertura completa. Ensaio local do grafo com empresa fictícia: 46 nós e 23 relações. Sem acervo próprio recente no ensaio, não há alerta vermelho certificado. Não inferir lead pessoal nem desconto de mercado a partir de menor preço total.

## Pesquisa adicional — 27/10/2026

Amostra local de 50 anúncios de dez fontes: Tangará da Serra (29), Sapezal (11), Campo Novo do Parecis (5), Diamantino (4) e Barra do Bugres (1). São 34 anúncios com área; não é censo nem total deduplicado de imóveis. Comparação com 354 referências válidas do acervo observado em 21/10/2026, preservando a data original: maior amostra comparável de um anúncio, zero alertas vermelhos. Disponibilidade do acervo não reconfirmada.

A conferência de anúncio real encontrou “12 × 45 m² (540 m²)” interpretado incorretamente como 45 m². O leitor agora descarta medidas laterais antes de extrair área explícita; sem total declarado, deixa área ausente. Teste cobre os separadores x e ×, com e sem total explícito. Os 16 testes específicos e `pnpm verificar` passaram.

O caderno de oito casos reais inclui anúncios, infraestrutura e planejamento público de compras. Planejamento não é edital aberto; notícia de obra não comprova entrega ou valorização; preço anunciado não comprova preço de transação. Relações propostas para o grafo não equivalem a dados já importados. Pesquisa sem escrita em produção ou alteração do GCP, preservando o outro publicador.
