# Auditoria profunda — Imob_facil-unificada

Data: **22/10/2026**. Escopo exclusivo: `/Users/rodrigoribeirogoncalves/dev/Imob_facil-unificada`. Referência Git observada: **`e8411d172ed2420f25b95278ded2c232af2864ad`** (`git rev-parse HEAD`). Pesquisa executada sem delegação. Este documento é insumo para a comparação com original, completa e site publicado, que cabe aos outros pesquisadores.

**Conclusão executiva:** esta árvore é uma candidata consistente a base de consolidação por reunir implementação de domínio, interfaces, persistência, permissões e mecanismos operacionais. Não é apenas um protótipo. Entretanto, **não deve ser considerada uma operação integrada pronta**: há quebra demonstrável na ligação lead → Pessoas/CRM, contratos de eventos incompatíveis com o grafo, duas vias de consentimento sem sincronização identificada, uma rota legada que contorna o mascaramento do Cliente 360 e riscos na entrega de mensagens e no replay de eventos. A cobertura de telas é maior que a cobertura de jornadas completas. As evidências principais estão detalhadas abaixo.

Convenções: caminhos e linhas são relativos à raiz auditada; os links locais são relativos a este relatório. **Confirmado** significa observado em código/configuração, não reproduzido em produção. **Inferência** descreve consequência provável ou cenário de falha deduzido. Nenhum achado representa prova de exploração, incidente ou perda real. Impacto e esforço são estimativas técnicas, não orçamento: **P** até aproximadamente 2 dias; **M** 3–7 dias; **G** 2–4 semanas ou mais, sempre dependentes da equipe e dos critérios de aceite. Prioridades: **P0** bloqueador de liberação da capacidade afetada; **P1** alta; **P2** melhoria importante.

## 1. O que existe de fato e o que justifica usar esta árvore como base?

### Takeaway

