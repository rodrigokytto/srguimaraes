# Análise de preços e entregas para compras da construtora

Data: 26/10/2026, America/Cuiaba. Esta análise separa capacidade documentada, teste real e integração homologada. Não autoriza compra, mensagem a fornecedor, ampliação de escopo ou aceitação de contrato.

## Situação comprovada

- Mercado Livre: OAuth válido; `/users/me` e aplicação própria retornam 200, conta/aplicação ativas. Leitura do anúncio público de homologação retorna 403 `access_denied`. Leitura de publicações e de vendas/envios selecionadas no DevCenter. Nenhuma permissão ampliada. `sandbox_mode=true` e ausência de certificação não comprovam a causa da recusa. Não habilitar coleta automaticamente enquanto anúncio/preço/frete não tiverem cobertura validada.
- Hiperliga e Telhanorte: adaptadores públicos já entregues. Catálogo anunciado não equivale a estoque reservado, orçamento de lote ou compromisso de entrega em Tangará da Serra. O histórico de cada execução continua sendo a evidência da disponibilidade da fonte.
- Comparador existente: exige mesma referência técnica, marca/modelo/unidade, CEP e condição de pagamento; arredonda para embalagens inteiras, aplica mínimo, verifica estoque, validade, prazo e custo entregue do lote. Frete desconhecido não vira zero. Hoje usa cotações informadas pela equipe, ainda sem ponte automática entre catálogo e cotação confirmada.

## Mercado Livre: recursos corretos

1. Identidade e especificação do anúncio: `GET /items/{id}`. Não tentar variantes de rede/credencial para contornar 403. Conferir ID, condição nova, marca/modelo, embalagem e variação exata.
2. Preço vigente: `GET /items/{id}/sale_price?context=channel_marketplace`. O adaptador passa a exigir o preço oficial BRL em centavos desse recurso, sem depender do campo legado `price` em `/items`. Recusa no preço interrompe a coleta, com etapa `preco`, sem reaproveitar valor antigo. A documentação admite token de outro vendedor, retirando metadados privados da promoção; isso não garante acesso à aplicação atual. Testes de contrato não substituem homologação real de anúncio, preço e frete.
3. Escalas de quantidade: quando aplicável e elegível, consultar preço por quantidade no contexto `channel_marketplace,user_type_business` e `quantity`. Não presumir que conta/fornecedor tenham condições B2B ou que descontos sejam universais.
4. Frete/entrega para CEP: `GET /items/{id}/shipping_options?zip_code={cep}`. A documentação descreve estimativa de UM artigo. Não multiplicar frete ou prometer entrega do lote. Não confundir endpoint de custo do vendedor com custo do comprador.
5. Para homologar: anúncio válido; preço oficial BRL com precisão de centavos; resposta de frete com CEP correspondente; disponibilidade/variação explícitas; data/hora e escopo de quantidade. Se o frete não estiver disponível, mostrar pendência e excluir de ranking de custo entregue.
6. Critério de ativação: testar na aplicação real e CEP do destino, registrar evidência sem token/PII, ativar somente capacidade validada. A conexão OAuth sozinha não satisfaz o critério. Se persistir 403, levar evidência ao canal oficial de integradores para confirmar elegibilidade, escopo e alcance sobre anúncios de terceiros. Não ampliar escrita como tentativa de reparo.

## Fontes adicionais

