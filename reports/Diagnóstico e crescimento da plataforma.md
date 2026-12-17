# Consolide a operação para crescer melhor

**Diagnóstico e crescimento da plataforma · Versão 1.0 · 22/10/2026**  
**Status:** síntese técnica e de negócio para decisão; prontidão de produção e resultados comerciais ainda não comprovados.  
**Base:** quatro notas desta rodada, com conferências pontuais de código. Todas as fontes externas citadas foram acessadas na pesquisa em **22/10/2026**; não houve nova pesquisa externa nesta síntese.

## 1. A unificada é a base recomendada; a prioridade é fechar a jornada comercial

**Recomendo consolidar o desenvolvimento no `Imob_facil-unificada` e concentrar o primeiro ciclo de investimento em transformar demanda em atendimento, visita e resultado rastreáveis.** Os três projetos possuem implementação imobiliária relevante; completa e unificada acrescentam portal, canais, Cliente 360 e outros negócios, mas ainda apresentam ligações incompletas entre identidade, consentimento, CRM e eventos. A unificada traz avanços concretos em disciplina operacional e honestidade dos indicadores, o que justifica escolhê-la como candidata principal, condicionado à execução dos testes e aos critérios de liberação deste relatório. O site publicado respondeu a GET, mas sua interface não foi renderizada e sua versão não foi vinculada a nenhuma das árvores locais. O diferencial comercial mais promissor é combinar orçamento, estoque confiável, recuperação de procura sem oferta e próxima ação do corretor, com resultado mensurado. Liderança deve ser uma hipótese validada em um nicho e em coortes reais, sem promessa de ser “número 1” ou estimativa de receita sem dados. A decisão imediata é priorizar integridade operacional e um piloto imobiliário mensurável antes de ampliar automação externa, segmentos ou mídia.

### 1.1 Decisão recomendada e condições de investimento

| Decisão | Encaminhamento recomendado | Condição para avançar |
|---|---|---|
| Base de produto | Unificada como linha principal; original e completa como fontes de capacidades e regressões | Ambiente reproduzível, contratos comparados e verificações executadas |
| Primeira entrega | Pedido persistido → responsável → resposta útil → visita → proposta → contrato/receita vinculados | Evidência por etapa e ausência de duplicação nos cenários de falha |
| Comercialização | Oferta específica para imobiliárias com perda entre demanda e visita | Entrevistas, estoque elegível e disposição a pagar demonstrados |
| IA e grafo | Recursos auxiliares para uma decisão/tarefa; expansão conforme resultado | Autorização, origem, avaliação factual e benefício frente ao processo-base |
| Novos módulos | Manter capacidades existentes; priorizar integração conforme dor contratada | Dono operacional, integração homologada e custo de suporte conhecido |
| Aquisição orgânica | Resolver intenção dos hosts e jornada pública antes de escalar conteúdo | Site comercial identificado, indexação deliberada e experiência renderizada verificada |

