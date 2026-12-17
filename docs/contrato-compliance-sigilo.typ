#set document(
  title: "Contrato de Licenciamento, Sigilo, Confidencialidade e Tratamento de Dados - Módulo Compliance & Background Check",
  author: "Kytto Soluções Tecnológicas & Guimarães Imóveis e Construtora"
)

#set page(
  paper: "a4",
  margin: (top: 2.5cm, bottom: 2.5cm, left: 2.5cm, right: 2.5cm),
  header: context {
    if here().page() > 1 [
      #grid(
        columns: (1fr, 1fr),
        align: (left, right),
        text(size: 8pt, fill: rgb("#64748b"))[KYTTO COMPLIANCE 360 • INSTRUMENTO JURÍDICO DE SIGILO E LGPD],
        text(size: 8pt, fill: rgb("#64748b"))[TANGARÁ DA SERRA - MT]
      )
      #line(length: 100%, stroke: 0.5pt + rgb("#cbd5e1"))
    ]
  },
  footer: context {
    grid(
      columns: (1fr, 1fr),
      align: (left, right),
      text(size: 8pt, fill: rgb("#94a3b8"))[Documento confidencial — Protegido pela Lei nº 13.709/2018 (LGPD)],
      text(size: 8pt, fill: rgb("#94a3b8"))[Página #here().page() de #counter(page).final().at(0)]
    )
  }
)

#set text(
  font: "Liberation Sans",
  size: 10pt,
  lang: "pt",
  region: "BR"
)

#set par(
  justify: true,
  leading: 0.75em,
  first-line-indent: 1.5cm
)

// CABEÇALHO DO INSTRUMENTO
#align(center)[
  #block(width: 100%, stroke: 1.5pt + rgb("#0f766e"), inset: 12pt, radius: 4pt, fill: rgb("#f0fdfa"))[
    #text(size: 13pt, weight: "bold", fill: rgb("#0f766e"))[
      CONTRATO DE LICENCIAMENTO DE TECNOLOGIA, SIGILO E CONFIDENCIALIDADE (NDA), GOVERNANÇA ÉTICA E TRATAMENTO DE DADOS PESSOAIS (LGPD)
    ]
    
    #v(4pt)
    #text(size: 9pt, weight: "medium", fill: rgb("#134e4a"))[
      Módulo Empresarial Kytto Compliance 360 • Background Check Cadastral, Familiar & Patrimonial\
      Tangará da Serra – Mato Grosso • Padrão ABNT / Provimento CNJ nº 88/2019 / Resolução COAF nº 36 e 40
    ]
  ]
]

#v(10pt)

#block(fill: rgb("#f8fafc"), inset: 10pt, radius: 4pt, stroke: 0.5pt + rgb("#e2e8f0"))[
  #text(size: 9pt)[
    *SUMÁRIO EXECUTIVO:* O presente instrumento regula a cessão de licença de uso do software e base de inteligência *Kytto Compliance 360*, estabelece obrigações inafastáveis de sigilo comercial e segredo de negócio, define as balizas para consulta de parentesco, bens e conformidade cadastral sob as hipóteses estritas da Lei nº 13.709/2018 (LGPD), veda peremptoriamente qualquer utilização discriminatória ou abusiva e fixa penalidades severas para violações de confidencialidade.
  ]
]

#v(10pt)

= 1. DAS PARTES CONTRATANTES

*1.1. LICENCIANTE:* \
*KYTTO TECNOLOGIA E SOLUÇÕES DIGITAIS LTDA.*, sociedade empresária limitada, inscrita no CNPJ sob o nº 54.518.772/0001-49, com sede operacional em Tangará da Serra/MT, doravante denominada simplesmente *LICENCIANTE*; e em conjunto institucional com a *GUIMARÃES IMÓVEIS & CONSTRUTORA GUIMARÃES*, inscrita no CRECI-MT sob o nº J-6949.

*1.2. LICENCIADO / CLIENTE CORPORATIVO:* \
A pessoa jurídica devidamente qualificada no Formulário de Adesão Digital / Ordem de Serviço, doravante denominada simplesmente *LICENCIADO*, representada na forma de seus atos constitutivos por seus administradores legais.

As partes acima qualificadas têm, entre si, justo e contratado o presente instrumento que se regerá pelas cláusulas e condições seguintes:

= 2. DO OBJETO DO CONTRATO

