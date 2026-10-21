# Arcabouço jurídico brasileiro: perfilamento, decisões automatizadas, marketing com IA e crédito (grupo imobiliária + óticas + construtora), atualizado em out/2026

Observação geral: as notas foram pesquisadas em 21/10/2026. Os trechos de lei citados vêm de planalto.gov.br. Várias informações de status (PL 2338, agenda da ANPD) vêm de fontes secundárias, como blogs de fornecedores e escritórios de advocacia, e estão sinalizadas assim. Nada aqui é parecer jurídico.

## 1. LGPD: bases legais para perfilamento e marketing, compartilhamento no grupo econômico, art. 20, RIPD, minimização

### Takeaway
Marketing e perfilamento com dados comuns podem se apoiar no legítimo interesse (art. 7º, IX e art. 10), desde que haja teste de balanceamento documentado, uso só dos dados estritamente necessários, transparência e opt-out. A LGPD não traz exceção para grupo econômico: cada empresa é um controlador distinto e o compartilhamento entre elas precisa de base legal e de transparência próprias. Dados sensíveis nunca podem usar legítimo interesse. O art. 20 dá direito de revisão de decisões exclusivamente automatizadas, incluindo as que definem perfil de consumo e de crédito.

### Cited Findings
- Art. 7º, IX: tratamento permitido "quando necessário para atender aos interesses legítimos do controlador ou de terceiro, exceto no caso de prevalecerem direitos e liberdades fundamentais do titular". Art. 7º, X: "para a proteção do crédito" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- Art. 10: o legítimo interesse só fundamenta tratamento "para finalidades legítimas, consideradas a partir de situações concretas", incluindo "I - apoio e promoção de atividades do controlador" e "II - [...] prestação de serviços que o beneficiem, respeitadas as legítimas expectativas dele". O §1º limita aos "dados pessoais estritamente necessários". O §2º exige "medidas para garantir a transparência". O §3º permite à ANPD solicitar RIPD quando a base for o legítimo interesse — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- Art. 12, §2º: podem ser considerados dados pessoais "aqueles utilizados para formação do perfil comportamental de determinada pessoa natural, se identificada" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- Art. 20: direito de "solicitar a revisão de decisões tomadas unicamente com base em tratamento automatizado de dados pessoais que afetem seus interesses, incluídas as decisões destinadas a definir o seu perfil pessoal, profissional, de consumo e de crédito". O §1º obriga a fornecer "informações claras e adequadas a respeito dos critérios e dos procedimentos", ressalvados os segredos comercial e industrial. O §2º prevê auditoria da ANPD para "aspectos discriminatórios" quando o segredo for invocado — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- A exigência de revisão por pessoa natural foi vetada pela Lei 13.853/2019. Fica em aberto se a revisão pode ser feita por outro sistema de IA, e a regulamentação da ANPD deve tratar disso — [Confidata (blog)](https://confidata.com.br/blog/anpd-regulacao-ia-brasil-2026-2027)
- Art. 38: a ANPD "poderá determinar ao controlador que elabore relatório de impacto à proteção de dados pessoais, inclusive de dados sensíveis" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- O Guia de Legítimo Interesse da ANPD foi publicado em 02/02/2024. Ele traz um teste de balanceamento em três fases (finalidade; necessidade, inclusive se há meio menos intrusivo; balanceamento e salvaguardas, com expectativas do titular), não obrigatório mas recomendado e passível de formalização em documento. O guia afirma que o legítimo interesse não se aplica a dados sensíveis, que identificar risco não afasta por si só a base e que é preciso canal acessível para os direitos do titular — [Mattos Filho](https://www.mattosfilho.com.br/unico/anpd-legitimo-interesse-lgpd/)
- No contexto de farmácias, o Idec sustenta que não se podem compartilhar dados com terceiros, "inclusive dentro do mesmo grupo empresarial", sem consentimento. Sustenta também que descontos condicionados podem comprometer a liberdade do consentimento — [Idec](https://idec.org.br/dicas-e-direitos/entenda-seus-direitos-antes-de-dar-o-cpf-na-farmacia). Essa é a posição de entidade de defesa do consumidor e diz respeito a dados de saúde, não a regra geral.
- O Mapa de Temas Prioritários 2026-2027 da ANPD (Resolução nº 30, de 23/12/2025) prevê 5 ações de fiscalização sobre "uso secundário de dados para publicidade direcionada" e 10 sobre dados biométricos, de saúde ou financeiros — [Mattos Filho](https://www.mattosfilho.com.br/unico/protecao-dados-perspectivas/)

### Inferences
- Desenho recomendado para o grupo: (a) cada empresa (imobiliária, óticas, construtora) é controladora dos dados que coleta. (b) O "Cliente 360" compartilhado exige aviso de privacidade no momento da coleta que nomeie as demais empresas do grupo e as finalidades de compartilhamento. A expectativa legítima de quem compra óculos não inclui, por padrão, receber oferta de imóvel. Por isso, o cross-sell entre empresas tem um teste de balanceamento mais frágil que o marketing dentro da mesma empresa. O caminho mais seguro é o consentimento (opt-in) para o compartilhamento entre empresas com fim de marketing, mantendo o legítimo interesse para marketing de produtos similares dentro da mesma empresa. (c) Um LIA (Legitimate Interest Assessment) documentado para cada finalidade, porque a ANPD pode pedir RIPD (art. 10, §3º). (d) Opt-out simples em toda comunicação.
- O perfilamento comportamental é dado pessoal (art. 12, §2º), então os scores e segmentações gerados pela IA também são dados pessoais. Eles entram no direito de acesso e precisam figurar no registro de operações (ROPA).
- Um RIPD é fortemente recomendado, e na prática esperado, para: perfilamento cruzado entre empresas, pré-análise de crédito, uso de IA generativa com dados de clientes e qualquer tratamento de dados de saúde (receitas).

### Gaps
- Não acessei diretamente o texto do Guia de Legítimo Interesse para extrair exemplos específicos de marketing/perfilamento e as regras de opt-out.
- Não encontrei guia ou decisão da ANPD tratando especificamente do compartilhamento de dados entre empresas do mesmo grupo econômico.
- O regulamento de tratamento de alto risco e RIPD (critérios formais) não foi confirmado como publicado até out/2026. A Resolução CD/ANPD 2/2022 (agentes de pequeno porte) traz critérios de "alto risco" (tratamento em larga escala, uso de tecnologias emergentes, perfilamento, dados sensíveis), mas não verifiquei o texto nesta sessão.

## 2. Receita de óculos é dado sensível (saúde, art. 11)? Consequências para marketing

### Takeaway
Sim, com alta probabilidade. A receita oftalmológica (grau, astigmatismo, presbiopia, eventual patologia) é "dado referente à saúde" vinculado a uma pessoa natural (art. 5º, II), logo é dado sensível. Não pode usar legítimo interesse. Usá-la em marketing exige consentimento específico e destacado para essa finalidade, e o §4º do art. 11 proíbe compartilhá-la entre controladores para obter vantagem econômica. Ou seja, a receita não deve alimentar o Cliente 360 da imobiliária nem da construtora.

### Cited Findings
- Art. 5º, II: dado sensível inclui "dado referente à saúde ou à vida sexual, dado genético ou biométrico, quando vinculado a uma pessoa natural" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- Art. 11, I: tratamento de dado sensível com consentimento "de forma específica e destacada, para finalidades específicas" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- Art. 11, §4º: "É vedada a comunicação ou o uso compartilhado entre controladores de dados pessoais sensíveis referentes à saúde com objetivo de obter vantagem econômica". As exceções cobrem prestação de serviços de saúde, de assistência farmacêutica e de assistência à saúde, "em benefício dos interesses dos titulares" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
- O legítimo interesse não se aplica a dados sensíveis (posição da ANPD no guia) — [Mattos Filho](https://www.mattosfilho.com.br/unico/anpd-legitimo-interesse-lgpd/); confirmado por [Idec](https://idec.org.br/dicas-e-direitos/entenda-seus-direitos-antes-de-dar-o-cpf-na-farmacia)
- Por analogia, a Anvisa proíbe farmácias de usar dados de usuários para promoção, publicidade ou indução ao consumo de medicamentos, além do que a LGPD exige — [Idec](https://idec.org.br/dicas-e-direitos/entenda-seus-direitos-antes-de-dar-o-cpf-na-farmacia)
- A saúde é foco de fiscalização da ANPD em 2026. Boa parte das sanções aplicadas até hoje envolve dados de saúde (IAMSPE, SES-SC, SEEDF, Ministério da Saúde), sobretudo por falha de segurança, falta de RIPD e falta de encarregado — [Confidata (blog)](https://confidata.com.br/blog/mapa-sancoes-anpd-todos-casos-2026)

### Inferences
- Classificação prática por campo: grau, eixo, adição, DNP e diagnósticos são saúde, portanto sensíveis. O fato de alguém ser "cliente de ótica" e o histórico de compra de armação/acessório não é, por si só, sensível. Já "comprou lente multifocal" ou "lente para ceratocone" pode revelar condição de saúde, e o mais prudente é tratá-lo como sensível.
- Base para a execução do serviço na ótica (fabricar a lente): a mais defensável é a execução de contrato ou procedimento solicitado (art. 11, II, "d" ou "f"), mas é preciso confirmar no texto do art. 11, II, porque a "tutela da saúde" é restrita a profissionais e serviços de saúde. Para lembrete de renovação de receita ou de exame, o recomendado é consentimento específico e destacado, opcional e separado do consentimento de compra.
- Arquitetura: segregar a receita em base própria da ótica, com controle de acesso e criptografia, e expor ao Cliente 360 do grupo apenas flags não sensíveis ou nada. Os agentes de IA de marketing do grupo não devem receber esse dado.
- Óptico/optometrista: se a ótica faz exame de refração, há regras profissionais e sanitárias adicionais. Isso não foi pesquisado.

### Gaps
- Não encontrei manifestação expressa da ANPD ou jurisprudência classificando especificamente a receita oftalmológica como dado sensível. A conclusão decorre da definição legal.
- Texto completo dos incisos do art. 11, II não extraído nesta sessão.

## 3. Regulação e orientação da ANPD até 2026 (legítimo interesse, IA/decisões automatizadas, dosimetria, sandbox, transferência internacional)

### Takeaway
Até out/2026 não há regulamento específico da ANPD sobre IA nem sobre o art. 20 em vigor. Houve tomada de subsídios (nov-dez/2024, resultados em mai/2025) e há sandbox de IA em teste até dez/2026. A ANPD virou agência reguladora (MP 1.317/2025). Para transferência internacional, desde 23/08/2025 só valem as Cláusulas-Padrão da ANPD (Res. 19/2024) ou outros mecanismos formais. A UE é país adequado desde jan/2026 (Res. 32/2026). Os EUA não são, portanto APIs de LLM hospedadas nos EUA exigem CCPs ou outra hipótese do art. 33.

### Cited Findings
- Tomada de subsídios da ANPD sobre IA e proteção de dados: publicada em 22/11/2024, com prazo até 05/12/2024. Tratou de decisões automatizadas com efeitos significativos, escopo da revisão, nível de transparência, necessidade de intervenção humana, bases legais (consentimento e legítimo interesse) no ciclo de vida da IA, inclusive no treinamento, e dados sensíveis — [Cescon Barrieu](https://cesconbarrieu.com.br/anpd-abre-consulta-relativa-ao-projeto-regulatorio-de-inteligencia-artificial-e-protecao-de-dados-2-2/)
- A consulta recebeu 124 contribuições, com resultados publicados em mai/2025. O regulamento do art. 20 ainda estava "em desenvolvimento" na data da fonte (abr/2026) — [Confidata (blog)](https://confidata.com.br/blog/anpd-regulacao-ia-brasil-2026-2027)
- Sandbox regulatório de IA da ANPD: edital em jun/2025, com foco em transparência algorítmica. Três projetos selecionados em out/2025 (Metatext, Synapse, IA Greenworld), fase de testes desde fev/2026 e encerramento previsto para dez/2026 — [Confidata (blog)](https://confidata.com.br/blog/anpd-regulacao-ia-brasil-2026-2027); ver também [Teletime](https://teletime.com.br/01/12/2025/anpd-sandbox-regulatorio-de-ia-focara-em-transparencia-algoritmica/)
- MP 1.317/2025 (set/2025) transformou a ANPD em agência reguladora com "autonomia funcional, técnica, decisória, administrativa e financeira". Mapa de Temas Prioritários 2026-2027: 20 ações sobre IA e tecnologias emergentes. Agenda Regulatória 2025-2026 atualizada em 22/12/2025 — [Mattos Filho](https://www.mattosfilho.com.br/unico/protecao-dados-perspectivas/)
- Dosimetria (Res. CD/ANPD 4/2023): valor-base ajustado por agravantes (reincidência, descumprimento de determinações, vantagem econômica, gravidade, número de titulares, duração) e atenuantes (cessação, programa de governança do art. 50 com redução de até 20%, cooperação, medidas corretivas). Multa de até 2% do faturamento, limitada a R$ 50 milhões por infração — [Confidata (blog)](https://confidata.com.br/blog/mapa-sancoes-anpd-todos-casos-2026)
- Transferência internacional (Res. CD/ANPD 19/2024): a transição para adoção das CCPs terminou em 23/08/2025. Desde então, transferências baseadas em contrato só valem com as CCPs ou cláusulas específicas aprovadas pela ANPD, e cláusulas estrangeiras (como as SCC da UE) devem ser substituídas ou aprovadas. Outros mecanismos: decisão de adequação, normas corporativas globais (com aprovação prévia), consentimento e execução de contrato — [Lefosse](https://lefosse.com/noticias/transferencia-internacional-de-dados-prazo-para-adocao-das-clausulas-padrao-da-anpd-se-encerra-em-23-de-agosto/)
- Adequação UE–Brasil: Resolução CD/ANPD 32/2026, de 26/01/2026, anunciada em 27/01/2026 como decisão mútua com a Comissão Europeia. Abrange setores público e privado, sem restrição de categorias (inclui sensíveis), com revisão a cada 4 anos — [Mayer Brown](https://www.mayerbrown.com/ja/insights/publications/2026/02/a-new-era-for-personal-data-transfers-brazil-and-european-union-establish-mutual-adequacy-decision); [Mattos Filho](https://www.mattosfilho.com.br/unico/protecao-dados-perspectivas/)
- ECA Digital (Lei 15.211/2025) vigente desde mar/2026, com a ANPD como autoridade — [Mattos Filho](https://www.mattosfilho.com.br/unico/protecao-dados-perspectivas/)

### Inferences
- Stack GCP/Vertex AI: hospedar em `southamerica-east1` (São Paulo) evita transferência internacional para os dados em repouso. Mas se o endpoint do modelo Gemini processar em região fora do Brasil (EUA), há transferência. Na UE, coberta pela adequação; nos EUA, exige CCPs. Na prática: verificar se o DPA do Google Cloud incorpora as CCPs da ANPD e escolher a região de processamento. Isso vale também para qualquer API de LLM de terceiros (OpenAI, Anthropic etc.) e para a Meta (WhatsApp Cloud API).
- Mesmo sem regulamento do art. 20, o direito de revisão e de explicação já é exigível. O desenho deve prever um canal de revisão humana e logs de critérios.
- Ter um programa de governança (art. 50) documentado é atenuante de multa (até -20%), o que dá retorno direto.

### Gaps
- Não confirmei se a MP 1.317/2025 foi convertida em lei, nem se a ANPD publicou após abr/2026 o regulamento de IA/art. 20 ou o de alto risco/RIPD. As fontes de abr/2026 dizem que não.
- Não verifiquei o conteúdo do DPA do Google Cloud quanto às CCPs da ANPD.

## 4. Marco Legal da IA (PL 2338/2023): status em out/2026 e exigências para alto risco (crédito)

### Takeaway
Não é lei. O PL foi aprovado no Senado em 10/12/2024 e está na Comissão Especial da Câmara, "aguardando parecer do relator" Aguinaldo Ribeiro (PP-PB). O relator disse em 24/08/2026 que a votação fica para depois das eleições de outubro de 2026. Se a Câmara alterar o texto, ele volta ao Senado. A versão do Senado classifica como alto risco sistemas ligados à concessão de crédito/acesso a serviços essenciais e impõe avaliação de impacto algorítmico, governança, supervisão humana e transparência.

### Cited Findings
- Status verificado em 21/10/2026: última movimentação em 02/09/2026 (apensação de PL). Situação: "Aguardando Parecer do(a) Relator(a) na Comissão Especial", instalada em 20/05/2025, sem parecer protocolado. Em 24/08/2026 o relator afirmou que a votação ficará para depois das eleições de outubro de 2026 — [LCF Consulting Monitor](https://monitor.lcfconsulting.com.br/proposicoes/pl-2338-2023/)
- Em mai/2026, Hugo Motta (presidente da Câmara) trabalhava com a apresentação do relatório em 09/06 e votação no 1º semestre. Pontos travados: órgão regulador e direitos autorais — [Teletime](https://teletime.com.br/28/05/2026/motta-votacao-pl-da-ia-junho/). O cronograma não foi cumprido, segundo a fonte acima.
- Cerca de 35 projetos de IA estão apensados. Projeção (não confirmada) de regulamentação em 2027 e vigência em 2028-2029 — [Locus.IA (blog de fornecedor)](https://ialocus.com.br/blog/post-pl-2338-marco-legal-ia-brasil-2026)
- O art. 14 do texto do Senado lista como alto risco áreas estratégicas incluindo "concessão de crédito", recrutamento, educação e serviços públicos — [Wikipedia PT](https://pt.wikipedia.org/wiki/Projeto_de_Lei_2338/2023). O Idec criticou que o texto não enfrenta "as desigualdades amplificadas pelo score de crédito" — [Agência Brasil](https://agenciabrasil.ebc.com.br/politica/noticia/2024-12/organizacoes-civis-esperam-melhoria-de-regras-para-ia-na-camara). **Conflito/incerteza:** o monitor da LCF diz que não consegue confirmar se a pontuação de crédito está no rol de alto risco sem consultar o autógrafo, e a crítica do Idec sugere tratamento insuficiente do score. É preciso verificar o texto final.
- Obrigações para alto risco (segundo fonte secundária): avaliação de impacto algorítmico prévia, governança (logs, auditoria, testes), supervisão humana efetiva, transparência, documentação técnica e registro em base pública. No crédito negado apenas por algoritmo, haveria direito a revisão humana — [Locus.IA (blog de fornecedor)](https://ialocus.com.br/blog/post-pl-2338-marco-legal-ia-brasil-2026)
- O texto do Senado também prevê avaliação preliminar de risco, transparência, identificação de conteúdo sintético e proibições (risco excessivo). A arquitetura institucional (SIA) está em negociação no PL 6237/2025, com a ANPD como "autoridade de normas gerais e regulador residual" — [LCF Consulting Monitor](https://monitor.lcfconsulting.com.br/proposicoes/pl-2338-2023/)
- Algoritmos de redes sociais foram retirados do rol de alto risco no Senado — [Agência Brasil](https://agenciabrasil.ebc.com.br/politica/noticia/2024-12/organizacoes-civis-esperam-melhoria-de-regras-para-ia-na-camara)

### Inferences
- Para o projeto, o PL não gera obrigação vigente em 2026. Mesmo assim, desenhar o módulo de pré-análise de crédito como "alto risco por design" (avaliação de impacto, logs, revisão humana, explicabilidade, testes de viés) antecipa a lei e já atende ao art. 20 da LGPD e ao art. 54-D do CDC.
- Marketing personalizado e chatbots provavelmente não seriam alto risco no texto do Senado, mas teriam deveres de transparência (informar que é IA e identificar conteúdo sintético).

### Gaps
- Texto final do art. 14 do autógrafo do Senado não verificado diretamente.
- Conteúdo de eventual substitutivo da Câmara: desconhecido, porque não havia parecer protocolado.

## 5. Crédito: consentimento no Open Finance, Cadastro Positivo, CDC (art. 42) e superendividamento

### Takeaway
A pré-análise de crédito via Open Finance depende de consentimento do cliente no ambiente das instituições participantes, desde a Resolução Conjunta nº 7/2023 sem o limite de 12 meses. Só instituições autorizadas pelo BCB participam como receptoras, então um grupo não financeiro precisa de parceiro autorizado (banco, fintech ou correspondente). A oferta de crédito deve seguir os arts. 54-B, 54-C e 54-D do CDC: informar o CET, vedar o assédio, especialmente a idosos e vulneráveis, e avaliar de forma responsável. Na cobrança vale o art. 42 do CDC.

### Cited Findings
- A Resolução Conjunta nº 7, de 26/10/2023, alterou a Resolução Conjunta nº 1/2020 (Open Finance). Ela acabou com o limite de 12 meses do consentimento, permitindo prazos maiores, e simplificou a renovação, feita pelo cliente no ambiente da instituição receptora — [Mattos Filho](https://www.mattosfilho.com.br/unico/bcb-renovacao-open-finance/); ver também [Finsiders](https://finsidersbrasil.com.br/regulamentacao/bc-acaba-com-limite-de-12-meses-para-compartilhamento-de-dados-no-open-finance)
- CDC art. 54-B: na oferta de crédito é obrigatório informar previamente "o custo efetivo total", "a taxa efetiva mensal de juros", juros de mora, encargos, "o montante das prestações e o prazo de validade da oferta, que deve ser, no mínimo, de 2 (dois) dias", a identificação do fornecedor e o direito à liquidação antecipada — [Lei 14.181/2021, Planalto](https://www.planalto.gov.br/ccivil_03/_Ato2019-2022/2021/lei/L14181.htm)
- CDC art. 54-C: é vedado, "publicitária ou não", indicar que o crédito sairá "sem consulta a serviços de proteção ao crédito ou sem avaliação da situação financeira", "ocultar ou dificultar a compreensão sobre os ônus e os riscos" e "assediar ou pressionar o consumidor [...] principalmente se se tratar de consumidor idoso, analfabeto, doente ou em estado de vulnerabilidade agravada ou se a contratação envolver prêmio" — [Lei 14.181/2021, Planalto](https://www.planalto.gov.br/ccivil_03/_Ato2019-2022/2021/lei/L14181.htm)
- CDC art. 54-D: dever de "avaliar, de forma responsável, as condições de crédito do consumidor, mediante análise das informações disponíveis em bancos de dados de proteção ao crédito, observado [...] a legislação sobre proteção de dados" e de informar a identidade do agente financiador. O descumprimento pode levar à redução judicial de juros e encargos e à dilação de prazo, além de indenização — [Lei 14.181/2021, Planalto](https://www.planalto.gov.br/ccivil_03/_Ato2019-2022/2021/lei/L14181.htm)
- CDC art. 6º, XI e XII: crédito responsável, prevenção do superendividamento e preservação do mínimo existencial na concessão de crédito — [Lei 14.181/2021, Planalto](https://www.planalto.gov.br/ccivil_03/_Ato2019-2022/2021/lei/L14181.htm)
- LGPD art. 7º, X: base legal "para a proteção do crédito" — [LGPD, Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)

### Inferences
- Bases por atividade: consulta a bureau/Cadastro Positivo para a pré-análise usa proteção do crédito (art. 7º, X). Os dados do Open Finance exigem o consentimento do próprio ecossistema, feito via instituição autorizada. Reaproveitar dados do Open Finance para marketing é incompatível com a finalidade consentida e não deve ser feito sem novo consentimento específico.
- Decisão de pré-aprovação ou recusa gerada por modelo é decisão automatizada sobre "perfil de crédito" (art. 20 da LGPD). Exige canal de revisão e explicação dos critérios. O Cadastro Positivo também prevê direitos de conhecer os principais elementos do score e de pedir revisão (não verificado nesta sessão; ver Gaps).
- A IA de marketing que oferta financiamento imobiliário ou parcelamento de óculos precisa: mostrar o CET, não prometer aprovação "sem consulta", não insistir após recusa, ter regras de supressão para perfis vulneráveis (idosos, alto endividamento) e manter validade da oferta de 2 dias ou mais. Prompts e guardrails dos agentes de IA devem codificar essas vedações.
- Cobrança: o art. 42 do CDC (o consumidor inadimplente não pode ser exposto a ridículo nem submetido a constrangimento ou ameaça; repetição em dobro do indébito) se aplica a cobranças por WhatsApp/IA. Esse texto é conhecido, mas não foi extraído nesta sessão; ver Gaps.

### Gaps
- Texto da Lei 12.414/2011 (Cadastro Positivo), art. 5º (direitos, incluindo revisão de decisão automatizada e conhecer os elementos do score): o fetch no Planalto falhou e não está verificado.
- Texto vigente consolidado das resoluções de Open Finance (Res. Conjunta 1/2020 e alterações; regras sobre finalidade e revogação) não extraído. Não verifiquei normas do BCB posteriores a 2023 nem o Decreto 11.150/2022 (mínimo existencial).
- Texto do art. 42 do CDC não extraído nesta sessão (ver [CDC, Planalto](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm)).

## 6. Marketing por WhatsApp: opt-in, Não Me Perturbe, limites de Procon/CDC, posições da Senacon

### Takeaway
A lista nacional "Não Me Perturbe" (operadoras/Anatel) cobre ligações e não restringe WhatsApp/SMS. Algumas leis estaduais, como a SP 17.334/2021, estendem o bloqueio a WhatsApp, SMS e apps. Mato Grosso tem lei estadual de cadastro de bloqueio de telemarketing (Lei 3.641/2009 citada em busca, mas a abrangência não foi verificada). A base mais segura para WhatsApp marketing é o opt-in explícito registrado, que também é exigência da política da plataforma (WhatsApp Business), com opt-out em cada mensagem.

### Cited Findings
- A Lei SP 17.334/2021 inclui SMS e apps vinculados ao número (WhatsApp, Telegram) na lista de bloqueio de telemarketing do Procon-SP. As empresas têm 30 dias para cessar o contato após o cadastro. Vale para DDDs 11 a 19 inclusive quando a empresa está em outro estado. O "Não Me Perturbe" nacional não restringe WhatsApp e SMS — [Tecnoblog](https://tecnoblog.net/421231/whatsapp-e-sms-entram-para-lista-de-bloqueio-nao-perturbe-do-procon-sp/)
- Caso Telekall (jul/2023, primeira sanção da ANPD): uso de listas de contatos de WhatsApp para campanhas sem base legal (art. 7º), sem encarregado e sem atender à ANPD. Duas multas de R$ 7.200 e advertência, valor reduzido por ser microempresa — [Confidata (blog)](https://confidata.com.br/blog/mapa-sancoes-anpd-todos-casos-2026)
- A Anatel considerou o "Não Me Perturbe" das operadoras insuficiente e buscou alternativas — [Tecnoblog](https://tecnoblog.net/422062/nao-me-perturbe-das-operadoras-e-insuficiente-e-anatel-quer-alternativas/)
- Lei MT nº 3.641/2009 aparece como legislação sobre bloqueio de telemarketing — [LegisWeb](https://www.legisweb.com.br/legislacao/?id=138930). O conteúdo não foi verificado, e o número pode corresponder a outro estado (ver Gaps).

### Inferences
- Desenho: (1) opt-in de WhatsApp por empresa e por finalidade (transacional ≠ promocional), com registro de data, canal, texto exibido e versão. (2) Comando "SAIR"/"PARAR" honrado em tempo real e propagado no Cliente 360 para todas as empresas do grupo. (3) Consultar listas estaduais de bloqueio antes de disparos, como Procon-SP para DDD 11-19 e a lista equivalente em MT, se houver. (4) Limitar frequência e horários. (5) Agentes de IA devem se identificar como assistente automatizado. (6) Nunca usar contatos de terceiros ou listas compradas (caso Telekall).
- O CDC art. 39 (práticas abusivas) e o art. 54-C, IV (assédio na oferta de crédito) dão base para Procons autuarem contatos insistentes.

### Gaps
- Não encontrei posição formal recente da Senacon sobre marketing por WhatsApp nem sobre IA em atendimento.
- Não verifiquei a política vigente do WhatsApp Business sobre opt-in e mensagens de marketing, que faz parte dos termos da Meta e não é norma legal.
- Lei de Mato Grosso: número e escopo não confirmados (o link da LegisWeb pode ser de MS). É preciso verificar no site da ALMT ou do Procon-MT se há lista estadual e se ela cobre WhatsApp/SMS.
- Regra de autorregulação de telemarketing/SMS (Anatel, código de conduta) não pesquisada.

## 7. Casos de fiscalização da ANPD sobre perfilamento/marketing

### Takeaway
Até 2026 a ANPD tem poucas sanções, e a única ligada a marketing é o caso Telekall (WhatsApp eleitoral, 2023). Não há sanção publicada por perfilamento. Há medidas preventivas relevantes sobre IA (Meta, uso de dados para treinar IA; World/Worldcoin, biometria de íris), e para 2026-2027 a publicidade direcionada e o uso secundário de dados são tema prioritário de fiscalização.

### Cited Findings
- Sanções listadas: Telekall (2023, marketing/WhatsApp), IAMSPE, SES-SC, INSS, SEEDF (sem RIPD), SAS-PE e Ministério da Saúde (sem encarregado, sem RIPD). Nenhuma por perfilamento. Em dez/2024, processo contra 20 grandes empresas por falta de encarregado e de canal para titulares; todas se adequaram até abr/2025 — [Confidata (blog)](https://confidata.com.br/blog/mapa-sancoes-anpd-todos-casos-2026)
- Meta: suspensão do uso de dados para treinar IA, com multa diária de R$ 50 mil. World/Worldcoin: suspensão da coleta de íris — [Confidata (blog)](https://confidata.com.br/blog/anpd-regulacao-ia-brasil-2026-2027). Datas não informadas na fonte; pelo que se sabe, Meta em jul/2024 e World no início de 2025, mas não verificado.
- Painel de Fiscalização da ANPD lançado em nov/2025. Prioridades 2026-2027 incluem 5 ações sobre uso secundário para publicidade direcionada — [Mattos Filho](https://www.mattosfilho.com.br/unico/protecao-dados-perspectivas/)
- Fora da ANPD: Idec contra Abrafarma e Droga Raia (biometria e CPF em farmácias). A Raia e a Drogasil desistiram da biometria para descontos, e houve multa judicial a farmácia em MG em ação de Procon por vincular desconto ao CPF — [Idec](https://idec.org.br/dicas-e-direitos/entenda-seus-direitos-antes-de-dar-o-cpf-na-farmacia)

### Inferences
- O risco regulatório imediato maior vem de Procon, MP, Idec e ações judiciais (dano moral coletivo) do que de multa da ANPD. Mas a ANPD está mais estruturada (agência, painel, prioridades em publicidade direcionada e dados de saúde e financeiros), e o projeto toca exatamente esses três temas.
- As falhas mais sancionadas são básicas: sem encarregado, sem RIPD, sem comunicação de incidente e com segurança inadequada. O primeiro checklist do projeto deve cobri-las.

### Gaps
- Não verifiquei no site oficial da ANPD se houve, entre abr e out/2026, novas sanções ou processos envolvendo perfilamento, marketing ou varejo.
- Detalhes do caso Meta (Despacho, data, desfecho) e de eventual processo envolvendo Raia Drogasil na ANPD (amplamente noticiado em 2025) não confirmados nesta sessão.