A escolha não resulta de quantidade de arquivos, telas ou módulos. Ela decorre de melhorias observáveis: a unificada não chama execução de agentes nas consultas Hoje/Agentes, possui cenários de regressão para rascunho sem envio fictício e agenda com conflito, e retorna taxas nulas onde não há conversão temporal confiável. Esses testes foram **lidos, não executados nesta síntese**. ([Unificada: `plataforma.ts:313–447`](../packages/mod-imobiliaria/src/plataforma.ts#L313), [`correcoes-auditoria.test.ts:26–100`](../packages/mod-imobiliaria/src/correcoes-auditoria.test.ts#L26), [`inteligencia.ts:238–262`](../packages/mod-imobiliaria/src/inteligencia.ts#L238)).

### 1.2 Método, escopo e força das evidências

Foram lidas integralmente as quatro notas: [original](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_original.md), [completa](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_completa.md), [unificada](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_unificada.md) e [site/mercado](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/site_mercado.md). A análise cruzou jornadas, contratos, autorizações, persistência, eventos, métricas e oferta comercial. A implementação prevaleceu sobre READMEs desatualizados; por exemplo, as três notas identificam login individual apesar de documentação antiga afirmar sua ausência.

| Identificador | Recorte e referência observados nas notas | Limite de reprodução |
|---|---|---|
| **O — Original** | `/Users/rodrigoribeirogoncalves/dev/Imob_facil`; HEAD `0808cad` | Árvore com numerosas alterações e arquivos não rastreados; HEAD sozinho não reproduz a análise |
| **C — Completa** | `/Users/rodrigoribeirogoncalves/dev/Imob_facil-completa`; HEAD `423722d30172b1951abd269cc2ee62440fc02a5a` | Árvore limpa no início/fim da pesquisa registrada; dependências ausentes |
| **U — Unificada** | `/Users/rodrigoribeirogoncalves/dev/Imob_facil-unificada`; HEAD `e8411d172ed2420f25b95278ded2c232af2864ad` | Havia exclusão previamente preparada no índice; dependências ausentes; nenhuma reversão feita |
| **P — Publicado** | `https://nossaguimaraes.kytto.com.br/plataforma/grafo` e rotas públicas relacionadas | HTTP/HTML/assets examinados; SHA, digest, configuração, dados e DOM renderizado desconhecidos |

**Evidência estática** confirma caminho de código, não frequência de falha nem incidente. **Check executado** comprova somente o cenário e ambiente descritos. **HTTP observado** descreve resposta pública, não funcionamento autenticado. **Declaração de fornecedor** informa oferta comercial, não resultado independente. **Hipótese** é proposta de produto, negócio ou experimento; não é baseline.

As conferências adicionais foram restritas a divergências relevantes: consultas de agentes, taxas do funil e escopo da memória de IA na unificada. A última revelou uma autorização residual por ID, descrita em F05, sem exploração ou acesso a dados. Não houve instalação, execução de servidor, banco, envio de formulário, nova consulta ampla à web, delegação ou alteração de código, notas, `.env` ou Git nesta síntese. A única entrega editada é este relatório.

Os resultados de checks adiante são os registrados nas notas, acrescidos de uma tentativa final de `pnpm verificar` na unificada, igualmente bloqueada por dependências ausentes. Não foram usados números históricos de testes como prova do checkout atual. Também não foram acessados analytics, Search Console, contratos, faturamento, cadastros reais ou configuração efetiva do ambiente publicado. O diagnóstico é abrangente por jornadas críticas, não uma revisão exaustiva de cada arquivo nem certificação jurídica ou de segurança.

### 1.3 Comparação dos três projetos e do publicado

**Implementado** significa código rastreável; **parcial** significa jornada incompleta; **condicional** exige configuração/homologação. “Não comprovado” não significa inexistente. A coluna publicado é independente das três colunas locais.

| Dimensão | Original | Completa | Unificada | Publicado |
|---|---|---|---|---|
| Descoberta e conversão | Busca por regras, SAC/Price, favoritos, encomenda e pedidos | Amplia assistência e experiências de proprietário | Preserva capacidades e gestão operacional | Textos de CTAs no bundle; comportamento não testado |
| Funil imobiliário | Pedidos, status e próxima ação | Operação sobre leads; atualização geral menos rigorosa | Cadastro manual idempotente, responsável validado e conflito de agenda | GET de shell não comprova painel ou persistência |
| Cliente 360 e CRM | Módulos presentes, sem consumidor de lead | 360 com fontes/identidade/revisão; ponte de lead ausente | Mesma lacuna central; permissões de CRM incompletas | Não auditados via API ou sessão |
| Canais | WhatsApp manual/preparação; Cloud API pendente | Cloud API, webhook, fila e handoff implementados | Implementação oficial preservada; despacho exige correções | Credenciais, templates, entrega e handoff desconhecidos |
| Portal e cobrança | Fiscal/recibos; não demonstrado portal equivalente | Portal individual e Asaas; outros bancos planejados | Portal e emissão com tratamento de incerteza | Operação financeira não verificada |
| Ótica e construtora | Marcadores de futuras fases no grafo operacional | Domínios internos implementados | Domínios ampliados, mas projeções de eventos inconsistentes | Assets não provam conexão de negócios |
| Grafo | Operacional separado do canônico | Operacional, canônico e contrato IA em memória | Mesmas fronteiras; sincronização comandada do acervo | Asset explica projeção separada; grafo não renderizado |
| Eventos e durabilidade | Barramento em memória; persistência opt-in | Outbox persistível, não atômica com domínio | Outbox preservada com problemas de atomicidade/replay | Repositórios, consumidores e filas desconhecidos |
| Autorização | Perfis individuais; leituras podem executar agentes | Legado contorna máscara; consultas ainda executam agentes | Leituras citadas sem execução; legado de Pessoas continua problemático | Nenhum teste de autorização remoto realizado |
| Indicadores | Taxas calculadas com períodos incompatíveis | Mantém taxas inconsistentes | Taxas nulas; ainda faltam coortes e atribuição | Nenhum indicador real consultado |
| SEO/UX | Metadados por JS e fallback genérico | Mesmas limitações de base | Mesmas limitações; acessibilidade precisa validação | Noindex/nofollow, robots bloqueado e sitemap em outro host observados |
| Verificação | Gate reprovado no grafo; tipos/arquitetura/licenças passaram separadamente | Gate bloqueado por dependências; checks puros pontuais passaram | Gate bloqueado antes de iniciar tarefas | HTTP disponível; sem navegador ou validação de jornada |

Fontes da matriz: [O: catálogo `24–149`](../../Imob_facil/apps/api/src/catalogo.ts#L24), [C: catálogo `341–375`](../../Imob_facil-completa/apps/api/src/catalogo.ts#L341), [U: catálogo `371–405`](../apps/api/src/catalogo.ts#L371), [U: operação `738–899`](../packages/mod-imobiliaria/src/index.ts#L738), [C: canais `83–275`](../../Imob_facil-completa/packages/mod-canais/src/atendimento.ts#L83), [P: grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo), [P: sitemap](https://nossaguimaraes.kytto.com.br/sitemap.xml). Detalhes de execução e ambiente estão na seção 5.3.

### 1.4 O que preservar e o que consolidar

| Capacidade reaproveitável | Benefício concreto | Direção de consolidação |
|---|---|---|
| Busca por intenção e parcela | Conversa próxima da necessidade e capacidade de pagamento | Preservar regras/filtros explicáveis; simulação não é aprovação nem CET |
| Encomenda e procura versus oferta | Converter falta de estoque em pauta de captação | Corrigir contagem, ligar demanda a tarefa e medir visita/contrato subsequente |
| Próxima ação e priorização | Reduzir pedidos esquecidos e orientar o corretor | Manter responsável, prazo, motivo e conclusão; contato exige evidência própria |
| Comparáveis de acervo | Apoiar argumentação com amostra explícita | Exibir origem/data/amostra; preço anunciado não é avaliação formal de transação |
| Cliente 360 reversível | Resolver cadastros sem fusão irreversível | Uma identidade com aliases, autoridade de consentimento e revisão de conflitos |
| Grafo com proveniência | Explicar relações e pendências | Visões derivadas de contratos comuns; separar conectado, desatualizado e planejado |
| Motor de automação e emissão incerta | Retomar tarefas sem repetir cegamente efeitos externos | Preservar idempotência, reserva, alçada, reconciliação e auditoria |
| Portal e documentos | Autosserviço e continuidade pós-negociação | Vincular conta à identidade; convergir autorização, arquivo privado e retenção |
| Ótica/construtora | Resolver dores específicas de estoque, venda, obra e custo | Integrar somente casos contratados; manter dado de saúde fora das projeções |

Essas capacidades já se sobrepõem entre árvores; **reaproveitar não significa copiar módulos integralmente**. Cada transferência exige comparar contrato, migrações e cenários de negócio, preservando avanços da unificada. Fontes: [O: financiamento `3–85`](../../Imob_facil/packages/mod-imobiliaria/src/financiamento.ts#L3), [O: decisões `15–113`](../../Imob_facil/packages/mod-imobiliaria/src/decisoes.ts#L15), [C: Cliente 360 `412–435`](../../Imob_facil-completa/packages/mod-pessoas/src/cliente360.ts#L412), [U: emissão `28–116`](../packages/mod-portal/src/emissao.ts#L28), [U: motor `131–165`](../packages/mod-automacao/src/motor.ts#L131).

## 2. Os bloqueadores estão nas fronteiras de dados, autorização e entrega

**P0** bloqueia a liberação da capacidade afetada; não significa derrubar toda a aplicação nem incidente confirmado. **P1** precede dependência comercial do fluxo. **P2** melhora aquisição, eficiência ou escala. Esforços são ordens de grandeza de implementação e validação: **P ≈ 1–2 dias de trabalho; M ≈ 3–7 dias; G ≈ 2–4 semanas ou mais**. Não são compromissos, não somam um cronograma e não incluem homologações, disponibilidade da equipe ou qualidade de dados.

### 2.1 P0: corrigir antes de liberar as capacidades afetadas

#### F01 — Mascaramento do Cliente 360 não cobre rotas legadas

**Projeto/evidência:** C e U. `pessoas.buscar` seleciona dados completos e `pessoas.perfil` retorna pessoa/contatos/vínculos com `pessoas.ler`; o router incorpora o legado, enquanto o perfil novo exige privilégio adicional. ([U: `legado.ts:121–153`](../packages/mod-pessoas/src/legado.ts#L121), [`modulo.ts:114–121,296`](../packages/mod-pessoas/src/modulo.ts#L114), [C: `legado.ts:121–153`](../../Imob_facil-completa/packages/mod-pessoas/src/legado.ts#L121)).

**Impacto e condição:** usuário autenticado com leitura básica pode obter campos que a experiência nova mascara, dentro do tenant. Não é acesso anônimo, exploração remota demonstrada ou fuga entre tenants. **Ação/aceite — M:** aplicar uma política de campos em todas as rotas; perfil sem dados completos recebe máscara também por chamada direta; exportação exige permissão própria e leitura sensível tem trilha.

#### F02 — Mensagens ativas não revalidam opt-out no despacho

**Projeto/evidência:** C e U. Marketing é validado antes da fila; envio/retry verifica canal e janela, sem repetir a autorização completa. Verificação e reserva de contato estão separadas. ([U: `mod-canais/src/index.ts:129–161`](../packages/mod-canais/src/index.ts#L129), [`atendimento.ts:314–402`](../packages/mod-canais/src/atendimento.ts#L314), [`servico.ts:459–539`](../packages/mod-canais/src/servico.ts#L459), [C: `servico.ts:498–524`](../../Imob_facil-completa/packages/mod-canais/src/servico.ts#L498)).

**Impacto e condição:** uma mensagem ativa enfileirada antes da revogação permanece elegível a retry; concorrência pode exceder a cota. Isso exige fila/canal em uso; não há envio indevido observado. **Ação/aceite — M/G:** revalidar no despacho, invalidar pendências revogadas e reservar cota atomicamente; enfileirar→revogar→reprocessar não envia; solicitações simultâneas respeitam a política do grupo.

#### F03 — Produção estrita depende de flag e prontidão não cobre todo o runtime

**Projeto/evidência:** O tem persistência opt-in; C/U adicionam validação estrita, acionada por `AMBIENTE_IMPLANTACAO=producao`. Em U, prontidão aceita lista vazia de pools e não inclui o pool base de Core/CRM na chamada examinada. ([O: `catalogo.ts:45–81`](../../Imob_facil/apps/api/src/catalogo.ts#L45), [C: `producao.ts:1–47`](../../Imob_facil-completa/apps/api/src/producao.ts#L1), [U: `producao.ts:3–10,49–55`](../apps/api/src/producao.ts#L3), [`servidor.ts:48,119–121`](../apps/api/src/servidor.ts#L119)).

**Impacto e condição:** configuração incompleta pode aceitar pedidos com estado volátil ou retornar saúde positiva sem a dependência necessária; a configuração publicada é desconhecida. **Ação/aceite — M:** produção recusa repositório volátil; prontidão acompanha módulos ativos; restart/segunda réplica preservam pedidos e usuários; indisponibilidade de banco crítico retorna 503; restauração é ensaiada.

#### F04 — Assistente público pode perder moderação e aprovação exigidas

**Projeto/evidência:** C/U usam callback de redação que chama `redacao_anuncio` e extrai apenas `.texto`; U documenta rota editorial com aprovação e sem marcação de moderação. Mesmo rotas moderadas dependem da guarda configurada. O também apresenta moderação opcional. ([U: `catalogo.ts:113–118`](../apps/api/src/catalogo.ts#L113), [`index.ts:502–519`](../packages/mod-imobiliaria/src/index.ts#L502), [`mod-ia/src/index.ts:175–199,254–267`](../packages/mod-ia/src/index.ts#L175), [C: `valor.ts:255–269`](../../Imob_facil-completa/packages/mod-imobiliaria/src/valor.ts#L255), [O: `cerebro.ts:130–150`](../../Imob_facil/packages/mod-ia/src/cerebro.ts#L130)).

**Impacto e condição:** com IA ativa, resposta pública pode sair de uma rota editorial sem respeitar aprovação; sem IA, o fallback determinístico reduz esse risco. **Ação/aceite — M:** tarefa própria de atendimento, resultado tipado completo e fallback seguro quando guarda falhar/ausentar; conjunto adversarial sem promessas factuais indevidas, resposta bloqueada respeitada e nenhuma ação externa sem alçada.

#### F05 — Memória de IA melhorou em U, mas decisão direta ainda precisa escopo

**Projeto/evidência:** O usa memória sem tenant. A conferência pontual em U mostrou `tenantId`, seleção por tenant no cérebro e listagem filtrada; portanto o defeito amplo de O não deve ser repetido como se fosse igual em U. Contudo, `aprendizados.decidir` passa apenas ID/decisão/ator a `memoria.decidir`, que não verifica tenant. ([O: `memoria.ts:10–57`](../../Imob_facil/packages/mod-ia/src/memoria.ts#L10), [U: `memoria.ts:70–94`](../packages/mod-ia/src/memoria.ts#L70), [`cerebro.ts:304`](../packages/mod-ia/src/cerebro.ts#L304), [`index.ts:382–391`](../packages/mod-ia/src/index.ts#L382)).

**Impacto e condição:** em instância compartilhada, ator com `ia.administrar` e conhecimento do ID de outro tenant encontra uma decisão sem checagem de propriedade nesse caminho. Não foi demonstrada obtenção desse ID ou execução entre tenants; regras globais de instalação são outro escopo. **Ação/aceite — M:** exigir tenant na decisão, restringir regras globais e convergir com aprovação persistente/auditada; tenant B não altera aprendizado A mesmo conhecendo o ID. P0 antes de liberar administração compartilhada desse recurso.

### 2.2 P1: fechar o ciclo comercial e sua prova operacional

#### F06 — Lead não cria pessoa e oportunidade nos três projetos

**Projeto/evidência:** O/C/U gravam lead e publicam `imobiliaria.lead.recebido`, mas os consumidores necessários de Pessoas/CRM não aparecem nos caminhos rastreados. Em C/U, Pessoas consome venda da ótica; o quadro imobiliário continua baseado em leads agrupados por telefone. ([O: `index.ts:300–313`](../../Imob_facil/packages/mod-imobiliaria/src/index.ts#L300), [C: `modulo.ts:298–325`](../../Imob_facil-completa/packages/mod-pessoas/src/modulo.ts#L298), [U: `index.ts:323–336`](../packages/mod-imobiliaria/src/index.ts#L323), [`mod-crm/src/index.ts:190–199`](../packages/mod-crm/src/index.ts#L190)).

**Impacto/aceite — G:** recadastro, histórico fragmentado e ausência de atribuição até resultado. Criar mapa lead↔registro-fonte↔pessoa↔oportunidade, com identidade revisável; replay não duplica, conflitos vão à revisão e negativas de consentimento permanecem preservadas. Telefone compartilhado não pode forçar fusão de pessoas.

#### F07 — Consentimento e identificação têm autoridades concorrentes

**Projeto/evidência:** C/U mantêm booleans no lead, consentimento de Pessoas/360 e serviço do Core consultado por CRM/Canais. Opt-out do canal revoga no Core, sem projeção correspondente identificada no 360; identificação WhatsApp também usa caminho legado. ([U: `index.ts:306–334`](../packages/mod-imobiliaria/src/index.ts#L306), [`modulo.ts:183–195,305–325`](../packages/mod-pessoas/src/modulo.ts#L183), [`servidor.ts:146–166`](../apps/api/src/servidor.ts#L146), [`catalogo.ts:315–320`](../apps/api/src/catalogo.ts#L315), [C: `cliente360.ts:387–407`](../../Imob_facil-completa/packages/mod-pessoas/src/cliente360.ts#L387)).

**Impacto/aceite — G:** telas e autorização efetiva podem discordar, conforme os registros existentes; Canais também mantém bloqueio próprio, portanto não se conclui que todo opt-out seja ignorado. Definir autoridade por titular/empresa/finalidade/canal, texto/versão e evidência; concessão, revogação, merge e separação produzem resultado coerente em todos os consumidores.

#### F08 — O limite de contato ainda não é um controle único do grupo

**Projeto/evidência:** O conta por lead/sugestão; C/U consultam histórico local de Canais e CRM separadamente. Na completa, check puro mostrou três contatos em cada histórico permitidos isoladamente, enquanto seis agregados bloqueiam. ([O: `agentes-comum.ts:166–185`](../../Imob_facil/packages/mod-imobiliaria/src/agentes-comum.ts#L166), [U: `atendimento.ts:341–350`](../packages/mod-canais/src/atendimento.ts#L341), [`mod-crm/src/index.ts:42–50`](../packages/mod-crm/src/index.ts#L42), [C: `regras.ts:20–58`](../../Imob_facil-completa/packages/mod-crm/src/regras.ts#L20)).

**Impacto/aceite — G:** quatro contatos ativos em 30 dias e intervalo de 48 h não estão comprovados de ponta a ponta. Criar diário único de reserva/consumo/cancelamento por pessoa no grupo, incluindo ações humanas; distinguir solicitado, serviço e campanha, além de tentativa e entrega; contatos de várias empresas/canais respeitam a mesma regra sob concorrência.

#### F09 — Outbox não é atômica e recuperação pode deixar eventos presos

**Projeto/evidência:** O usa barramento em memória. C/U salvam domínio antes de registrar outbox em outra transação; replay seleciona `pendente`/`falhou`, sem recuperar `processando` por lease e sem confirmação por consumidor. Pessoas suprime exceções em ingestão da ótica. ([O: `eventos.ts:24–41`](../../Imob_facil/packages/modulo-sdk/src/eventos.ts#L24), [U: `eventos.ts:112–114,140–233`](../packages/modulo-sdk/src/eventos.ts#L140), [`modulo.ts:305–317`](../packages/mod-pessoas/src/modulo.ts#L305)).

**Impacto/aceite — G:** queda entre gravações pode perder projeção; retry público pode duplicar pedido; consumidor anterior pode repetir efeito. Check puro em C confirmou que `processando` antigo não era selecionado. Registrar evento na transação de origem, chave idempotente no formulário, entrega assíncrona e confirmação por consumidor; falhas injetadas preservam protocolo, recuperam lease e tornam erros observáveis. Não prometer “exactly once”.

#### F10 — Eventos do grafo não correspondem a produtores; compensações também faltam

**Projeto/evidência:** C/U esperam eventos como `otica.venda.confirmada` e `otica.ordem.criada`, enquanto produtores usam venda registrada/paga e OS atualizada. Há payloads sem `empresaId` exigido e diferenças monetárias; no 360 de C, cancelamentos/devoluções não chegam pela ingestão observada. ([U: `mod-dados/src/index.ts:44–51,213–220`](../packages/mod-dados/src/index.ts#L44), [`mod-otica/src/index.ts:406–425,468–487`](../packages/mod-otica/src/index.ts#L406), [C: `mod-construtora/src/index.ts:321–332`](../../Imob_facil-completa/packages/mod-construtora/src/index.ts#L321), [`mod-pessoas/src/modulo.ts:305–318`](../../Imob_facil-completa/packages/mod-pessoas/src/modulo.ts#L305)).

**Impacto/aceite — M/G:** projeções incompletas, scores superestimados e perda silenciosa de confiança. Versionar schemas com empresa, unidade monetária e instante de origem; teste produtor→consumidor inclui venda, devolução, OS, compra e medição; evento inválido é rejeitado com observabilidade e backfill reconcilia com a fonte.

#### F11 — Papéis humanos e escopo de empresa precisam de política explícita

**Projeto/evidência:** CRM exige permissões não concedidas pelos perfis usuais em O/C/U; U também não concede `core.empresa.gerenciar`. No tRPC de U, sessão contém site, mas o contexto preserva tenant/usuário/permissões e aceita outro site do mesmo tenant; portal verifica site adicionalmente. ([U: `servidor.ts:211–342,582–592`](../apps/api/src/servidor.ts#L211), [`mod-core/src/index.ts:39–65`](../packages/mod-core/src/index.ts#L39), [`mod-imobiliaria/src/index.ts:206–210`](../packages/mod-imobiliaria/src/index.ts#L206), [`portal.ts:118–122`](../apps/api/src/portal.ts#L118)).

**Impacto/aceite — M/G:** funções ficam inacessíveis ou equipes de unidades podem ter abrangência maior que a pretendida. Acesso de grupo pode ser deliberado; não é fuga entre tenants. Definir papéis de unidade/grupo, empresas permitidas e permissões por ação; administrador configura o previsto, consulta não grava e A só acessa B com autorização explícita, sem wildcard como atalho.

#### F12 — Roteamento sem RLS e sessão distribuída exigem validação específica

**Projeto/evidência:** U mantém `imobiliaria.site` sem RLS para resolver host, com configuração privada no mesmo registro e DML amplo do runtime; a resposta pública remove campos sensíveis. Login do painel limita tentativas em `Map` por processo; configuração de proxy não foi validada. ([U: migration `0001_imobiliaria.sql:4–13`](../packages/mod-imobiliaria/migrations/0001_imobiliaria.sql#L4), [`repositorio-pg.ts:158–187`](../packages/mod-imobiliaria/src/repositorio-pg.ts#L158), [`permissoes-runtime.ts:13–18`](../apps/api/src/permissoes-runtime.ts#L13), [`servidor.ts:358–398`](../apps/api/src/servidor.ts#L358)).

**Impacto/aceite — M:** a garantia universal de RLS não cobre essa exceção, e reinícios/réplicas reiniciam ou multiplicam a cota de login. Não foi encontrada escrita anônima no diretório nem XSS demonstrado. Separar diretório público mínimo de configuração privada, limitar grants, validar proxy e rate limit compartilhado; testar dois tenants/duas empresas com papel não privilegiado e revogação de sessão entre réplicas.

#### F13 — Link do proprietário depende de segredo aleatório por instância

**Projeto/evidência:** C/U aceitam segredo estável, mas o catálogo não o injeta e a factory usa `randomUUID()`; token não tem expiração própria no trecho de U. Check puro em C confirmou rejeição ao trocar segredo. ([U: `index.ts:194,543–550`](../packages/mod-imobiliaria/src/index.ts#L194), [`catalogo.ts:114–119`](../apps/api/src/catalogo.ts#L114), [`proprietario-token.ts:3–20`](../packages/mod-imobiliaria/src/proprietario-token.ts#L3), [C: `catalogo.ts:105–112`](../../Imob_facil-completa/apps/api/src/catalogo.ts#L105)).

**Impacto/aceite — P/M:** link pode quebrar após restart ou oscilar entre réplicas; estabilizar sem validade criaria acesso duradouro demais. Usar chave versionada, expiração e revogação por imóvel, com plano de rotação; o mesmo link válido funciona em duas instâncias e deixa de funcionar ao expirar/revogar.

#### F14 — “Aprovado”, “enfileirado” e “enviado” ainda se confundem em caminhos distintos

**Projeto/evidência:** O/C podem registrar resposta enviada ao aprovar sugestão sem chamada ao canal; U tem cenário de regressão que impede esse comportamento imobiliário. Entretanto, em U `ServicoCanais.avisar` aceita fallback para conversa de outra empresa e retorna `enviado: true` ao enfileirar. ([C: `plataforma.ts:220–230`](../../Imob_facil-completa/packages/mod-imobiliaria/src/plataforma.ts#L220), [U: `correcoes-auditoria.test.ts:34–49`](../packages/mod-imobiliaria/src/correcoes-auditoria.test.ts#L34), [`servico.ts:413–450`](../packages/mod-canais/src/servico.ts#L413)).

**Impacto/aceite — M:** correção em uma tela não sana todos os fluxos; atendimento pode aparentar concluído ou usar unidade indevida. Exigir conversa/canal da empresa e estados preparado→aprovado→enfileirado→enviado→entregue→respondido, com falha/incerteza próprios; nenhum SLA é encerrado por aprovação ou fila, e ausência de conversa da unidade não usa outra silenciosamente.

#### F15 — Direitos do titular não percorrem todas as cópias derivadas

**Projeto/evidência:** U persiste payload pessoal do lead no outbox; rotinas de anonimização não demonstram expurgo desse diário e de todas as projeções. Busca/assistente preservam texto livre; hash curto determinístico de telefone não comprova anonimização irreversível. O/C têm limites equivalentes em seus caminhos rastreados. ([U: `index.ts:325–334,520–529,565–590`](../packages/mod-imobiliaria/src/index.ts#L325), [`eventos.ts:140–160`](../packages/modulo-sdk/src/eventos.ts#L140), [`cliente360.ts:1399–1453`](../packages/mod-pessoas/src/cliente360.ts#L1399), [`titular.ts:23–25,48–59`](../packages/mod-imobiliaria/src/titular.ts#L23)).

**Impacto/aceite — G:** dado pode permanecer após ação chamada “anonimizar”; não há inventário completo de retenção/exclusão. Minimizar payload, sanitizar texto, definir retenção e tratamento de backup/replay; teste com dados sintéticos demonstra destino de cada cópia e exceção de guarda documentada. Chamar pseudonimização pelo nome correto; validar política com responsável jurídico/privacidade.

#### F16 — Política e custo de IA não estão integralmente impostos pelo runtime

**Projeto/evidência:** U aceita provedores externos por configuração, apesar da diretriz de modelos próprios/GCP; limite mensal usa memória, preço ausente vira zero e falha de consulta de limite empresarial permite seguir. Chamadas do catálogo examinadas não levam empresa. O já tinha custo em memória/preços vazios. ([U: `CLAUDE.md:64–68`](../CLAUDE.md#L64), [`mod-ia/src/index.ts:115–153,268–284`](../packages/mod-ia/src/index.ts#L115), [`cerebro.ts:193–204`](../packages/mod-ia/src/cerebro.ts#L193), [O: `index.ts:163–198`](../../Imob_facil/packages/mod-ia/src/index.ts#L163)).

**Impacto/aceite — M:** configuração herdada pode fugir da política e custo/orçamento ficar subestimado; não há provedor externo ativo confirmado. Impor allowlist, empresa/tenant, uso persistente e preço versionado ou custo “desconhecido”; restart não zera orçamento e falha do controle tem comportamento deliberado por rota. Avaliar custo por caso resolvido, não custo fictício zero.

#### F17 — Captação, atribuição e funil ainda não sustentam CAC ou conversão por coorte

**Projeto/evidência:** nas três árvores, UTM é lida no envio e busca é deduplicada por site/filtros em 30 s; views são acumuladas. U remove taxas inconsistentes, mas status atual não recompõe transições. Transporte estático retorna protocolo sem persistência e formulário pode destacar “recebido”. ([U: `FormularioPedido.tsx:21–35,72–109`](../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L21), [`transporte-estatico.ts:214,240–245`](../apps/site-imobiliaria/src/lib/transporte-estatico.ts#L240), [`index.ts:570–590`](../packages/mod-imobiliaria/src/index.ts#L570), [`inteligencia.ts:238–262`](../packages/mod-imobiliaria/src/inteligencia.ts#L238)).

**Impacto/aceite — G:** navegação pode perder campanha, buscas distintas podem se fundir e demo pode parecer captação real se publicada comercialmente. Separar demo antes do formulário; comercial retorna protocolo persistido após restart; origem inicial/final e transições têm tempo/ID; coorte chega a visita realizada, contrato e receita conciliada. Clique WhatsApp permanece distinto de lead ou envio.

#### F18 — SEO público tem bloqueios observados e limitações locais independentes

**Projeto/evidência:** P entrega `noindex, nofollow` e robots bloqueado, com sitemap em outro host. O/C/U geram metadados por JS e fallback genérico; U não define canonical/`og:url` no helper examinado. ([P: homepage](https://nossaguimaraes.kytto.com.br/), [robots](https://nossaguimaraes.kytto.com.br/robots.txt), [sitemap](https://nossaguimaraes.kytto.com.br/sitemap.xml), [U: `seo.ts:4–24`](../apps/site-imobiliaria/src/lib/seo.ts#L4), [`servidor.ts:623–636`](../apps/api/src/servidor.ts#L623)).

**Impacto/aceite — M/G:** se o host é comercial, a política conflita com aquisição orgânica normal; se é demo, o bloqueio pode ser intencional. Definir host canônico/comercial, manter áreas privadas protegidas, renderizar/pré-renderizar conteúdo público e retornar 404/410 reais; conferir HTML sem JS, sitemap/canonical/redirects e Search Console. Não há perda de ranking quantificada.

#### F19 — Jornada de fechamento, crédito e documento precisa de autoridade única

**Projeto/evidência:** C/U possuem conta portal distinta, mesas de crédito separadas e central documental; no fluxo rastreado, mudar lead para ganho não cria automaticamente contrato/comissão/cobrança. Em C, PDF do portal usa caminho diferente da central com antivírus/revisão. ([U: `portal.ts:77–78`](../apps/api/src/portal.ts#L77), [`catalogo.ts:331–358`](../apps/api/src/catalogo.ts#L331), [C: `mod-portal/src/index.ts:18–36,371–398`](../../Imob_facil-completa/packages/mod-portal/src/index.ts#L371), [`mod-imobiliaria/src/index.ts:771–794`](../../Imob_facil-completa/packages/mod-imobiliaria/src/index.ts#L771)).

**Impacto/aceite — G:** “ganho” não é receita e telas podem exigir redigitação/autorizações diferentes. Designar autoridade para contrato, cobrança, dossiê e arquivo, preservando especializações úteis; caso sintético percorre estados com vínculos únicos, documento publicado passa pela política aplicável e comissão/recebimento têm confirmação própria. Bancos padrão da mesa seguem desconectados até homologação.

#### F20 — Entrega não pode se apoiar em testes locais incompletos ou histórico documental

**Projeto/evidência:** O falhou no teste do catálogo do grafo; C/U não iniciaram checks por falta de Turbo/dependências. O/C usam E2E público estático; U já configura API/site, porém com backend de memória/demo. Em O, workflow de deploy é separado do CI; proteções remotas não foram verificadas. ([O: `autonomia.test.ts:114–127`](../../Imob_facil/packages/mod-imobiliaria/src/autonomia.test.ts#L114), [O: `deploy.yml:12–31`](../../Imob_facil/.github/workflows/deploy.yml#L12), [C: `playwright.config.ts:10–35`](../../Imob_facil-completa/playwright.config.ts#L10), [U: `playwright.config.ts:4–7,27–45`](../playwright.config.ts#L4)).

**Impacto/aceite — M/G:** não há liberação comprovada da base escolhida. Reproduzir dependências/lockfile, alinhar runtime CI/imagem e registrar comandos/saídas; testar contratos intermodulares, RLS real com papel restrito, restart e jornada comercial; promover digest do commit aprovado e verificar dependências. E2E demo e PGlite não substituem persistência/isolamento distribuído.

### 2.3 P2: melhorar eficiência sem confundir hipótese com defeito observado

| ID | Projeto, evidência e condição | Impacto e recomendação | Aceite / esforço |
|---|---|---|---|
| **F21 — UX acessível** | U: [Detalhe `120–133,574–592`](../apps/site-imobiliaria/src/pages/Detalhe.tsx#L120), [formulário `64–90,114–155`](../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L64); C: [grafo `231–324`](../../Imob_facil-completa/apps/site-imobiliaria/src/plataforma/Grafo.tsx#L231). Lacunas estáticas de foco/erros e alternativa ao canvas | Reutilizar foco do menu móvel, associar erro ao campo e disponibilizar lista/tabela do grafo; não atribuir nota WCAG sem auditoria | Teclado, leitor de tela e mobile completam tarefas; Escape devolve foco e erro preserva preenchimento / P–M |
| **F22 — Escala e geografia** | U: [registros `90–115`](../packages/db/src/registros.ts#L90), [busca `411–458`](../packages/mod-imobiliaria/src/index.ts#L411); C: [mercado `35–43`](../../Imob_facil-completa/packages/mod-imobiliaria/src/mercado.ts#L35). Leitura integral/lock amplo; bairro sem cidade/UF em C | Medir volume representativo, paginar/filtrar no banco e reduzir lock; qualificar chave geográfica antes de expandir cidades | p95/p99 e correção de comparáveis aceitos para volume/carga definidos; sem alegar lentidão atual / M–G |
| **F23 — Promessas ao proprietário** | U: [valor `317–340`](../packages/mod-imobiliaria/src/valor.ts#L317). Texto associa oito fotos/selo a visitas e publicação local a portais | Trocar causalidade não medida por hipótese e mostrar estado externo confirmado por portal | Nenhuma promessa de retorno ou publicação externa sem evidência / P |
| **F24 — Contratos e documentação** | O: [trilho `22–29`](../../Imob_facil/.dependency-cruiser.cjs#L22) e [transporte `8–13`](../../Imob_facil/apps/site-imobiliaria/src/lib/transporte-estatico.ts#L8); U: [spec 360 `7–19`](../specs/008-cliente-360/spec.md#L7) versus [módulo `31–42`](../packages/mod-pessoas/src/modulo.ts#L31) | Alinhar documentação/contratos e cobrir imports das aplicações conforme a regra desejada; check verde não prova regra que não está configurada | APIs públicas explícitas, matriz de capacidades atual e documentação aderente / P–M |

## 3. O valor está na jornada, e grafo, site e IA precisam servi-la

### 3.1 Jornadas do cliente e seus gargalos

| Jornada | O que já existe localmente | Gargalo prioritário | Resultado e responsável pela validação |
|---|---|---|---|
| Comprador/locatário: descobrir → avaliar | Busca, filtros, similares, fotos e SAC/Price | Disponibilidade, custo total, metadados e experiência mobile não validados no publicado | Encontrar opção elegível e compreender condições; Produto + curadoria de acervo |
| Interessado: pedir → ser atendido | Formulário/protocolo, atribuição e próxima ação | Persistência/configuração, origem perdida e ponte Pessoas/CRM ausente | Pedido chega uma vez ao responsável e recebe resposta útil; liderança comercial |
| Corretor: atender → visitar | Fila explicável e agenda; U trata conflito | Solicitação pública não é horário confirmado; aprovação de texto não é envio | Contato comprovado, confirmação e visita realizada; coordenação de corretores |
| Negociação: proposta → contrato | Status, proposta, portal e módulos financeiros | Ganho não cria todo o ciclo jurídico/financeiro | Contrato e comissão/receita rastreáveis; comercial + financeiro |
| Demanda sem oferta → captação | Encomenda e procura/oferta | Contagem não mede pessoas únicas; falta ação fechada e retorno | Imóvel captado atende procura e gera visita; captação |
| Proprietário: anunciar → acompanhar | Pedido de anúncio, comparáveis e link de desempenho | Link instável, promessa de portal/visitas sem evidência | Disponibilidade e exposição confiáveis; gestor de carteira |
| Cliente pós-venda: consultar → resolver | Portal, documentos, chamados e cobrança | Identidade/documentos fragmentados; integração externa condicional | Menos retrabalho e resolução verificável; atendimento + financeiro |
| Gestor SaaS: contratar → ativar → renovar | Base modular e experiências de gestão | Provisionamento, custo de suporte e primeiro valor não medidos | Equipe operando a jornada e valor líquido demonstrado; implantação + sucesso do cliente |

As jornadas derivam de [U: pedidos/agenda `738–899`](../packages/mod-imobiliaria/src/index.ts#L738), [U: portal `139–230`](../apps/api/src/portal.ts#L139), [C: decisões `15–113`](../../Imob_facil-completa/packages/mod-imobiliaria/src/decisoes.ts#L15) e [O: inteligência `133–181`](../../Imob_facil/packages/mod-imobiliaria/src/inteligencia.ts#L133). São recursos locais; nenhum desses encadeamentos foi demonstrado no ambiente publicado.

**Ação comercial concreta:** instituir revisão diária de pedidos sem responsável, próximas ações vencidas, visitas sem confirmação e propostas sem retorno, com motivo e próxima etapa. Associar revisão semanal do acervo às encomendas elegíveis não atendidas. A lista de trabalho deve continuar útil mesmo com IA desligada; o efeito esperado é uma hipótese de redução de perdas, medida por coorte.

### 3.2 Grafo acionável exige identidade, origem e atualização rastreáveis

Há três representações relevantes em C/U: grafo imobiliário calculado de leads/acervo/buscas, grafo canônico do módulo Dados e contrato `GrafoMemoria` do módulo IA. O primeiro agrupa cliente por telefone pseudonimizado e inclui marcadores de empresas futuras; o segundo tem ontologia e proveniência; o terceiro não demonstra Apache AGE persistente só por mencioná-lo em comentário. A conta portal também possui identidade própria. ([U: `grafo.ts:102–114`](../packages/mod-imobiliaria/src/grafo.ts#L102), [`plataforma.ts:546–570`](../packages/mod-imobiliaria/src/plataforma.ts#L546), [`mod-ia/src/grafo.ts:1–8,31–39`](../packages/mod-ia/src/grafo.ts#L1), [C: `mod-dados/src/grafo.ts:21–78`](../../Imob_facil-completa/packages/mod-dados/src/grafo.ts#L21)).

**Direção recomendada:** não impor um único banco de grafo a todos os usos. Definir identidade e contratos canônicos, depois derivar visões com finalidade, permissões e atualização próprias. Legado e 360 em C compartilham `pessoas.pessoa` no Postgres, mas usam modelos diferentes de contatos/vínculos/fontes; o problema não deve ser descrito como duas tabelas independentes de pessoa. ([C: `armazem.ts:20–83`](../../Imob_facil-completa/packages/mod-pessoas/src/armazem.ts#L20), [`0002_cliente360.sql:4–14,33–88`](../../Imob_facil-completa/packages/mod-pessoas/migrations/0002_cliente360.sql#L4)).

| Caso de uso proposto | Rastro mínimo | Ação permitida e prova de valor |
|---|---|---|
| Procura sem oferta → captação | Consulta agregada, período, filtros, estoque e data de conferência | Tarefa para captar oferta; medir demanda atendida e visitas subsequentes |
| Pedido parado → próxima ação | Pedido/pessoa, responsável, último contato comprovado e prazo | Tarefa ou rascunho revisável; medir tempo e resolução, não número de alertas |
| Imóvel compatível → recomendação | Critérios atendidos/não atendidos, preço, disponibilidade e fonte | Corretor confirma alternativas; medir acerto, visita e reclamação |
| Contrato com pendência → atendimento | Contrato, documento exigido, status e responsável autorizado | Aviso de serviço na unidade correta; medir conclusão e retrabalho |
| Serviço adjacente → oferta | Elegibilidade, consentimento vigente, limite do grupo e razão da oferta | Revisão humana/experimento controlado; medir margem incremental e opt-out |

Cada relação apresentada deve informar origem, momento do fato, momento da ingestão, versão do contrato, escopo tenant/empresa, estado da projeção e link para a evidência autorizada. Falha ou atraso deve aparecer como tal; um nó planejado não pode parecer conectado. Reconciliar quantidades/valores com a origem antes de usar o grafo em decisão financeira. Comparar tempo e acerto das tarefas contra uma lista convencional antes de ampliar layout e navegação.

### 3.3 IA, LGPD e tenancy precisam do mesmo contexto operacional

Os pontos fortes já existentes são RLS transacional, autorização no servidor, bot com ferramentas permitidas de leitura, aprovação humana, revisão documental e receita da ótica separada. Eles devem ser preservados, mas não eliminam as lacunas F01–F16. ([U: `conexao.ts:18–37`](../packages/db/src/conexao.ts#L18), [`trpc.ts:23–38`](../packages/modulo-sdk/src/trpc.ts#L23), [`bot.ts:13–22,87–146`](../packages/mod-canais/src/bot.ts#L13), [`servico.ts:116–130`](../packages/mod-documentos/src/servico.ts#L116), [`mod-otica/src/index.ts:735–741`](../packages/mod-otica/src/index.ts#L735)).

**Tenancy não é consentimento; consentimento não é permissão de funcionário; permissão de funcionário não é alçada de automação.** Cada efeito precisa reunir tenant, empresa, ator, finalidade, identidade e autorização vigente. Para o contato de grupo, usar `compartilhamento_grupo` quando aplicável e cumprir a política interna de quatro contatos ativos/30 dias e 48 h entre contatos. Essas regras vêm da constituição do produto, não são apresentadas como limites universais impostos pela LGPD. ([U: constituição `13–29`](../.specify/memory/constitution.md#L13)).

Receita oftalmológica deve permanecer fora de Cliente 360, grafo, prompts e agentes. Integrar um evento comercial mínimo de ótica não autoriza incorporar dado de saúde. Texto livre de busca e conversas também exige minimização; não transportar documentos, contatos pessoais ou transcrições para analytics/URLs/logs. U tem serializer HTTP que remove query/corpo/headers/IP, melhorando o risco de log observado em C; isso não demonstra limpeza de URLs, proxies, telemetria externa ou dados já persistidos. ([U: `privacidade-http.ts:1–4`](../apps/api/src/privacidade-http.ts#L1), [C: `transporte-trpc.ts:4–14`](../../Imob_facil-completa/apps/site-imobiliaria/src/lib/transporte-trpc.ts#L4)).

Começar a IA por tarefas delimitadas: redigir rascunho com fatos do imóvel, resumir atendimento para revisão e explicar alternativas compatíveis. Medir factualidade, edição humana, transferência adequada, custo por caso e efeito sobre resposta útil/visita. Scores de regras não são probabilidades calibradas, nem avaliação pelo próprio modelo substitui julgamento independente. Aprovação bancária, compromisso de preço, negociação vinculante e envio externo precisam dos contratos/alçadas apropriados.

### 3.4 No publicado, o diagnóstico é HTTP; a avaliação visual permanece pendente

| Evidência observada em 22/10/2026 | Interpretação correta | Próxima verificação |
|---|---|---|
| GET do grafo e homepage: 200, `text/html`, shell de 683 bytes; HEAD do grafo: 404 | Diferença entre métodos; não concluir “site fora do ar” por HEAD | Monitorar GET e jornada, além de esclarecer a resposta a HEAD |
| HTML com `<div id="raiz"></div>` e assets externos; sem conteúdo/H1/formulário inicial | Aplicação depende de JS; não prova tela vazia após renderização | Navegador desktop/mobile, carregamento e estados de erro |
| `X-Robots-Tag: noindex, nofollow`; robots `Disallow: /` | Restrição deliberada ou incompatível com intenção comercial; não autentica conteúdo | Documentar intenção de cada host e política de indexação |
| Sitemap XML com **362 URLs**, todas em `guimaraes.kytto.com.br`, sem `<lastmod>` | Não são 362 imóveis; inclui páginas institucionais/jornadas; cross-host precisa contexto | Confirmar domínio canônico, propriedade, redirects e URLs válidas |
| Host `nossaguimaraes`, título “Guimarães Imóveis · Tangará da Serra”, sitemap `guimaraes` | Identidade/aliases/migração a esclarecer | Preservar entrada principal e definir relação entre marcas/hosts |
| Sem canonical, Open Graph, Twitter Card e JSON-LD no HTML inicial | Ausência nessa resposta, não prova de ausência no DOM renderizado | HTML por imóvel, preview social e inspeção após JS |
| Script principal com cerca de 337 kB de texto descompactado | Não mede transferência comprimida, tempo de execução ou experiência móvel | Medir LCP/INP/CLS, rede e carga de JS em cenário real |

Fontes públicas: [grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo), [home](https://nossaguimaraes.kytto.com.br/), [robots](https://nossaguimaraes.kytto.com.br/robots.txt), [sitemap](https://nossaguimaraes.kytto.com.br/sitemap.xml), [script principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js), [segundo host](https://guimaraes.kytto.com.br/) e [robots do segundo host](https://guimaraes.kytto.com.br/robots.txt). O segundo host também respondeu com `noindex, nofollow` e bloqueio de rastreamento na amostra; não foi auditado integralmente.

As rotas [comprar](https://nossaguimaraes.kytto.com.br/imoveis?finalidade=venda), [alugar](https://nossaguimaraes.kytto.com.br/imoveis?finalidade=aluguel), [financiamento](https://nossaguimaraes.kytto.com.br/financiamento), [anunciar](https://nossaguimaraes.kytto.com.br/anunciar), [encomendar](https://nossaguimaraes.kytto.com.br/encomendar) e [privacidade](https://nossaguimaraes.kytto.com.br/privacidade) entregaram o mesmo shell. Isso não confirma que os fluxos renderizam ou concluem. O [asset do grafo](https://nossaguimaraes.kytto.com.br/assets/Grafo-DpgfwC4z.js) declara projeção operacional separada e exclusão de saúde; é texto distribuído, não prova do isolamento no runtime.

Bloquear rastreamento pode impedir o robô de ler `noindex`; URLs descobertas podem aparecer sem conteúdo. Portanto, robots/noindex não garantem invisibilidade e não substituem autenticação. ([Google Search Central — noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing?hl=pt-br), acesso 22/10/2026). Não retirar bloqueios indiscriminadamente: separar site comercial, plataforma autenticada e demo, preservando o endereço principal indicado no [README U:5](../README.md#L5).

O próximo aceite visual deve cobrir desktop 1440×900, celular 390×844, reflow em 320 px, zoom, teclado, modal/foco, labels/erros, alternativa ao grafo, filtros ao voltar, disponibilidade e falha de rede. Esses são cenários propostos, não testes realizados. Não há nota de design, contraste, WCAG ou Web Vitals neste relatório. Critério técnico consultado na pesquisa: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), acesso 22/10/2026.

### 3.5 Cinco referências mostram que CRM e IA já são requisitos competitivos

O benchmark usa **declarações oficiais de funcionalidade**, com acesso em 22/10/2026, sem trials, medições de atendimento ou comparação de contratos. Alegações de liderança, crescimento de vendas, clientes e horas economizadas não foram usadas como prova. A ausência de recurso na amostra não demonstra ausência no fornecedor.

| Referência | Oferta declarada e fonte oficial | O que aprender / limite |
|---|---|---|
| **Kenlo** | CRM, ERP de locação e IA LYA; artigo descreve pré-atendimento/qualificação WhatsApp, curadoria e conversas. [Home](https://www.kenlo.com.br/), [LYA, 20/05/2026](https://www.kenlo.com.br/blog/lya-kenlo-ia-mercado-imobiliario) | IA especializada já é posicionamento de mercado; diferenciar pelo resultado demonstrável. Algumas páginas retornaram apenas shell, limitando detalhe de planos/recursos |
| **Loft/CRM, antigo VistaCRM** | Leads, pipeline, agenda/chaves, portais, app, IA/qualificação e site integrado. [CRM](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/), [transição Vista→Loft](https://loft.com.br/para-imobiliarias/vista-e-loft-crm/) | Jornada comercial e ecossistema financeiro; nem todo serviço é incluído no CRM. Vista e Loft não são dois concorrentes independentes |
| **Jetimob** | CRM, site, vendas/aluguéis, repasses, reajustes, DIMOB, assinatura e integrações; Jet.ia SDR descreve WhatsApp, resumo/transcrição e distribuição. [Home](https://www.jetimob.com/), [Jet.ia, 15/09/2026](https://www.jetimob.com/blog/jet-ia-sdr/) | Conexão de tarefas e estrutura de suporte/treinamento importam tanto quanto captura de lead; qualidade real e homologações não foram testadas |
| **Superlógica Imobi** | ERP com contratos, financeiro, repasses/split, manutenção e inadimplência; CRM com WhatsApp/IA, distribuição e sites. [Página oficial](https://superlogica.com/imobiliarias/) | Retenção também depende da profundidade de locação/financeiro; não afirmar que U já é ERP equivalente |
| **RD Station CRM + Marketing + Conversas** | Funis, tarefas, automação, dashboards, integrações e IA; demos por tarefa. [CRM](https://www.rdstation.com/produtos/crm/), [demos](https://www.rdstation.com/demonstracao/crm/) | Referência de aquisição, onboarding e demonstração; produtos/licenças distintos, sem equivalência automática a ERP imobiliário. Não copiar integração por extensão de WhatsApp |

**Implicação:** “tem IA”, “tem grafo” e “centraliza dados” não sustentam liderança por si. Paridade mínima inclui lead centralizado, responsável, próxima ação, disponibilidade do acervo, histórico e integração de canal. Vantagem candidata é reduzir desperdício entre intenção/orçamento e visita/contrato, com explicação, governança e implantação viável. Preço total comparável continua aberto: incluir migração, suporte, usuários, portais, canal, IA e serviços financeiros antes de comparar fornecedores.

## 4. Crescer exige separar o resultado da imobiliária da economia do SaaS

### 4.1 Posicionamento de nicho e critério honesto de liderança

**Nicho proposto, ainda não validado:** imobiliárias locais de pequeno/médio porte em Tangará da Serra e região, com estoque residencial financiável e perda entre primeiro contato e visita. A região é motivada pela identidade pública, não por pesquisa de demanda ou tamanho de mercado. Definir porte por equipe e volume no recrutamento. ([Identidade pública](https://nossaguimaraes.kytto.com.br/), acesso 22/10/2026).

**Promessa candidata:** “Transforme a procura por um imóvel em visitas com opções compatíveis com o orçamento, estoque atualizado e acompanhamento do corretor.” A frase descreve a direção do piloto; não comprova que o produto atual já entrega esse resultado. Orçamento/parcela deve explicitar entrada, taxas e encargos não incluídos; SAC/Price locais não são CET nem aprovação bancária.

Liderança operacional no nicho deve significar resultado superior ao processo-base acordado, repetido em coortes: visitas realizadas por oportunidade elegível, tempo de resposta útil, custo por resultado e retenção B2B. Para afirmar superioridade sobre concorrentes, será necessária comparação independente e representativa desses fornecedores. Um piloto com alguns clientes valida utilidade inicial, não participação de mercado, liderança regional ou nacional.

Recrutar inicialmente um grupo pequeno de parceiros de desenho, com responsável comercial presente e disponibilidade para medir a rotina. **Exemplo de planejamento, não amostra estatística:** 3–5 imobiliárias e 8–12 entrevistas com gestores/corretores/proprietários para ajustar problema e implantação. O número do experimento quantitativo virá da linha de base, variabilidade e efeito mínimo economicamente útil; não desse exemplo.

### 4.2 Dois resultados e duas economias

| Dimensão | Operação imobiliária cliente | SaaS fornecedor |
|---|---|---|
| Resultado principal | Visitas e contratos qualificados com margem e atendimento confiável | Clientes ativados, pagantes e retidos com margem de serviço |
| Aquisição | Estoque real, SEO local, mídia, portais e captação de proprietário | Indicações, parceiros, diagnóstico da dor e demo por tarefa |
| Conversão | Pedido→resposta útil→visita realizada→proposta→contrato | Demo→piloto elegível→ativação→assinatura |
| Retenção | Continuidade da busca, proprietário/contrato administrado, satisfação e indicação | Uso operacional, renovação, GRR/NRR e custo de suporte |
| Receita correta | Comissão/serviço recebido e margem; não valor anunciado do imóvel | Receita recorrente e serviços/transações discriminados |
| Custo correto | Mídia, atendimento, deslocamento, canal e trabalho atribuível | Vendas, implantação subsidiada, infraestrutura, canal/IA, suporte e parceiros |
| Risco de falsa melhora | Mais leads ruins, contato excessivo ou visitas sem comparecimento | Mais pilotos sem ativação, suporte deficitário ou expansão sem uso |

Comprar imóvel não é um hábito mensal: retenção B2C não deve ser inventada por retorno ao site. Para o fornecedor, expansão de receita só é saudável quando o cliente utiliza a capacidade e obtém valor. Serviços de implantação precisam aparecer no custo e na proposta; integração com o ERP existente pode ser uma hipótese de adoção inicial mais viável que substituição total, a validar com cada cliente.

### 4.3 Dicionário mínimo de métricas, sem baseline fictício

**Nenhuma linha de base comercial foi disponibilizada.** As definições abaixo são propostas; metas quantitativas devem ser pactuadas após instrumentação e período representativo. As invariantes de segurança/integridade são critérios de aceite de testes, não alegações sobre a operação atual.

| Métrica | Definição e população | Responsável / decisão |
|---|---|---|
| Captura íntegra | Pedidos persistidos únicos ÷ submissões válidas; erros/retries separados | Engenharia + operação; corrigir perda antes de aumentar aquisição |
| Resposta útil | p50/p90 entre pedido confirmado e resposta que esclarece necessidade/próxima etapa | Comercial; separar humano/automação e horário comercial; recibo automático não basta |
| Disciplina | Pedidos abertos com responsável e próxima ação válida ÷ abertos | Coordenação; estabelecer rotina de recuperação e capacidade da equipe |
| Visita por elegível | Oportunidades da coorte com visita realizada ÷ elegíveis da mesma coorte | Produto + comercial; publicar também conversão bruta para evitar seleção conveniente |
| Comparecimento | Visitas realizadas ÷ agendadas com horário já transcorrido | Operação; identificar no-show, cancelamento e remarcação |
| Contrato por coorte | Oportunidades com contrato confirmado ÷ oportunidades de entrada da coorte | Comercial + financeiro; aguardar maturação, não misturar contratos antigos e leads novos |
| Resultado do acervo | Disponibilidade verificada, buscas sem resultado e visitas por imóvel | Curadoria; orientar captação e atualização, com deduplicação definida |
| Margem por resultado | Receita/comissão recebida menos custos atribuíveis; custo por visita/contrato | Financeiro da imobiliária; não usar VGV anunciado como receita |
| Ativação e primeiro valor B2B | Clientes com estoque/canal/equipe prontos e oportunidade acompanhada ÷ iniciados; tempo até resultado validado | Implantação/CS; incluir pilotos que falharam em ativar |
| Retenção, GRR e NRR | Clientes/receita da mesma coorte em 30/90/180 dias; NRR inclui expansão, GRR não | CS + financeiro SaaS; excluir novos clientes dos numeradores de receita |
| CAC e recuperação SaaS | Custo completo de aquisição ÷ pagantes adquiridos; recuperação pela margem bruta recorrente da coorte | Comercial + financeiro SaaS; não projetar LTV com coorte imatura |
| Qualidade e confiabilidade | Erro factual, oferta indisponível, opt-out/reclamação, idade da fila/outbox, p95/p99 e restauração | Produto + engenharia/privacidade; impedir ganho aparente com piora de qualidade |

Instrumentar `pedido_confirmado`, `resposta_util_registrada`, `visita_agendada`, `visita_realizada`, `proposta_registrada`, `contrato_confirmado` e marcos B2B, com IDs opacos, tenant/empresa, origem/correlação, ocorrência/ingestão, ator e transição. Preservar atribuição inicial/final conforme finalidade e retenção definidas. A estrutura de eventos já admite versão, agregado e proveniência, mas precisa estar conectada aos fluxos. ([U: `eventos.ts:13–37`](../packages/modulo-sdk/src/eventos.ts#L13)).

### 4.4 Experimentos concretos e critérios de decisão

| Experimento | Hipótese / desenho proposto | Métrica primária e proteção | Decisão |
|---|---|---|---|
| **E1 — Resposta e próxima ação** | Rotina contextual com dono versus processo-base, por equipe/turno quando possível | p90 de resposta útil e visita por elegível; proteger erro, sobrecontato e carga | Expandir se melhora resultado líquido e cabe na capacidade |
| **E2 — Busca por orçamento** | Entrada por parcela/entrada versus preço total em estoque elegível | Visita realizada, não clique; proteger entendimento de encargos e desistência posterior | Manter só com benefício além do topo do funil |
| **E3 — Sem resultado vira encomenda** | Alternativas próximas/encomenda consentida versus experiência-base validada | Demanda recuperada até visita; proteger opt-out e oferta irrelevante | Investir se há estoque/captação e retorno operacional |
| **E4 — Grafo versus lista** | Mesma tarefa e dados sintéticos: localizar oportunidade, explicar relação, escolher ação | Acerto e tempo, acessibilidade e carga cognitiva | Limiar ilustrativo proposto: 20% menos tempo mediano sem reduzir acerto; recalibrar após teste inicial |
| **E5 — Demo e onboarding por resultado** | Narrativa de uma jornada e acompanhamento até primeiro valor versus catálogo de módulos | Ativação no prazo, retenção e horas de implantação | Escalar se valor/retenção compensam custo adicional |
| **E6 — Serviço adjacente contextual** | Oferta a elegíveis consentidos com grupo de controle sem oferta | Margem incremental, conversão principal, revogação e reclamação | Expandir só após governança e benefício incremental; interromper dano à jornada |

Pré-definir hipótese, unidade de comparação, elegibilidade, janela e efeito mínimo útil. Com baixo volume, começar por tarefas moderadas e pilotos pareados; não declarar significância por poucas visitas nem encerrar A/B no primeiro resultado favorável. Contratos amadurecem depois das visitas; retorno de 90 dias só estará disponível 90 dias após a entrada de cada coorte.

Cross-sell inicial deve resolver necessidade concreta: financiamento em compra, garantia/seguro em contratação de locação, administração/manutenção para proprietário. Não pressupor afinidade entre imobiliária e ótica por pertencerem ao mesmo grupo. Serviços, parceiros e autorização precisam existir; consentimento não substitui adequação da oferta ou capacidade de entrega.

### 4.5 Plano de 30/60/90 dias: avançar por critérios, não por promessa de prazo

**Horizonte proposto contado a partir do início autorizado.** Os períodos organizam decisão e capacidade; não são compromisso de conclusão de todos os módulos. Esforços por frente não são aditivos: contratos, homologação e equipe podem deslocar trabalho. Cada função precisa de uma pessoa nomeada antes da execução.

| Janela / sequência | Entrega e dependências | Dono por função | Esforço indicativo | Métrica e critério de saída |
|---|---|---|---|---|
| **0–30 / A** | Identificar SHA/digest, modo de dados e hosts; reproduzir checks; inspeção visual; mapear baseline e processo atual | Liderança técnica + SRE + Produto + comercial cliente | M por diagnóstico; baseline contínua | Evidências publicadas por ambiente, dono de cada fluxo, intenção dos hosts e métricas definidas |
| **0–30 / B** | F01–F05: proteger leitura pessoal, despacho, runtime, assistente e administração IA | Backend + segurança/privacidade + QA | M por frente; capacidade a dimensionar | Cenários negativos aprovados; capacidade afetada só liberada após aceite |
| **0–30 / C** | Desenhar autoridade de identidade/consentimento e eventos; corrigir pontos rápidos de canal/link/estados | Arquitetura/backend + Produto + operação | M–G | Contratos aprovados, F13/F14 demonstrados; nenhuma confirmação fictícia |
| **31–60 / D** | F06–F10: pedido idempotente, outbox atômica/recuperável, pessoa/oportunidade, consentimento e contato unificados | Integrações/backend + dados + QA | G por conjunto; pode ultrapassar a janela | Falhas/replay não perdem nem duplicam efeitos; revogação governa todas as saídas |
| **31–60 / E** | F11/F17/F19: responsável, visita/contrato vinculados, atribuição e eventos de coorte; piloto de rotina | Produto + comercial cliente + financeiro + dados | G | Pedidos do piloto reconciliáveis até desfecho; tempos e custos medidos |
| **31–60 / F** | HTML/metadados/status do site comercial, UX prioritária e demo por tarefa | Frontend + design + aquisição + QA | M–G | Jornada renderizada/teclado, política SEO coerente e demo compreendida |
| **61–90 / G** | Analisar E1–E5 conforme amostra/maturação; ajustar onboarding e precificação com custo real | Produto + CS + comercial SaaS + financeiro | M, com observação contínua | Decisão continuar/ajustar/interromper baseada em efeito e margem, sem metas retrospectivas |
| **61–90 / H** | Migrar piloto por critérios da seção 5; homologar integração prioritária; só então testar E6 | SRE + integrações + operação + privacidade | G, dependente de terceiros | Restauração e retorno ensaiados; integração confirmada; ampliação restrita ao uso comprovado |

**Sequência crítica:** ambiente e autorização → contratos de identidade/consentimento → persistência/eventos → jornada e instrumentação → piloto → expansão. Auditoria visual, entrevistas e medição inicial podem ocorrer em paralelo; aquisição ampliada e marketing ativo dependem dos critérios anteriores. Nos primeiros 30 dias, medir baseline sem esperar toda a integração, reconciliando manualmente amostra autorizada quando necessário.

Como metas iniciais propostas de processo, exigir responsável e próxima ação em todo pedido aberto do piloto, protocolo único para retry e nenhuma entrega após revogação nos ensaios. Metas de crescimento, SLA, RPO/RTO e latência devem ser pactuadas com a linha de base e a capacidade disponível; não foram assumidos valores atuais nem retorno financeiro.

## 5. Migração e liberação precisam de reconciliação e prova reproduzível

### 5.1 Critérios de migração por capacidade

**Não fazer uma fusão indiscriminada das árvores.** Inventariar capacidades e dados de origem, escolher uma autoridade por entidade e transportar comportamento com testes. Antes de migrar clientes, registrar versão de código, schema, configuração aplicável, responsáveis e plano de retorno. A referência local não prova qual versão atende os usuários hoje.

| Fronteira | Risco específico | Critério de migração/aceite |
|---|---|---|
| Identidade | Lead, telefone agrupado, pessoa fundida, registro-fonte e conta portal não são a mesma chave | Mapa de IDs e aliases, revisão de colisões, merge reversível e referência ao legado preservada |
| Consentimento | Booleano isolado não preserva finalidade/evidência; core e 360 divergem | Migrar histórico, empresa, finalidade, versão e revogação; reconciliação antes de retomar campanha |
| Valores monetários | Imobiliária usa reais; portal/ótica/crédito usam centavos em caminhos citados | Unidade explícita em contrato; totais e arredondamento conciliados por empresa/documento |
| Eventos/efeitos externos | Replay pode duplicar contato/cobrança ou manter estado órfão | Preservar chaves/referências, inbox por consumidor e estados incertos; replay de projeção não reenvia cobrança |
| Estados comerciais | Ganho, imóvel vendido, contrato assinado e pagamento liquidado são distintos | Mapa explícito, evidência e datas próprias; registros sem prova permanecem pendentes |
| Arquivos | Portal base64 e central com storage/hash têm políticas diferentes | Copiar blobs/versões com checksum, autorização, retenção e política de antivírus/revisão aplicável |
| Infraestrutura | Memória/GCS não demonstra coordenação de várias réplicas | Exportação consistente, carga ensaiada, delta/corte controlado e reconciliação pós-corte |
| URLs e marca | Mudança de slug/host quebra descoberta e links privados | Inventário/redirects/canonical, preservação da entrada principal e rotação segura de links privados |
| Papéis e empresas | Tenant de grupo pode conter equipes segregadas | Teste de matriz por unidade/grupo e papel de banco restrito; grants mínimos |
| Integrações | Adaptador/configuração não é homologação | Aceite por conector: pedido, retorno, erro, retry, conciliação e responsável de contingência |

Fontes de diferenças a preservar: [C: portal `18–62,371–398`](../../Imob_facil-completa/packages/mod-portal/src/index.ts#L18), [C: repositório imobiliário `23–24,92–95`](../../Imob_facil-completa/packages/mod-imobiliaria/src/repositorio-pg.ts#L23), [C: emissão `28–81`](../../Imob_facil-completa/packages/mod-portal/src/emissao.ts#L28), [U: runtime `3–47`](../apps/api/src/producao.ts#L3). Rollback de imagem não desfaz dados; mudanças de schema precisam de compatibilidade, restauração ensaiada ou plano de correção progressiva.

O aceite deve percorrer **tela → chamada → autorização → persistência → evento → efeito/retorno → auditoria → teste**. Ensaiar migração em ambiente isolado, reconciliar contagens de registros e somas financeiras como integridade de dados — não como qualidade de software — e iniciar por uma operação pequena. Definir gatilhos de retorno para perda/duplicação, bloqueio de acesso e divergência financeira, com dono de decisão e RPO/RTO pactuados.

### 5.2 Dívida operacional e backlog compacto

A dívida operacional inclui tarefas recorrentes, não apenas desenvolvimento: conferir acervo e direitos de fotos, revisar identidade, atender revogação/titular, reconciliar outbox/canais/cobranças, restaurar backup, gerir templates/credenciais, atualizar runbooks e treinar usuários. Essas responsabilidades precisam entrar no custo e na oferta SaaS. Não há estimativa de horas observadas para elas.

| Ordem | Pacote de trabalho / achados | Dono principal | Dependência | Evidência de conclusão |
|---|---|---|---|---|
| **B01 / P0** | Máscara e decisão IA por tenant — F01/F05 | Backend + segurança | Matriz de acesso | Testes negativos diretos e auditoria |
| **B02 / P0** | Despacho/opt-out e IA pública — F02/F04 | Canais + IA + privacidade | Política de contato e fallback | Revogação bloqueia retry; bloqueio/aprovação respeitados |
| **B03 / P0** | Produção/readiness — F03 | SRE + backend | Dependências disponíveis | Persistência, banco restrito, restart/restore/duas réplicas |
| **B04 / P1** | Identidade, consentimento e CRM — F06–F08/F11 | Produto + backend/dados | B01, contratos | Lead único, oportunidade e autorização coerentes |
| **B05 / P1** | Outbox, replay e projeções — F09/F10 | Integrações + QA | Transações e schemas | Falhas injetadas, compensação e reconciliação |
| **B06 / P1** | Canal, sessão, proprietário — F12–F14 | Backend + SRE | Política de empresa | Estado real, escopo correto, link e sessão distribuídos |
| **B07 / P1** | Ciclo de dados e custo IA — F15/F16 | Privacidade + IA + finanças | Mapa de dados/uso | Expurgo rastreável e orçamento persistente |
| **B08 / P1** | Coortes, resultado e fechamento — F17/F19 | Dados + comercial/financeiro | B04/B05 | Eventos até contrato/receita e atribuição reconciliada |
| **B09 / P1** | Site comercial, demo e SEO — F18 | Frontend + aquisição | Intenção dos hosts e captação íntegra | HTML/HTTP corretos e jornada visual validada |
| **B10 / P1** | Verificação e liberação — F20 | QA + liderança técnica | Ambiente e entregas anteriores | Saídas completas e digest rastreável |
| **B11 / P2** | UX, escala, texto e contratos — F21–F24 | Design/frontend + backend + Produto | Medição e prioridade de uso | Tarefas acessíveis, carga medida e promessas verificáveis |

B01–B03 são gates por capacidade, não uma autorização automática ao concluir a lista. B04/B05 devem ser desenhados conjuntamente para não criar outra integração temporária sem durabilidade. B10 acompanha cada pacote e fecha a liberação; não deve virar uma fase tardia que descobre as falhas apenas ao final.

### 5.3 Resultados reais dos checks registrados na rodada

**Original — houve reprovação de teste, não aprovação do gate completo.** O comando exato registrado foi `env -u TESTES_INTEGRACAO pnpm verificar`; saída 1. A expectativa do grafo era seis agentes e o catálogo tinha 16. A hipótese é desatualização do contrato/teste, a confirmar com a intenção de produto; não “corrigir” apenas a contagem sem preservar relações e privacidade. As assertivas posteriores à falha não foram executadas naquele teste. ([Nota O, comandos C03–C07](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_original.md#L262), [teste `114–127`](../../Imob_facil/packages/mod-imobiliaria/src/autonomia.test.ts#L114)).

```text
FAIL src/autonomia.test.ts > grafo > liga empresa, bairros, imóveis, clientes, pedidos e agentes sem expor telefone
AssertionError: expected 16 to be 6 // Object.is equality
src/autonomia.test.ts:122:31
Test Files  1 failed | 11 passed (12)
Tests       1 failed | 106 passed (107)
Tasks: 19 successful, 22 total
Failed: @plataforma/mod-imobiliaria#test
```

| Original — comando separado | Resultado registrado | Limite |
|---|---|---|
| `pnpm typecheck` | Exit 0; `13 successful, 13 total`; 9 em cache | Tipagem aprovada com reaproveitamento parcial de cache |
| `pnpm arquitetura` | Exit 0; `no dependency violations found (197 modules, 634 dependencies cruised)` | Aprova regras configuradas, não encapsulamento universal |
| `pnpm licencas` | Exit 0; `Licenças conferidas em 13 workspaces.` | Script local; não certifica todos os ativos, modelos e uso comercial |
| `env -u TESTES_INTEGRACAO pnpm --filter @plataforma/api test` | Exit 0; quatro arquivos, 12 testes aprovados | Não sobe servidor HTTP completo |
| Integração DB no gate | Um arquivo/três testes ignorados | Não houve RLS com Postgres real nesta execução |

**Completa e unificada — verificações bloqueadas por pré-requisito.** Em ambas, `pnpm verificar` parou antes de tipos/testes/arquitetura/licenças por ausência de `turbo`/dependências. Isso **não equivale a falha do código, nem a aprovação**. U registrou explicitamente status 1. ([Nota C: checks](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_completa.md#L226), [nota U: saída](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_unificada.md#L347)).

```text
> turbo run typecheck test && pnpm arquitetura && pnpm licencas
sh: turbo: command not found
ELIFECYCLE Command failed.
WARN Local package.json exists, but node_modules missing, did you mean to install?
```

Na completa, `node --test scripts/preparar-producao.test.mjs` aprovou **dois testes**, referentes ao planejador puro; não executou cloud. Checks Node isolados confirmaram token rejeitado com outro segredo, outbox antiga em `processando` ignorada (`selecionados:0, entregues:0, falhas:0`) e limite de contatos inadequado quando históricos são separados. São provas lógicas locais sem banco/servidor, não reprodução de incidente. ([C: teste `1–44`](../../Imob_facil-completa/scripts/preparar-producao.test.mjs#L1), [nota C: resultados `233–235`](../research_notes/Diagnóstico%20e%20crescimento%20da%20plataforma/imob_completa.md#L233)).

**Conferência final desta síntese:** `pnpm verificar` foi novamente tentado na unificada e retornou `sh: turbo: command not found`, `ELIFECYCLE Command failed` e aviso de `node_modules missing`, como no bloco acima. Nenhuma etapa de tipos, testes, arquitetura ou licenças iniciou; nenhuma dependência foi instalada. O resultado continua sendo bloqueio de ambiente, não reprovação de teste de produto.

Não foram executados nesta síntese build, Playwright, testes de carga, scanners, restauração ou homologação externa. Nas notas, não há execução bem-sucedida do gate de C/U, navegador do publicado, teste de integrações Meta/Asaas/Focus ou configuração real de produção. CI declarado, PGlite, E2E em memória e documentos históricos não substituem essas evidências.

### 5.4 Questões abertas que exigem dados do negócio e do ambiente

| Questão para decisão | Dados necessários | Quem deve responder |
|---|---|---|
| Qual produto está efetivamente publicado? | SHA/digest, módulos, repositórios, banco/papel, migrações e ambiente | Responsável técnico/SRE |
| Qual host é comercial, demo ou alias? | Domínio contratado, marca, propriedade, redirects e Search Console | Produto + marketing + responsável pelos domínios |
| Onde a imobiliária perde negócio hoje? | Coortes de pedidos, resposta, visitas realizadas, propostas, contratos e motivos de perda | Gestor comercial, com dados autorizados/minimizados |
| Existe estoque para o nicho proposto? | Disponibilidade, faixa/entrada, elegibilidade de financiamento, região e atualização | Curadoria/captação + parceiro de crédito |
| Quanto vale uma melhoria? | Comissão/margem recebida, custo de atendimento/mídia e capacidade da equipe | Financeiro + operação |
| O que conta como contato ativo e resposta útil? | Política de serviço/campanha, estados, horário e evidência de conclusão | Comercial + privacidade + Produto |
| Quais empresas/equipes devem compartilhar dados? | Matriz de unidades/grupo, finalidades e consentimentos válidos | Direção + privacidade + administradores |
| Quais integrações estão homologadas? | Contratos/contas, templates, callbacks, retornos e reconciliações | Integrações + donos financeiro/fiscal/atendimento |
| Qual promessa de continuidade é vendável? | RPO/RTO desejados, disponibilidade, suporte e restauração medida | SRE + operação + comercial SaaS |
| Qual economia sustenta o fornecedor? | Preço aceito, horas de implantação/suporte, custos canal/IA/cloud, churn e receita por coorte | Direção SaaS + CS + financeiro |
| Quais recursos têm uso e valor percebido? | Entrevistas, tarefas observadas, logs minimizados de uso e reclamações | Pesquisa de produto + CS |
| Quem aprova a migração e o retorno? | Donos de dados/processos, janela, reconciliação e critérios de reversão | Patrocinador + liderança técnica + operação cliente |

### 5.5 Conclusão e decisão solicitada

O ativo defensável pode surgir da **continuidade verificável entre intenção do cliente, decisão do corretor e resultado financeiro**, preservando identidade, consentimento e evidência. Isso reduz o risco de construir mais interfaces sobre informações divergentes e cria uma base concreta para demonstrar valor, precificar e expandir. A unificada é a melhor candidata identificada para esse caminho, mas sua aprovação depende dos critérios técnicos e operacionais, não do nome da versão.

**Decisão proposta:** nomear responsáveis, aprovar o primeiro ciclo de consolidação/piloto e liberar cada capacidade somente com seu aceite. A maior limitação desta conclusão é a falta de vínculo entre checkout e deploy, de navegação renderizada, de verificações completas em C/U e de baseline comercial. Superar essas quatro lacunas transforma o próximo investimento em um experimento de negócio controlado, com opção de ampliar, ajustar ou interromper — e com evidência suficiente para sustentar futuras alegações de desempenho no nicho.
