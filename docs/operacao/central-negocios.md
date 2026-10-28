# Central de negócios — imobiliária e construtora

Acesse **Plataforma → Central de negócios** (`/plataforma/negocios`). A empresa é resolvida pela sessão e pelos módulos disponíveis ao perfil. A central usa dados persistidos dos módulos existentes; **Atualizar oportunidades** não consulta APIs externas nem envia contatos.

## Frentes e fontes

| Frente | Entrada automática disponível | Complemento humano |
|---|---|---|
| Recuperar interessados | Atendimentos abertos da imobiliária, com referência ao pedido | Confirmar necessidade atual e oferta disponível |
| Captar para procura existente | Pelo menos duas pessoas canônicas distintas, procura atualizada em 30 dias e sem correspondência no estoque próprio | Confirmar interesse e conferir oferta do grupo antes de captar |
| Retomar visitas e propostas | Atendimentos nesses estados | Conferir se a visita ocorreu e registrar decisão; status não comprova resultado |
| Vender estoque próprio | Unidades disponíveis da construtora, propostas abertas e correspondências autorizadas com procuras imobiliárias | Conferir interesse, preço e disponibilidade |
| Administração de locações | Pedidos próprios de anúncio para locação | Confirmar titularidade, interesse e condições da administração |
| Atendimento empresarial | Interesse em imóvel comercial da carteira | Qualificar organização e escopo; tipo do imóvel não identifica o comprador |
| Obras privadas | Obras por encomenda planejadas e dossiês próprios | Verificar se já há contrato e confirmar escopo, orçamento e capacidade |
| Licitações | Editais futuros de fonte atual e disponível | Habilitação, capacidade técnica/financeira, retificações e prazo |
| Planejamento público | PCA e propostas Transferegov já coletados | Verificar orçamento, demanda e forma futura de contratação |
| Serviços complementares | Projetos e contratos públicos e dossiês privados autorizados | Investigar demanda acessível; contrato publicado não significa obra disponível |
| Terrenos e permutas | Terrenos do estoque imobiliário | Titularidade, urbanismo, ambiente, demanda e orçamento; permuta indicada não é aceite contratual |
| Proteção de margem | Consumo documentado do orçamento acima de 100% ou compras recebidas sem documento | Comparar mesmo escopo, quantidade, frete, qualidade, prazo, tributos e pagamento |

Todas as frentes também aceitam cadastro manual com evidência. Isso permite registrar oportunidades de parceiros, reformas, expansão e estudos territoriais sem declarar que uma integração pendente já funciona.

Procura sem identidade canônica não aumenta a contagem de clientes distintos. Perfis com requisitos diferentes ficam separados; texto livre não é reinterpretado como um perfil estruturado. As coletas podem ser parciais e zero sinais não comprova ausência de mercado. Fontes indisponíveis preservam o histórico e impedem avanço até nova conferência; resultados parciais não retiram registros que não apareceram naquela página.

## Jornada comercial

1. Selecione a empresa e use **Atualizar oportunidades**, ou **Registrar oportunidade** com título, cidade, frente, motivo e referência.
2. Abra a oportunidade. Confira sua fonte, situação, data e pendências.
3. Em **Qualificar**, escolha um responsável ativo, defina o prazo e a próxima ação concreta e registre a evidência de cada critério exigido. Operador atribui a si mesmo; gestor pode atribuir a outra pessoa.
4. Em **Preparar proposta**, registre a referência, validade, receita própria estimada, custo estimado e evidência. Comissão imobiliária é diferente do preço do imóvel. Proposta não significa contrato.
5. O perfil financeiro confirma o contrato com referência, data, natureza da receita, valor próprio e evidência. Uma referência de contrato não pode ser contada em duas oportunidades da mesma empresa.
6. No modo manual, registre recebimentos e custos efetivos com data e evidência. Cada movimento recebe chave única. Recebimento parcial mantém o contrato aberto; recebimento integral muda a etapa. Estornos referenciam o movimento original, não apagam histórico e não podem superar seu saldo.
7. Para comissão ou taxa de contrato do portal, informe o identificador do contrato. O servidor verifica confirmação, empresa e pessoa canônica. Use **Conciliar com o portal** para atualizar o resultado, inclusive estornos na origem. Não acrescente movimentos manuais ao mesmo vínculo.
8. Oportunidade sem contrato pode ser encerrada com motivo de perda. Contratos confirmados preservam o registro financeiro; cancelamentos e estornos são tratados na origem apropriada.

Mudança relevante na fonte ou nas premissas exige nova qualificação antes de avançar. Confirmações e valores já registrados não são apagados quando a fonte sai do radar. O prazo do edital é conferido inclusive no horário, não apenas na data.

## Estudos de terrenos e expansão

Em **Estudo de viabilidade**, informe área considerada, custo por m², terreno ou contrapartida, projetos, licenças, infraestrutura, tributos/comercialização, contingência e receita bruta estimada. Registre de onde vieram as premissas e evite somar novamente itens já contidos no custo por m².

A central guarda custo total, resultado e margem estimados, além de sensibilidades explícitas de custo 10% maior e receita 10% menor. São cálculos sobre premissas declaradas, sem previsão de valorização, laudo ou aprovação urbanística/ambiental. O estudo não alimenta recebimentos nem converte VGV em comissão. Titularidade e demais diligências continuam sendo critérios próprios de qualificação.

## Proteção de margem