*2.1.* O presente instrumento tem por objeto o licenciamento temporário, não exclusivo e intransferível de uso do módulo de software *Kytto Compliance 360*, compreendendo:
- Acesso à plataforma de consulta, validação de identidade e background check cadastral;
- Mapeamento analítico de vínculos familiares de 1º e 2º grau (cônjuges, pais, filhos e irmãos) voltados à conformidade notarial, regimes de bens e apuração de pessoas expostas politicamente (PEP);
- Mapeamento de participação em quadros societários (QSA), titularidade imobiliária e vínculos corporativos;
- Emissão de dossiês executivos de auditoria e certidões com assinatura digital e carimbo de tempo SHA-256.

*2.2.* O licenciamento do módulo destina-se *estritamente* às atividades legítimas de:
- Prevenção à lavagem de dinheiro e ao financiamento do terrorismo (PLD/FT), nos termos da Lei Federal nº 9.613/1998 e Resoluções COAF nº 36/2021 e nº 40/2021;
- Conformidade notarial e registral imobiliária, em estrito atendimento ao Provimento nº 88/2019 do Conselho Nacional de Justiça (CNJ);
- Análise de solvência, garantia real e mitigação de risco de crédito imobiliário e bancário;
- Due diligence de fornecedores, sócios e prestadores de serviços, conforme preconizado pela Lei Anticorrupção (Lei Federal nº 12.846/2013).

= 3. DO COMPROMISSO ESTRITO DE SIGILO E CONFIDENCIALIDADE (NDA)

*3.1. Definição de Informação Confidencial:* Considera-se Informação Confidencial toda e qualquer informação obtida, consultada, gerada ou visualizada por meio do módulo Kytto Compliance 360, incluindo, mas não se limitando a: nomes de familiares, filiação, números de inscrição em cadastros públicos (CPF/CNPJ), endereços residenciais, patrimônio imobiliário, empresas vinculadas, dívidas e restrições financeiras.

*3.2. Dever de Guarda e Não Divulgação:* O LICENCIADO obriga-se a manter sob o mais absoluto sigilo todas as Informações Confidenciais a que tiver acesso, abstendo-se de divulgá-las, compartilhá-las, transferi-las ou comercializá-las a terceiros, sob qualquer pretexto, salvo expressa autorização judicial ou obrigação legal decorrente de autoridade regulatória.

*3.3. Ultratividade do Sigilo:* As obrigações de sigilo e confidencialidade previstas nesta cláusula vigorarão durante todo o prazo de vigência deste contrato e permanecerão válidas pelo prazo de *10 (dez) anos* contados a partir da data de sua rescisão ou encerramento.

= 4. DA CONFORMIDADE COM A LGPD (LEI Nº 13.709/2018)

*4.1. Bases Legais do Tratamento:* As partes declaram e reconhecem expressamente que o tratamento de dados pessoais no âmbito do Kytto Compliance 360 fundamenta-se nas seguintes bases legais taxativas do ordenamento jurídico brasileiro:
- *Art. 7º, inciso II:* Cumprimento de obrigação legal ou regulatória pelo controlador (obrigações perante COAF, Receita Federal e CNJ);
- *Art. 7º, inciso V:* Quando necessário para a execução de contrato ou de procedimentos preliminares relacionados a contrato do qual seja parte o titular;
- *Art. 7º, inciso IX:* Atendimento aos interesses legítimos do controlador ou de terceiros, com foco na proteção patrimonial e segurança;
- *Art. 11, inciso II, alínea 'g':* Prevenção à fraude e à segurança do titular nos processos de identificação e autenticação de cadastro em sistemas eletrônicos.

*4.2. Papéis no Tratamento:* Para os fins da LGPD, a LICENCIANTE atua precipuamente como *Operadora* no processamento e cruzamento de inteligência tecnológica, e o LICENCIADO atua como *Controlador* dos dados solicitados, cabendo a este último a responsabilidade direta pela legitimidade da consulta e pela comprovação do nexo causal com a atividade de compliance.

= 5. DA VEDAÇÃO PEREMPTÓRIA AO USO DISCRIMINATÓRIO OU ILÍCITO

*5.1.* É expressamente proibida a utilização dos dados e relatórios do Kytto Compliance 360 para:
- Fins ilícitos, criminosos, abusivos, difamatórios ou contrários aos bons costumes;
- Qualquer tipo de discriminação em processos seletivos, contratação ou demissão baseada em origem, raça, sexo, religião, opinião política ou filiação sindical;
- Constrangimento moral, cobrança vexatória ou perseguição pessoal de indivíduos ou familiares;
- Espionagem industrial ou mercantil.

