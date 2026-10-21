# Escopo de ERP (imobiliária, óticas, construtora) e obrigações fiscais/contábeis no Brasil em 2026, com componentes open source permissivos

Data da pesquisa: 21/10/2026. Algumas fontes primárias (gov.br, Portal NF-e, sites de fornecedores com preços) não abriram por fetch e foram trianguladas com escritórios de advocacia e consultorias tributárias. Os limites estão indicados em "Gaps".

## Imobiliária: anúncios, administração de locação (contratos, reajuste, repasse, DIMOB), comissões e garantias

### Takeaway
O núcleo regulatório da administração de locação é a Lei 8.245/91. Ela permite uma única modalidade de garantia por contrato e limita a caução em dinheiro a 3 meses de aluguel. A imobiliária PJ entrega a DIMOB anualmente até o último dia útil de fevereiro. A partir da reforma, locação e intermediação ficam num regime específico de IBS/CBS, com redutores e campos próprios na NFS-e (onda de 01/12/2026).

### Cited Findings
- Art. 37 da Lei 8.245/91: as garantias admitidas são caução, fiança, seguro de fiança locatícia e cessão fiduciária de quotas de fundo de investimento. O parágrafo único veda, sob pena de nulidade, mais de uma modalidade no mesmo contrato — [Planalto, Lei 8.245/91](https://www.planalto.gov.br/ccivil_03/leis/l8245.htm)
- Art. 38: a caução em dinheiro "não poderá exceder o equivalente a três meses de aluguel" — [Planalto](https://www.planalto.gov.br/ccivil_03/leis/l8245.htm)
- Art. 18: as partes podem fixar novo valor de comum acordo. Art. 19: sem acordo, após 3 anos de contrato, qualquer parte pode pedir revisão judicial ao preço de mercado — [Planalto](https://www.planalto.gov.br/ccivil_03/leis/l8245.htm)
- Art. 22, VI: o locador deve fornecer recibo discriminado das importâncias pagas, vedada a quitação genérica. Isso exige extrato/recibo itemizado por verba (aluguel, condomínio, IPTU, multa) — [Planalto](https://www.planalto.gov.br/ccivil_03/leis/l8245.htm)
- DIMOB: obrigatória para PJ que comercializa imóveis que construiu, loteou ou incorporou, que intermedeia compra, venda ou aluguel, que subloca, ou que é constituída para construir, administrar, locar ou vender imóveis. Prazo: último dia útil de fevereiro do ano seguinte (27/02/2026 para o ano-base 2025, até 20h). Envio pelo programa DIMOB + ReceitaNet com certificado digital. Fichas "Locação", "Incorporação/Construção" e "Intermediação". Multas pelo art. 57 da MP 2.158-35. A RFB cruza os dados com o IRPF — [Contabilizei, DIMOB 2026](https://www.contabilizei.com.br/contabilidade-online/dimob-2026/)
- Reforma (LC 214/2025, arts. 251-270): redução de 50% nas alíquotas para alienação, administração/intermediação e construção civil, e de 70% para locação, cessão onerosa e arrendamento. Redutor social na locação residencial de R$ 600 por imóvel (corrigido pelo IPCA). Pessoa física passa a ser contribuinte na locação se tiver receita no ano anterior acima de R$ 240 mil e mais de 3 imóveis distintos — [CLM Controller](https://clmcontroller.com.br/tributos/ibs-e-cbs-em-operacoes-com-bens-imoveis/)
- Na intermediação e corretagem, a base é a remuneração do corretor, com redução de 50% — [CLM Controller](https://clmcontroller.com.br/tributos/ibs-e-cbs-em-operacoes-com-bens-imoveis/)
- A NFS-e de "locações e cessões" e de "taxas condominiais" entra na 3ª onda de obrigatoriedade dos campos IBS/CBS, em 01/12/2026 (Ato Conjunto RFB/CGIBS nº 4/2026) — [Contmatic, 4 ondas](https://simplifique.contmatic.com.br/blogs/obrigatoriedade-ibs-cbs-documentos-fiscais-4-ondas-2026)

### Inferences
- Checklist do módulo Imobiliária:
  - Cadastro de imóveis com matrícula, IPTU, CIB (Cadastro Imobiliário Brasileiro, previsto pela reforma) e fotos, mais publicação em portais via XML/feed.
  - CRM de leads, agenda de visitas e funil de venda e locação.
  - Contrato de locação com índice de reajuste configurável (IGP-M, IPCA, IVAR), periodicidade anual e histórico.
  - Garantia única por contrato, com validação da regra do art. 37: fiador com cadastro e documentos, seguro-fiança com apólice e vencimento, caução limitada a 3 aluguéis com conta e rendimento, ou cessão de quotas/título de capitalização.
  - Boleto/Pix ao inquilino com multa, juros e desconto.
  - Recibo discriminado.
  - Repasse ao proprietário com taxa de administração, retenção de IRRF quando o locatário é PJ, split de múltiplos proprietários e DIMOB gerada a partir dos repasses.
  - Vistoria de entrada e saída, rescisão com cálculo de multa proporcional e gestão de inadimplência.
  - Comissões de venda com rateio entre captador, corretor e imobiliária parceira, e emissão de NFS-e da comissão/taxa de administração.
- O título de capitalização não aparece literalmente no art. 37. Na prática, o mercado o enquadra como caução, mas isso precisa de validação jurídica.

### Gaps
- Não obtive a IN RFB que rege a DIMOB (historicamente IN RFB 1.115/2010) em fonte primária nesta pesquisa.
- Não obtive confirmação se a DIMOB será substituída ou alterada pelo CIB/Sinter com a reforma.
- O regime da pessoa física proprietária sob IBS/CBS só começa a ter efeito de cobrança a partir de 2027. Os detalhes operacionais (inscrição, apuração) não foram verificados.

## Construtora: orçamento/SINAPI, cronograma, medições, compras, empreiteiros, CNO/INSS, patrimônio de afetação/RET, vendas com INCC e carteira de recebíveis

### Takeaway
As obrigações federais críticas são CNO em até 30 dias do início da obra, SERO/aferição no fim (com CND condicionando averbação e habite-se), retenção de 11% (3,5% para contratada na CPRB) e, para incorporadoras, o RET do patrimônio de afetação. Com a LC 214, o RET vira 4% total, dos quais 2,08% são IBS/CBS a partir de 2027, para opções feitas até 31/12/2028. O loteamento tem regime próprio de 3,65%.

### Cited Findings
- CNO substituiu a CEI e deve ser feito em até 30 dias do início da obra, via e-CAC. Contribuições pagas sem CNO vinculado não são reconhecidas no SERO — [Planning](https://planning.com.br/inss-construcao-civil-empregador/)
- O SERO (substituto do DISO) apura no fim da obra a contribuição devida com base na área construída. A diferença deve ser paga antes da CND, e sem CND não há averbação, habite-se, financiamento nem venda. A aferição indireta está na IN RFB 2.021/2021, as regras gerais na IN RFB 2.110/2022 e o CNO na IN RFB 2.061/2021 — [Planning](https://planning.com.br/inss-construcao-civil-empregador/)
- A retenção é de 11% sobre a nota de cessão de mão de obra ou empreitada, e de 3,5% se a contratada for CPRB (Lei 12.546/2011). O tomador recolhe via DCTFWeb (EFD-Reinf). Há responsabilidade solidária pelo art. 30, VI da Lei 8.212/91 — [Planning](https://planning.com.br/inss-construcao-civil-empregador/)
- RET com reforma (art. 485 da LC 214): exige patrimônio de afetação e opção antes de 01/01/2029. IBS/CBS a 2,08% das receitas mensais, ou 0,53% para HIS. IRPJ/CSLL a 1,92% (0,47% para HIS), mantendo o total de 4% (1%). Não há créditos nem redutores, e o adquirente contribuinte não toma crédito. O regime vale até o recebimento integral das unidades do memorial — [Barbieri Advogados](https://www.barbieriadvogados.com/incorporacao-imobiliaria-e-loteamentos/)
- Loteamento (art. 486): pedido de registro do parcelamento antes de 01/01/2029. Alíquota de 3,65% sobre a receita bruta recebida, sem créditos e com escrituração segregada por parcelamento — [Barbieri Advogados](https://www.barbieriadvogados.com/incorporacao-imobiliaria-e-loteamentos/)
- Serviços de construção civil terão IBS/CBS com redução de 50% (arts. 252 e 261) — [Barbieri Advogados](https://www.barbieriadvogados.com/incorporacao-imobiliaria-e-loteamentos/)
- Redutor de ajuste (arts. 257-258), a partir de 2027 e corrigido pelo IPCA:
  - Imóvel detido em 31/12/2026: custo corrigido ou valor de referência (Decreto 12.955/2026, arts. 366-368).
  - Obra em andamento: terreno mais custos incorridos até 2026, comprovados por documento fiscal idôneo.
  - Adicionam-se ITBI, laudêmio e contrapartidas urbanísticas.
  - [Barbieri Advogados](https://www.barbieriadvogados.com/incorporacao-imobiliaria-e-loteamentos/)
- Na incorporação e no loteamento no regime regular, IBS/CBS incidem a cada parcela recebida, com redutores deduzidos proporcionalmente. Redutor social de R$ 100 mil para imóvel residencial novo e de R$ 30 mil para lote residencial — [CLM Controller](https://clmcontroller.com.br/tributos/ibs-e-cbs-em-operacoes-com-bens-imoveis/)
- SINAPI é o sistema de referência de custos da CAIXA e do IBGE para obras com recursos federais (Decreto 7.983/2013) — [CAIXA SINAPI](https://www.caixa.gov.br/sinapi) (página não aberta, só identificada na busca)

### Inferences
- Checklist do módulo Construtora/Incorporadora:
  - Orçamento analítico/EAP com composições importáveis do SINAPI (mensal por UF, desonerado/não desonerado), BDI, curva ABC e versionamento.
  - Cronograma físico-financeiro (Gantt) e medições físicas por etapa, com boletim de medição de empreiteiros, retenção técnica, retenção de INSS 11%/3,5% e ISS.
  - Compras: requisição, cotação, mapa comparativo, pedido, recebimento com NF-e/MD-e e apropriação de custo por obra e etapa.
  - Contratos de subempreiteiros com documentação (CND, FGTS, eSocial).
  - Obra vinculada a CNO, com lotação no eSocial (S-1005/S-1020) e EFD-Reinf.
  - Controle por SPE/patrimônio de afetação: contabilidade e caixa segregados, apuração mensal do RET 4% e DARF unificado.
  - Vendas: espelho de vendas, tabela de preço, proposta, contrato com parcelas, correção pelo INCC até as chaves e IPCA/IGP-M depois, juros pós-chaves, distrato pela Lei 13.786/2018, repasse bancário (SFH/CEF) e carteira de recebíveis com aging, boletos e antecipação.
  - Novo: controle do redutor de ajuste por imóvel, com custo de aquisição e terreno a partir de 31/12/2026 e documentos fiscais idôneos de 2026, o que exige guardar XMLs de custo por unidade e por obra.

### Gaps
- Não verifiquei em fonte primária as alíquotas de transição da CPRB (Lei 14.973/2024) para 2026.
- A Lei 13.786/2018 (distrato) e a Lei 14.905/2024 (correção e juros legais) aparecem apenas em resultados de busca, sem leitura do conteúdo.
- O conteúdo do SINAPI 2026 (formato de download, mudanças de metodologia) não foi verificado.

## Óticas: PDV com NFC-e, estoque de armações e lentes, ordens de laboratório, crediário, cartão/Pix e multiloja

### Takeaway
A NFC-e de óticas do regime normal já deve carregar IBS/CBS desde a 1ª onda (03/08/2026). A rejeição na falta desses campos está suspensa, mas a obrigação continua. Para optantes do Simples, a obrigação começa em 01/01/2027. O principal concorrente vertical, ssOtica, cobra a partir de cerca de R$ 260/mês.

### Cited Findings
- 1ª onda (03/08/2026): NF-e, NFC-e e outros. 4ª onda (01/01/2027): DF-e do Simples Nacional, incluindo a NFC-e — [Contmatic](https://simplifique.contmatic.com.br/blogs/obrigatoriedade-ibs-cbs-documentos-fiscais-4-ondas-2026)
- A NT 2025.002 v1.51 (04/08/2026) retirou a exigência dos campos IBS/CBS a partir de 03/08/2026 para CRT 3 (regime normal). Outras regras de validação seguem para produção em 31/08/2026 — [Portal da Reforma Tributária](https://www.reformatributaria.com/documentos-fiscais/receita-e-comite-gestor-suspende-rejeicao-de-notas-fiscais-de-documentos-fiscais-saiba-quais)
- ssOtica: plano "MANAGEMENT" a R$ 260/mês, com teste grátis — [Capterra](https://www.capterra.com/p/216399/ssOtica/pricing/)

### Inferences
- Checklist do módulo Ótica:
  - PDV com NFC-e (SAT/MFE só no CE, se aplicável) e contingência offline.
  - Produto com grade por atributos:
    - Armação: marca, modelo, cor, tamanho/ponte/haste, material.
    - Lente: tipo (visão simples, multifocal), índice, tratamentos, faixa esférico/cilíndrico/adição, diâmetro, laboratório.
    - Lentes de contato e solução, com lote e validade.
  - Receita/prescrição do cliente (OD/OE, DNP, altura) com anexo.
  - Ordem de serviço ao laboratório com status, prazo e integração (muitos laboratórios usam portais próprios).
  - Crediário próprio com análise de crédito, carnê, cobrança, negativação e juros.
  - TEF/POS, Pix dinâmico e conciliação de recebíveis de adquirentes.
  - Multiloja com transferência de estoque (NF-e de transferência), metas e comissão por vendedor.
  - Programa de fidelidade e lembrete de troca de lente.
- Dado sensível: a prescrição oftalmológica é dado de saúde (LGPD, art. 11). Inferência a validar juridicamente.

### Gaps
- O site oficial do ssOtica e de outros concorrentes (Visual Soft, Ótica Fácil etc.) não abriu. O preço vem só do Capterra e pode estar desatualizado.
- Não pesquisei a regulação sanitária ou CRM/CBO que limita a venda de lentes sem receita.

## Compartilhados: financeiro, fluxo de caixa, conciliação (OFX/CNAB/Open Finance), folha/eSocial, contabilidade (ECD/ECF/EFD), compras e consolidação do grupo

### Takeaway
A ECF do ano-calendário 2025 vence em 31/07/2026 (IN RFB 2.004/2021). Ela vale para Lucro Real, Presumido e Arbitrado e dispensa o Simples. O Open Finance via API já substitui o OFX na conciliação em ERPs comerciais (Omie). Para construção, a integração com eSocial, EFD-Reinf e DCTFWeb é obrigatória por obra.

### Cited Findings
- ECF: prazo até 31/07/2026, 23h59 (IN RFB 2.004/2021). Obrigatória para Lucro Real, Presumido, Arbitrado e imunes/isentas. O Simples é dispensado. Multa no Lucro Real de 0,25% ao mês sobre o lucro líquido, limitada a 10% (teto de R$ 100 mil para receita até R$ 3,6 mi) — [Econet](https://blog.econeteditora.com.br/ecf-2026-quem-deve-entregar-prazo-dispensas-e-multas.md)
- Open Finance: extratos, saldos e movimentações de todas as contas via API com consentimento revogável, regulado pelo BCB. Substitui o download manual de OFX — [Omie](https://www.omie.com.br/blog/open-finance-e-erp-o-fim-da-conciliacao-bancaria-manual/)
- DCTFWeb consolida débitos do eSocial e da EFD-Reinf e gera o DARF — [Planning](https://planning.com.br/inss-construcao-civil-empregador/)

### Inferences
- Checklist do núcleo compartilhado:
  - Multiempresa/multi-CNPJ (holding, imobiliária, óticas, construtora, SPEs) com plano de contas por empresa e plano referencial do grupo.
  - Contas a pagar e receber, fluxo de caixa realizado e projetado, centros de custo e projetos (obra, loja, carteira).
  - Bancos: CNAB 240/400 de remessa e retorno de boletos e pagamentos, OFX, APIs bancárias e Pix (cobrança imediata e com vencimento, Pix Automático) e Open Finance via agregador.
  - Conciliação automática.
  - Contabilidade com partidas dobradas e geração (ou exportação para o contador) de ECD, ECF, EFD-Contribuições (até 2026), EFD ICMS/IPI (óticas) e EFD-Reinf.
  - Folha: preferir integração com sistema de folha (eSocial) em vez de construir.
  - Compras centralizadas, MD-e/manifestação e captura de XMLs via DistDFe.
  - Consolidação gerencial com eliminação intercompany.
  - Novo em 2026-2027: apuração assistida de IBS/CBS, conciliação com o split payment e créditos.
- A data de entrega da ECD 2026 não foi verificada, mas historicamente é o último dia útil de maio.

### Gaps
- Prazo da ECD 2026 (não confirmado).
- Data exata e escopo do Pix Automático (lançado pelo BCB em 2025, segundo conhecimento prévio não verificado aqui).
- Exigência de autorização como ITP ou receptor para acessar dados de Open Finance diretamente. Na prática se usa agregador (Pluggy, Belvo etc.), mas isso não foi verificado.

## Reforma tributária: CBS/IBS em 2026, campos em NF-e/NFC-e/NFS-e, cronograma até 2033, NFS-e Padrão Nacional e regime de imóveis

### Takeaway
2026 é o ano-teste, com CBS a 0,9% e IBS a 0,1%. O recolhimento é dispensado se as obrigações acessórias forem cumpridas (LC 214, art. 348). A emissão com campos IBS/CBS segue 4 ondas (Ato Conjunto RFB/CGIBS nº 4/2026):

| Onda | Data | Documentos |
|---|---|---|
| 1ª | 03/08/2026 | NF-e/NFC-e |
| 2ª | 01/10/2026 | NFS-e geral |
| 3ª | 01/12/2026 | Locação, condomínio e outros serviços específicos |
| 4ª | 01/01/2027 | Simples Nacional |

O Ato Técnico Conjunto nº 1/2026 (31/07/2026) suspendeu a rejeição por ausência de campos em NF-e, NFC-e, CT-e e outros. A NFS-e não foi incluída na suspensão, e a obrigação continua para todos. Em 2027 a CBS passa a ser cobrada efetivamente e PIS/Cofins são extintos. ICMS e ISS caem entre 2029 e 2032 e são extintos em 2033.

### Cited Findings
- Alíquotas de 2026: IBS de 0,1% e CBS de 0,9% (LC 214/2025). O valor pago pode ser compensado com PIS/Cofins (art. 348), e sem débito suficiente cabe compensação com outros tributos federais ou ressarcimento em 60 dias. A alíquota de IBS de 2026 não se aplica ao Simples Nacional — [Martello](https://www.martello.com.br/post/post27052026)
- A dispensa de recolhimento em 2026 depende de emitir os documentos "conforme as normas" (art. 348, §1º) — [Algoritimado](https://algoritimado.com/blogs/noticias/ano-teste-ibs-cbs-2026-dispensa-recolhimento-nfe-03-08)
- O Ato Técnico Conjunto CGIBS/RFB nº 1, de 31/07/2026, impede a rejeição de NF-e, NFC-e, CT-e, CT-e OS, GTV-e, BP-e, NF3e e NFCom sem campos CBS/IBS a partir de 03/08/2026. Não houve dispensa do preenchimento, e o cronograma do Ato Conjunto 04/2026 continua vigente — [Mattos Filho](https://www.mattosfilho.com.br/unico/reforma-tributaria-documentos-fiscais-eletronicos/)
- NTs aprovadas pelo mesmo ato — [Mattos Filho](https://www.mattosfilho.com.br/unico/reforma-tributaria-documentos-fiscais-eletronicos/):
  - NF-e/NFC-e: NT 2026.002 v1.10, NT 2025.002 v1.51 e NT 2026.007 v1.00.
  - CT-e, BP-e, NF3e e NFCom: NT 2026.002 v1.01.
- A NFS-e não está na lista de suspensão. O ato só ratifica as NTs SE/CGNFS-e nº 009 v1.0 e nº 008 v1.02. Ato publicado no DOU em 03/08/2026 — [Portal da Reforma Tributária](https://www.reformatributaria.com/documentos-fiscais/receita-e-comite-gestor-suspende-rejeicao-de-notas-fiscais-de-documentos-fiscais-saiba-quais)
- As 4 ondas — [Contmatic](https://simplifique.contmatic.com.br/blogs/obrigatoriedade-ibs-cbs-documentos-fiscais-4-ondas-2026):
  - 1ª, 03/08/2026: NF-e, NFC-e, CT-e, MDF-e, BP-e etc.
  - 2ª, 01/10/2026: NFS-e geral, NFCom e DeRE 1ª fase. Em 15/11/2026, DeRE 2ª fase.
  - 3ª, 01/12/2026: NFS-e de subitens 1.03, 1.05, 1.09 e 16.01, bens imateriais, taxas condominiais, locações e cessões, e NF-e de não contribuinte do ICMS.
  - 4ª, 01/01/2027: Simples Nacional, importação e combustíveis.
- Cronograma de transição — [Contmatic](https://simplifique.contmatic.com.br/blogs/obrigatoriedade-ibs-cbs-documentos-fiscais-4-ondas-2026):
  - 2027-2028: CBS à alíquota de referência menos 0,1 p.p. e IBS a 0,1% (0,05% estadual e 0,05% municipal, art. 344). PIS/Cofins extintos, IPI zerado (exceto ZFM) e Imposto Seletivo em vigor.
  - 2029-2032: ICMS e ISS reduzidos em 1/10 por ano (de 9/10 a 6/10) e IBS crescente.
  - 2033: ICMS e ISS extintos.
  - As alíquotas de referência dependem de resolução do Senado (art. 18).
- Divergência: uma fonte afirma que, após a janela de adaptação (01/08/2026), quem não informar corretamente pode ter de pagar o 1% — [Martello](https://www.martello.com.br/post/post27052026). O Mattos Filho diz que o ato "não esclarece a aplicação de penalidades" — [Mattos Filho](https://www.mattosfilho.com.br/unico/reforma-tributaria-documentos-fiscais-eletronicos/)
- Split payment: a documentação técnica foi publicada em junho/2026, mas o mecanismo não opera em 2026 e fica ligado à transição de 2027 — [Algoritimado](https://algoritimado.com/blogs/noticias/ano-teste-ibs-cbs-2026-dispensa-recolhimento-nfe-03-08)
- NFS-e Nacional, art. 62, §1º, I da LC 214: desde 01/01/2026 os municípios devem permitir a emissão no padrão nacional ou, se tiverem emissor próprio, compartilhar os documentos no leiaute padronizado com o ambiente nacional. A sanção é a suspensão de transferências voluntárias (§7º). Opinião do autor: não haverá migração total ao emissor nacional em 2026 — [Portal da Reforma Tributária, coluna de 20/02/2025](https://www.reformatributaria.com/nfse-nacional-em-2026-a-verdade-por-tras-da-obrigatoriedade-e-migracao-dos-municipios/)
- Simples Nacional e NFS-e Nacional: obrigação adiada de 01/09/2026 para 01/11/2026 (Resolução CGSN 191/2026). O MEI fica fora. Janela de opção do Simples pelo regime regular de IBS/CBS: 01/09 a 30/10/2026. A fonte tem numeração de resoluções CGSN inconsistente (186/190/191/192/194), então é preciso confirmar no Portal do Simples — [Algoritimado](https://algoritimado.com/blogs/noticias/ano-teste-ibs-cbs-2026-dispensa-recolhimento-nfe-03-08)
- Regime específico de imóveis — [CLM Controller](https://clmcontroller.com.br/tributos/ibs-e-cbs-em-operacoes-com-bens-imoveis/); [Barbieri](https://www.barbieriadvogados.com/incorporacao-imobiliaria-e-loteamentos/):
  - Redução de 50% para venda, intermediação e construção e de 70% para locação.
  - Redutor de ajuste a partir de 2027.
  - Redutores sociais de R$ 100 mil (imóvel novo), R$ 30 mil (lote) e R$ 600 (aluguel).
  - RET e loteamento com alíquotas fixas de transição.

### Inferences
- Para um ERP novo, os campos IBS/CBS (CST/cClassTrib, gIBSCBS, totais) devem estar em todos os emissores desde o início. Também é preciso:
  - acompanhar as versões das NTs, que mudaram 3 vezes entre maio e agosto de 2026;
  - preparar NFS-e no leiaute nacional (DPS via API do ADN) ou via webservice municipal, conforme o município;
  - ter tabela de cClassTrib específica para locação, intermediação e venda de imóvel.
- 2027 é o ano de maior impacto: fim do PIS/Cofins, cobrança efetiva da CBS e início do redutor de ajuste. O roadmap do produto deve ter apuração de CBS e créditos prontos até dez/2026.
- Para a construtora/incorporadora, decidir sobre opção pelo RET e afetação antes de 2029 é uma decisão de planejamento que o sistema deve suportar com simulação comparativa entre regime regular com redutores e RET.

### Gaps
- Não consegui abrir nfe.fazenda.gov.br e gov.br/nfse diretamente. As NTs foram citadas via Mattos Filho e o Portal da Reforma.
- Não foi verificado o número atual de municípios aderentes ao emissor nacional ou ao ADN.
- Não foi verificado se haverá prorrogação ou alteração das ondas de 01/10 e 01/12/2026 para NFS-e após 21/10/2026.
- A situação da NFS-e de locação: a locação de bem móvel e imóvel historicamente não sofria ISS, e a reforma passa a exigir documento. O leiaute específico não foi verificado.

## Componentes open source permissivos (MIT/Apache/BSD), com licença verificada

### Takeaway
O stack Python da Akretion/ERPBrasil é MIT e cobre NF-e, NFC-e, CT-e, MDF-e e a NFS-e nacional (REST do ADN), com releases em out/2026. Para boletos, há brcobranca (Ruby, MIT) e laravel-boleto (PHP, MIT). Frappe Framework é MIT, mas ERPNext é GPL-3.0. OCA/l10n-brazil é AGPL. PyNFe e nfephp/sped-nfe são LGPL no LICENSE (o composer.json do nfephp também lista MIT). BrazilFiscalReport (DANFE em PDF, extra do nfelib) é LGPL. ofxtools é GPL. Todos esses devem ser excluídos ou isolados.

### Cited Findings
Licenças verificadas por mim via LICENSE no raw.githubusercontent.com e metadados do PyPI em 21/10/2026:

| Componente | Licença | Detalhes |
|---|---|---|
| nfelib (akretion) | MIT | v3.2.0 de 16/10/2026. Bindings e clientes para NF-e/NFC-e (SOAP: autorização, cancelamento, CC-e, inutilização, MD-e, DistDFe), CT-e, MDF-e, NFS-e padrão nacional (REST: envio de DPS, consulta, cancelamento, DANFSE), NF3e, NFCom, BP-e — [PyPI nfelib](https://pypi.org/project/nfelib/) |
| brazil-fiscal-client | MIT | v1.0.0 de 12/10/2026, repo akretion/brazil-fiscal-client. Cliente SOAP base para as autoridades fiscais, usando xsdata — [PyPI](https://pypi.org/project/brazil-fiscal-client/) |
| erpbrasil.base, erpbrasil.edoc (v3.2.0 de 05/10/2026), erpbrasil.assinatura, erpbrasil.transmissao | MIT | [GitHub erpbrasil](https://github.com/erpbrasil/erpbrasil.edoc); [PyPI erpbrasil.edoc](https://pypi.org/project/erpbrasil.edoc/) |
| erpbrasil.edoc.pdf | MIT | [GitHub](https://github.com/akretion/erpbrasil.edoc.pdf) |
| kivanio/brcobranca (Ruby; boletos e CNAB) | MIT | [GitHub](https://github.com/kivanio/brcobranca) |
| eduardokum/laravel-boleto (PHP; boletos e CNAB 240/400) | MIT | [GitHub](https://github.com/eduardokum/laravel-boleto) |
| python-cnab | MIT (metadado PyPI) | [PyPI](https://pypi.org/project/python-cnab/) |
| pyboleto / python-boleto | BSD (antigos) | [PyPI pyboleto](https://pypi.org/project/pyboleto/) |
| blnkfinance/blnk (ledger de partidas dobradas) | Apache-2.0 | [GitHub](https://github.com/blnkfinance/blnk) |
| tigerbeetle | Apache-2.0 | [GitHub](https://github.com/tigerbeetle/tigerbeetle) |
| ofxparse | MIT (v0.21) | [PyPI](https://pypi.org/project/ofxparse/) |
| ofxparse2 | MIT | [PyPI](https://pypi.org/project/ofxparse2/) |
| signxml (assinatura XML) | Apache | [PyPI](https://pypi.org/project/signxml/) |
| Frappe Framework | MIT | [GitHub frappe](https://github.com/frappe/frappe) |
| Medusa (e-commerce) | MIT, exceto materiais "Enterprise Edition" | [GitHub](https://github.com/medusajs/medusa) |

Componentes excluídos ou a isolar:

| Componente | Licença | Fonte |
|---|---|---|
| ERPNext | GPL-3.0 (license.txt nos branches develop e version-15) | [GitHub erpnext](https://github.com/frappe/erpnext) |
| OCA/l10n-brazil | AGPL-3.0 | [GitHub](https://github.com/OCA/l10n-brazil) |
| PyNFe (TadaSoftware) | LGPL-3.0 | [GitHub](https://github.com/TadaSoftware/PyNFe) |
| nfephp-org/sped-nfe e sped-common | LICENSE.md é LGPL-3.0, mas o composer.json declara ['LGPL-3.0-or-later', 'GPL-3.0-or-later', 'MIT']. A escolha de MIT é possível em tese, mas precisa de validação jurídica | [GitHub sped-nfe](https://github.com/nfephp-org/sped-nfe) |
| BrazilFiscalReport (Engenere; DANFE/DACTE em PDF) | LGPL-3.0 | [PyPI](https://pypi.org/project/brazilfiscalreport/) |
| ofxtools | GPL-3.0 | [GitHub](https://github.com/csingley/ofxtools) |
| cnab240 (PyPI) | LGPL | [PyPI](https://pypi.org/project/cnab240/) |

### Inferences
- Stack sugerido no ecossistema do time (Node/TS em GCP): microserviço fiscal em Python (nfelib + erpbrasil.edoc/assinatura/transmissao + signxml, todos MIT/Apache) exposto via API interna para o monólito TS/tRPC.
- O DANFE/DANFSE em PDF deve ser gerado por implementação própria, porque o extra [pdf] do nfelib usa BrazilFiscalReport (LGPL).
- Para boletos e CNAB em Node, avaliar portar ou chamar brcobranca como serviço, ou usar APIs bancárias diretamente.
- Ledger: Blnk ou TigerBeetle (Apache-2.0) para carteira de recebíveis, repasses e saldos de caução. A contabilidade fiscal (plano de contas, ECD) continua sendo modelo próprio.
- Frappe (MIT) pode servir de framework low-code, mas copiar módulos do ERPNext (GPL) contamina o código.
- O suporte a IBS/CBS no nfelib é provável, dado o ritmo de releases em set-out/2026 (2.5.3 → 3.2.0), mas não confirmei o changelog.

### Gaps
- O changelog do nfelib não abriu, então não confirmei qual versão do leiaute RTC (NT 2025.002 v1.51 / NT 2026.002) está nos bindings.
- O brazil-fiscal-client é só transporte SOAP. O suporte a IBS/CBS depende do nfelib.
- O acesso à API do GitHub foi bloqueado no ambiente. A verificação foi feita pelos arquivos raw e pelo PyPI, sem atividade ou stars.
- Não verifiquei a licença da formancehq/ledger: o arquivo LICENSE não foi encontrado no branch main, e o monorepo "stack" tem licença mista.
- Não pesquisei bibliotecas Node/TS de NFS-e nacional ou NF-e com licença MIT.

## Concorrentes comerciais por segmento e faixas de preço

### Takeaway
Os mercados são consolidados por players verticais:

| Segmento | Players |
|---|---|
| Construção | Sienge (Softplan) e UAU (Globaltec, adquirida pela Senior em 2022) |
| Locação | Superlógica (que se fundiu com a Arbo em 2021), Imobzi, Jetimob, Vista e outros |
| Óticas | ssOtica |

Preços públicos são raros. Só o ssOtica tem referência pública (cerca de R$ 260/mês). Sienge e UAU vendem por demonstração.

### Cited Findings
- Senior Sistemas adquiriu a Globaltec (ERP UAU), anúncio em 06/10/2022. Foi a 26ª aquisição da Senior e trouxe mais de 1.000 clientes de construção e 35 mil usuários. Clientes citados: Direcional, Buriti, Toctao — [Baguete](https://www.baguete.com.br/noticias/senior-compra-globaltec)
- Sienge Go (Softplan) é voltado a micro e pequenas construtoras. O preço detalhado é obtido por demonstração — [B2B Stack](https://www.b2bstack.com.br/compare/sienge-go-vs-oracle-netsuite-erp)
- Superlógica e Arbo se fundiram (anúncio em 09/11/2021). A Superlógica tinha mais de 600 mil contratos de locação e mais de 100 mil condomínios na plataforma, e as duas juntas mais de 4.400 imobiliárias parceiras — [Baguete](https://www.baguete.com.br/noticias/superlogica-e-arbo-anunciam-fusao)
- ssOtica a R$ 260/mês — [Capterra](https://www.capterra.com/p/216399/ssOtica/pricing/)

### Inferences
- Posicionamento: nenhum player cobre os três segmentos integrados com consolidação de grupo. O diferencial é ser multi-vertical, com reforma tributária nativa (IBS/CBS, redutor de ajuste, RET), cliente 360 entre negócios (comprador de imóvel → cliente da ótica) e agentes de IA.
- Preço de referência para SaaS por vertical: ótica a partir de cerca de R$ 260/mês por loja. Para imobiliária e construtora, preços sob consulta, com valores de mercado não verificados.

### Gaps
- Não obtive preços públicos de Sienge, UAU, Mega (TOTVS), Superlógica, ImobiBrasil, Imobzi, Jetimob e Vista: os sites não abriram por fetch e a busca não trouxe tabelas.
- Os números da Superlógica são de 2021 e estão desatualizados.
