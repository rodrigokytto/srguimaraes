# Site público e mercado brasileiro: diagnóstico e hipóteses de crescimento

Data de referência e de acesso das fontes: **22/10/2026**. Observações HTTP do domínio principal feitas aproximadamente às 22h12 UTC; páginas e ofertas podem mudar depois desta coleta.

Escopo: site ao vivo `nossaguimaraes.kytto.com.br`, jornadas públicas identificadas e benchmark externo. Não houve análise da implementação dos três repositórios, acesso autenticado, envio de formulários, criação de leads, execução de ações comerciais, instalação, deploy ou servidor local. Foram lidos HTML, cabeçalhos HTTP, sitemap e textos selecionados de arquivos JavaScript públicos referenciados pelo próprio HTML. Esses arquivos publicados não foram executados. Não foram consultadas APIs de clientes nem coletados cadastros, conversas ou dados pessoais para as notas.

Legenda de evidência: **observado HTTP/HTML** = resposta pública diretamente inspecionada; **texto do bundle** = rótulo encontrado no JavaScript distribuído, não prova de renderização nem de funcionamento; **declaração do fornecedor** = descrição oficial de funcionalidade, não teste independente; **hipótese/proposta** = recomendação a validar. Os valores-alvo dos experimentos abaixo são propostas, não benchmarks de mercado.

## 1. O que é efetivamente verificável no site público e nas jornadas?

### Síntese

O endereço informado responde a GET e entrega uma aplicação dependente de JavaScript. A principal descoberta verificável é a política de rastreamento/indexação restritiva, junto de um sitemap apontando para outro domínio; não foi possível avaliar visualmente desktop/mobile nem demonstrar o funcionamento do grafo. Não se deve transformar essa limitação em afirmações de tela vazia para usuários, aplicação quebrada ou falta de recursos.

### Achados com fontes

#### Método, renderização e distinção importante entre HEAD e GET