Após qualificar a frente de margem, o financeiro pode usar **Conferir economia**. Informe custos documentados anterior e novo e confirme a equivalência de escopo e condições. A redução positiva fica registrada como **economia declarada**, em indicador próprio, sem contrato fictício ou receita de venda. Essa conferência é uma declaração auditada da equipe, sem confirmação bancária automática.

## Indicadores e acesso

- Contagens: sinais ativos, qualificados, propostas, contratos, perdas, melhorias e oportunidades sem responsável.
- Valores financeiros, sob permissão própria: receita estimada das propostas, receita contratada, recebimentos, custos, resultado registrado e economia declarada separada.
- Preço de imóvel, orçamento e investimento público continuam como referências, nunca faturamento presumido.
- Resultado de recebimentos menos custos não representa margem completa se houver custos ainda não registrados.
- A ferramenta de agente consulta somente resumo comercial autorizado; não recebe comprovantes ou livro financeiro e não executa ações.
- Nenhuma integração bancária, contato, emissão fiscal, oferta ou coleta externa é ativada por esta central.

## Implantação e manutenção

Persistência no schema `crm`, tabela `registro` já existente, com RLS por tenant e escopo de empresa em todas as operações. Controle de versão impede sobrescrever alterações concorrentes; chaves de movimento impedem repetir o mesmo lançamento. Não há nova dependência externa nem nova migration nesta entrega.

Configurações e homologações já exigidas pelos canais, fontes e financeiro permanecem necessárias. O ambiente publicado não recebe registros fictícios durante a conferência da entrega.


## Sequência de adoção e oportunidades de negócio

1. **Organizar a carteira:** responsáveis conferem cadastros e pedidos; sem identidade canônica, não se conta uma pessoa como duas procuras distintas. Atualizar fontes existentes e registrar lacunas com evidência.
2. **Priorizar conversão:** trabalhar recuperação de interessados, visitas e propostas em aberto antes de ampliar captação. Registrar ação e prazo; medir qualificados, propostas, contratos e recebimento efetivo.
3. **Captar com demanda comprovada:** conferir grupos de procura sem oferta própria, buscar imóveis ou parceiros compatíveis e documentar autorização. A central identifica o sinal; a negociação e o consentimento exigem atuação da equipe.
4. **Expandir receita recorrente:** qualificar administração de locações e atendimento empresarial com escopo, custos e capacidade definidos. Registrar taxa/comissão própria, sem usar o valor do patrimônio como receita.
5. **Vender e construir:** conferir estoque da construtora, compatibilidades com pedidos, obras por encomenda e projetos privados. Dossiê privado observado não comprova contratação ou acesso comercial.
6. **Prospectar setor público:** usar editais e planejamento como referências rastreáveis. Conferir habilitação, prazos, documentos, capacidade e forma de contratação. Nunca tratar orçamento público como receita contratada do grupo.
7. **Estudar terrenos e proteger margem:** registrar premissas e diligências; comparar custos equivalentes. Somar economia separadamente de faturamento e acompanhar recebimentos menos custos registrados.
8. **Rotina de gestão:** revisar responsáveis, prazos, fontes desatualizadas, perdas e resultados. A atualização da central é acionada pela equipe; não há contato comercial automático nem disparo fiscal a partir desses sinais.

## Verificação da entrega

Foram incluídos testes de domínio, autorização, fontes comerciais, concorrência e isolamento em PostgreSQL, além de jornadas de computador e celular para imobiliária, construtora e terrenos. A publicação só deve usar a imagem examinada e preservar a revisão vigente, com conferência autenticada de leitura após a promoção. O relatório de publicação registra os identificadores e resultados efetivos.

## Inteligência regional e concorrência

A central imobiliária apresenta o recorte de 12 municípios de Tangará da Serra e região. A consulta usa somente os registros persistidos do radar de mercado. **Reanalisar dados disponíveis** não busca novos anúncios nem envia mensagens. A leitura exige `integracoes.ler` além do acesso à central.

Os indicadores distinguem anúncios próprios, anúncios externos recentes, empresas identificadas no catálogo e empresas com anúncios observados. O catálogo inicial contém 16 referências públicas e pode ser ampliado após pesquisa. Essas contagens não representam todos os concorrentes, imóveis únicos ou compradores do mercado. Municípios sem ofertas externas são lacunas de cobertura, não ausência de negócios.

Fontes desligadas, sem sucesso, com mais de 48 horas ou falha posterior ficam explícitas. Os candidatos de parceria usam comparação já existente com pelo menos três anúncios do próprio acervo, mesmo recorte e diferença por m² de pelo menos 15%, sem possível duplicado ou leilão. Isso não é laudo nem garantia de preço ou margem. O botão **Atualizar oportunidades** leva os candidatos atuais para a frente **Parcerias e ofertas do mercado**, com disponibilidade, interesse, documentação e autorização pendentes de conferência. Autorização de parceria é critério obrigatório da qualificação. Nenhuma oferta de terceiros vira automaticamente imóvel da carteira.

O filtro de município mostra cobertura e empresas do catálogo naquele município de referência. Uma empresa pode atuar em outras cidades. Links da evidência e, quando existente, do nó já projetado no grafo permitem aprofundar a investigação. A nova consulta não cria nós nem declara sincronização inexistente. O serviço regional respeita tenant e empresa; nenhum cliente é compartilhado entre empresas.

Pesquisa e limites: `docs/pesquisa/NEGOCIOS-REGIONAIS-20261027.md`. As fontes complementares de planejamento público continuam referências documentais, sem serem apresentadas como novas APIs ativas nesta entrega.