| Fonte | Uso possível | Dependência e limite |
|---|---|---|
| Hiperliga / Telhanorte | Preços anunciados e especificação de amostras de materiais | Cobertura parcial; frete e prazo de lote para a obra precisam de confirmação. Respeitar robots e regras de cada loja; não usar checkout bloqueado. |
| Magalu Empresas B2B | Catálogo e cotação contratada | Necessita parceria/campanha e credenciais próprias. API de seller não é catálogo aberto para comprador. Homologar contrato do frete e prazo antes de ativar. |
| Amazon Creators API | Pesquisa, ofertas, marca e disponibilidade anunciada | Programa de afiliados, elegibilidade e regras de exibição/retenção; não garante prazo para CEP de obra. Não tratar como API irrestrita de compras corporativas. |
| Loja VTEX com autorização | Catálogo e simulação de logística por SKU, quantidade, vendedor e CEP | A plataforma suporta SLA/preço/prazo, mas a permissão precisa ser da loja. A capacidade técnica não autoriza acessar checkout bloqueado. |
| Fabricantes, distribuidores e lojas locais | Tabela de preço, estoque e cotação por lote | API/feed por acordo, importação CSV/JSON ou proposta recebida. Priorizar TGA, região e Cuiabá para materiais pesados. Sem envio automático de solicitação a fornecedor nesta entrega. |
| SINAPI / índices de construção | Referência de orçamento e evolução de custo | Índice de referência, não oferta executável nem promessa de estoque/frete. Manter separado do ranking de fornecedores. |

## Dados necessários para decisão de compra

- Demanda: obra/etapa, material técnico, marca/modelo aceitáveis, norma/classe/resistência quando relevante, quantidade/unidade base, tolerância de excedente, CEP e data de necessidade.
- Oferta: fornecedor/origem, SKU/EAN quando existente, variação, embalagem/conteúdo, mínimo, preço e escala, moeda, condição de pagamento e tributos incluídos ou pendentes.
- Logística: quantidade efetivamente cotada, frete total, descarga/acesso de caminhão, retirada/entrega, prazo confirmado versus estimado e validade.
- Evidência: fonte/URL, instante de consulta, versão da resposta mínima, confirmação do fornecedor, frescor, motivo de indisponibilidade e confiança. Nunca guardar CPF, dados pessoais do vendedor ou tokens junto à oferta.
- Resultado: custo entregue do lote e por unidade útil, excedente, economia frente à compra anterior/orçamento, cumprimento da janela e pendências. Ranking de ofertas confirmadas separado de oportunidades anunciadas.

## Sequência de implementação

1. Finalizar diagnóstico independente de preço oficial ML; manter agente bloqueado se capacidade negada.
2. Migrar leitura de preço para `sale_price` sem fallback para campo em descontinuação e sem presumir benefício pessoal/B2B.
3. Separar falha de catálogo/preço e frete, preservando evidência parcial sem atribuir preço confirmado ao lote; relatar cobertura por etapa.
4. Conectar catálogo a uma proposta de cotação com lacunas visíveis. A equipe confirma embalagem, lote, frete e prazo antes de entrar no comparador existente.
5. Ligar demanda ao cronograma da obra: data limite para cotar/comprar a partir de prazo confirmado + margem configurável, com alertas internos auditados e sem pedido comercial automático.
6. Homologar cada parceiro com casos reais autorizados; só depois habilitar coleta recorrente. Pausa, último sucesso, próxima execução e histórico permanecem na Central.
7. Medir cobertura de demandas, cotações completas, economia efetiva, diferença anunciado/confirmado e cumprimento do prazo. Não estimar economia em ofertas tecnicamente diferentes.

## Fontes oficiais consultadas

- https://developers.mercadolivre.com.br/pt_br/api-de-precos
- https://developers.mercadolivre.com.br/pt_br/precos-por-quantidade
- https://developers.mercadolivre.com.br/pt_br/produto-consulta-de-usuarios/custos-de-envio
- https://developers.mercadolivre.com.br/pt_br/autenticacao-e-autorizacao/erro-403
- https://institucional.magaluempresas.com.br/api-gateway-externo
- https://b2b-platform-docs.luizalabs.com/introduction (referência já documentada no projeto; indisponível para releitura pelo buscador nesta análise)
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/resources/offersV2
- https://developers.vtex.com/docs/guides/orderform-fields

## Continuação autorizada: cenários independentes de leitura

Em 26/10/2026, o responsável autorizou cenários adicionais para investigar o 403. O diagnóstico privado existente ganhou a opção `MERCADO_LIVRE_DIAGNOSTICO_CENARIOS=leituras-oficiais`: conta, busca limitada a uma resposta de argamassa, catálogo técnico, anúncio conhecido, lote, preço, frete para o CEP geral de TGA e listagem da própria conta como controle. Não há troca de identidade, IP, escopo ou credencial para contornar a recusa de um recurso.