- `GET https://nossaguimaraes.kytto.com.br/plataforma/grafo` retornou **200**, `content-type: text/html; charset=utf-8`, `cache-control: no-cache`, `x-robots-tag: noindex, nofollow` e documento de **683 bytes**. A homepage retornou o mesmo documento. Fontes: [grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo), [homepage](https://nossaguimaraes.kytto.com.br/).
- Uma requisição **HEAD** ao grafo retornou **404**, com conteúdo declarado JSON. A requisição GET posterior retornou 200. Logo, não registrar “grafo fora do ar/404” como resultado geral: há uma diferença entre métodos, potencialmente relevante a monitoramento por HEAD. Fonte: [grafo, HEAD e GET](https://nossaguimaraes.kytto.com.br/plataforma/grafo).
- O corpo inicial contém apenas `<div id="raiz"></div>`, com script de módulo e CSS externos. Não há conteúdo da jornada, links `<a>`, formulários ou títulos H1 no HTML inicial examinado. Isso descreve a resposta inicial, **não o DOM após execução de JavaScript**. Fontes: [homepage](https://nossaguimaraes.kytto.com.br/), [grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo).
- O script principal referenciado retornou 200, com aproximadamente 337 kB de texto descompactado. Não se mediu transferência comprimida, tempo de execução, LCP, INP, CLS ou carregamento em rede móvel. Fonte: [script público principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- **Limitação local:** `playwright`, `@playwright/test` e `puppeteer` não resolveram na raiz; a tentativa de resolução de Playwright/Playwright Core a partir de `apps/site-imobiliaria` e diretórios globais usuais também não encontrou pacote. A raiz não possuía `node_modules`; a busca por pacote Playwright instalado no workspace não trouxe resultado. Não foram instalados pacotes. Assim, **não houve navegador, screenshot, renderização desktop/mobile ou auditoria visual**. Esta é uma observação do ambiente de pesquisa, sem fonte web aplicável.
- A skill `web-design-guidelines` e sua fonte foram consultadas antes da avaliação. Foram usadas apenas como critérios para indicar verificações pendentes; não como substituto de uma auditoria de DOM, teclado ou contraste. Fonte: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md).

#### SEO, identidade e descoberta

| Item | Evidência observada em 22/10/2026 | Leitura adequada |
|---|---|---|
| Idioma | `lang="pt-BR"` | Declaração de idioma presente; não comprova acessibilidade completa. [Fonte](https://nossaguimaraes.kytto.com.br/) |
| Viewport | `width=device-width, initial-scale=1.0` | Configuração básica móvel presente, sem bloqueio explícito de zoom nesse HTML. Não comprova responsividade. [Fonte](https://nossaguimaraes.kytto.com.br/) |
| Título | `Guimarães Imóveis · Tangará da Serra` | O título identifica uma imobiliária local; também aparece na rota de plataforma/grafo. [Fonte](https://nossaguimaraes.kytto.com.br/plataforma/grafo) |
| Descrição | `Casas, apartamentos, terrenos e salas comerciais para comprar ou alugar em Tangará da Serra - MT.` | Oferta B2C local explícita nos metadados, sem explicação da plataforma B2B nessa resposta. [Fonte](https://nossaguimaraes.kytto.com.br/) |
| Identidade | Host `nossaguimaraes`, título `Guimarães`, sitemap no host `guimaraes` | Três referências nominais/domínio a esclarecer. Não se confirmou se são alias, ambiente de demo ou migração. [Homepage](https://nossaguimaraes.kytto.com.br/), [sitemap](https://nossaguimaraes.kytto.com.br/sitemap.xml) |
| Metas por rota | As jornadas acessadas retornaram o mesmo título/descrição inicial | Não foram vistos título/descrição específicos por rota no HTML entregue; atualização por JavaScript não foi testada. [Financiamento](https://nossaguimaraes.kytto.com.br/financiamento), [anunciar](https://nossaguimaraes.kytto.com.br/anunciar) |
| Canonical/social | Sem `rel="canonical"`, Open Graph, Twitter Card ou JSON-LD no HTML inicial | Ausência limitada à resposta examinada. Não afirmar ausência no DOM renderizado. [Homepage](https://nossaguimaraes.kytto.com.br/), [grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo) |
| Robots HTTP | `X-Robots-Tag: noindex, nofollow` | Política incompatível com aquisição orgânica normal neste host, caso ele seja o site comercial a promover. Pode ser intencional para demo. [Homepage](https://nossaguimaraes.kytto.com.br/) |
| robots.txt | HTTP 200, `User-agent: *` e `Disallow: /` | Solicita bloqueio total de rastreamento aos robôs que respeitam a regra. [Fonte](https://nossaguimaraes.kytto.com.br/robots.txt) |
| Sitemap | HTTP 200, XML, **362 URLs**, todas com host `guimaraes.kytto.com.br`; sem `<lastmod>` | Inventário declarado, não prova de 362 imóveis disponíveis: inclui páginas institucionais e jornadas. Sitemap entre hosts pode ser intencional; faltam confirmação de propriedade/canonical e estratégia. [Fonte](https://nossaguimaraes.kytto.com.br/sitemap.xml) |
| Host do sitemap | Homepage de `guimaraes.kytto.com.br` também retornou 200, mesmo título e `noindex, nofollow`; robots também bloqueia `/` | A restrição não ficou limitada ao alias `nossaguimaraes` na amostra. Não se auditou todo o segundo host. [Homepage](https://guimaraes.kytto.com.br/), [robots](https://guimaraes.kytto.com.br/robots.txt) |

**Nuance técnica:** `Disallow: /` e `noindex` não devem ser descritos como garantia absoluta de invisibilidade. A documentação do Google explica que bloquear rastreamento pode impedir que o robô veja o `noindex`, e que URLs podem aparecer sem conteúdo caso sejam descobertas por links. Também não constituem autenticação ou controle de acesso. Fonte: [Google Search Central — noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing?hl=pt-br).

#### Jornadas públicas realmente acessadas

As rotas de imóveis, financiamento, anúncio, encomenda e institucional foram descobertas no sitemap; os caminhos de privacidade/plataforma também estavam no JavaScript público. Foram feitos somente GETs, sem submeter buscas ou formulários com informações de pessoas.

| Jornada | Resposta observada | O que permanece sem verificação |
|---|---|---|
| [Homepage](https://nossaguimaraes.kytto.com.br/) | 200, HTML inicial de 683 bytes | Hierarquia visual, menu, primeiro CTA, imagens, prova social |
| [Grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo) | GET 200; HEAD 404 | Renderização do mapa, legibilidade, estados de erro, autenticação no cliente, demo |
| [Plataforma](https://nossaguimaraes.kytto.com.br/plataforma) | 200, mesmo shell | Navegação entre módulos, disponibilidade operacional e permissões |
| [Comprar](https://nossaguimaraes.kytto.com.br/imoveis?finalidade=venda) | 200, mesmo shell | Filtros, resultados reais, ordenação, disponibilidade, links de detalhes |
| [Alugar](https://nossaguimaraes.kytto.com.br/imoveis?finalidade=aluguel) | 200, mesmo shell | Custos totais, encargos, contato, aprovação |
| [Financiamento](https://nossaguimaraes.kytto.com.br/financiamento) | 200, mesmo shell | Cálculo, premissas, transparência de taxas, persistência de dados |
| [Anunciar](https://nossaguimaraes.kytto.com.br/anunciar) | 200, mesmo shell | Campos, labels, consentimento, validação e sucesso do formulário |
| [Encomendar](https://nossaguimaraes.kytto.com.br/encomendar) | 200, mesmo shell | Busca sem oferta, alertas, frequência, consentimento, descadastro |
| [A imobiliária](https://nossaguimaraes.kytto.com.br/a-imobiliaria) | 200, mesmo shell | Identificação empresarial/profissional, endereço comercial, reputação |
| [Privacidade](https://nossaguimaraes.kytto.com.br/privacidade) | 200, mesmo shell | Texto efetivamente mostrado, direitos, contato do controlador, opções de preferência |

HTTP 200 para um shell de SPA não valida que cada rota existe na interface nem que um fluxo pode ser concluído. Não foi aberta ficha individual com o objetivo de coletar dados; a presença de URLs de imóveis no sitemap é a evidência disponível para essa etapa. Fonte: [sitemap](https://nossaguimaraes.kytto.com.br/sitemap.xml).

#### Oferta, CTAs, confiança e demo: evidência estática adicional

Foram extraídos apenas rótulos relevantes dos assets públicos, evitando listagens de entidades e contatos. A existência das strings demonstra que o texto foi distribuído ao navegador, **não que esteja visível em uma rota determinada**.

- CTAs encontrados: “Imóveis à venda”, “Imóveis para alugar”, “Encomendar um imóvel”, “Simular financiamento”, “Anunciar meu imóvel” e “Quanto vale o seu imóvel? Descubra agora.” Isso sugere entrada tanto pela demanda quanto pela captação de proprietários. Fonte: [bundle principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- Proposta de busca encontrada: “Descreva o imóvel que você procura” e “Escreva do seu jeito: tipo, bairro, quartos, preço, piscina, financiamento…”. Estado sem resultados encontrado: “Nenhum imóvel com esses filtros agora”, acompanhado de convite a remover filtros ou encomendar imóvel. **Não foi testado o mecanismo de busca nem sua qualidade semântica.** Fonte: [bundle principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- Financiamento: textos “Quanto fica a parcela do seu imóvel”, “Valor do imóvel” e “Valor financiado”. Isso sustenta explorar uma hipótese de descoberta por capacidade de pagamento, mas não comprova elegibilidade de crédito nem precisão do simulador. Fonte: [bundle principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- Privacidade: o bundle contém a declaração de que favoritos e aviso ficam no navegador e de que não são usados cookies de propaganda nem rastreadores de terceiros. **Tratar como declaração publicada, não resultado de auditoria de rede ou armazenamento.** Também aparece referência à conservação do pedido durante atendimento e prazos legais, sem permitir avaliar toda a política pelo rótulo isolado. Fonte: [bundle principal](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- O asset do grafo retornou 200 e contém “Procurar no grafo” e a explicação: “Este mapa usa a operação imobiliária atual. A base padronizada é uma projeção separada, com origem e atualização próprias. Dados de saúde ficam excluídos.” Isso é evidência de uma intenção explicada no texto distribuído, **não prova da origem real dos dados ou de isolamento implementado**. Fonte: [asset público do grafo](https://nossaguimaraes.kytto.com.br/assets/Grafo-DpgfwC4z.js).
- O asset de plataforma contém “Plataforma do grupo”, “Grafo”, “Privacidade e PLD”, “Clientes” e “Dados e grafo”. A lista é insuficiente para concluir que a plataforma tem esses módulos operacionais ou uma demo pública utilizável. Fonte: [asset público de plataforma](https://nossaguimaraes.kytto.com.br/assets/Plataforma-BrC9CBA7.js).
- Não foi confirmada uma demo navegável, sua indicação de dados sintéticos, redefinição de sessão ou limitação de escrita. O retorno 200 e a disponibilidade dos assets não comprovam exposição de dados privados; nenhum endpoint de dados foi explorado. Fonte da página de entrada: [grafo](https://nossaguimaraes.kytto.com.br/plataforma/grafo).

### Inferências e oportunidades

1. **Resolver a intenção dos domínios antes de mexer em SEO.** Se são demonstrações, preservar sua separação do comercial e identificar claramente a demo. Se algum é o site de aquisição, revisar robots, headers, canonical, sitemap e conteúdo entregue por rota como um conjunto. Não recomendar retirar `noindex` indiscriminadamente.
2. **Proposta comercial diferente para cada público.** O consumidor quer encontrar/comprar/alugar um imóvel; o gestor B2B quer conversão, produtividade e retenção. O título B2C no grafo pode confundir links compartilhados com gestores. Uma entrada comercial B2B deve explicar o resultado, com demonstração específica e identidade consistente.
3. **O melhor ponto de partida da oferta aparece nos próprios textos:** busca por necessidade, simulação de parcela, encomenda quando falta estoque e captação de proprietário. É uma hipótese mais compreensível para o cliente do que vender “grafo” como benefício isolado.
4. **O grafo precisa virar uma tarefa verificável.** Por exemplo: localizar uma oportunidade compatível, explicar a recomendação e mostrar a origem/atualização da informação. Medir tempo e acerto frente a uma lista/CRM comum. A figura do grafo, sozinha, não comprova valor comercial.
5. **Confiança a validar na próxima sessão visual:** identificação da imobiliária e responsável habilitado, origem/data de atualização dos imóveis, explicação do financiamento, política acessível e distinção entre anúncio real, simulação e demo. Não se afirma que esses itens estejam ausentes; não puderam ser observados.

### Lacunas e roteiro de validação futura

- Não há evidência visual sobre espaçamento, cor, contraste, alinhamento, tamanho de fontes, overflow ou hierarquia. Não atribuir notas de design ou conformidade WCAG.
- Testar desktop 1440×900 e celular 390×844, além de reflow em 320 px e zoom; são **condições propostas**, não testes realizados.
- Teclado: ordem de foco, foco visível, menu móvel, modal, Escape, retorno de foco e ausência de armadilhas. Grafo: alternativa em lista/tabela e seleção sem depender exclusivamente de arrastar/zoom.
- Semântica: H1 e landmarks, nomes acessíveis de ícones, associação de labels, erros por campo e avisos dinâmicos anunciados. Imagens: alt, dimensões e comportamento de carregamento. Movimento: preferência de redução respeitada. Critérios: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md).
- Jornada de busca: filtros preservados ao voltar, URL compartilhável, estado sem resultados útil, fotos e disponibilidade consistentes, CTA para próxima etapa clara.
- Demo: cenário sintético identificado, roteiro curto, funcionalidade esperada explicada, falha de rede tratada e isolamento verificável antes de qualquer teste de escrita em ambiente próprio.
- Não existem nesta pesquisa dados de analytics, Search Console, CRM, mídia, contratos, receita, churn ou reputação auditada. Não se estimou tráfego, conversão atual, CAC ou participação de mercado.

## 2. Como a oferta se compara a cinco referências atuais do mercado brasileiro?

### Síntese

As páginas oficiais mostram convergência entre CRM, atendimento por WhatsApp, IA, site e gestão de locação. Portanto, “ter IA”, “ter CRM” ou “centralizar informações” não bastam como diferenciação demonstrada. A comparação abaixo é de funcionalidades **declaradas**, com profundidade desigual de acesso, e não um ranking de qualidade, vendas ou participação.

### Achados com fontes

#### Matriz de benchmark funcional

| Referência | Oferta e funcionalidades oficialmente descritas | Aquisição, conversão e retenção observáveis na oferta | Implicação competitiva e limite da evidência |
|---|---|---|---|
| **Kenlo** | A homepage se identifica como CRM, ERP de locação e IA LYA. O artigo de 20/05/2026 descreve LYA para pré-atendimento/qualificação no WhatsApp, curadoria, descrições, fotos e centralização de conversas; menciona Koins como consumo de IA. [Homepage](https://www.kenlo.com.br/), [artigo oficial](https://www.kenlo.com.br/blog/lya-kenlo-ia-mercado-imobiliario) | Integração do atendimento com CRM e apresentação do imóvel como proposta. O título da página Imob anuncia preço inicial anual, mas não se obteve seu quadro completo de condições. [Kenlo Imob](https://www.kenlo.com.br/produtos/imob) | IA especializada e WhatsApp já são discurso estabelecido. Várias páginas de produto retornaram apenas shell na extração; não afirmar cobertura detalhada de portais, contratos, planos ou API sem verificação adicional. |
| **Loft/CRM, originado do VistaCRM** | Distribuição de leads, pipeline personalizável, dashboards, portais, agenda/visitas, controle de chaves, app e notas por voz com IA; site integrado e Qualifica Leads pelo WhatsApp. [CRM oficial](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/) | Entrada por necessidade/tamanho de imobiliária, formulários de contato, preço por usuário publicado, site associado ao CRM e ecossistema de financiamento/garantia/administração de aluguel. [CRM oficial](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/) | Comparar como ecossistema: nem todo serviço financeiro é funcionalidade inclusa no CRM. Vista e Loft não contam como dois concorrentes independentes. A transição VistaCRM → Loft/CRM e VistaOffice → Administração de Aluguel é afirmada pela própria Loft. [Transição oficial](https://loft.com.br/para-imobiliarias/vista-e-loft-crm/) |
| **Jetimob** | CRM, site, gestão de vendas e aluguéis; funil, controle de chaves, repasses, reajustes, DIMOB e assinatura eletrônica. Integrações com portais e com estoques de incorporadoras/loteadoras são declaradas. [Homepage](https://www.jetimob.com/) | Planos e teste grátis; páginas por imobiliária, corretor, incorporadora e loteadora; academia, base de ajuda, suporte e status públicos. Em 15/09/2026 descreve Jet.ia SDR: WhatsApp, consulta de carteira, resumo/transcrição e distribuição após qualificação. [Produto/site](https://www.jetimob.com/), [Jet.ia SDR](https://www.jetimob.com/blog/jet-ia-sdr/) | Forte referência de jornada conectada. O pré-atendimento com IA não é hipótese futura na comunicação da marca: já está descrito publicamente em 2026. Não se testaram qualidade, tempo de resposta ou integridade das integrações. |
| **Superlógica Imobi** | ERP: contratos, reajustes, seguros, repasses com split, financeiro, manutenção e inadimplência. CRM: WhatsApp, IA para pré-atendimento, BI, rodízio de leads, app e sites personalizados. [Página oficial](https://superlogica.com/imobiliarias/) | Trial do ERP anunciado por sete dias; consultoria/treinamento e canais de suporte descritos; integração da rotina financeira à comercial. [Página oficial](https://superlogica.com/imobiliarias/) | Retenção pode ser disputada pela profundidade de rotina de locação e serviços, não apenas por um funil bonito. Trata-se de uma inferência a partir da cobertura declarada, sem dados independentes de churn ou desempenho. |
| **RD Station CRM + Marketing + Conversas** | CRM horizontal com múltiplos funis, tarefas, automação, dashboards, priorização e IA; integração com Marketing, Conversas, APIs/webhooks e BI. Há recursos de WhatsApp Web e módulo adicional de IA para Negociações. [CRM oficial](https://www.rdstation.com/produtos/crm/) | Conta gratuita anunciada, planos públicos, biblioteca de demos por tarefa, treinamento, comunidade e sucesso do cliente. [CRM](https://www.rdstation.com/produtos/crm/), [demos](https://www.rdstation.com/demonstracao/crm/) | Referência para aquisição e gestão comercial, não prova de ERP imobiliário nativo. Marketing e Conversas são produtos distintos; não atribuir todas as funções a qualquer licença de CRM. Extensão WhatsApp Web anunciada pela RD não é modelo de integração a copiar para este projeto. |

#### Evidências relevantes para o posicionamento

- **Mudança de nome confirmada:** o VistaCRM passou a Loft/CRM e o VistaOffice à Administração de Aluguel. A própria página separa os produtos e explica continuidade de cadastros, integrações e suporte. Fonte: [Vista é Loft](https://loft.com.br/para-imobiliarias/vista-e-loft-crm/).
- **IA no fluxo, não apenas no texto do anúncio:** a Jetimob descreve registrar resumo, imóvel de interesse e transcrição antes da roleta de distribuição; a Loft declara qualificação conversacional 24 h; a Superlógica declara pré-atendimento e distribuição; a Kenlo descreve SDR e conversas centralizadas. Fontes: [Jetimob](https://www.jetimob.com/blog/jet-ia-sdr/), [Loft](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/), [Superlógica](https://superlogica.com/imobiliarias/), [Kenlo](https://www.kenlo.com.br/blog/lya-kenlo-ia-mercado-imobiliario).
- **Retenção e expansão de carteira:** gestão de contratos, repasses e rotinas de locação aparecem em Jetimob, Superlógica e no ecossistema Loft. É incorreto compará-las somente por geração de leads. Fontes: [Jetimob](https://www.jetimob.com/), [Superlógica](https://superlogica.com/imobiliarias/), [Loft/VistaOffice](https://loft.com.br/para-imobiliarias/vista-e-loft-crm/).
- **Demonstração por tarefa:** a página pública da RD mostra temas de gestão comercial, WhatsApp/IA, automação de funil e relatórios, além de agendamento personalizado. Foi lida a página, sem enviar formulário nem testar reprodução de vídeo. Fonte: [demonstrações RD](https://www.rdstation.com/demonstracao/crm/).
- **Transparência comercial como referência:** as páginas da Loft e RD apresentam preços, regras de usuários e/ou cobrança anual. Os valores não foram convertidos em ranking de custo: falta equalizar implantação, migração, módulos, WhatsApp, IA, suporte, portal e serviços transacionais. Fontes: [Loft](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/), [RD](https://www.rdstation.com/produtos/crm/).
- **Referência brasileira atual de crescimento:** a RD publica Panoramas 2026 com capítulos de Marketing, Vendas, IA, Conversas, integração entre áreas e recortes por segmento. A página descreve combinar respostas de profissionais com dados de suas ferramentas. É pesquisa produzida por fornecedor; não foi auditada sua amostragem nem identificada representatividade para imobiliárias de Tangará da Serra. Não se transpuseram médias ou percentuais para o projeto. Fonte: [Panoramas RD 2026](https://www.rdstation.com/pesquisas/panorama-marketing-vendas/edicao-2026/).

#### Tratamento de atualidade, rankings e números de marketing

- Consultas de atualidade incluíram **2026**. Resultados de comparadores comerciais foram usados para descoberta, não para sustentar rankings. As afirmações aproveitadas foram confirmadas nas páginas oficiais citadas.
- Contagens de clientes/usuários, alegações de liderança, “mais completo”, “maior”, aumento de vendas e economia de horas presentes nos sites são **autodeclarações**, não fatos independentes. Não foram usadas para prometer retorno ou ordenar fornecedores.
- Artigos datados de 20/05/2026 (Kenlo) e 15/09/2026 (Jetimob) estão dentro da referência temporal solicitada. Páginas comerciais sem data são registradas como observadas em 22/10/2026, não como lançamentos nessa data. [Kenlo](https://www.kenlo.com.br/blog/lya-kenlo-ia-mercado-imobiliario), [Jetimob](https://www.jetimob.com/blog/jet-ia-sdr/).

### Inferências

1. **Paridade mínima comercial:** lead centralizado, acompanhamento de etapas, responsáveis, próxima ação, catálogo atualizado e atribuição de origem devem preceder um posicionamento centrado em grafo.
2. **Diferenciação candidata:** conectar necessidade/orçamento, disponibilidade verificada e encaminhamento humano com motivo explícito da recomendação. Para ser defensável, precisa provar melhora em visitas e contratos ou economia de trabalho com qualidade mantida.
3. **Integração com rotinas existentes pode reduzir barreira de adoção.** Em vez de exigir substituição integral de ERP no primeiro contato, validar se o nicho aceita um piloto com escopo limitado e exportação/integração acordada. É hipótese de distribuição, não integração já comprovada.
4. **Cross-sell contextual faz sentido quando resolve uma etapa:** financiamento/garantia/seguro e administração de aluguel têm precedentes comerciais nas ofertas pesquisadas. Isso não comprova disponibilidade de parceiros ou autorização para ofertá-los no projeto.
5. **Mostrar resultado antes de catálogo de módulos:** demonstração curta de uma jornada, premissas transparentes e cálculo verificável de valor provavelmente facilitam entendimento. Validar com clientes, sem assumir ganho de conversão.

### Lacunas

- Não foram feitos trials, login, entrevistas com clientes dos concorrentes ou testes comparativos de atendimento.
- Não há preço total comparável, verificação de SLA, requisitos de migração, profundidade real de API ou contratos dos cinco fornecedores.
- No caso Kenlo, o artigo foi acessível, mas várias páginas comerciais retornaram apenas shell. A matriz reflete essa limitação e não preenche recursos com base em memória ou snippets isolados.
- Não há participação de mercado independente, tamanho do mercado endereçável local ou evidência de que algum concorrente não tenha um recurso específico só porque ele não apareceu na amostra.

## 3. Qual estratégia verificável pode gerar liderança em um nicho e crescimento sustentável?

### Síntese

A recomendação é testar um nicho local com jornada curta e mensurável, definindo liderança por resultados reproduzíveis e retenção — nunca por uma promessa de “número 1”. A prioridade é separar site comercial de demo, instrumentar a jornada e demonstrar valor incremental antes de escalar mídia, módulos ou cross-sell.

### Achados com fontes que fundamentam a proposta

- A identidade pública é local: Tangará da Serra–MT. Textos distribuídos apontam para busca por necessidade, financiamento, encomenda e captação de proprietários. São os sinais observados que motivam começar com um nicho regional, não dados de demanda comprovada. Fontes: [homepage](https://nossaguimaraes.kytto.com.br/), [textos públicos da aplicação](https://nossaguimaraes.kytto.com.br/assets/index-CxMEhkEi.js).
- A concorrência declara ferramentas cobrindo captação, atendimento, CRM e locação; um plano de crescimento precisa medir a passagem entre etapas, não apenas tráfego ou leads. Fontes: [Jetimob](https://www.jetimob.com/), [Loft](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/), [Superlógica](https://superlogica.com/imobiliarias/), [RD](https://www.rdstation.com/produtos/crm/).
- O grafo distribuído declara operação imobiliária e origem/atualização da projeção. A hipótese de valor deve avaliar decisões corretas com rastreabilidade, não o número de nós exibidos. Fonte: [texto do grafo](https://nossaguimaraes.kytto.com.br/assets/Grafo-DpgfwC4z.js).

### Inferências, estratégia e experimentos propostos

#### A. Nicho inicial e promessa testável

**Nicho candidato, não validado:** imobiliárias locais de pequeno/médio porte, inicialmente em Tangará da Serra e região, com carteira residencial financiável e perda de oportunidades entre o primeiro contato e a visita. “Pequeno/médio porte” deve ser delimitado no recrutamento pelo tamanho da equipe e volume operacional, não assumido a partir do site.

**Problema a investigar:** o interessado não encontra alternativas compatíveis com orçamento/entrada, recebe resposta sem contexto ou abandona quando o imóvel desejado não está disponível. O proprietário não percebe a demanda existente para sua oferta.

**Proposta candidata:** “Transforme a procura por um imóvel em visitas com opções compatíveis com seu orçamento, estoque atualizado e acompanhamento do corretor.” Tratar financiamento como simulação com premissas, nunca como crédito aprovado. Não declarar que o produto atual já cumpre essa proposta.

**Por que começar assim:** os textos públicos já oferecem busca, simulação e encomenda; isso permite testar uma história coesa. O tamanho da oportunidade, a disposição a pagar e a existência de inventário suficiente ainda precisam ser demonstrados.

**Definição operacional de liderança no nicho:** manter, durante coortes consecutivas, melhor resultado que o processo-base acordado com os participantes em (1) visitas realizadas por oportunidade elegível, (2) tempo até resposta útil, (3) custo operacional por visita/contrato e (4) retenção dos clientes B2B. Qualquer comunicação comparativa deve explicitar amostra, período, segmento e método. Isso não equivale a liderança nacional ou maior participação de mercado.

#### B. Dois funis, duas economias

| Funil | Aquisição proposta | Conversão/ativação | Retenção e expansão |
|---|---|---|---|
| **Cliente da plataforma: imobiliária B2B** | Conteúdo e demonstração para a dor específica; parceiros locais e indicações consentidas; comparação transparente de rotina/custo total | Demo com cenário sintético → diagnóstico operacional → piloto acordado → primeira oportunidade acompanhada até visita | Uso semanal por função, rotina de qualidade do estoque, revisão de resultado, suporte e prova de valor; expansão só após ativação do uso inicial |
| **Cliente da imobiliária: pessoa buscando ou ofertando imóvel B2C** | Páginas locais úteis e indexáveis no host comercial; anúncios de estoque real; conteúdo de financiamento com premissas; captação de proprietários | Busca → ficha → pedido legítimo → resposta útil → visita agendada → visita realizada → proposta → contrato | Atualizações solicitadas de busca, acompanhamento da negociação, serviço pós-contrato e indicação voluntária; medir também retenção do proprietário/contrato de administração |

Evitar chamar cliques de WhatsApp de leads confirmados ou visitas agendadas de visitas realizadas. Separar compradores, locatários, proprietários e gestores no reporting. Em B2C de compra, uma segunda aquisição pode demorar anos: retenção relevante inclui continuidade da busca, satisfação e indicação, não retorno mensal artificial.

#### C. Instrumentação e dicionário mínimo de métricas

Proposta de eventos: `busca_realizada`, `busca_sem_resultado`, `imovel_visualizado`, `simulacao_concluida`, `contato_iniciado`, `pedido_confirmado`, `resposta_util_registrada`, `visita_agendada`, `visita_realizada`, `proposta_registrada`, `contrato_confirmado`; em B2B, `demo_iniciada`, `demo_concluida`, `piloto_ativado` e atividade por função.

Usar identificadores internos apropriados e dimensões agregadas (origem, dispositivo, finalidade, região), com finalidade/retensão definidas. Não colocar texto livre da busca, telefone, e-mail, CPF, saúde ou transcrição em analytics, URLs ou logs. Deduplicação e vinculação ao CRM exigem desenho próprio; não foram implementadas nesta pesquisa.

| Métrica | Definição proposta | Uso e cuidado |
|---|---|---|
| Visitas realizadas por oportunidade elegível | Oportunidades da coorte com ao menos uma visita realizada ÷ oportunidades elegíveis da mesma coorte | Métrica principal inicial do resultado B2C; fixar critérios de elegibilidade antes do experimento e reportar também a conversão bruta de todos os pedidos |
| Tempo até primeira resposta útil | Tempo entre pedido confirmado e primeira resposta que esclarece necessidade/próxima etapa | Reportar p50/p90, horário comercial/fora dele e automação/humano separadamente; confirmação automática de recebimento não basta |
| Taxa de busca sem resultado | Buscas com zero oferta ÷ buscas válidas | Segmentar região/faixa/finalidade; mede lacuna de estoque ou de busca, não necessariamente ausência de demanda |
| Pedido confirmado por sessão de intenção | Sessões elegíveis com pedido confirmado ÷ sessões elegíveis | Não usar clique como sucesso final; definir sessão e tratamento de bots antes |
| Comparecimento | Visitas realizadas ÷ visitas agendadas cujo horário já passou | Controlar cancelamentos, remarcações e duplicação |
| Conversão em contrato | Oportunidades da coorte com contrato confirmado ÷ oportunidades da coorte | Aguardar maturação; não dividir contratos antigos por leads novos do mês |
| Ativação B2B | Clientes com estoque/canal/equipe prontos e primeira oportunidade acompanhada no fluxo ÷ clientes iniciados | Definir prazo de ativação no piloto; login não é ativação |
| Tempo até primeiro valor | Tempo entre início do piloto e primeiro resultado operacional validado | Mostrar também pilotos que não atingiram o resultado; não excluir falhas |
| Retenção de clientes | Clientes da coorte ainda ativos/pagantes no marco ÷ clientes iniciais | Marcos de 30/90/180 dias propostos; separar atividade operacional de pagamento |
| GRR e NRR | GRR: receita inicial menos cancelamentos/contração, dividida pela inicial; NRR acrescenta expansão da mesma coorte | Excluir novos clientes do numerador; manter receita recorrente separada de comissões/transações |
| CAC e recuperação | Custo de aquisição completo ÷ clientes pagantes adquiridos; recuperação pelo lucro bruto mensal da coorte | Incluir vendas, implantação subsidiada e parceiros; evitar projeção de LTV com coortes imaturas |
| Custo por visita/contrato | Mídia + operação + mensagens + IA + suporte atribuíveis ÷ resultados confirmados | Usar margem de contribuição, não valor bruto do imóvel, para avaliar viabilidade |
| Qualidade/segurança do atendimento | Erros de recomendação, oferta indisponível, reclamações e descadastros | Guardrails; impedir melhora aparente de conversão com insistência ou informação incorreta |

Não há linha de base disponível. Primeiro medir o processo atual por período suficiente para capturar sazonalidade semanal e maturação da jornada. Metas e tamanho de amostra devem ser definidos com essa base, não copiados de percentuais promocionais de fornecedores.

#### D. Experimentos priorizados

Todos os experimentos abaixo são **propostas futuras**; nenhum formulário ou ação de teste foi executado no site ao vivo.

| Experimento | Hipótese e desenho | Métrica primária / proteção | Decisão proposta |
|---|---|---|---|
| **E1 — promessa de resultado versus lista de módulos** | Em página B2B, comparar narrativa de jornada/resultado com apresentação por funcionalidades; mesma origem de tráfego | Pilotos elegíveis ativados; secundárias: compreensão e conclusão da demo; proteger qualidade de leads | Adotar se melhora ativação com intervalo de incerteza aceitável, sem piorar desqualificação ou custo de suporte |
| **E2 — orçamento/parcela versus preço total** | Em estoque efetivamente financiável, testar entrada por orçamento com premissas claras versus busca convencional | Visitas realizadas por sessão/oportunidade; proteger erros de simulação, desistência após esclarecimento e reclamações | Manter apenas se ganho persiste além do clique; não usar parcela artificialmente baixa para atrair |
| **E3 — saída útil para busca sem resultado** | Comparar sugestões próximas e encomenda consentida com estado vazio atual validado em navegador | Pedidos elegíveis e visitas posteriores; proteger descadastro, notificações inúteis e carga operacional | Acompanhar coortes até maturação; separar efeito de recuperação de demanda de simples aumento de cadastro |
| **E4 — resposta contextual e encaminhamento** | Piloto com grupo de controle por equipe/turno quando possível, evitando contaminação entre corretores | p90 da resposta útil e visitas realizadas; proteger erros, sobrecontato e custo por oportunidade | Escalar se reduz espera e melhora resultado líquido, sem presumir que bot rápido é resposta útil |
| **E5 — grafo versus lista/CRM** | Teste de tarefas com cenário sintético igual: localizar oportunidade, explicar relação e escolher próxima ação | Taxa de conclusão correta e tempo por tarefa; proteger carga cognitiva e erros de permissão | Exemplo de limiar de piloto, não benchmark: reduzir tempo mediano em 20%, mantendo ou aumentando acerto; recalibrar com teste inicial |
| **E6 — onboarding orientado ao primeiro valor** | Comparar roteiro de configuração genérico com acompanhamento até primeira oportunidade/visita | Ativação no prazo e retenção 90 dias; proteger horas de implantação por cliente | Investir se o ganho de retenção supera custo incremental de suporte |
| **E7 — cross-sell contextual com grupo de controle** | Ofertar serviço adjacente apenas ao segmento elegível e consentido, deixando grupo sem oferta adicional | Margem incremental por elegível; proteger conversão principal, reclamações e cancelamento | Não interpretar taxa de aceite isolada como incrementalidade; interromper se prejudica jornada principal |

Pré-registrar hipótese, unidade de randomização, métrica primária, efeito mínimo economicamente útil e janela de análise. Dimensionar amostra a partir da linha de base. Em baixo volume, começar com testes moderados de tarefa e pilotos pareados; não declarar significância a partir de poucas visitas ou encerrar A/B quando aparece um resultado favorável. Para contratos de ciclo longo, usar visitas como indicador inicial e validar depois a relação com contratos.

#### E. Cross-sell adequado ao contexto

**Propostas de afinidade:**

- Compra em avaliação → orientação/simulação de financiamento com premissas e parceiro habilitado, sem promessa de aprovação.
- Locação em contratação → garantia/seguro e serviços pertinentes, com condições, custo e opcionalidade claros.
- Proprietário que anuncia → administração de locação ou manutenção, conforme necessidade e capacidade de entrega.
- Imobiliária já ativada → módulos adicionais que eliminem uma dor documentada, com prova de uso e custo transparente.

O precedente funcional está nas ofertas de financiamento/garantia da [Loft](https://loft.com.br/para-imobiliarias/crm-para-imobiliarias/) e seguros/manutenção da [Superlógica](https://superlogica.com/imobiliarias/). Isso não autoriza reproduzir termos comerciais nem inferir parceiros existentes no projeto.

**Restrições fornecidas no contexto do projeto, não auditadas no site:** oferta entre empresas do grupo depende do consentimento `compartilhamento_grupo`; respeitar limite global de quatro contatos ativos em 30 dias e intervalo de 48 horas entre contatos. Antes da implementação, definir exatamente o que conta como contato ativo e como solicitações de serviço se distinguem de campanhas. Dado de saúde/receita oftalmológica não participa do grafo, Cliente 360 ou agentes. Não presumir afinidade comercial entre imobiliária e ótica só porque compartilham grupo. WhatsApp do produto deve usar Cloud API oficial da Meta, sem copiar alternativas de extensão descritas por concorrentes.

Métricas do cross-sell: elegíveis com consentimento válido, ofertas efetivamente entregues, aceite, margem incremental, retrabalho, revogação e reclamações. Mostrar também vendas que ocorreriam sem a oferta com base no controle. Aumentar NRR com pressão de contato ou comissões sem utilidade para o cliente não comprova crescimento sustentável.

#### F. Backlog de oportunidades por impacto e esforço

Estimativas qualitativas para decisão; dependências técnicas e situação real devem ser confirmadas pelos pesquisadores dos repositórios. Impacto alto não significa ganho garantido.

| Prioridade | Oportunidade | Impacto potencial | Esforço relativo | Evidência/dependência e critério de aceite |
|---|---|---|---|---|
| **P0 condicional** | Definir host comercial versus demo e política de indexação | Alto para aquisição orgânica se houver site comercial | Baixo para diagnóstico; baixo/médio para ajuste | Headers/robots observados. Aceite: intenção documentada, política coerente por host, verificação HTTP e inspeção autorizada no Search Console |
| **P0** | Fazer validação real de navegação/renderização | Alto para evitar decisões em falso | Baixo/médio | Só HTML foi acessível nesta pesquisa. Aceite: desktop/mobile, teclado, busca, detalhes e entrada de demo avaliados sem dados reais |
| **P1** | Coerência de nome, título por rota, canonical, sitemap e conteúdo inicial | Alto para clareza/descoberta | Médio | Divergência de host e shell genérico observados. Aceite: URLs comerciais e metadados consistentes, conteúdo útil acessível e política de demo preservada |
| **P1** | Instrumentar funil e atribuição ao resultado | Alto para toda decisão de crescimento | Médio | Métricas atuais desconhecidas. Aceite: eventos sem PII em analytics, deduplicação definida e reconciliação com visitas/contratos |
| **P1** | Demo de uma jornada com dados sintéticos e critérios de valor | Alto para conversão B2B | Médio | Demo não validada. Aceite: tarefa concluída por público-alvo e explicada sem assistência excessiva |
| **P1** | Qualidade do estoque e resposta útil com responsável | Alto para resultado do cliente | Médio/alto | Benchmark mostra operação integrada; estado atual não auditado. Aceite: disponibilidade atualizada, origem, próxima ação e tempo de resposta mensuráveis |
| **P2** | SEO local e páginas úteis por intenção | Médio/alto, de maturação gradual | Médio | Depende de host comercial indexável, estoque e conteúdo verdadeiro. Aceite: tráfego qualificado e pedidos/visitas, não volume de páginas geradas |
| **P2** | Recuperação consentida de busca sem resultado | Médio/alto | Médio | Textos de encomenda já distribuídos; fluxo não validado. Aceite: demanda recuperada com baixo descadastro e estoque relevante |
| **P2** | Grafo explicado e acessível orientado à tarefa | Incerto até teste; potencial operacional | Médio/alto | Asset comprova texto, não valor. Aceite: E5 com acerto e tempo, alternativa acessível |
| **P2** | Onboarding por primeiro valor e revisão de coortes | Alto para retenção B2B | Médio | Referências de treinamento/sucesso do cliente no mercado. Aceite: ativação e retenção com custo viável |
| **P3** | Cross-sell contextual | Médio, condicionado à base ativa e consentida | Médio/alto | Depende de parceiros, capacidade operacional e E7. Aceite: margem incremental sem dano à jornada principal |

#### G. Sequência de execução sugerida

1. **Primeiras duas semanas:** confirmar propósito dos domínios, realizar auditoria renderizada, entrevistar potenciais clientes do nicho e definir estoque elegível/linha de base. Entrega: uma jornada priorizada, métricas e critérios de piloto. Prazo proposto, não compromisso de execução.
2. **Semanas 3–6:** piloto de busca/orçamento e resposta contextual; comparar grafo com lista em tarefas sintéticas; instrumentar funil e revisar compreensão da oferta B2B.
3. **Semanas 7–12:** analisar coortes maduras para visitas, custo e ativação; ampliar apenas experimentos com benefício; observar retenção de 90 dias conforme datas reais de entrada.
4. **Após comprovar repetibilidade:** expandir para região/segmento adjacente e testar cross-sell. Resultado de um piloto local não autoriza alegação de liderança ampla.

### Lacunas e limites para a síntese final

- O nicho, problema, proposta e metas são hipóteses a testar com clientes e dados autorizados. Não foram feitas entrevistas nesta etapa.
- Não se conhece o estoque financiável, distribuição de preços, volume de buscas, motivos de perda, custos, capacidade de atendimento ou disposição a pagar.
- Não se demonstrou que o grafo melhora resultados, que a demo funciona, que a aplicação está pronta para uso público ou que declarações de privacidade correspondem à execução.
- Não há base para afirmar “melhor CRM”, “líder regional”, “número 1”, receita futura ou percentual de crescimento garantido.
- O material permite priorizar validações e formular experimentos; a análise dos repositórios e dos dados operacionais deve confirmar viabilidade e situação implementada antes de transformar propostas em roadmap fechado.
- Entrega desta etapa: somente estas notas de pesquisa. Não houve mudança de código, dependências ou infraestrutura, e verificações de software não foram usadas como evidência da pesquisa externa.