*5.2.* A violação comprovada de qualquer das proibições acima ensejará o cancelamento imediato e unilateral da licença de acesso, sem prejuízo da responsabilidade civil e penal do infrator.

= 6. DA ORIGEM DOS DADOS E AUDITORIA DE VÍNCULOS NOTARIAIS

*6.1. Fontes Auditadas:* Os dados disponibilizados provêm exclusivamente de:
- Bases cadastrais e fiscais da Receita Federal do Brasil (RFB) e Juntas Comerciais;
- Diários Oficiais e andamentos processuais públicos dos Tribunais de Justiça e Tribunais Superiores;
- Registros notariais e cartorários fornecidos pelas partes em transações imobiliárias e societárias;
- Bureaus homologados de crédito e inteligência cadastral devidamente credenciados perante os órgãos reguladores.

*6.2. Inserção de Vínculos Notariais Homologados:* Quando a filiação (pai e mãe) e os irmãos de um titular não estiverem disponíveis em fontes públicas abertas em virtude de sigilo fiscal (Art. 198 do CTN), o LICENCIADO poderá registrar formalmente os dados na ficha de compliance somente mediante apresentação e upload de cópia digitalizada de documento oficial comprobatório (RG, CNH, Certidão de Nascimento ou Certidão de Casamento expedida pelo Registro Civil das Pessoas Naturais).

*6.3. Trilha de Auditoria e Logs Imutáveis:* Todas as consultas e edições realizadas no sistema são registradas com identificação de login do operador, data, hora, endereço IP, protocolo e cálculo de hash SHA-256 no Cofre de Auditoria da LICENCIANTE.

= 7. DAS PENALIDADES E INDENIZAÇÃO POR PERDAS E DANOS

*7.1. Multa por Quebra de Sigilo:* A quebra injustificada de sigilo ou o uso indevido das Informações Confidenciais sujeitará a parte infratora ao pagamento de multa não compensatória no valor de *R\$ 200.000,00 (duzentos mil reais)* por ocorrência, sem prejuízo da apuração de eventuais perdas e danos complementares perante o Poder Judiciário.

*7.2. Indenização Regressiva:* Caso a LICENCIANTE seja demandada administrativa ou judicialmente (inclusive perante a Autoridade Nacional de Proteção de Dados - ANPD) por ato exclusivo do LICENCIADO que tenha extrapolado as finalidades de compliance, o LICENCIADO responderá regressivamente pela totalidade dos custos, multas e honorários advocatícios dispendidos.

= 8. DA VIGÊNCIA E RESCISÃO

*8.1.* O presente contrato vigorará pelo prazo determinado de 12 (doze) meses, renovando-se automaticamente por iguais períodos, caso nenhuma das partes se manifeste contrariamente por escrito com antecedência mínima de 30 (trinta) dias.

*8.2.* A rescisão antecipada não exonera o LICENCIADO do cumprimento das cláusulas de confidencialidade, guarda e proteção de dados pessoais ora estipuladas.

= 9. DO FORO DE ELEIÇÃO

*9.1.* Para dirimir quaisquer litígios, controvérsias ou reivindicações decorrentes do presente instrumento, as partes elegem, com renúncia irretratável a qualquer outro, por mais privilegiado que seja, o Foro da Comarca de *Tangará da Serra, Estado de Mato Grosso*.

#v(15pt)

#align(center)[
  #text(weight: "bold")[Tangará da Serra – MT, 14 de Novembro de 2026.]
]

#v(25pt)

#grid(
  columns: (1fr, 1fr),
  column-gutter: 2cm,
  align(center)[
    #line(length: 80%, stroke: 0.5pt)
    *KYTTO TECNOLOGIA E SOLUÇÕES DIGITAIS LTDA.*\
    CNPJ nº 54.518.772/0001-49\
    _Diretoria Executiva de Tecnologia & Inovação_
  ],
  align(center)[
    #line(length: 80%, stroke: 0.5pt)
    *LICENCIADO / CONTROLADOR AUTORIZADO*\
    Representante Legal / Responsável de Compliance\
    _Assinatura Eletrônica e Carimbo de Tempo ICP-Brasil_
  ]
)
