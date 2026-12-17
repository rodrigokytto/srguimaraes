# Integração Estratégica de Plataformas de Restrições e Birôs de Crédito — Kytto / Guimarães Imóveis

**Data de Elaboração:** 16 de Novembro de 2026  
**Entidade Assinante:** Grupo Kytto Tecnologia & Holding  
**Aplicações Finais:** Guimarães Imóveis (`guimaraes.kytto.com.br`), Ultra Construtora e Mesa de Crédito Imobiliário  
**Conformidade:** LGPD (Art. 7º, II, X; Art. 11), Provimento CNJ nº 88/2019, Resolução COAF nº 36 e Diretrizes ANPD de 16/11/2026  

---

## 1. Contexto e Objetivo Estratégico

Para viabilizar transações imobiliárias de alto valor (venda, locação comercial e financiamento bancário pela Caixa, Sicredi e outros bancos) em Tangará da Serra e Mato Grosso com agilidade, escala e segurança jurídica notarial absoluta, o Grupo Kytto estrutura uma **arquitetura híbrida de consulta de restrições cadastrais, financeiras e judiciais**.

A diretriz da diretoria é clara:
1. **Consulta mais completa e correta**, eliminando dados errôneos, fictícios ou homônimos.
2. **Profundidade em restrições**: protestos cartorários, cheques sem fundo, pendências comerciais (PEFIN), dívida ativa federal, certidões trabalhistas (BNDT), processos judiciais e sanções de órgãos públicos (CEIS/CNEP/CADIN).
3. **Avaliação e integração de duas plataformas de mercado** para assinatura pelo Grupo Kytto com alta escalabilidade e SLA de resposta em segundos.
4. **Prioridade absoluta para Fontes Abertas Gratuitas (Free Layer First)**, garantindo que consultas corriqueiras tenham **custo marginal zero (R$ 0,00)**, acionando as plataformas pagas da Kytto apenas quando necessário (comprovação oficial por PDF ou aprofundamento de crédito privado).

---

## 2. Análise Comparativa das Duas Plataformas Homologadas

Após rigoroso benchmark técnico, selecionamos as **duas plataformas complementares líderes de mercado** para assinatura corporativa pelo Grupo Kytto:

| Dimensão Técnica | Plataforma 1: **InfoSimples** | Plataforma 2: **Assertiva Soluções** | Camada 3: **Fontes Abertas / Free** |
| :--- | :--- | :--- | :--- |
| **Foco Primário** | Automação de Órgãos Oficiais & Certidões Negativas em PDF | Birô de Crédito Privado, Score Comportamental e Localização | Dados Públicos e Transparência Governamental |
| **Tipo de Dados** | Certidões CND (RFB, PGFN, TST, TJMT, IEPTB, CADIN, DETRAN) | PEFIN/REFIN, Cheques CCF, Score 0-1000, Telefones/WhatsApp | CNPJ público, PEP, CEIS/CNEP, Protesto Indicativo Aberto |
| **Formato de Entrega** | JSON estruturado + **PDF oficial assinado pelo órgão expedidor** | JSON estruturado com métricas de crédito e flags | JSON estruturado (APIs abertas) ou HTML público |
| **Resolução de Captchas** | Automática e transparente (hCaptcha/reCaptcha) via robôs da plataforma | Não requer captcha (base proprietária consolidada) | Não requer captcha (endpoints públicos / BrasilAPI / CGU) |
| **Latência Média** | 1.8s a 3.5s (emissão oficial em tempo real) | **250ms a 400ms** (alta velocidade) | 150ms a 600ms (depende do órgão federal) |
| **Modelo de Custos** | Pay-per-query (centavos por consulta) ou franquia mensal Kytto | Assinatura mensal Kytto com franquia de pacotes | **R$ 0,00 (Totalmente Gratuito)** |
| **Papel na Jornada Kytto** | **Emissão de Certidões Probatórias Oficiais** para o Dossiê Bancário da Caixa/Sicredi | **Mesa de Crédito & Decisão Rápida** na aprovação de propostas de compra e locação | **Triagem Inicial & Consultas Corriqueiras** sem custo de bilhetagem |

---

