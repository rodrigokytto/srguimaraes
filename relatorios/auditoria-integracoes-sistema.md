# Auditoria Geral de Conexões e Integrações · Sistema Guimarães & Plataforma Imob_facil

Data da Auditoria: 21 de Novembro de 2026  
Ambiente: Produção (PRD) · Google Cloud Run · [guimaraes.kytto.com.br](https://guimaraes.kytto.com.br)

---

## 1. Resumo Executivo Quantitativo

O sistema conta com um ecossistema de **74 integrações e fontes de dados** mapeadas entre os módulos de Crédito Imobiliário (Corban), Fiscal & Faturamento, Atendimento & Canais, Inteligência Territorial, Construtora e Governança do Grupo:

| Classificação de Natureza | Total | Ativas em PRD | Não Ativas (Aguardando Credencial / Infra) |
| :--- | :---: | :---: | :---: |
| **Integrações Oficiais** (Governo, Bancos, Reguladores, APIs Institucionais) | **43** | **23** | **20** |
| **Integrações Não Oficiais** (Scrapers, Waha/WhatsApp Web, Bibliotecas Open Source) | **31** | **13** | **18** |
| **TOTAL GERAL DO SISTEMA** | **74** | **36 (48,6%)** | **38 (51,4%)** |

---

## 2. O que significa "Não Oficial" no Sistema?

No contexto do sistema Guimarães, uma integração é classificada como **Não Oficial** quando se enquadra em um dos 4 pilares:
1. **Scrapers e Crawlers Web Públicos**: Mecanismos que realizam leitura pública de anúncios em portais imobiliários concorrentes (OLX, Viva Real, ZAP, Imovelweb) para monitorar preços de metro quadrado sem depender de contratos comerciais onerosos.
2. **Conexão WhatsApp Web Independente (Servidor Kytto / Waha)**: Instância autônoma rodando Chromium/Baileys com emparelhamento por QR Code ou Pairing Code, utilizada para entrar no ar imediatamente sem as barreiras e aprovações lentas do Meta Business Manager.
3. **Bases Locais e Feeds Amostrais de Concorrentes**: Amostras de dados de imobiliárias de Tangará da Serra (Bem Mais, Moradda, Potencial, Remax, etc.) estruturadas internamente para alimentar o algoritmo de Precificação AVM.
4. **Bibliotecas Open Source e Infraestrutura Comunitária**: Algoritmos de aprendizado de máquina e utilitários locais (Dedupe, Docling, Qdrant, pgvector, pg-boss, Turf/MapLibre) que operam em código aberto antes ou em paralelo ao uso de APIs proprietárias.

---

## 3. O que significa "Não Ativa" no Sistema?

Uma integração classificada como **Não Ativa** no sistema **não significa que o código está quebrado ou inexistente**. Significa que:
- O módulo, adaptador TypeScript e esquema de banco estão **100% desenvolvidos e testados**;
- No entanto, a ativação final em produção requer um **contrato formal com o provedor**, um **Certificado Digital A1 ICP-Brasil próprio da empresa cliente**, ou **credenciais privadas (API Keys/Tokens)** que devem ser fornecidas pelo administrador da empresa no painel de configurações.

---

## 4. Detalhamento dos 4 Grupos de Integração

### Grupo 1: Integrações Oficiais Ativas (23 no total)
1. **CAIXA SIOPI Habitação**: Transmissão oficial de propostas e esteira de laudo Caixa Aqui.
2. **Open Finance Brasil**: Barramento regulatório BACEN/CMN para consentimento e histórico financeiro.
3. **SERPRO Datavalid**: Biometria facial e prova de vida com validação em bases governamentais da CNH.
4. **BACEN SCR Registrato**: Consulta de endividamento financeiro e risco de crédito (Res. CMN 5.037).
5. **ONR / SERP**: Operador Nacional do Registro de Imóveis para matrícula digital e alienação fiduciária.
6. **FGTS Digital / Caixa**: Consulta e bloqueio de saldo do FGTS para aquisição e amortização SFH.
7. **Quod / Bureau de Crédito**: Score positivo, restrições e pontualidade de pagamentos.
8. **CENSEC / e-Notariado**: Consulta de escrituras públicas, procurações e testamentos na Central Notarial.
9. **TST CNDT**: Certidão Negativa de Débitos Trabalhistas dos vendedores em tempo real.
10. **TJMT PJe Distribuição**: Certidão cível e de execuções fiscais da Comarca de Tangará da Serra.
11. **Tributos Tangará da Serra**: CND Imobiliária de IPTU e apuração eletrônica de guia de ITBI (alíquota 2%).
12. **Receita Federal & PGFN**: Certidão Conjunta da União e situação cadastral do CPF/CNPJ.
13. **CNIB**: Central Nacional de Indisponibilidade de Bens (Provimento CNJ nº 39/2014).
14. **SEFAZ-MT CND Estadual**: Certidão de regularidade fiscal de ICMS, IPVA e Dívida Ativa Estadual.
15. **TRF-1 / JFMT**: Certidões cíveis e criminais da Justiça Federal - Seção Judiciária de Mato Grosso.
16. **CENPROT / IEPTB**: Central Nacional de Protesto de Títulos de Tangará da Serra e de todo o Brasil.
17. **IBGE Agregados**: Consulta pública de dados municipais, demográficos e população de MT.
18. **Banco Central SGS**: Séries temporais oficiais de Selic, IPCA, IGP-M, INCC e TR.
19. **SINAPI MT**: Tabela oficial Caixa/IBGE de insumos, mão de obra e composições da construção civil.
20. **CUB-MT Sinduscon**: Custo Unitário Básico da construção civil para Mato Grosso.
21. **Prefeitura Tangará (Plano Diretor)**: Zoneamento urbanístico oficial, recuos e taxas de ocupação.
22. **SEFAZ-MT Fiscal**: Emissão e cálculo oficial de ICMS-ST e taxas FETHAB.
23. **Sincronização de Sistemas do Grupo**: Barramento corporativo oficial de eventos internos entre Nossa Gente, Ultra e Barbearia Dino.

---

### Grupo 2: Integrações Não Oficiais Ativas (13 no total)
1. **Servidor Kytto / Waha WhatsApp Web**: Instância autônoma de WhatsApp rodando Chromium/Baileys para atendimento imediato via QR Code.
2. **Radar de Mercado OLX**: Scraper de ofertas e valores de venda de imóveis em Tangará da Serra.
3. **Radar de Mercado Viva Real**: Monitoramento público de anúncios e tendências de preço do m².
4. **Radar de Mercado ZAP Imóveis**: Varredura pública de tipologias residenciais e comerciais concorrentes.
5. **Radar de Mercado Imovelweb**: Extração de parâmetros de concorrentes para inteligência de mercado.
6. **Radar de Mercado Chaves na Mão**: Leitura de estoque e prazos de imóveis anunciados.
7. **Acervo Imobiliária Bem Mais TGA**: Base histórica estruturada em JSON para amostragem AVM local.
8. **Acervo Habita Bem Imóveis TGA**: Amostragem de mercado para calibração de modelos preditivos.
9. **Acervo Moradda Imóveis TGA**: Base referencial de precificação de loteamentos e casas em TGA.
10. **Acervo Potencial Imóveis TGA**: Amostra de terrenos e imóveis de médio/alto padrão em TGA.
11. **Acervo RE/MAX Tangará da Serra**: Dados públicos de exclusividades e ticket médio na comarca.
12. **Acervo Versare Imóveis TGA**: Amostragem comercial de locação e venda.
13. **Acervo Vilar Imóveis TGA**: Base histórica para validação cruzada do m² em bairros tradicionais.

---

### Grupo 3: Integrações Oficiais Não Ativas / Homologadas Aguardando Credencial (20 no total)
1. **Meta WhatsApp Cloud API Oficial**: Requer WhatsApp Business Account (WABA) verificada e token da Meta.
2. **Focus NFe API**: Requer contratação de plano corporativo e chave de API para emissão tributária.
3. **Resend Email Transacional**: Requer domínio autenticado com registros SPF/DKIM para disparo de DANFE.
4. **NFS-e Nacional (ADN)**: Requer certificado digital A1 ICP-Brasil e credenciamento na prefeitura/ADN.
5. **NF-e / NFC-e Distribuição DF-e**: Requer certificado digital A1 da empresa emitente para consulta de NSU.
6. **Serpro Consulta CNPJ**: Requer contratação do produto Conecta GOV / Serpro por contrato.
7. **Sicredi / Sicoob / BB Pix & Cobrança**: Requer conta corrente PJ e credenciais de mTLS/OAuth2 bancárias.
8. **Efí Pay (Gerencianet) Pix SDK**: Requer criação de aplicação, mTLS e homologação de webhooks de baixa.
9. **Clicksign / ZapSign**: Requer chave de API de assinatura digital para geração automática de envelopes.
10. **RD Station Marketing & CRM**: Requer aplicativo OAuth registrado e plano ativo.
11. **Google Business / Reviews API**: Requer aprovação de projeto OAuth no Google Cloud e vínculo da ficha da empresa.
12. **FipeZAP / Índices FIPE**: Requer contratação de feed corporativo de séries históricas de locação e venda.
13. **Comprador Inteligente IA**: Requer chave de API LLM corporativa configurada nas variáveis de ambiente.
14. **PNCP (Compras Públicas)**: Requer parametrização de filtros de editais de obras de Tangará da Serra.
15. **Obrasgov.br**: Requer credenciamento para sincronização de medições de convênios federais.
16. **Prefeitura de Tangará (IPTU Dívida Ativa)**: Requer convênio tributário direto para baixa automática de guias.
17. **Câmara Municipal de Tangará da Serra**: Requer API legislativa ativa para acompanhamento de leis urbanísticas.
18. **Laboratórios de Lentes (VCA/DCS)**: Requer convênio eletrônico individual com laboratórios parceiros da ótica.
19. **ERP / PDV de Ótica**: Requer definição do software legado (ex: Milvus, Vixen) e homologação do webhook.
20. **Birôs de Crédito Privados (Serasa Experian)**: Requer contrato de volumetria para relatórios avançados.

---

### Grupo 4: Integrações Não Oficiais Não Ativas / Infraestrutura Opcional (18 no total)
1. **VRSync / Feed Portais**: Formato OpenNavent/ZAP gerado localmente; aguarda contrato com os portais para publicação automática.
2. **Imovelweb XML Feed**: Feed gerado localmente; aguarda credencial de FTP/API da Imovelweb para envio.
3. **Qdrant**: Banco de dados vetorial open source para busca semântica; aguarda instância dedicada.
4. **Docling (IBM Open Source)**: Motor de OCR documental estruturado; operando via fallback de expressões regulares e metadados.
5. **Dedupe.io**: Algoritmo de resolução probabilística de entidades; aguarda treino de base de clientes.
6. **pgvector**: Extensão de busca vetorial híbrida; aguarda ativação no PostgreSQL transacional.
7. **pg-boss**: Gerenciador de filas e background jobs transacionais; opera no barramento direto.
8. **MapLibre GL + Turf.js**: Renderizador de camadas geográficas interativas no navegador.
9. **@brasil-fiscal/nfe**: Biblioteca TypeScript comunitária para geração de XML da SEFAZ.
10. **meta-cloud-api SDK**: Biblioteca comunitária de transporte para a Cloud API da Meta.
11. **ThatOpen BIM Engine**: Visualizador 3D de arquivos IFC de projetos de engenharia.
12. **DHTMLX / Frappe Gantt**: Componente visual de cronograma de obras.
13. **FinOpenPOS**: Biblioteca de referência open source para regras de PDV.
14. **pg-logical-replication**: Captura de alterações de dados (CDC) por replicação lógica.
15. **OpenFeature SDK**: Framework de feature flags para liberação progressiva de funcionalidades.
16. **Promptfoo**: Ferramenta de CI/CD para testes e avaliação quantitativa de prompts de IA.
17. **NATS / Temporal**: Arquitetura de mensageria assíncrona para altíssimo volume transacional.
18. **Acervo Regional Agregado**: Normalizador de feeds imobiliários secundários do estado de MT.