Há **17 módulos de negócio registrados**, além de `db` e `modulo-sdk`, duas aplicações e um protótipo separado. A classificação correta é uma plataforma funcional em consolidação, com capacidades reais coexistindo com conectores pendentes, demonstrações e dívida de integração. O catálogo efetivo é a fonte mais confiável para a composição; os READMEs e algumas especificações estão defasados. [Fonte: `apps/api/src/catalogo.ts:371–405`](../../apps/api/src/catalogo.ts#L371)

### Cited Findings

#### 1.1 Diretrizes e contexto documental

- Foram lidos `CLAUDE.md`, `README.md`, README do site, README do protótipo e `.specify/memory/constitution.md`. As regras centrais são português, módulos por schema, RLS, consentimento entre empresas, limite de contatos, dados de saúde isolados e agentes auditáveis. A busca por `AGENTS.md` não retornou arquivo; isso não é uma garantia sobre arquivos ignorados não expostos pela ferramenta de busca. [Fontes: `CLAUDE.md:39–68`](../../CLAUDE.md#L39); [constituição:8–29](../../.specify/memory/constitution.md#L8)
- A entrada publicada mencionada pelo próprio repositório é `https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR`. **Não foi acessada nesta auditoria**, para manter o recorte local e não duplicar a investigação dos demais pesquisadores. [Fonte: `README.md:5`](../../README.md#L5)
- O README do site diz que falta login individual, mas há criação, perfis, alteração, hash scrypt, desativação e invalidação por versão. Também diz que falta consumidor dos leads; essa segunda afirmação continua coerente com o código examinado. [Fontes: `apps/site-imobiliaria/README.md:69–74`](../../apps/site-imobiliaria/README.md#L69); [`apps/api/src/usuarios.ts:18–37,104–190`](../../apps/api/src/usuarios.ts#L18)
- A especificação de Cliente 360 descreve `mod-c360`, schema `c360`, permissões `c360.*` e rota plural; a implementação atual usa `mod-pessoas`, schema `pessoas`, `pessoas.*` e `/plataforma/cliente-360`. É desvio documental verificável, não evidência de ausência da funcionalidade. [Fontes: `specs/008-cliente-360/spec.md:7–19`](../../specs/008-cliente-360/spec.md#L7); [`packages/mod-pessoas/src/modulo.ts:31–42,296–327`](../../packages/mod-pessoas/src/modulo.ts#L31); [`apps/site-imobiliaria/src/App.tsx:220–240`](../../apps/site-imobiliaria/src/App.tsx#L220)
- A lista de correções anteriores mantém itens de publicação, persistência, eventos, homologação e desempenho abertos, e adverte que validação local não implica publicação. Portanto, marcações e relatos históricos não devem ser usados como prova do runtime corrente. [Fonte: `specs/012-correcoes-auditoria/tasks.md:3–32,44–60`](../../specs/012-correcoes-auditoria/tasks.md#L3)

#### 1.2 Inventário técnico e funcional

| Área | Implementação observada | Limite / maturidade inferida | Evidência |
|---|---|---|---|
| SDK e banco | Contratos, registro de serviços, eventos, procedimentos com permissão, `comTenant`, geração de RLS e registros transacionais | Base reaproveitável; transação por schema/tenant é ampla; outbox precisa de ajustes | [`modulo-sdk/src/trpc.ts:18–38`](../../packages/modulo-sdk/src/trpc.ts#L18), [`db/src/conexao.ts:18–37`](../../packages/db/src/conexao.ts#L18), [`db/src/registros.ts:90–120`](../../packages/db/src/registros.ts#L90) |
| Core | Empresas, finalidades/bases legais, registro e revogação de consentimento, auditoria de ações de agentes | Serviço efetivo, mas não convergido com consentimentos do C360 | [`mod-core/src/index.ts:34–152`](../../packages/mod-core/src/index.ts#L34) |
| Pessoas / Cliente 360 | Registros-fonte, normalização, identificação, revisão/unificação reversível, perfil mascarado, segmentos, scores, exportação e anonimização | Núcleo robusto; ingestão imobiliária ausente; rotas legadas continuam ativas | [`mod-pessoas/src/modulo.ts:96–241,296–327`](../../packages/mod-pessoas/src/modulo.ts#L96) |
| CRM de grupo | Funis, criação/movimentação de oportunidades, agenda, validação de oferta cruzada, consulta de limite de contato | Não é o funil usado pelo painel imobiliário; falta ponte de eventos e concessão de permissões aos perfis humanos | [`mod-crm/src/index.ts:87–199`](../../packages/mod-crm/src/index.ts#L87), [`apps/api/src/servidor.ts:211–342`](../../apps/api/src/servidor.ts#L211) |
| Imobiliária | Acervo, busca, linguagem natural por regras, SAC/Price, comparáveis, pedido/protocolo, responsável, próxima ação, agenda com conflito, sugestões, feed/importação, direitos do titular | É a jornada mais diretamente operável; não conclui automaticamente o ciclo intermodular | [`mod-imobiliaria/src/index.ts:246–338,408–598,738–899`](../../packages/mod-imobiliaria/src/index.ts#L246) |
| IA | Roteamento principal/reserva, modelos próprios e Vertex, provedores adicionais, governança, custos, instruções, avaliações e aprovação de aprendizado | Configurável; moderação opcional e chamadas públicas reutilizam rota indevida | [`mod-ia/src/index.ts:86–213,254–350`](../../packages/mod-ia/src/index.ts#L86) |
| Dados / grafo canônico | Proveniência, importação, relações, consulta delimitada, exportação JSON-LD e sincronização comandada do acervo | Não equivale a grafo atualizado de todos os negócios; eventos incompatíveis | [`mod-dados/src/index.ts:44–68,112–184,204–221`](../../packages/mod-dados/src/index.ts#L44) |
| Fiscal | Recibos, PDF, rascunhos NFS-e, vínculo com pedido e adaptador Focus condicionado | Homologação e permissões de produção são requisitos; não presumir emissão real | [`mod-fiscal/src/index.ts:27–105`](../../packages/mod-fiscal/src/index.ts#L27), [`apps/api/src/catalogo.ts:126–147`](../../apps/api/src/catalogo.ts#L126) |
| Integrações | Catálogo de capacidades, pendências, fontes públicas e rotas de verificação | Referência comercial não é integração ativa; textos abrangem mais dados do que os endpoints concretos consultados | [`mod-integracoes/src/index.ts:39–99,144–199`](../../packages/mod-integracoes/src/index.ts#L39) |
| Automação / Harvey | Máquina de estados, idempotência, reservas, aprovação, reautorização; fluxos de dados, integrações, fiscal, analista e imobiliária | Há motor real; agendamento depende de runtime e scheduler, não só botão | [`mod-automacao/src/motor.ts:5–77,131–165`](../../packages/mod-automacao/src/motor.ts#L5), [`apps/api/src/automacao.ts:66–204`](../../apps/api/src/automacao.ts#L66), [`apps/api/src/servidor.ts:494–525`](../../apps/api/src/servidor.ts#L494) |
| Portal do cliente | Convite, ativação, cookie HttpOnly, sessão, documentos privados, extrato, chamados, cobrança, mesa de crédito | Implementação operacional relevante; requer provisionamento e vínculo com jornada comercial | [`apps/api/src/portal.ts:33–43,108–230`](../../apps/api/src/portal.ts#L33) |
| Bancos no portal | Adaptador Asaas, emissão com reserva durável, recuperação de resultado incerto e vínculo de cobrança | Outros bancos são planejados; emissão implementada não significa homologada | [`mod-portal/src/bancos.ts:8–94`](../../packages/mod-portal/src/bancos.ts#L8), [`mod-portal/src/emissao.ts:20–116`](../../packages/mod-portal/src/emissao.ts#L20) |
| Ótica | Venda, pagamento, cancelamento/devolução, estoque, OS, receita com permissão própria, leitura assistida e recompra | Domínio real; integração do grafo está desatualizada e exige aceite operacional | [`mod-otica/src/index.ts:385–445,735–787`](../../packages/mod-otica/src/index.ts#L385), [`apps/api/src/catalogo.ts:251–284`](../../apps/api/src/catalogo.ts#L251) |
| Construtora | SINAPI, CPM/EVM, orçamento, cronograma, compras, medições e vendas | Domínio real com fronteiras; eventos e reconciliação intermodular precisam de contrato único | [`mod-construtora/src/index.ts:40–71,92–128`](../../packages/mod-construtora/src/index.ts#L40), [`specs/012-correcoes-auditoria/tasks.md:49–60`](../../specs/012-correcoes-auditoria/tasks.md#L49) |
| Canais | Cloud API Meta, webhook, deduplicação, fila, templates/janela, handoff, bot com ferramentas permitidas | Integração implementada condicionada a configuração; autorização no despacho precisa ser reforçada | [`mod-canais/src/atendimento.ts:158–275,307–404`](../../packages/mod-canais/src/atendimento.ts#L158), [`mod-canais/src/bot.ts:13–35,87–146`](../../packages/mod-canais/src/bot.ts#L13) |
| Documentos | Arquivo privado, hash/versões, antivírus condicional, revisão humana, retenção, trilha, restrição de documentos financeiros | OCR não ligado no catálogo; assinatura aguarda provedor | [`apps/api/src/catalogo.ts:331–345`](../../apps/api/src/catalogo.ts#L331), [`mod-documentos/src/servico.ts:67–75,83–130`](../../packages/mod-documentos/src/servico.ts#L67) |
| Crédito | Dossiês, regras, parecer preliminar e contrato de integração bancária | Todos os adaptadores bancários padrão desconectados; SCR/birô/Open Finance não ligados | [`apps/api/src/catalogo.ts:347–358`](../../apps/api/src/catalogo.ts#L347), [`mod-credito/src/bancos.ts:53–103`](../../packages/mod-credito/src/bancos.ts#L53) |
| Leilões | Importadores, fontes Caixa/União/BCB, análise humana, busca e cruzamento com encomendas | Capacidade real de radar, sem substituir diligência, disponibilidade de fonte ou análise jurídica | [`mod-leiloes/src/index.ts:5–53,78–105,157–180`](../../packages/mod-leiloes/src/index.ts#L5), [`apps/api/src/catalogo.ts:202–249`](../../apps/api/src/catalogo.ts#L202) |
| Protótipo e modo estático | Telas fictícias separadas e transporte browser-only do site | Não são provas de processo operacional; pedido estático não é enviado | [`prototipo/README.md:1–23`](../../prototipo/README.md#L1), [`apps/site-imobiliaria/src/lib/transporte-estatico.ts:214–255`](../../apps/site-imobiliaria/src/lib/transporte-estatico.ts#L214) |

#### 1.3 Jornadas rastreadas

**Consumidor: descoberta → busca → imóvel → pedido.** O site resolve a imobiliária pelo host/configuração, busca pelo transporte tRPC ou estático, apresenta ficha, fotos, simulador e formulário. O formulário envia consentimentos e UTM; o servidor normaliza contato, valida imóvel, grava lead e devolve protocolo. A visita pública é uma **solicitação**, não uma reserva confirmada: o próprio texto de confirmação promete confirmar horário depois. [Fontes: `apps/site-imobiliaria/src/lib/api.ts:6–7,31–33`](../../apps/site-imobiliaria/src/lib/api.ts#L6); [`components/FormularioPedido.tsx:21–29,64–109`](../../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L21); [`mod-imobiliaria/src/index.ts:246–338,594–598`](../../packages/mod-imobiliaria/src/index.ts#L246)

**Corretor: pedido → atribuição → próxima ação → visita → proposta → ganho/perda.** Há seis etapas no quadro, agrupamento operacional por telefone, criação manual idempotente, validação de responsável ativo e agenda com conflito. É funcionalidade real no domínio imobiliário. Porém, esse quadro trabalha com `Lead`, não com as oportunidades do `mod-crm`; ganhar o pedido não prova contrato, comissão, cobrança ou crédito integrado. [Fontes: `painel/gestao/operacao.ts:1–10,59–68`](../../apps/site-imobiliaria/src/painel/gestao/operacao.ts#L1); [`mod-imobiliaria/src/index.ts:738–899`](../../packages/mod-imobiliaria/src/index.ts#L738); [`mod-crm/src/index.ts:109–145`](../../packages/mod-crm/src/index.ts#L109)

**Administrador: acesso → módulos → dados → decisão → operação.** Há perfis específicos, auditoria de mudança de usuário, proteção do último administrador e invalidação por versão. Portal aplica escopo de site/empresa adicional; tRPC genérico conserva apenas tenant, usuário e permissões. Produção estrita exige configuração explícita, valida papel de banco e separa bootstrap/runtime. O administrador ainda precisa conhecer limites de cada módulo e configurar dependências; a existência de menu não prova integração. [Fontes: `apps/api/src/usuarios.ts:115–190`](../../apps/api/src/usuarios.ts#L115); [`apps/api/src/portal.ts:113–123`](../../apps/api/src/portal.ts#L113); [`apps/api/src/servidor.ts:577–600`](../../apps/api/src/servidor.ts#L577); [`apps/api/src/producao.ts:3–47`](../../apps/api/src/producao.ts#L3)

**Cliente pós-venda / proprietário.** Existem duas experiências distintas: portal autenticado para contratos/documentos/financeiro/chamados e link assinado do proprietário para desempenho de anúncio e propostas sem identificação do interessado. Não devem ser confundidas nem apresentadas como um único cadastro automático. [Fontes: `apps/api/src/portal.ts:139–230`](../../apps/api/src/portal.ts#L139); [`mod-imobiliaria/src/index.ts:543–562`](../../packages/mod-imobiliaria/src/index.ts#L543); [`mod-imobiliaria/src/valor.ts:279–315`](../../packages/mod-imobiliaria/src/valor.ts#L279)

#### 1.4 Pontos fortes que merecem preservação

1. **Permissão e isolamento no servidor**, não só visibilidade de menu. RLS usa `SET LOCAL` por transação, `ENABLE/FORCE` e `WITH CHECK`; runtime estrito recusa superusuário/BYPASSRLS. [Fontes: `db/src/conexao.ts:18–37`](../../packages/db/src/conexao.ts#L18); [`modulo-sdk/src/trpc.ts:23–38`](../../packages/modulo-sdk/src/trpc.ts#L23); [`apps/api/src/producao.ts:41–47`](../../apps/api/src/producao.ts#L41)
2. **Operações comerciais com concorrência explícita:** agenda retorna conflito; sugestões conferem assinatura de origem e confirmação transacional; emissão bancária preserva estado incerto sem repetir cegamente o POST. [Fontes: `mod-imobiliaria/src/index.ts:765–793`](../../packages/mod-imobiliaria/src/index.ts#L765); [`mod-imobiliaria/src/plataforma.ts:183–234`](../../packages/mod-imobiliaria/src/plataforma.ts#L183); [`mod-portal/src/emissao.ts:28–116`](../../packages/mod-portal/src/emissao.ts#L28)
3. **Privacidade já considerada:** logs HTTP removem query/corpo/headers/IP, exportação e anonimização têm rotas, C360 aplica máscara, documentos financeiros exigem privilégio adicional e receita não emite evento. Essas proteções são valiosas mesmo com lacunas descritas adiante. [Fontes: `apps/api/src/privacidade-http.ts:1–4`](../../apps/api/src/privacidade-http.ts#L1); [`mod-pessoas/src/modulo.ts:114–121,225–240`](../../packages/mod-pessoas/src/modulo.ts#L114); [`mod-documentos/src/servico.ts:121–130`](../../packages/mod-documentos/src/servico.ts#L121); [`mod-otica/src/index.ts:735–741`](../../packages/mod-otica/src/index.ts#L735)
4. **IA com fallback e escopo:** o bot tem allowlist de ferramentas somente leitura e encaminha ações sensíveis a humanos; documentos só servem para decisão após revisão e antivírus limpo. [Fontes: `mod-canais/src/bot.ts:13–22,87–146`](../../packages/mod-canais/src/bot.ts#L13); [`mod-documentos/src/servico.ts:116–130`](../../packages/mod-documentos/src/servico.ts#L116)
5. **Esforço real de qualidade/entrega:** CI prevê tipos, testes com Postgres, arquitetura, Knip, E2E do portal e produção local; segurança prevê gitleaks, licenças e OSV. Isso é infraestrutura de validação declarada, não resultado executado nesta sessão. [Fontes: `.github/workflows/ci.yml:16–80`](../../.github/workflows/ci.yml#L16); [`.github/workflows/seguranca.yml:15–57`](../../.github/workflows/seguranca.yml#L15)

### Inferences

- **Recomendação de base:** usar esta árvore como candidata principal para uma integração por capacidades, preservando testes, contratos e histórico de migrações. Não fazer substituição indiscriminada por arquivos de outra versão. A recomendação é provisória até confrontar as outras árvores e reproduzir build/testes; não foi demonstrada superioridade comparativa nesta auditoria local.
- A primeira entrega de valor deve ser fechar **um ciclo imobiliário verificável**, em vez de expandir catálogos: demanda persistida → responsável → contato registrado → visita realizada → proposta → desfecho → receita/comissão identificável. O restante deve se conectar a esse eixo com contratos de evento e identidade.
- Há maturidade desigual: o painel operacional imobiliário, o portal e as regras de domínio têm mais lastro que o “grupo unificado” apresentado pelo conjunto de telas. Não há base para transformar a quantidade de módulos em percentual de produto pronto.

### Gaps

- Não foram vistos dados operacionais, logs, contas, segredos, banco, configuração efetiva de produção ou métricas reais. Quantidade de clientes, leads, vendas, desempenho e receita permanecem desconhecidas.
- A quantidade de imóveis/fotos do README é declaração documental; o acervo bruto não foi aberto nem contado para evitar leitura de conteúdo potencialmente pessoal. [Fonte documental: `apps/site-imobiliaria/README.md:36–40`](../../apps/site-imobiliaria/README.md#L36)
- Configurações reais de Meta, Asaas, Focus, modelos e agendadores não foram verificadas. Adaptador implementado, credencial configurada e integração homologada são estados distintos.
- Original/completa/publicado não foram auditados aqui. O responsável pela síntese deve confrontar as diferenças por jornada e não apenas por aparência, README ou número de testes histórico.

## 2. Quais riscos concretos impedem consolidação confiável e crescimento?

### Takeaway

O principal risco é **coerência entre domínios**: partes corretas isoladamente não formam automaticamente uma jornada correta. Priorizar ligação de leads, identidade/consentimento, autorização, despacho de mensagens e eventos antes de ampliar automação, cross-sell ou investimento de aquisição.

### Cited Findings

#### A01 — P0: rotas legadas contornam o mascaramento do Cliente 360

**Confirmado:** `pessoas.buscar` faz `select()` completo da tabela de pessoas e `pessoas.perfil` retorna pessoa, contatos e vínculos com apenas `pessoas.ler`. Essas rotas são incorporadas ao router atual. Já o perfil novo verifica `pessoas.ver_dados_completos`. Perfis de consulta/operação recebem leitura básica, portanto a proteção nova não cobre a superfície legada. [Fontes: `mod-pessoas/src/legado.ts:121–153`](../../packages/mod-pessoas/src/legado.ts#L121); [`mod-pessoas/src/modulo.ts:114–121,296`](../../packages/mod-pessoas/src/modulo.ts#L114); [`apps/api/src/servidor.ts:321–342`](../../apps/api/src/servidor.ts#L321)

**Impacto:** exposição de campos pessoais a usuários autorizados a leitura, mas não à identidade completa, dentro do tenant. Não se trata de acesso anônimo ou prova de vazamento entre tenants. **Esforço M.** Unificar política de campo e trilha de acesso nas duas superfícies, descontinuando a legada de forma compatível. **Aceite:** mesmo perfil sem privilégio recebe máscara em toda rota, inclusive consultas diretas; exportação exige permissão própria.

#### A02 — P1: lead recebido não alimenta Pessoas/CRM

**Confirmado:** a imobiliária grava e publica `imobiliaria.lead.recebido`, com comentário afirmando que Pessoas/CRM escutam. Pessoas consome somente `otica.venda.registrada`; CRM não declara consumidores. O quadro da equipe usa leads imobiliários e agrupamento por telefone. [Fontes: `mod-imobiliaria/src/index.ts:323–336`](../../packages/mod-imobiliaria/src/index.ts#L323); [`mod-pessoas/src/modulo.ts:298–325`](../../packages/mod-pessoas/src/modulo.ts#L298); [`mod-crm/src/index.ts:190–199`](../../packages/mod-crm/src/index.ts#L190); [`painel/gestao/operacao.ts:59–68`](../../apps/site-imobiliaria/src/painel/gestao/operacao.ts#L59)

**Impacto:** aquisição gera pedido, mas não cadastro-fonte/oportunidade de grupo; histórico, identidade, cross-sell e resultados ficam fragmentados. **Esforço G.** Criar ingestão idempotente, mapa lead↔registro-fonte↔pessoa↔oportunidade e propagação de desfecho. **Aceite:** lead fictício cria uma única pessoa/oportunidade, replay não duplica, rejeição/opt-out preservados, conflito de identidade vai à revisão.

#### A03 — P1: consentimentos do site, C360 e core não têm uma autoridade única

**Confirmado:** o site guarda booleans no lead; o C360 registra/revoga no seu serviço; CRM e Canais consultam `core.consentimentos`. A API revoga no core ao receber opt-out de Canais, mas não há consumidor correspondente no módulo Pessoas. O serviço de vínculos usado por CRM/Canais vem do C360, enquanto a identificação do WhatsApp chama ferramenta que consulta contatos/vínculos legados. [Fontes: `mod-imobiliaria/src/index.ts:306–334`](../../packages/mod-imobiliaria/src/index.ts#L306); [`mod-pessoas/src/modulo.ts:183–195,305–325`](../../packages/mod-pessoas/src/modulo.ts#L183); [`mod-core/src/index.ts:125–133`](../../packages/mod-core/src/index.ts#L125); [`apps/api/src/servidor.ts:146–166`](../../apps/api/src/servidor.ts#L146); [`apps/api/src/catalogo.ts:315–320`](../../apps/api/src/catalogo.ts#L315); [`mod-pessoas/src/legado.ts:165–186`](../../packages/mod-pessoas/src/legado.ts#L165)

**Impacto inferido:** consentimento concedido pode não habilitar fluxo legítimo; revogação pode aparecer diferente nas telas e motores; contatos novos do C360 podem não ser reconhecidos pelo identificador legado. Não se afirma que todo opt-out é ignorado: Canais também guarda bloqueio próprio por telefone. **Esforço G.** Definir contrato único por titular/empresa/finalidade/canal/versão do texto e propagar revogação de forma durável. **Aceite:** uma concessão/revogação produz resultado coerente no CRM, C360, site e canal, incluindo identidade unificada/separada.

#### A04 — P1: CRM e administração de empresas sem permissões concedidas aos perfis humanos

**Confirmado:** as rotas exigem `crm.ler`, `crm.configurar`, `crm.oportunidade.gravar` e `core.empresa.gerenciar`; a matriz de `permissoesUsuario` examinada não concede esses nomes nem wildcard a administrador/operação. O login só emite permissões dessa matriz. [Fontes: `mod-crm/src/index.ts:89–110,149–153`](../../packages/mod-crm/src/index.ts#L89); [`mod-core/src/index.ts:39–65`](../../packages/mod-core/src/index.ts#L39); [`apps/api/src/servidor.ts:211–342,393–406`](../../apps/api/src/servidor.ts#L211)

**Impacto:** módulo pode estar habilitado, mas funções não ficam acessíveis pelo caminho normal de autenticação. **Esforço M.** Fechar matriz de papéis e escopo de empresa; não resolver com wildcard global. **Aceite:** administrador configura empresa/funil, operação executa o permitido, consulta não grava, com testes de negação.

#### A05 — P1: grafo consome nomes de eventos divergentes dos produtores

**Confirmado:** Dados espera `otica.venda.confirmada`, `otica.ordem.criada`, `construtora.obra.criada`, `construtora.compra.registrada` e `construtora.unidade.publicada`. Ótica publica `otica.venda.registrada`, `otica.venda.paga` e `otica.os.atualizada/pronta`; o catálogo de eventos da construtora lista status, orçamento, medição, custo e venda. Além disso, a projeção exige `empresaId`, ausente no payload mostrado de venda da ótica. [Fontes: `mod-dados/src/index.ts:44–51,213–220`](../../packages/mod-dados/src/index.ts#L44); [`mod-otica/src/index.ts:406–425,468–487`](../../packages/mod-otica/src/index.ts#L406); [`mod-construtora/src/index.ts:63–71`](../../packages/mod-construtora/src/index.ts#L63)

**Impacto:** operações podem ocorrer sem aparecer no grafo; totais e análises do grupo ficam incompletos. **Esforço M/G.** Contratos tipados compartilhados, testes produtor→barramento→consumidor e reconciliação com a fonte. **Aceite:** venda, OS, obra, compra e medição geram projeções verificáveis e idempotentes; ausência de campo obrigatório falha de modo observável, não retorna silenciosamente.

#### A06 — P1: outbox não é atômico com a gravação de negócio

**Confirmado:** lead é salvo antes de publicar; a publicação abre outra transação para registrar outbox. O pedido público não traz chave idempotente, ao contrário do cadastro manual. Se a entrega falhar, `publicar` relança o erro depois de marcar falha. [Fontes: `mod-imobiliaria/src/index.ts:316–337,594–598,796–825`](../../packages/mod-imobiliaria/src/index.ts#L316); [`modulo-sdk/src/eventos.ts:140–174`](../../packages/modulo-sdk/src/eventos.ts#L140)

**Impacto inferido:** queda entre gravação e outbox deixa lead sem evento; falha do consumidor pode retornar erro ao usuário apesar de pedido salvo; nova tentativa pública pode duplicar pedido. **Esforço G.** Outbox na transação da origem, entrega assíncrona e chave idempotente do formulário. **Aceite:** falhas injetadas em cada fronteira não perdem eventos e retornam sempre o mesmo protocolo para a mesma solicitação.

#### A07 — P1: replay de eventos pode ficar preso ou repetir consumidores já bem-sucedidos

**Confirmado:** replay marca `processando`, mas a seleção de pendentes só pega `pendente`/`falhou`; não há lease/timeout para recuperar `processando` nesse barramento. A entrega itera consumidores sem checkpoint individual. O consumidor de venda da ótica no C360 captura toda exceção e a suprime, fazendo a entrega parecer bem-sucedida. [Fontes: `modulo-sdk/src/eventos.ts:112–114,185–233`](../../packages/modulo-sdk/src/eventos.ts#L112); [`mod-pessoas/src/modulo.ts:305–317`](../../packages/mod-pessoas/src/modulo.ts#L305)

**Impacto:** queda de processo durante replay pode deixar registro indefinidamente fora da fila; um consumidor posterior falhar pode repetir anteriores; falha silenciosa do C360 não é reprocessada. **Esforço M/G.** Lease recuperável, idempotência/inbox por consumidor, erro observável e quarentena. **Aceite:** reinício em `processando` recupera; consumidor lento/falho não duplica efeito dos demais; nenhum erro silencioso vira “entregue”.

#### A08 — P0 para mensagens ativas: fila não revalida consentimento/opt-out no envio

**Confirmado:** a checagem de marketing ocorre antes de `enfileirar`. `processarFila` verifica canal/credencial e janela de texto, mas não revalida opt-out/consentimento para o template já enfileirado. `verificarAtivo` e a gravação do contato ocorrem em transações separadas. [Fontes: `mod-canais/src/index.ts:129–161`](../../packages/mod-canais/src/index.ts#L129); [`mod-canais/src/atendimento.ts:314–402`](../../packages/mod-canais/src/atendimento.ts#L314); [`mod-canais/src/servico.ts:459–539`](../../packages/mod-canais/src/servico.ts#L459)

**Impacto inferido:** retentativa de marketing após descadastro pode enviar mensagem; duas requisições concorrentes podem passar na verificação antes da primeira reservar consumo de cota. **Esforço M/G.** Revalidar imediatamente antes do despacho e reservar cota atomicamente por pessoa no grupo. **Aceite:** enfileirar→revogar→reprocessar não envia; duas solicitações simultâneas respeitam 48 h e limite mensal.

#### A09 — P1: limite de contato não é um ledger único de grupo

**Confirmado:** CRM lê `crm.atividade`; Canais guarda `contato_ativo` em seus próprios registros e verifica as duas listas separadamente. Não foi encontrado escritor `insert(atividades)` na busca de código de pacotes. Duas verificações individuais de limite não equivalem a somar contatos de origens diferentes. [Fontes: `mod-crm/src/index.ts:42–50,149–168`](../../packages/mod-crm/src/index.ts#L42); [`mod-canais/src/servico.ts:397–403,535–536`](../../packages/mod-canais/src/servico.ts#L397); [`mod-canais/src/atendimento.ts:341–350`](../../packages/mod-canais/src/atendimento.ts#L341)

**Impacto inferido:** restrição constitucional de grupo não pode ser comprovada ponta a ponta; contatos manuais/CRM e WhatsApp podem ter contagem divergente. Contar tentativa enfileirada como contato também pode bloquear mensagens que nunca foram entregues. **Esforço G.** Serviço de reserva/consumo/cancelamento de cota e definição de tentativa versus contato efetivo. **Aceite:** soma de canais, empresas e ações humanas respeita a mesma política com auditoria.

#### A10 — P1: aviso de serviço pode usar conversa de outra empresa e chama fila de envio

**Confirmado:** `ServicoCanais.avisar` procura conversa da empresa, mas faz fallback para `conversas[0]` de outra empresa; após enfileirar retorna `{ enviado: true }`, inclusive texto “já tinha sido enviado” baseado apenas na existência da fila. [Fonte: `mod-canais/src/servico.ts:413–450`](../../packages/mod-canais/src/servico.ts#L413)

**Impacto:** aviso solicitado por uma unidade pode sair pelo canal de outra, contrariando o comentário “já conversou com a empresa”; estado de fila é confundido com entrega. **Esforço P/M.** Exigir conversa/canal da empresa e separar `enfileirado`, `enviado`, `entregue`, `falhou`. **Aceite:** titular com conversa só em outra empresa não recebe aviso indevido; UI não confirma entrega sem evidência do provedor.

#### A11 — P0 para liberação: produção estrita é opt-in e prontidão aceita lista vazia

**Confirmado:** `validarProducao` retorna imediatamente se `AMBIENTE_IMPLANTACAO` não for `producao`. Repositórios sem flags usam memória/arquivo. `/saude/pronto` testa somente pools da imobiliária/grupo presentes e `prontidao([])` retorna `true`; o pool base usado pelo core/CRM não entra nessa chamada. A resposta informa `persistente`, mas o código HTTP pode ser 200 no modo volátil. [Fontes: `apps/api/src/producao.ts:3–10,49–55`](../../apps/api/src/producao.ts#L3); [`apps/api/src/catalogo.ts:56–63,96–106`](../../apps/api/src/catalogo.ts#L56); [`apps/api/src/servidor.ts:48,119–121`](../../apps/api/src/servidor.ts#L48)

**Impacto inferido:** implantação incompleta pode parecer saudável e aceitar leads sem persistência durável. Não se afirma que o publicado esteja assim. **Esforço M.** Runtime de produção deve recusar armazenamento volátil e readiness deve cobrir dependências efetivamente usadas. **Aceite:** configuração incompleta não sobe como produção; reinício e segunda réplica preservam pedidos/usuários; banco indisponível produz 503 relevante.

#### A12 — P1: segredo do link do proprietário é aleatório por instância

**Confirmado:** a factory aceita segredo estável, mas usa `randomUUID()` por padrão. A montagem em `catalogo.ts` passa somente repositório e redator, não o segredo. Token HMAC não contém expiração própria. [Fontes: `mod-imobiliaria/src/index.ts:85–86,194,543–550`](../../packages/mod-imobiliaria/src/index.ts#L85); [`apps/api/src/catalogo.ts:114–119`](../../apps/api/src/catalogo.ts#L114); [`mod-imobiliaria/src/proprietario-token.ts:3–20`](../../packages/mod-imobiliaria/src/proprietario-token.ts#L3)

**Impacto inferido:** link quebra ao reiniciar e pode funcionar intermitentemente entre réplicas; estabilizar segredo sem adicionar validade/revogação cria link duradouro demais. **Esforço P/M.** Chave estável versionada, prazo e revogação por imóvel. **Aceite:** mesmo link válido em duas instâncias, expiração e revogação testadas.

#### A13 — P1: autenticação do painel usa limitação local por processo

**Confirmado:** login do painel limita tentativas por `req.ip` em `Map`; o portal já usa registro persistente por tenant. Fastify é criado sem configuração explícita de `trustProxy` no trecho examinado. Tokens do painel vivem no `sessionStorage`, assinatura dura 12 h e validação do usuário é refeita no servidor. [Fontes: `apps/api/src/servidor.ts:87–101,358–362,376–398`](../../apps/api/src/servidor.ts#L87); [`apps/api/src/portal.ts:126–137`](../../apps/api/src/portal.ts#L126); [`apps/api/src/acesso.ts:17–26`](../../apps/api/src/acesso.ts#L17); [`apps/site-imobiliaria/src/lib/api.ts:9–28`](../../apps/site-imobiliaria/src/lib/api.ts#L9)

**Impacto inferido:** escalar/reiniciar multiplica ou reinicia a cota; atrás de proxy a identificação do IP precisa de configuração verificável para evitar bloqueios compartilhados. Armazenamento acessível a JavaScript aumenta exposição caso exista XSS, mas nenhum XSS foi demonstrado. **Esforço M.** Rate limit distribuído, política de proxy explícita e teste de sessão/revogação; considerar sessão HttpOnly alinhada ao portal. **Aceite:** duas réplicas compartilham limite e desativação invalida acesso.

#### A14 — P1: isolamento por tenant não resolve autorização por empresa

**Confirmado:** sessão contém site, mas o contexto tRPC o descarta. `siteDoTenant` só confere tenant; `resolverEmpresa` também aceita qualquer site do mesmo tenant. Portal, em contraste, exige `site.chave === sessao.site`. [Fontes: `apps/api/src/acesso.ts:8–14`](../../apps/api/src/acesso.ts#L8); [`apps/api/src/servidor.ts:582–592`](../../apps/api/src/servidor.ts#L582); [`mod-imobiliaria/src/index.ts:206–210`](../../packages/mod-imobiliaria/src/index.ts#L206); [`apps/api/src/catalogo.ts:122–125`](../../apps/api/src/catalogo.ts#L122); [`apps/api/src/portal.ts:118–122`](../../apps/api/src/portal.ts#L118)

**Impacto condicionado:** se empresas do mesmo grupo tiverem equipes segregadas, um usuário com permissão imobiliária pode selecionar outro site do tenant. Pode ser autorização intencional de grupo; a política não está expressa no contexto. **Esforço M/G.** Explicitar empresas permitidas e separar papéis de unidade/grupo. **Aceite:** usuário de A acessa B somente quando autorizado. Não há prova de fuga entre tenants.

#### A15 — P1: RLS possui exceção de roteamento e permissões de runtime amplas

**Confirmado:** `imobiliaria.site` é explicitamente criada sem RLS para resolver host; `resolverSite`/`salvarSite` usam banco sem `comTenant`. A coluna `config` recebe todo o restante da configuração, enquanto a resposta pública retira `tokenFeed`, tenant, empresa e hosts. O grant de runtime concede DML em todas as tabelas de cada schema. [Fontes: `mod-imobiliaria/migrations/0001_imobiliaria.sql:4–13`](../../packages/mod-imobiliaria/migrations/0001_imobiliaria.sql#L4); [`mod-imobiliaria/src/repositorio-pg.ts:158–187`](../../packages/mod-imobiliaria/src/repositorio-pg.ts#L158); [`mod-imobiliaria/src/index.ts:175–177`](../../packages/mod-imobiliaria/src/index.ts#L175); [`apps/api/src/permissoes-runtime.ts:13–18`](../../apps/api/src/permissoes-runtime.ts#L13)

**Impacto:** a afirmação universal “toda tabela com tenant tem RLS” não é exata; roteamento global e configuração privada compartilham tabela com escrita do runtime. Não foi encontrada rota anônima de escrita nessa tabela. **Esforço M.** Separar diretório público mínimo de configuração tenant-scoped e restringir DML de runtime. **Aceite:** resolução pública funciona sem permitir consulta/escrita transversal de configuração privada.

#### A16 — P1: direitos do titular não cobrem cópias em eventos e buscas

**Confirmado:** evento de lead inclui nome, telefone e e-mail e é persistido integralmente no outbox. A anonimização imobiliária altera leads, não o diário; a anonimização C360 altera suas próprias tabelas e publica um evento sem consumidores identificados para esse expurgo. `registrarBusca` grava texto livre; o assistente grava a mensagem parcialmente como texto de busca, apesar do comentário “só filtros”. [Fontes: `mod-imobiliaria/src/index.ts:325–334,520–529,565–590`](../../packages/mod-imobiliaria/src/index.ts#L325); [`modulo-sdk/src/eventos.ts:140–160`](../../packages/modulo-sdk/src/eventos.ts#L140); [`mod-imobiliaria/src/plataforma.ts:620–653`](../../packages/mod-imobiliaria/src/plataforma.ts#L620); [`mod-pessoas/src/cliente360.ts:1399–1453`](../../packages/mod-pessoas/src/cliente360.ts#L1399); [`mod-pessoas/src/modulo.ts:229–235`](../../packages/mod-pessoas/src/modulo.ts#L229)

**Impacto inferido:** conteúdo pessoal digitado espontaneamente em busca/assistente e cópias do lead podem permanecer após a operação chamada de anonimização. Hash determinístico curto de telefone é pseudônimo, não prova de anonimização irreversível. [Fonte adicional: `mod-imobiliaria/src/titular.ts:23–25,48–59`](../../packages/mod-imobiliaria/src/titular.ts#L23)

**Esforço G.** Minimizar payloads, estabelecer retenção do outbox, sanitizar texto livre e rastrear expurgo entre bases, inclusive rastros de IA. **Aceite:** mapa de cópias do titular e teste de eliminação/restauração com dados fictícios; separar guarda legal documentada de dados descartáveis. Não é parecer jurídico.

#### A17 — P0 para atendimento autônomo: assistente público usa rota de redação sem moderação

**Confirmado:** o assistente chama `opcoes.redigir`; o catálogo implementa esse callback com tarefa `redacao_anuncio` e retorna apenas `.texto`. Essa rota exige aprovação, mas não é marcada moderada; o callback descarta o sinal de aprovação. A resposta do assistente aceita texto por comprimento e preservação dos códigos, sem validar todos os fatos. Mesmo nas rotas marcadas moderadas, a moderação só ocorre se a dependência estiver configurada. [Fontes: `mod-imobiliaria/src/index.ts:502–519`](../../packages/mod-imobiliaria/src/index.ts#L502); [`apps/api/src/catalogo.ts:113–118`](../../apps/api/src/catalogo.ts#L113); [`mod-ia/src/index.ts:175–199,254–267`](../../packages/mod-ia/src/index.ts#L175); [`mod-imobiliaria/src/valor.ts:255–269`](../../packages/mod-imobiliaria/src/valor.ts#L255); [`mod-ia/src/cerebro.ts:273–276`](../../packages/mod-ia/src/cerebro.ts#L273)

**Impacto inferido:** se IA estiver ativa, texto gerado pode ir ao público por uma rota editorial, sem moderação nem aprovação exigida pelo próprio contrato. Ausência de IA mantém fallback por regras, o que reduz o problema nesse modo. **Esforço M.** Separar tarefa de atendimento público, respeitar resultado completo, bloquear resposta autônoma sem guarda ou fallback seguro, limitar custo por requisição/sessão. **Aceite:** testes adversariais e falha da guarda; nenhuma promessa inventada nem ação sem aprovação.

#### A18 — P1: provedor e limites de IA não impõem integralmente a política declarada

**Confirmado:** mesmo com regra de modelos próprios/GCP, `configPorAmbiente` ativa Anthropic, Google direto e OpenAI quando suas variáveis estão presentes; não há allowlist nessa montagem. Limite mensal de provedor usa mapa em memória; preço ausente retorna zero; falha de consulta ao limite empresarial retorna `null` e permite seguir. Chamadas do catálogo mostradas não passam `empresaId`. [Fontes: `CLAUDE.md:64–68`](../../CLAUDE.md#L64); [`mod-ia/src/index.ts:115–153,268–284`](../../packages/mod-ia/src/index.ts#L115); [`mod-ia/src/cerebro.ts:193–204`](../../packages/mod-ia/src/cerebro.ts#L193); [`apps/api/src/catalogo.ts:114–118,161–166,351–356`](../../apps/api/src/catalogo.ts#L114)

**Impacto condicionado:** configuração herdada pode ativar provedor fora da política; limites/custos podem subestimar gasto após restart ou não atribuí-lo à empresa. Não foi acessado ambiente nem confirmada ativação de qualquer provedor. **Esforço M.** Política de provedores explícita, preços obrigatórios ou custo desconhecido, orçamento persistente e contexto empresarial. **Aceite:** restart não zera orçamento, ausência de preço não aparece como custo real zero e provedor não permitido é recusado.

#### A19 — P1: build estático devolve sucesso sem capturar lead

**Confirmado:** transporte estático devolve protocolo com sufixo “protótipo, não enviado”; o mesmo formulário apresenta a mensagem principal “recebido”/“vamos falar com você”. `registrarBusca` é no-op. [Fontes: `apps/site-imobiliaria/src/lib/transporte-estatico.ts:214,240–245`](../../apps/site-imobiliaria/src/lib/transporte-estatico.ts#L214); [`components/FormularioPedido.tsx:21–29,94–109`](../../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L21)

**Impacto condicionado à publicação desse build:** consumidor pode acreditar que entrou na fila, apesar da ressalva no protocolo; nenhuma conversão é persistida. **Esforço P/M.** Modo de demonstração precisa de aviso antes do formulário e confirmação inequívoca; uso comercial deve apontar a API persistente. **Aceite:** formulário comercial retorna lead existente após restart; demonstração jamais afirma recebimento real.

#### A20 — P1: SEO e compartilhamento dependem de JavaScript; fallback produz soft 404

**Confirmado:** HTML inicial só tem raiz e metadados genéricos; SEO de imóvel é aplicado em `useEffect`; utilitário não define canonical/`og:url`. Servidor devolve `index.html` no fallback GET sem atribuir 404 para rota de página desconhecida; o React mostra página de indisponível após falha da API. [Fontes: `apps/site-imobiliaria/index.html:8–13`](../../apps/site-imobiliaria/index.html#L8); [`src/lib/seo.ts:4–24`](../../apps/site-imobiliaria/src/lib/seo.ts#L4); [`src/pages/Detalhe.tsx:40–74`](../../apps/site-imobiliaria/src/pages/Detalhe.tsx#L40); [`apps/api/src/servidor.ts:623–636`](../../apps/api/src/servidor.ts#L623)

**Impacto inferido:** robôs sem renderização JS e prévias sociais recebem conteúdo genérico; URLs inválidas podem aparentar 200. Não se afirma que Google não indexe SPA, nem se estima tráfego perdido sem Search Console. **Esforço G.** Renderização/pré-render por imóvel, canonical, sitemap consistente, status 404/410 e política para filtros. **Aceite:** HTML bruto contém título, descrição, imagem e JSON-LD corretos; URL inexistente retorna status apropriado.

#### A21 — P1: dados atuais não sustentam atribuição, CAC ou conversão por coorte

**Confirmado:** UTM é coletada da URL somente no envio do formulário; links WhatsApp diretos não passam pela criação de lead nesse componente; visualização é incrementada em toda consulta de detalhe; deduplicação de busca usa filtros por site em janela de 30 s, não visitante/jornada. O funil corretamente deixou as taxas `null`, mas conta status atual como etapa. [Fontes: `components/FormularioPedido.tsx:31–35,72–85`](../../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L31); [`src/pages/Detalhe.tsx:135–138,557–566`](../../apps/site-imobiliaria/src/pages/Detalhe.tsx#L135); [`mod-imobiliaria/src/index.ts:448–457,570–590`](../../packages/mod-imobiliaria/src/index.ts#L448); [`mod-imobiliaria/src/inteligencia.ts:238–262`](../../packages/mod-imobiliaria/src/inteligencia.ts#L238)

**Impacto:** canais podem perder atribuição ao navegar; robôs/reloads aumentam views; visitantes distintos com filtros iguais podem virar uma busca; status atual não reconstrói taxa de avanço nem tempo por etapa. **Esforço G.** Eventos de jornada sem dados pessoais desnecessários, atribuição persistida com finalidade definida e histórico de transições/resultados. **Aceite:** coorte rastreável busca→lead→visita realizada→proposta→contrato, com custo e receita conciliados; clique WhatsApp não conta como envio/lead automaticamente.

#### A22 — P2: texto do portal do proprietário ainda promete evidências não medidas

**Confirmado:** recomendações dizem que anúncios com oito fotos recebem mais visitas e que selo “atrai visitas”; publicação do anúncio vira “publicado no site e nos portais”, embora status do imóvel não comprove aceite de portal externo. [Fonte: `mod-imobiliaria/src/valor.ts:317–340`](../../packages/mod-imobiliaria/src/valor.ts#L317)

**Impacto:** confiança do proprietário e priorização comercial baseadas em afirmações sem medição vinculada. **Esforço P.** Reescrever como recomendações/hipóteses e exibir estado real de cada portal. **Aceite:** nenhum texto afirma retorno causal ou publicação externa sem evidência. Este problema persiste mesmo após melhorias de honestidade nos indicadores gerais. [Fonte de contraste: `mod-imobiliaria/src/inteligencia.ts:48–76`](../../packages/mod-imobiliaria/src/inteligencia.ts#L48)

#### A23 — P2: modal da galeria e erros de formulário têm acessibilidade incompleta

**Confirmado:** galeria declara `aria-modal`, registra Escape/setas e trava scroll, mas não move/restringe/restaura foco nem marca conteúdo externo como `inert`; o menu móvel da plataforma já implementa essas técnicas. Formulário usa `noValidate`, erro geral no fim e não associa erro a campo/foca primeiro inválido. Imagens do componente `Foto` não têm dimensões explícitas nem `fetchPriority`; CSS pode reservar espaço, portanto CLS não foi inferido como fato. [Fontes: `src/pages/Detalhe.tsx:120–133,574–592`](../../apps/site-imobiliaria/src/pages/Detalhe.tsx#L120); [`src/plataforma/Plataforma.tsx:123–158`](../../apps/site-imobiliaria/src/plataforma/Plataforma.tsx#L123); [`components/FormularioPedido.tsx:64–90,114–155`](../../apps/site-imobiliaria/src/components/FormularioPedido.tsx#L64); [`components/Foto.tsx:16–23`](../../apps/site-imobiliaria/src/components/Foto.tsx#L16)

**Impacto:** navegação por teclado/leitor de tela e correção de erros podem atrapalhar conversão. **Esforço P/M.** Reusar padrão acessível do menu, erros por campo e foco adequado; medir imagens/LCP antes de otimizar. Referência técnica consultada: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). **Aceite:** Tab fica no modal, Escape restaura foco, erro identifica campo e não apaga preenchimento; teste mobile e teclado.

#### A24 — P1/P2: gargalos de escala são visíveis no desenho de leitura

**Confirmado:** busca, coleções, detalhe e comparáveis carregam todo o acervo e filtram em memória; registros genéricos fazem `listar` sem paginação e toda transação, inclusive leitura, adquire advisory lock por schema/tenant. Consultas de usuários também percorrem lista por tenant. [Fontes: `mod-imobiliaria/src/index.ts:411–417,429–435,448–458`](../../packages/mod-imobiliaria/src/index.ts#L411); [`db/src/registros.ts:90–115`](../../packages/db/src/registros.ts#L90); [`apps/api/src/usuarios.ts:104–109,125–128`](../../apps/api/src/usuarios.ts#L104)

**Impacto inferido:** crescimento do acervo/histórico e aumento de simultaneidade podem elevar latência e serializar leituras com gravações. Não foi executado benchmark; não há prova de lentidão corrente. **Esforço G.** Medir antes de alterar; paginação/filtros SQL, índices, cache de leitura e lock somente no agregado necessário. **Aceite:** p95/p99 definidos para tráfego e volume representativos, sem regressão de concorrência.

#### A25 — P1: dois fluxos de crédito/documentos e múltiplas representações de grafo exigem fronteira explícita

**Confirmado:** `/plataforma/credito` usa `MesaCredito` do portal, enquanto a API também monta `mod-credito` com sua própria análise e adaptadores. Grafo imobiliário é montado por telefone e inclui empresas fixas como “próxima fase”; `mod-dados` guarda projeções; `mod-ia/GrafoMemoria` é contrato/demonstração com comentário sobre AGE. [Fontes: `apps/api/src/portal.ts:77–78`](../../apps/api/src/portal.ts#L77); [`apps/api/src/catalogo.ts:351–358`](../../apps/api/src/catalogo.ts#L351); [`src/App.tsx:55–64,156–163`](../../apps/site-imobiliaria/src/App.tsx#L55); [`mod-imobiliaria/src/grafo.ts:102–114`](../../packages/mod-imobiliaria/src/grafo.ts#L102); [`mod-imobiliaria/src/plataforma.ts:546–570`](../../packages/mod-imobiliaria/src/plataforma.ts#L546); [`mod-ia/src/grafo.ts:1–8,31–39`](../../packages/mod-ia/src/grafo.ts#L1)

**Impacto:** duplicação de processos/estados e falsa expectativa de um grafo ou dossiê único. Não implica que as duas mesas sejam dispensáveis: podem ter responsabilidades diferentes, ainda a explicitar. **Esforço M/G.** Definir identidade e autoridade de cada entidade, links entre visões e fontes; não usar tela grafo como prova de integração. **Aceite:** um caso de crédito percorre estados sem redigitação contraditória e cada visão declara origem/atualização.

#### A26 — P1: uso de prova de teste exige distinguir PGlite, Postgres e E2E de demonstração

**Confirmado:** há testes PGlite com migrations; C360 usa papel sem privilégio, mas o setup imobiliário mostrado instancia PGlite e executa repositório sem `SET ROLE` nesse trecho. Testes de produção real são condicionados a URL temporária; os de testcontainers são condicionais. Playwright local atualmente compila API+site e roda backend em memória/demonstração, apesar do comentário antigo dizer “estático”. [Fontes: `mod-pessoas/src/persistencia.test.ts:14–26`](../../packages/mod-pessoas/src/persistencia.test.ts#L14); [`mod-imobiliaria/src/repositorio-pg.test.ts:12–26`](../../packages/mod-imobiliaria/src/repositorio-pg.test.ts#L12); [`apps/api/src/producao.integracao.test.ts:12–31`](../../apps/api/src/producao.integracao.test.ts#L12); [`packages/db/src/rls.integracao.test.ts:11–22`](../../packages/db/src/rls.integracao.test.ts#L11); [`playwright.config.ts:4–7,27–45`](../../playwright.config.ts#L4)

**Impacto:** chamar todos esses cenários de “produção validada” encobre diferenças de papel, persistência, concorrência e integrações. **Esforço M.** Matriz de evidências por ambiente e testes E2E de integração dos domínios. **Aceite:** relatório separa executado/aprovado/ignorado; RLS testado com papel não privilegiado e cenário de duas empresas/dois tenants; restart e réplica testados.

### Inferences

#### Ordem recomendada de correção

1. **Gate de liberação (P0/P1):** A01, A08, A11 e A17. Corrigir leitura pessoal legada, despacho de marketing, configuração de produção e atendimento público com IA. Critério de avanço é prova técnica por cenário, não nova tela.
2. **Fechar integração comercial:** A02–A07, A09 e A16. Contrato de lead/identidade/consentimento/eventos e replay/expurgo. Isso cria a base para cross-sell legítimo e mensurável.
3. **Operar com confiança:** A10, A12–A15, A25–A26. Escopo de empresa, sessão, links, estados reais, duas mesas e validação de persistência.
4. **Crescer aquisição e eficiência:** A19–A24. Conversão real, SEO, atribuição, acessibilidade, honestidade das recomendações e desempenho medido.

#### Plano de reprodução proposto para a próxima etapa autorizada

Todos os dados devem ser fictícios; estes cenários **não foram executados**:

- Criar usuário “consulta”, inserir identidade fictícia, comparar `pessoas.perfil` com `pessoas.clientes.perfil` e negar leitura sem máscara.
- Enviar pedido público com chave idempotente, simular falha após gravação/antes de outbox e após primeiro consumidor; repetir e conferir uma única oportunidade.
- Registrar venda/OS/obra e conferir evento publicado, contrato validado e entidade projetada. Repetir evento e matar worker em `processando`.
- Conceder/revogar consentimento no C360, conferir core/canal; enfileirar marketing e revogar antes do despacho; executar duas mensagens concorrentes.
- Subir duas instâncias com papel restrito, criar lead e link do proprietário, reiniciar e conferir persistência/validade; usar duas empresas do mesmo tenant e outro tenant.
- Acionar assistente com conteúdo adversarial e guarda ausente/falha; provar fallback e ausência de resposta indevida.
- Validar HTML bruto/404, navegação por teclado, jornada mobile e atribuição da primeira visita até contrato fictício.

### Gaps

- Não houve reprodução dinâmica desses riscos porque faltam dependências e o mandato proíbe instalação/banco. Falhas de concorrência, indisponibilidade e perda foram inferidas de ordenação de operações, não observadas em incidente.
- Não foi auditado todo SQL/endpoint de todos os módulos; a revisão foi profunda por fluxos críticos e contratos, com amostragem de domínios periféricos. Ausência de achado em uma área não certifica segurança.
- Não foi verificada configuração de proxy, headers na borda, WAF, bucket, IAM, backups ou scheduler. Não foi lida nem alterada `infra/gcp`.
- “Não encontrado” significa busca no código do escopo e leitura das montagens relevantes; pode haver integração fora desta árvore, que precisa ser comprovada pelos outros pesquisadores.

## 3. O que falta para negócio real, como medir e qual foi a validação executada?

### Takeaway

O investimento mais justificável é transformar a base existente em uma **operação pequena, persistente e observável**, com responsabilidade comercial e evidência de resultado. A validação automática solicitada foi tentada e **falhou antes de iniciar as verificações por ausência de dependências**, com saída 1; esta auditoria não certifica build, testes, arquitetura ou licenças.

### Cited Findings

#### 3.1 Recursos reais e decisões necessárias

As ações a seguir são recomendações derivadas dos achados, não capacidades já ativadas nem contratação realizada.

| Frente | Recurso/decisão necessária | Critério de negócio e técnico | Base rastreável |
|---|---|---|---|
| Atendimento imobiliário | Dono do processo, corretores com acesso individual, rotina de atribuição e próximo passo, política de SLA | Todo pedido aberto tem responsável e prazo; contato e visita realizados têm evidência, ganho/perda tem motivo | [`mod-imobiliaria/src/index.ts:738–899`](../../packages/mod-imobiliaria/src/index.ts#L738) |
| Produto integrado | Responsável de produto e desenvolvedor de integração; contrato único de identidade/eventos | Pedido acompanha o mesmo cliente até oportunidade/contrato/receita, sem duplicação | A02–A07; [`mod-pessoas/src/modulo.ts:298–325`](../../packages/mod-pessoas/src/modulo.ts#L298) |
| Persistência e operação | Operador de ambiente, Postgres com runtime restrito, armazenamento privado, rotina de backup/restore, release rastreável | Ensaio de restart/duas réplicas/recuperação com RPO e RTO medidos | [`apps/api/src/producao.ts:3–47`](../../apps/api/src/producao.ts#L3); [`docs/PRODUCAO-ENTREGA.md:45–56`](../../docs/PRODUCAO-ENTREGA.md#L45) |
| WhatsApp oficial | Conta/app/número Meta, templates aprovados, gestão de consentimento, fila e atendente de contingência | Estado do provedor e opt-out governam envio; handoff não abandona cliente | [`mod-canais/src/atendimento.ts:158–275,357–402`](../../packages/mod-canais/src/atendimento.ts#L158) |
| Portal/bancos | Responsável financeiro e homologação de Asaas por empresa; procedimento de conciliação e revisão de divergência | Cobrança não duplica, pagamento é confirmado no provedor, incerteza exige reconciliação | [`mod-portal/src/emissao.ts:28–116`](../../packages/mod-portal/src/emissao.ts#L28); [`apps/api/src/portal.ts:48–61`](../../apps/api/src/portal.ts#L48) |
| Crédito/documentos | Analista, parceiro/contrato de crédito, provedor documental/antivírus quando necessário, regras de aceitação | Redução de retrabalho e prazo do dossiê; nenhuma aprovação bancária fictícia | [`mod-credito/src/bancos.ts:53–103`](../../packages/mod-credito/src/bancos.ts#L53); [`mod-documentos/src/servico.ts:116–130`](../../packages/mod-documentos/src/servico.ts#L116) |
| Fiscal | Responsável fiscal, validação municipal, configuração/homologação explícita | Recibo não é NFS-e; transmissão real só com critérios satisfeitos | [`mod-fiscal/src/index.ts:81–105`](../../packages/mod-fiscal/src/index.ts#L81) |
| IA | Dono de qualidade, conjunto de avaliações de domínio, orçamento, modelos permitidos e atendimento humano | IA economiza tempo sem aumentar erro, promessa indevida ou custo não atribuído | [`mod-ia/src/index.ts:254–320`](../../packages/mod-ia/src/index.ts#L254); [`mod-canais/src/bot.ts:97–146`](../../packages/mod-canais/src/bot.ts#L97) |
| Acervo/marketing | Curador do acervo, direitos de uso e armazenamento das fotos, validação de disponibilidade/preços, conexão dos portais | Menos anúncios desatualizados e mais leads qualificados, com origem conhecida | [`apps/site-imobiliaria/README.md:36–40`](../../apps/site-imobiliaria/README.md#L36); [`mod-integracoes/src/index.ts:144–156`](../../packages/mod-integracoes/src/index.ts#L144) |
| Privacidade | Responsável por atendimento ao titular e política entre empresas | Identidade, consentimento, retenção e expurgo coerentes em todas as cópias | A01, A03, A08–A10, A16 |

#### 3.2 Métricas que faltam para afirmar resultado

**Não há valores observados nesta auditoria.** A tabela abaixo define o que medir; nenhuma meta numérica foi inventada. Hoje o funil retorna contagens e taxas nulas, a visualização é um contador acumulado e os dados de pedidos não bastam para coorte histórica. [Fontes: `mod-imobiliaria/src/inteligencia.ts:238–262`](../../packages/mod-imobiliaria/src/inteligencia.ts#L238); [`mod-imobiliaria/src/index.ts:448–457`](../../packages/mod-imobiliaria/src/index.ts#L448)

| Resultado desejado | Métrica proposta | Eventos/dados mínimos | Cuidado de interpretação |
|---|---|---|---|
| Não perder demanda | Pedidos persistidos / submissões válidas; erros e duplicados por canal | ID idempotente, recebidoEm, persistidoEm, origem | Protocolo estático não é lead; clique WhatsApp não é mensagem |
| Responder melhor | Tempo p50/p90 até primeiro contato humano efetivo; % dentro do SLA | Recebimento, atribuição, contato efetivo/entrega, horário de operação | Enfileirar ou clicar em link não comprova contato |
| Disciplina comercial | % abertos com responsável e próxima ação; ações vencidas; idade por etapa | Transições append-only, prazo, responsável, conclusão | `atualizadoEm` pode mudar por nota e não por avanço |
| Qualificar aquisição | Lead qualificado / lead recebido, por canal/campanha e coorte | Origem inicial/final, consentimento, critério objetivo de qualificação | Não misturar captação de proprietário e demanda compradora |
| Melhorar visitas | Agendadas→confirmadas→realizadas; no-show e reagendamento | Eventos distintos com data/ator | Status “ganho” não prova que houve visita |
| Fechar negócios | Propostas aceitas, contratos assinados, tempo de ciclo, perda por motivo | IDs relacionados e evidência de contrato/desfecho | Ganho manual de pedido não é receita reconhecida |
| Rentabilidade | CAC por cliente fechado; comissão/receita recebida; margem e prazo de recebimento | Investimento por canal, contrato, financeiro conciliado | Valor anunciado do acervo não é receita/VGV realizado |
| Eficiência do acervo | % disponível verificado, idade de anúncio, preenchimento, leads qualificados por imóvel | Última conferência, proprietário, preço, fotos, exposição por coorte | Mediana de anúncio não é preço efetivo transacionado |
| Cross-sell responsável | Elegíveis com consentimento vigente; aceite incremental; receita incremental; opt-out | Pessoa canônica, finalidade/empresa/canal, grupo de comparação, ledger de contato | Taxa de resposta sozinha não prova incremento nem adequação |
| Qualidade de identidade | Duplicidade, falsos merges, revisão pendente e tempo de decisão | Pares, origem, julgamento, desfazer, amostra validada | Score é regra/modelo, não verdade de identidade |
| Qualidade de IA | Resolução assistida, handoff adequado, resposta factual, edição humana, custo por caso resolvido | Modelo/versão, avaliação, erro, tokens, custo, desfecho | Não usar só volume de chamadas ou nota do próprio LLM |
| Confiabilidade | Disponibilidade de jornada, erro p95/p99, idade do outbox/fila, perda zero nos ensaios | Correlation ID sem PII, estado/lease, alertas, backup/restore | `/saude` 200 não prova banco, persistência ou integrador |
| Experiência pública | LCP/INP/CLS de campo, formulário concluído, erro por campo, zero-result, SEO indexado | Medição first-party adequada, Search Console, testes mobile | Sem medição não há nota de desempenho nem ganho percentual |

**Instrumentação sugerida:** catálogo versionado de eventos comerciais com IDs opacos, origem/correlação, tempo de ocorrência e ingestão, tenant/empresa, estado anterior/novo e autor. Separar telemetria técnica de dados pessoais e só coletar o necessário à finalidade. Consentimento e retenção devem acompanhar a modelagem. Contrato de evento já dispõe de `eventId`, versão, aggregate/correlation/causation e proveniência; falta conectar essa estrutura às jornadas. [Fonte: `modulo-sdk/src/eventos.ts:13–37`](../../packages/modulo-sdk/src/eventos.ts#L13)

#### 3.3 Evidência de comandos e resultados desta sessão

**Estado inicial — comando executado:**

```bash
git status --short --untracked-files=normal
```

Saída exata:

```text
D  docs/PEDIDO-CODEX-UNIFICACAO-20261022.md
```

A exclusão já estava **no índice** antes da auditoria. Não foi feita nem revertida pelo pesquisador. Uma conferência intermediária, após a investigação e antes de criar este relatório, mostrou a mesma saída.

**Revisão observada:**

```bash
git rev-parse HEAD
```

```text
e8411d172ed2420f25b95278ded2c232af2864ad
```

**Verificação solicitada — tentativa 1:**

```bash
pnpm verificar
```

Saída retornada:

```text
> plataforma-grupo@0.2.0 verificar /Users/rodrigoribeirogoncalves/dev/Imob_facil-unificada
> turbo run typecheck test && pnpm arquitetura && pnpm licencas

sh: turbo: command not found
 ELIFECYCLE  Command failed.
 WARN   Local package.json exists, but node_modules missing, did you mean to install?
```

Como a ferramenta não apresentou o código numérico nessa primeira saída, o comando foi repetido **somente para capturar o status**, sem instalar nada:

```bash
pnpm verificar; resultado=$?; printf '\nSTATUS_SAIDA=%s\n' "$resultado"; exit "$resultado"
```

Saída igual à anterior, acrescida de:

```text
STATUS_SAIDA=1
```

**Resultado exato:** falha, **status de saída 1**. Causa imediata: `turbo` ausente; aviso de `node_modules` ausente. **Nenhuma tarefa de tipos, testes, arquitetura ou licenças chegou a executar.** Não há teste aprovado nem reprovado de produto nesta sessão; houve falha de pré-requisito de execução. O script encadeia arquitetura/licenças por `&&`, logo também não chegaram a iniciar. [Definição do comando: `package.json:22`](../../package.json#L22)

Não foram executados `pnpm install`, build, servidores, Playwright, banco, migrations, deploy, comandos GCP, commit ou push. Nenhum arquivo de ambiente, cofre ou conjunto de dados reais foi intencionalmente aberto. Foram lidos código, testes, documentação e configuração versionada de CI; valores de exemplo de autenticação presentes em documentação/código não são reproduzidos neste relatório.

**Única edição intencional:** criação deste arquivo via `apply_patch`. Não foram alterados código, dependências, notas de outros pesquisadores ou relatórios adjacentes.

**Conferência após gravar o relatório:** `git status --short --untracked-files=all` mostrou os caminhos abaixo (acentos normalizados aqui; o Git os imprimiu com escapes octais):

```text
D  docs/PEDIDO-CODEX-UNIFICACAO-20261022.md
?? research_notes/Diagnóstico e crescimento da plataforma/imob_original.md
?? research_notes/Diagnóstico e crescimento da plataforma/imob_unificada.md
?? research_notes/Diagnóstico e crescimento da plataforma/site_mercado.md
```

`imob_original.md` e `site_mercado.md` apareceram durante a pesquisa concorrente; não foram abertos nem alterados por este pesquisador. `git diff --stat` não retornou alteração rastreada fora do índice. `git diff --cached --stat` mostrou somente a exclusão preexistente:

```text
 docs/PEDIDO-CODEX-UNIFICACAO-20261022.md | 129 -------------------------------
 1 file changed, 129 deletions(-)
```

#### 3.4 Limites das provas históricas de maturidade

- `docs/PRODUCAO-ENTREGA.md` registra números históricos de tarefas/testes, ensaio PostgreSQL e Playwright. Esses números pertencem à entrega documentada e não foram confirmados neste checkout. O próprio documento orienta consultar uma continuação e enumera pendências operacionais. [Fonte: `docs/PRODUCAO-ENTREGA.md:3–5,26–41,64–66`](../../docs/PRODUCAO-ENTREGA.md#L3)
- A tarefa de consolidação marca emissão e imagem como concluídas e deixa cadastro/homologação reais pendentes; o código de emissão existe, corrigindo a leitura de documentação anterior que dizia “não há emissão”. [Fontes: `specs/010-consolidacao-e-cobrancas/tasks.md:3–10`](../../specs/010-consolidacao-e-cobrancas/tasks.md#L3); [`mod-portal/src/emissao.ts:20–116`](../../packages/mod-portal/src/emissao.ts#L20); [`docs/PRODUCAO-ENTREGA.md:13`](../../docs/PRODUCAO-ENTREGA.md#L13)
- Mesmo com `pnpm verificar` aprovado em outra máquina, esse comando não inclui E2E, lint, Knip, varredura de segredos ou vulnerabilidades; há workflows/comandos separados. Não inferir aprovação de toda a esteira a partir de uma única linha verde. [Fontes: `package.json:16–25`](../../package.json#L16); [`.github/workflows/ci.yml:32–75`](../../.github/workflows/ci.yml#L32); [`.github/workflows/seguranca.yml:15–57`](../../.github/workflows/seguranca.yml#L15)

### Inferences

#### Critérios para escolher definitivamente a base de consolidação

1. **Preservar o que já existe nesta árvore:** regras/transações, permissões, migrations, portal financeiro, Cliente 360 revisável, automação e testes. A comparação deve verificar se outra versão oferece implementação melhor ou apenas aparência mais completa.
2. **Aceitar uma capacidade somente com trilha:** tela → chamada → validação → persistência → evento → efeito/retorno → auditoria → teste. Falta em qualquer elo entra como pendência explícita.
3. **Definir um dono por entidade:** lead, pessoa, consentimento, oportunidade, contrato, cobrança, dossiê, documento e canal. Telas alternativas podem existir, mas não devem criar fontes de verdade concorrentes.
4. **Exigir prova de ambiente:** SHA/digest publicado, modo dos repositórios, schema/migrations, perfil de banco, restauração, estado de integração e jornada com dados fictícios. Não inferir esses itens pelo código local.
5. **Medir resultado antes de expandir:** iniciar com baseline comercial e operacional, corrigir abandono/tempo de resposta/qualificação; só depois testar recomendações de IA e cross-sell por incremento comprovável.

#### Perguntas para os pesquisadores das outras versões e do publicado

- Existe consumidor real de `imobiliaria.lead.recebido` em outra árvore? Qual ID e política de idempotência utiliza?
- As rotas legadas de Pessoas estão expostas no runtime publicado? Qual política de máscara e auditoria aplicam?
- O site publicado usa transporte tRPC ou estático? Um protocolo equivale a registro persistido após restart?
- Qual SHA/digest está em produção e quais módulos/repositórios estão efetivamente ligados?
- Eventos de ótica/construtora/grafo têm o mesmo contrato nas outras árvores? Existe replay/retention operacional?
- O consentimento revogado em qualquer interface bloqueia marketing em todos os canais e mensagens já enfileiradas?
- Há dados de primeira resposta, visita realizada, contrato e comissão conciliada que permitam calcular conversão e CAC?
- Publicação em portais tem confirmação externa por anúncio? Fotos e acervo estão sob gestão e direitos adequados?
- Quais contratos bancários/fiscais/WhatsApp foram homologados, e quais telas apenas mostram catálogo/configuração?
- Os fluxos especializados de atendente, gestor de IA e analista de crédito chegam ao módulo correto sem erro de permissão? A lista de redirecionamento automático examinada cobre ótica, construtora, fiscal e pessoas, não todos os perfis. [Fonte: `src/plataforma/Plataforma.tsx:76–91`](../../apps/site-imobiliaria/src/plataforma/Plataforma.tsx#L76)

### Gaps

- Não há diagnóstico visual em navegador nem medição de contraste, Web Vitals, indexação, tráfego ou conversão nesta sessão. UX/SEO foram avaliados estaticamente, com riscos específicos e sem nota inventada.
- Não há certificação de conformidade LGPD, segurança, disponibilidade, licenças ou homologação bancária/fiscal. A análise identifica controles presentes e lacunas verificáveis; pareceres e aceite operacional exigem responsáveis próprios.
- Não foram inspecionados dados pessoais de clientes nem feitas ações de contato, cobrança, alteração de acesso ou operação em sistema externo.
- O único acesso web da pesquisa foi à referência técnica pública de acessibilidade/interface exigida pela skill; não foram pesquisados outros repositórios nem o site publicado.
- Para concluir a auditoria executável, será necessária outra sessão autorizada com dependências disponíveis e ambiente isolado apropriado. Até lá, o status de `pnpm verificar` permanece **não validado por falha de pré-requisito, saída 1**.