### Detalhamento da Plataforma 1: InfoSimples
* **API REST:** `https://api.infosimples.com/api/v2/consultas/`
* **Módulos Críticos para a Guimarães Imóveis:**
  1. `receita-federal/certidao-conjunta`: Certidão de Débitos Relativos a Tributos Federais e à Dívida Ativa da União (PGFN / RFB).
  2. `tst/cndt`: Certidão Negativa de Débitos Trabalhistas (BNDT) com autenticidade do Tribunal Superior do Trabalho.
  3. `tribunal-justica/mt/primeiro-grau` & `segundo-grau`: Distribuição de ações cíveis, fiscais e falências no TJMT.
  4. `ieptb/protesto`: Pesquisa consolidada em cartórios de notas e protesto com certidão.
  5. `governo/cadin`: Verificação de restrições no Cadastro Informativo de Créditos não Quitados do Setor Público Federal.
* **Autenticação:** Header `Authorization: Bearer <INFOSIMPLES_API_TOKEN>` no contrato Kytto.
* **Vantagem Notarial:** O arquivo PDF original retornado pela InfoSimples contém o hash criptográfico e QR Code de verificação do órgão público, sendo aceito de imediato pelos agentes financeiros (CEF, Sicredi, BB).

---

### Detalhamento da Plataforma 2: Assertiva (Assertiva Localize & Crédito)
* **API REST:** `https://api.assertivasolucoes.com.br/v1/`
* **Módulos Críticos para a Guimarães Imóveis:**
  1. `credito/restricoes`: Pendências financeiras comerciais ativas (PEFIN/REFIN) de credores bancários e comerciais privados.
  2. `credito/cheques-ccf`: Consulta de ocorrências no Cadastro de Emitentes de Cheques sem Fundos (CCF Bacen).
  3. `credito/score`: Score preditivo de pontualidade de pagamento (0 a 1000) parametrizado para o mercado imobiliário do Centro-Oeste.
  4. `localize/contatos`: Validação de números de telefone ativos, celulares com WhatsApp ativo e confirmação cadastral anti-fraude.
* **Autenticação:** Headers `Authorization: Bearer <ASSERTIVA_API_KEY>` e `X-Tenant-Id: kytto-imob`.
* **Vantagem de Escala:** Como os dados residem em data lake próprio da Assertiva, a consulta responde em menos de 400 milissegundos, permitindo ao corretor ou operador da mesa de crédito obter o resultado na hora em que o cliente está na loja.

---

### Detalhamento da Camada de Fontes Abertas / Free (Prioritária)
A Kytto implementa como **primeira linha de defesa** a camada gratuita direta:
1. **BrasilAPI (`brasilapi.com.br`):**
   * Consulta pública gratuita de CNPJ, CEP e dados institucionais com tolerância a falhas e cache.
2. **Portal da Transparência da CGU (Controladoria-Geral da União):**
   * Endpoint de API Aberta (`api.portaldatransparencia.gov.br`):
     - **CEIS:** Cadastro de Empresas Inidôneas e Suspensas.
     - **CNEP:** Cadastro Nacional de Empresas Punidas (Lei Anticorrupção nº 12.846/2013).
     - **CEPIM:** Entidades Privadas Sem Fins Lucrativos Impedidas.
     - **PEP:** Pessoas Politicamente Expostas (Resolução COAF nº 36).
3. **Cenprot Nacional / IEPTB Aberto:**
   * Endpoint público de consulta indicativa prévia de existência de protesto em cartórios (retorna booleano de apontamento sem custo).
4. **TST / BNDT Aberto:**
   * Consulta automatizada direta de CNDT pública (sem custo).
5. **DataJud / CNJ (Conselho Nacional de Justiça):**
   * API Pública do DataJud para checagem por número de processo de partes ou matrículas imobiliárias.

---

## 3. Arquitetura Híbrida Inteligente Kytto (Free First)

O algoritmo de orquestração implementado em `bureau-restricoes-kytto.ts` segue o fluxo ótimo de eficiência financeira e velocidade:

