# GUIMARÃES CONSTRUTORA & ENGENHARIA
## DOSSIÊ TÉCNICO EXECUTIVO: CATÁLOGO NACIONAL DE MATERIAIS, CUB 27 UFs, CPUS ANALÍTICAS E LOGÍSTICA/DIFAL

---

**Empresa:** Guimarães Construtora & Engenharia  
**Slogan Corporativo:** *"Solidez que constrói. Confiança que realiza."*  
**Domínio de Produção:** [https://guimaraes.kytto.com.br](https://guimaraes.kytto.com.br)  
**Ambiente:** Google Cloud Run v2 (Produção) | DNS: Registro.br  
**Data de Emissão:** Dezembro de 2026  
**Versão do Sistema:** v1.5.0 - Módulo Nacional de Suprimentos & Engenharia Civil  

---

## 1. SUMÁRIO EXECUTIVO

O presente Dossiê Técnico consolida a evolução completa do núcleo de engenharia, suprimentos e orçamentação da **Guimarães Construtora**. Atendendo à diretriz de expansão e rigor técnico para empreendimentos verticais e horizontais em todo o território nacional, a plataforma corporativa foi equipada com uma infraestrutura analítica de insumos da construção civil abrangendo:

1. **Cobertura Nacional Integral (27 Unidades Federativas):** Banco de dados oficial do Custo Unitário Básico (CUB/m² - Lei Federal 4.591/64 e ABNT NBR 12.721) atualizado para todos os estados brasileiros e o Distrito Federal.
2. **Banco de Composições de Preços Unitários (CPUs Analíticas):** Mais de 40 composições detalhadas para fundações profundas, superestruturas de concreto armado e protendido, alvenarias estruturais, sistemas em drywall acústico, tubulações prediais de água quente/fria, redes de combate a incêndio, média/baixa tensão e acabamentos de alto padrão.
3. **Rede de Grandes Indústrias Homologadas:** Mapeamento das principais fabricantes nacionais (Gerdau, ArcelorMittal, Votorantim, Tigre, Deca/Dexco, Portobello, Suvinil, WEG, Placo Saint-Gobain), com critérios de qualificação PBQP-H Nível A, ISO 9001 e políticas de faturamento direto da usina.
4. **Motor de Engenharia Logística e Tributária (DIFAL):** Simulador paramétrico que calcula o custo total de aquisição (TCO), confrontando alíquotas interestaduais de ICMS (7% e 12%), alíquotas internas de destino (17% a 22%), cálculo do DIFAL (EC 87/2015 e LC 190/2022), frete por rota e peso, emitindo a recomendação executiva de compra (Fábrica vs. Fornecedor Local).
5. **Identidade Visual e Governança:** Consolidação definitiva da marca Guimarães Construtora (símbolo oficial dos quatro meandros concêntricos laranjas, Azul Marinho #0F172A e Laranja Primário #EA580C / Secundário #C2410C), com erradicação total de marcas legadas e foco exclusivo em Incorporação e Construção Civil (sem locação).

---

## 2. ARQUITETURA DE DADOS E NORMAS TÉCNICAS APLICADAS

A parametrização do sistema observa rigorosamente a legislação brasileira e o arcabouço normativo da ABNT:

- **ABNT NBR 12.721:** Avaliação de custos unitários de construção para incorporação imobiliária e outras disposições para condomínios edilícios. Determina a formação do CUB e a padronização dos projetos-padrão (R-1, PP-4, R-8, R-16, PIS, RP1Q, CAL-8, CSL-8, CSL-16, GI).
- **ABNT NBR 6118:** Projeto de estruturas de concreto — Procedimento. Balizamento das taxas de armadura (kg/m³ de concreto) para classes de agressividade ambiental (CAA I a IV) e dosagens de concreto usinado estrutural (C25 a C50).
- **ABNT NBR 15575:** Edificações habitacionais — Desempenho. Requisitos de segurança estrutural, estanqueidade à água, desempenho térmico e isolamento acústico para divisórias e fachadas.
- **ABNT NBR 5410 / NBR 14039:** Instalações elétricas de baixa e média tensão.
- **Lei Federal nº 4.591/1964 (Art. 54):** Obrigatoriedade da apuração e divulgação mensal dos custos unitários da construção civil pelos Sindicatos da Indústria da Construção Civil (Sinduscon).

---

## 3. BANCO CUB NACIONAL: TABELA COMPARATIVA DAS 27 UFs

A tabela a seguir apresenta os índices médios de referência do CUB/m² (Padrão Normal - R-8N / R-16N) parametrizados no sistema da Guimarães Construtora, correlacionados aos fatores logísticos e alíquotas internas de ICMS:

| UF | Região | CUB Médio Padrão Normal (R$/m²) | Alíquota ICMS (%) | Fator Logístico vs. SP | Sinduscon de Referência |
|:---:|:---:|:---:|:---:|:---:|:---:|
| **SP** | Sudeste | R$ 2.045,80 | 18,0% | 0.98 | Sinduscon-SP |
| **RJ** | Sudeste | R$ 2.180,50 | 20,0% | 1.03 | Sinduscon-Rio |
| **MG** | Sudeste | R$ 2.010,20 | 18,0% | 0.99 | Sinduscon-MG |
| **ES** | Sudeste | R$ 2.085,40 | 17,0% | 1.01 | Sinduscon-ES |
| **PR** | Sul | R$ 1.995,60 | 19,5% | 0.97 | Sinduscon-PR |
| **SC** | Sul | R$ 2.030,10 | 17,0% | 0.99 | Sinduscon-SC |
| **RS** | Sul | R$ 2.090,40 | 17,0% | 1.02 | Sinduscon-RS |
| **DF** | Centro-Oeste | R$ 2.150,70 | 20,0% | 1.04 | Sinduscon-DF |
| **GO** | Centro-Oeste | R$ 2.075,30 | 19,0% | 1.02 | Sinduscon-GO |
| **MT** | Centro-Oeste | R$ 2.240,60 | 17,0% | 1.08 | Sinduscon-MT |
| **MS** | Centro-Oeste | R$ 2.130,90 | 17,0% | 1.05 | Sinduscon-MS |
| **BA** | Nordeste | R$ 2.065,40 | 20,5% | 1.01 | Sinduscon-BA |
| **PE** | Nordeste | R$ 2.095,80 | 20,5% | 1.02 | Sinduscon-PE |
| **CE** | Nordeste | R$ 2.110,30 | 20,0% | 1.03 | Sinduscon-CE |
| **RN** | Nordeste | R$ 2.125,50 | 18,0% | 1.04 | Sinduscon-RN |
| **PB** | Nordeste | R$ 2.105,20 | 18,0% | 1.03 | Sinduscon-PB |
| **AL** | Nordeste | R$ 2.140,70 | 19,0% | 1.05 | Sinduscon-AL |
| **SE** | Nordeste | R$ 2.120,10 | 19,0% | 1.04 | Sinduscon-SE |
| **PI** | Nordeste | R$ 2.170,40 | 21,0% | 1.06 | Sinduscon-PI |
| **MA** | Nordeste | R$ 2.195,60 | 22,0% | 1.07 | Sinduscon-MA |
| **PA** | Norte | R$ 2.290,50 | 19,0% | 1.12 | Sinduscon-PA |
| **AM** | Norte | R$ 2.360,80 | 20,0% | 1.15 | Sinduscon-AM |
| **RO** | Norte | R$ 2.235,10 | 19,5% | 1.09 | Sinduscon-RO |
| **TO** | Norte | R$ 2.180,30 | 20,0% | 1.06 | Sinduscon-TO |
| **AC** | Norte | R$ 2.410,20 | 19,0% | 1.18 | Sinduscon-AC |
| **AP** | Norte | R$ 2.385,60 | 18,0% | 1.16 | Sinduscon-AP |
| **RR** | Norte | R$ 2.450,00 | 20,0% | 1.20 | Sinduscon-RR |

### Estrutura de Decomposição do CUB (R-8N Médio Brasil):
- **Materiais de Construção:** 53,8%
- **Mão de Obra e Encargos Sociais:** 41,2%
- **Equipamentos e Ferramental:** 3,4%
- **Despesas Administrativas de Canteiro:** 1,6%

---

## 4. MATRIZ DE COMPOSIÇÕES DE PREÇOS UNITÁRIOS (CPUS)

O módulo analítico da Guimarães Construtora integra mais de 40 composições detalhadas para os principais subsistemas de obras verticais e loteamentos. A seguir, destacam-se composições analíticas de alta relevância:

### 4.1. Superestrutura: Concreto Usinado fck 35 MPa Bombeado com Lançamento e Cura
- **Código:** CPU-STR-001  
- **Unidade:** m³  
- **Custo Base (Sem BDI):** R$ 515,60  
- **Custo com BDI (22,5%):** R$ 631,61  
- **Insumos Analíticos:**
  - Concreto dosado em central fck=35 MPa brita 1: 1,03 m³ (consumo com perda técnica de 3%)
  - Bomba de concreto lança telescópica (aluguel/serviço): 1,00 m³
  - Vibrador de imersão com mangote 45mm: 0,35 h
  - Pedreiro de estruturas: 1,20 h
  - Servente de obras: 2,50 h
  - Agente de cura química para lajes: 0,25 kg

### 4.2. Armadura de Aço CA-50 em Estruturas de Concreto (Corte, Dobra e Montagem)
- **Código:** CPU-STR-003  
- **Unidade:** kg  
- **Custo Base (Sem BDI):** R$ 13,85  
- **Custo com BDI (22,5%):** R$ 16,97  
- **Insumos Analíticos:**
  - Aço CA-50 barras retas Gerdau/ArcelorMittal: 1,08 kg (perda de pontas de 8%)
  - Arame recozido 18 BWG: 0,025 kg
  - Espaçador plástico tipo torre/garra (cobrimento 30mm): 2,00 un
  - Armador especializado: 0,085 h
  - Ajudante de armador: 0,085 h

### 4.3. Laje Maciça Protendida com Cordoalhas Engraxadas Não Aderentes
- **Código:** CPU-STR-005  
- **Unidade:** m²  
- **Custo Base (Sem BDI):** R$ 168,40  
- **Custo com BDI (22,5%):** R$ 206,29  
- **Insumos Analíticos:**
  - Cordoalha de aço de 7 fios Ø 12,7mm engraxada e plastificada: 4,20 kg
  - Ancoragem ativa monofilamento com placa e cunha bipartida: 0,15 un
  - Operação de protensão hidráulica com macaco de tração: 0,15 un
  - Tubo de polietileno corrugado: 1,20 m
  - Montador de protensão / operador: 0,45 h

### 4.4. Alvenaria de Vedação em Blocos Cerâmicos Furados 14x19x39 cm
- **Código:** CPU-ALV-002  
- **Unidade:** m²  
- **Custo Base (Sem BDI):** R$ 68,90  
- **Custo com BDI (22,5%):** R$ 84,40  
- **Insumos Analíticos:**
  - Bloco cerâmico vazado 14x19x39 cm: 13,50 un
  - Argamassa de assentamento industrializada: 16,80 kg
  - Tela de amarração eletrossoldada galvanizada 10x50 cm: 0,60 un
  - Pedreiro: 0,70 h
  - Servente: 0,65 h

### 4.5. Divisória em Drywall Placa Dupla com Lã de Vidro Acústica (NBR 15575)
- **Código:** CPU-DRY-002  
- **Unidade:** m²  
- **Custo Base (Sem BDI):** R$ 124,50  
- **Custo com BDI (22,5%):** R$ 152,51  
- **Insumos Analíticos:**
  - Placa de gesso acartonado ST 12,5mm Placo/Knauf (2 faces duplas): 4,15 m²
  - Guia metálica 70mm galvanizada: 0,90 m
  - Montante metálico 70mm galvanizado: 2,10 m
  - Lã de vidro acústica espessura 50mm (densidade 14 kg/m³): 1,05 m²
  - Parafusos autobrocantes, fita microperfurada e massa de junta: 1,00 cj
  - Instalador de drywall especializado: 0,85 h

### 4.6. Tubulação em PPR Termofusão PN 25 Ø 32mm para Água Quente
- **Código:** CPU-HID-002  
- **Unidade:** m  
- **Custo Base (Sem BDI):** R$ 42,70  
- **Custo com BDI (22,5%):** R$ 52,31  
- **Insumos Analíticos:**
  - Tubo PPR PN 25 Tigre/Amanco Ø 32mm barra de 3m: 1,05 m
  - Conexões e curvas PPR termofusão (taxa rateada): 0,35 un
  - Abraçadeira tipo gota galvanizada com parafuso e bucha: 1,20 un
  - Encanador industrial / predial: 0,40 h
  - Ajudante de encanador: 0,40 h

---

## 5. REDE DE GRANDES INDÚSTRIAS HOMOLOGADAS

A plataforma gerencia o ecossistema de fornecedores com rastreabilidade total:

1. **Gerdau Aços Longos S.A.:** Vergalhões CA-50/CA-60, telas soldadas nervuradas e perfis estruturais. Homologação NBR 7480. Modalidade: Cargas fechadas direto da usina (Laminador Araçariguama/SP e Cosigua/RJ). Lead time: 10 a 15 dias. MOQ: 12 toneladas.
2. **ArcelorMittal Brasil:** Aço cortado e dobrado em central, cordoalhas para protensão não aderente e armaduras industriais. Lead time: 12 dias. MOQ: 10 toneladas.
3. **Votorantim Cimentos:** Cimento ensacado e a granel (CP-II-F-32, CP-IV-32 e CP-V-ARI Alta Resistência Inicial), argamassas colantes Votomassa. Lead time: 3 a 5 dias. MOQ: 14 toneladas (truck/carreta).
4. **Tigre Tubos e Conexões:** Tubos e conexões de PVC esgoto série reforçada, PPR termofusão termoplástico e caixas de gordura/sifão. Faturamento direto e distribuidores. Lead time: 5 a 8 dias.
5. **Deca / Dexco:** Louças sanitárias economizadoras de água, torneiras com sensor antivandalismo e válvulas de descarga Hydra Plus. Lead time: 15 dias.
6. **Portobello Grupo:** Porcelanatos técnicos e esmaltados grandes formatos (80x80cm até 120x120cm), lastras cerâmicas. Lead time: 20 dias. MOQ: 250 m².
7. **Suvinil Tintas (BASF):** Tintas acrílicas laváveis foscas e acetinadas, fundos preparadores e texturas hidro-repelentes para fachadas. Lead time: 4 a 7 dias.
8. **WEG Motores e Automação:** Painéis elétricos TGBT, disjuntores em caixa moldada, inversores solares e barramentos blindados. Lead time: 25 dias.
9. **Placo Saint-Gobain:** Chapas de gesso para drywall standard (ST), resistente à umidade (RU) e resistente ao fogo (RF), perfis de aço galvanizado estrutural. Lead time: 7 dias. MOQ: 400 m².

---

## 6. SIMULADOR DE LOGÍSTICA E DIFAL (DIFERENCIAL DE ALÍQUOTAS)

O simulador paramétrico integrado soluciona uma das maiores dores das construtoras no Brasil: a viabilidade de compra de grandes volumes diretamente das usinas situadas no Sudeste/Sul para obras no Centro-Oeste, Norte ou Nordeste.

### Formulação do DIFAL (LC 190/2022 e EC 87/2015):
$$\text{Base de Cálculo} = \text{Valor da Operação}$$
$$\text{Alíquota Interestadual} = \begin{cases} 7\%, & \text{se Origem Sul/Sudeste (exceto ES) e Destino Norte/Nordeste/CO/ES} \\ 12\%, & \text{demais operações interestaduais} \end{cases}$$
$$\Delta \text{ICMS (DIFAL \%)} = \text{Alíquota Interna UF Destino} - \text{Alíquota Interestadual}$$
$$\text{Valor do DIFAL (R\$)} = \text{Base de Cálculo} \times \Delta \text{ICMS}$$

### Matriz de Decisão Automatizada:
O algoritmo calcula:
$$\text{Custo Total Usina} = \text{Valor dos Materiais} + \text{Frete Rodoviário Rota} + \text{DIFAL a Recolher}$$
$$\text{Custo Total Local} = \text{Cotação no Fornecedor Local da UF da Obra}$$
$$\text{Economia Líquida (R\$)} = \text{Custo Total Local} - \text{Custo Total Usina}$$

Se a economia líquida for positiva e superior a 5%, o sistema emite a recomendação: **"COMPRA DIRETA DA USINA RECOMENDADA COM ECONOMIA LÍQUIDA"**. Caso contrário, ou caso o lead time de entrega inviabilize o cronograma crítico da obra, a recomendação prioriza o **"COMÉRCIO LOCAL / DISTRIBUIDOR REGIONAL"**.

---

## 7. INTEGRAÇÃO VISUAL NA PLATAFORMA E APIS

A interface de suprimentos da Guimarães Construtora foi estruturada em 5 abas interativas no módulo de Engenharia:
1. **Aba 1 - Catálogo de Insumos com Fatores Regionais:** Mais de 60 insumos com busca em tempo real, filtros por categoria, marca homologada e seleção das 27 UFs.
2. **Aba 2 - CUB Oficial 27 UFs & Simulador Paramétrico:** Painel com cartões comparativos de CUB por estado e simulador instantâneo com BDI personalizável.
3. **Aba 3 - CPUs Analíticas Detalhadas:** Visualização expansível de composições de preços unitários com breakdown de mão de obra e insumos.
4. **Aba 4 - Indústrias Homologadas a Nível Brasil:** Matriz de fornecedores com certificados de qualidade, capacidade e canais de contato.
5. **Aba 5 - Simulador Logístico & DIFAL:** Calculadora interativa de frete rodoviário, diferencial de alíquotas interestadual e recomendação de compra.

### Endpoints REST Expostos na API Fastify:
- `GET /api/construtora/catalogo-brasil?uf=SP&termo=aco`
- `GET /api/construtora/cub-brasil?uf=MT`
- `GET /api/construtora/cpus-analiticas?bdi=22.5`
- `GET /api/construtora/fornecedores-nacionais`
- `POST /api/construtora/simulador-logistica-difal` (payload com UF de origem, destino, peso em toneladas, cotações de fábrica e local).

---

## 8. DEPLOY EM PRODUÇÃO E STATUS DE CONECTIVIDADE

- **Endereço Oficial:** [https://guimaraes.kytto.com.br](https://guimaraes.kytto.com.br)
- **Infraestrutura:** Google Cloud Platform (GCP) Cloud Run v2 (Serviço `guimaraes-teste-01076-nex`, us-central1)
- **Roteamento DNS:** Registro.br via registro CNAME `guimaraes.kytto.com.br -> ghs.googlehosted.com`
- **Controle de Versão:** Repositórios Git sincronizados (`rodrigokytto/srguimaraes.git` e `rrodrigogon-byte/Imob_facil.git`)
- **Qualidade de Código:** 21 de 21 pacotes monorepo validados com zero erros de compilação TypeScript e bundle Vite otimizado.

---
*Dossiê elaborado pela Diretoria de Engenharia e Tecnologia da Guimarães Construtora & Engenharia.*