A documentação de Busca de itens atualizada em 31/08/2026 estabelece `/items/bulk?ids=` como substituto de `/items?ids=` e `status_code` como código de cada elemento. O teste usa o recurso novo; HTTP 200 externo não transforma uma recusa 403 interna em sucesso. Referência: https://developers.mercadolivre.com.br/pt_br/itens-e-buscas.

O relatório contém somente cenário, HTTP, categoria de recusa, quantidade da amostra e códigos dos elementos do lote. Identidade da conta, contatos, tokens e corpos brutos são descartados. Cada recurso é consultado uma vez, por GET, com o token da conexão da empresa; 429 encerra a matriz. O diagnóstico não salva ofertas nem monitoramentos, não homologa ou habilita agentes e não envia compras ou mensagens. A renovação normal da conexão continua a cargo do componente OAuth existente.

Os testes verificam ausência de dados pessoais e segredos na saída, separação de capacidades, recusa interna no lote e interrupção por limite. A imagem de diagnóstico e a execução são registradas nas evidências operacionais locais; nenhuma promoção do serviço público é necessária para esse ensaio.

### Continuidade das integrações completas

O responsável confirmou o escopo de todas as categorias de materiais. Isso permite ampliar a pesquisa e os adaptadores permitidos, mas não representa consentimento dos titulares de contas de fornecedores. Novas fontes seguem pendentes até teste real autorizado.

O diagnóstico agora informa `estadoCatalogo`: `sem_oferta` somente quando o produto está ativo e `buy_box_winner` é explicitamente nulo; `produto_inativo` quando o provedor informa inatividade; `formato_desconhecido` para estrutura incompatível ou campos ausentes; `oferta_sem_preco` e `oferta_com_preco` para ofertas interpretadas. O retorno continua sem identidade, corpo bruto ou valor comercial. Fonte oficial: https://developers.mercadolivre.com.br/buscador-de-produtos.

O caminho oficial de Magalu com gateway próprio exige onboarding comercial, campanha B2B e credenciais associadas à campanha antes do acesso. A documentação recomenda credenciais distintas entre campanhas e homologação em staging. A construtora ainda precisa informar titular comercial e confirmar elegibilidade para compras internas. Não implementar endpoints adivinhados nem misturar API seller e programa de catálogo. Fontes: https://institucional.magaluempresas.com.br/api-gateway-interno e https://b2b-platform-docs.luizalabs.com/.

Próximas homologações externas: campanha Magalu; fornecedor com consentimento para o próprio catálogo ML; catálogo ou arquivo de fornecedor local; cobertura de entrega em TGA por produto e quantidade. Nenhuma delas é marcada ativa apenas por preparação da interface.

### Esclarecer lote e referência atual de catálogo

O primeiro ensaio em lote respondeu 200, mas a projeção `attributes=body.id,body.status` não permitiu identificar o resultado individual. A continuação remove essa projeção, conservando os limites de tamanho da resposta e sem registrar o corpo bruto. Não interpretar ausência de código como sucesso.

Como o catálogo técnico respondeu, a matriz pode consultar o primeiro produto retornado e seu `buy_box_winner`, conforme a documentação de Buscador de produtos. A busca filtra `status=active` para excluir produtos pais/inativos. Somente um produto ativo e com anúncio identificado pelo provedor gera os controles de detalhe, preço e frete; o relatório guarda apenas presença de oferta/preço válido e códigos HTTP, nunca identidade de vendedor ou conteúdo bruto. Isso verifica se a referência anterior era um caso isolado e não presume direito irrestrito de leitura. São no máximo 14 consultas GET na mesma conexão; 429 encerra o ensaio. Fonte: https://developers.mercadolivre.com.br/pt_br/publicacao-de-produtos/buscador-de-produtos.