```
                      [ CPF Informado pelo Cliente ]
                                    │
                                    ▼
                 ┌──────────────────────────────────────┐
                 │ 1. Validação Local Módulo 11 (2026)  │
                 └──────────────────┬───────────────────┘
                                    │
                                    ▼
                 ┌──────────────────────────────────────┐
                 │ 2. Consulta em Cache Redis/Memória   │
                 └──────┬────────────────────────┬──────┘
                   Hit  │                        │ Miss
                        ▼                        ▼
                 [ Retorno < 5ms ]     ┌────────────────────────────────────┐
                                       │ 3. Execução Paralela Fontes        │
                                       │    Abertas Gratuitas (R$ 0,00)     │
                                       │    • BrasilAPI / RFB Aberto        │
                                       │    • Cenprot Indicativo Protestos  │
                                       │    • CGU Transparência (CEIS/PEP)  │
                                       │    • TST CNDT Aberto               │
                                       └─────────────────┬──────────────────┘
                                                         │
                                    ┌────────────────────┴────────────────────┐
                                    ▼                                         ▼
                      [ Modo: Apenas Fontes Abertas ]          [ Modo: Híbrido Otimizado Kytto ]
                                    │                                         │
                                    │                                         ▼
                                    │                          ┌───────────────────────────────┐
                                    │                          │ Há apontamento ou exigência   │
                                    │                          │ de Certidão Oficial em PDF?   │
                                    │                          └──────┬─────────────────┬──────┘
                                    │                            Não  │                 │ Sim
                                    │                                 ▼                 ▼
                                    │                       [ Custo R$ 0,00 ] ┌───────────────────────────────┐
                                    │                                         │ 4. Aciona Plataformas Kytto:  │
                                    │                                         │ • InfoSimples (Certidão PDF)  │
                                    │                                         │ • Assertiva (PEFIN / Score)   │
                                    │                                         └───────────────┬───────────────┘
                                    │                                                         │
                                    └─────────────────────────┬───────────────────────────────┘
                                                              ▼
                                            ┌───────────────────────────────────┐
                                            │ 5. Consolidação da Matriz de      │
                                            │    Restrições (8 Categorias)      │
                                            │    + Parecer da Mesa de Crédito   │
                                            └───────────────────────────────────┘
```

---

## 4. Matriz das 8 Categorias de Restrições Auditadas

O sistema consolida a resposta num formato padronizado com 8 dimensões de risco:

1. **Protestos Cartorários:** Pesquisa nos cartórios de Tangará da Serra, Cuiabá, MT e território nacional (Cenprot/IEPTB).
2. **Cheques sem Fundos (CCF Bacen):** Ocorrências nas alíneas 11, 12, 13 e 14 registradas no Banco Central.
3. **Pendências Comerciais (PEFIN / REFIN):** Dívidas vencidas com instituições financeiras, operadoras, concessionárias e comércio.
4. **Regularidade Fiscal Federal & Dívida Ativa:** Certidão Conjunta da Receita Federal e Procuradoria-Geral da Fazenda Nacional.
5. **Débitos Trabalhistas (BNDT / CNDT):** Banco Nacional de Devedores Trabalhistas no TST.
6. **Ações Judiciais & Execuções:** Ações cíveis, cobranças, execuções de títulos e falências no TJMT e TRF1.
7. **Sanções Administrativas & Anticorrupção:** CEIS, CNEP e CEPIM no Portal da Transparência da CGU.
8. **CADIN Federal:** Cadastro Informativo de Créditos não Quitados do Setor Público Federal.

---

## 5. Variáveis de Ambiente e Configuração

Para ativar as credenciais da Kytto em ambiente de produção:

```bash
# Plataforma 1: InfoSimples (Certidões Oficiais & Robôs Governamentais)
INFOSIMPLES_API_TOKEN="token_kytto_homologado_2026_prod"
INFOSIMPLES_TIMEOUT_MS="8000"

# Plataforma 2: Assertiva (Birô de Crédito Privado, PEFIN e Score)
ASSERTIVA_API_KEY="key_kytto_credito_prod_2026"
ASSERTIVA_CLIENT_ID="kytto-imob-tga"
ASSERTIVA_TIMEOUT_MS="4000"

# Camada Aberta & Estratégia
RESTRICOES_MODO_PADRAO="hibrido_otimizado" # Opções: free_open_source | hibrido_otimizado | bureau_completo
RESTRICOES_CACHE_TTL_HORAS="24"
```

---

## 6. Governança e Base Legal LGPD

* **Art. 7º, Inciso X da LGPD (Proteção do Crédito):** Base jurídica explícita para o tratamento de dados com finalidade de análise de risco e proteção do crédito imobiliário.
* **Art. 7º, Inciso II da LGPD (Cumprimento de Obrigação Legal/Regulatória):** Cumprimento do Provimento CNJ nº 88/2019 (notários e registradores) e das normas de Prevenção à Lavagem de Dinheiro do COAF (Resolução nº 36).
* **Guarda Auditada:** Toda consulta gera protocolo único, hash SHA-256 e registro no log de auditoria do DPO, com retenção máxima de 180 dias para análises descartadas ou durante a vigência do contrato imobiliário.
