# MANUAL MESTRE OPERACIONAL
## Captação de Imóveis, Preenchimento Completo das Fichas Oficiais e Ciclo de Assinatura 100% Digital
**Guimarães Imóveis · Tangará da Serra / MT**  
*Rayanna Rodrigues Casagrande e Cia Ltda · CRECI/MT J 6949 · CNPJ 07.804.150/0001-05*  
*Sede: Rua Antônio Hortolani, nº 581 – W, Centro, Tangará da Serra – MT, CEP 78.300-000*  
*Plataforma Corporativa: https://guimaraes.kytto.com.br*

---

## 1. APRESENTAÇÃO INSTITUCIONAL & DIRETRIZES GERAIS

Este **Manual Mestre Operacional** estabelece o procedimento padrão obrigatório para toda a equipe de corretores, captadores, atendentes e gestores da **Guimarães Imóveis**. 

### 1.1. O Fim do Papel e das Pastas Desestruturadas
Historicamente, o processo imobiliário dependia de formulários impressos de papel, fichas carbonadas, pastas físicas de arquivo e pastas descentralizadas no Google Drive. Esse modelo gerava:
* Extravio de dados e certidões;
* Risco de anotações ilegíveis de números de Unidades Consumidoras (ENERGISA e SAMAE);
* Morosidade no fechamento de negócios devido à dependência de deslocamento para coleta de assinaturas físicas e reconhecimento de firma em cartório;
* Vulnerabilidade jurídica quanto à proteção de dados e regras de exclusividade.

### 1.2. A Nova Operação 100% Digital no GCP Cloud Run
A plataforma digital da Guimarães Imóveis substitui integralmente a papelada física. O corretor realiza todo o atendimento, levantamento cadastral, vistoria, emissão de autorizações e coleta de assinaturas na tela do tablet, smartphone ou computador, com respaldo da **Medida Provisória nº 2.200-2/2001** e da **Lei Federal nº 14.063/2020** (Assinatura Eletrônica Avançada).

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        FLUXO INTEGRADO DA OPERAÇÃO DIGITAL                            │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬────────────────┤
│ 1. Captação     │ 2. Dossiê       │ 3. Fichas A4    │ 4. Minuta       │ 5. Assinatura  │
│ e Escolha       │ do Imóvel       │ Oficiais        │ Contratual      │ Digital        │
│ • Dados gerais  │ • Proprietário  │ • Checklist     │ • Central de    │ • Link Whats   │
│ • Tipo e valor  │ • Matrícula 1º  │ • Autorização   │   Contratos     │ • Código OTP   │
│ • Nº de Chave   │ • ENERGISA/SAMAE│   5% ou 10%/50% │ • Guardrails    │ • Hash SHA-256 │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴────────────────┘
```

---

## 2. ETAPA 1: INÍCIO DA CAPTAÇÃO & DADOS GERAIS DO IMÓVEL

O corretor inicia a captação acessando o painel de cadastro do acervo:  
**URL Direta:** [https://guimaraes.kytto.com.br/plataforma/imoveis/novo](https://guimaraes.kytto.com.br/plataforma/imoveis/novo)

![Etapa 1 - Cadastro de Imóvel e Dados Gerais](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/01_novo_imovel_anuncio_dados_gerais.png)

### 2.1. Como Preencher a Aba "1. Anúncio & Dados Gerais"

| Campo da Tela | Instrução Detalhada de Preenchimento | Exemplo Prático |
| :--- | :--- | :--- |
| **Finalidade** | Selecionar se o imóvel será trabalhado para **Venda** ou **Locação**. Se o cliente aceita ambas as modalidades, cadastra-se inicialmente a prioritária e ativa-se o flag de locação mista. | `Venda` ou `Locação` |
| **Tipo do Imóvel** | Escolher a tipologia construtiva exata no menu suspenso. | `Casa Residencial`, `Apartamento`, `Terreno Urbano`, `Chácara`, `Barracão Comercial` |
| **Código Site / Acervo** | Código de referência do imóvel para divulgação e busca rápida no portal da Guimarães. | `CA-1042`, `AP-305`, `TR-88` |
| **Identificador da Chave** | Número do gancho no claviculário físico da recepção da imobiliária. Fundamental para a equipe de locação e visitas localizar a chave imediatamente. | `Chave nº 47` ou `Claviculário B-12` |
| **Preço Pretendido / Aluguel** | Valor nominal solicitado pelo proprietário. Não usar centavos caso seja valor redondo. | `R$ 450.000,00` ou `R$ 2.200,00/mês` |
| **Endereço Completo** | Logradouro, número predial e complemento (se houver). | `Rua Antônio Hortolani, nº 663-W` |
| **Bairro & Cidade** | Selecionar o bairro oficial de Tangará da Serra. A comarca padrão é sempre Tangará da Serra/MT. | `Centro`, `Jardim Europa`, `Tarumã`, `Vila Alta` |

---

## 3. ETAPA 2: DOSSIÊ DE PROPRIETÁRIOS & DOCUMENTAÇÃO UNIFICADA

Clique na aba superior **"2. Proprietários, Documentos & Arquivos (Aba Única)"**. Esta aba centraliza o vínculo do titular no CRM e as certidões necessárias para a segurança jurídica da negociação.

![Etapa 2 - Dossiê Unificado de Proprietários](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/02_aba_proprietarios_documentos_painel.png)

### 3.1. Vinculação com o CRM Cliente 360
* No campo **"Pessoa Vinculada no CRM Cliente 360"**, comece a digitar o nome ou o CPF do proprietário;
* O sistema fará a busca automática na base integrada. Ao clicar no cliente encontrado, todos os dados pessoais serão preenchidos de forma instantânea, economizando digitação e eliminando erros manuais.

### 3.2. Painel Superior de Emissão Oficial Guimarães
No topo desta aba, você visualiza a caixa destacada:
> **📄 Fichas Oficiais de Captação & Autorizações (Guimarães Imóveis)**  
> *Emita e imprima em folha A4 a Ficha de Captação e o Termo de Autorização com Exclusividade (CRECI-MT J 6949 / LGPD 180 dias).*  
> `[ Botão Verde: Ficha & Autorização para VENDA ]` &nbsp;&nbsp;&nbsp; `[ Botão Azul: Ficha & Autorização para LOCAÇÃO ]`

### 3.3. Preenchimento Interativo sem Papel
Ao clicar no botão de Ficha Oficial, abre-se a interface de preenchimento interativo. O corretor digita diretamente nos campos estruturados:

![Aba 1: Digitação Interativa de Campos](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual_digital/01_modal_digitacao_campos_interativos.png)

A plataforma gera automaticamente a Ficha Oficial A4 sem linhas pontilhadas vazias, com todos os dados preenchidos de forma profissional:

![Aba 2: Ficha Oficial A4 Preenchida](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual_digital/02_modal_ficha_oficial_preenchida_sem_linhas.png)

---

## 4. GUIA CAMPO A CAMPO: FICHA DE CAPTAÇÃO DE VENDA

Ao clicar no botão verde **"Ficha & Autorização para VENDA"**, o modal abre com a folha de checklist oficial de venda:

![Checklist Oficial de Venda](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/03_modal_checklist_venda_oficial.png)

### 4.1. Detalhamento de Cada Bloco da Ficha de Venda

#### Bloco 1: Identificação do Imóvel & Valores
* **TIPO:** Tipologia do imóvel (ex: CASA, APARTAMENTO, SALA COMERCIAL);
* **CÓDIGO SITE:** O código cadastrado no acervo;
* **VALOR PRETENDIDO:** Valor em moeda corrente (BRL), formatado automaticamente;
* **CONTROLE DE CHAVE & FOTOS:** Indicação visual de fotos profissionais realizadas `[ ✓ ]` e identificação da chave.

#### Bloco 2: Documentos Pessoais dos Vendedores
* **Nome do Proprietário Principal:** Nome civil completo conforme certidão de nascimento/casamento;
* **CPF e RG / Órgão Emissor:** Números de identificação civil com verificação de dígitos;
* **Estado Civil:** Solteiro(a), Casado(a), Divorciado(a) ou Viúvo(a);
* **Regime de Bens:** Comunhão Parcial, Comunhão Universal, Separação Total ou Participação Final nos Aqüestos;
* **Dados do Cônjuge:** Se casado ou união estável, exige-se Nome, CPF, RG e contato do cônjuge para conferir a **outorga uxória/marital** (Art. 1.647 do Código Civil). Sem a assinatura do cônjuge, a venda do imóvel é juridicamente nula;
* **Contato / WhatsApp:** Telefone celular direto para comunicação ágil;
* **Comprovante de Residência Atual:** Endereço onde o proprietário reside atualmente (caso não more no imóvel captado).

#### Bloco 3: Documentos e Características Técnicas do Imóvel
* **Matrícula Registral:** Número da matrícula no **1º Ofício de Registro de Imóveis de Tangará da Serra/MT**;
* **Área do Terreno ($m^2$):** Metragem total da área territorial conforme escritura;
* **Área Construída / Benfeitorias ($m^2$):** Metragem averbada ou edificada no imóvel;
* **Localização Exata:** Logradouro, número e bairro;
* **Proposta & Condições:** Selecionar as opções aceitas pelo proprietário:
  * `[ x ] À vista` (recursos próprios ou TED imediata);
  * `[ x ] Financiado` (carta de crédito Caixa, Banco do Brasil, Itaú, Bradesco, Santander);
  * `[ x ] Aceita Permuta / Veículo / Grãos` (indicar se aceita caminhonete, gado, sacas de soja ou imóvel de menor valor como parte do pagamento);
* **Descrição Comercial do Imóvel:** Resumo dos cômodos (número de quartos, suítes, salas, cozinha, área de lazer, piscina, churrasqueira e vagas de garagem);
* **Assinaturas da Ficha:** Assinatura do **Corretor Captador** e do responsável pela **Conferência de Contratos e Vistoria**.

---

## 5. GUIA CAMPO A CAMPO: FICHA DE CAPTAÇÃO DE LOCAÇÃO

Ao clicar no botão azul **"Ficha & Autorização para LOCAÇÃO"**, o sistema apresenta o checklist estruturado especialmente para locação:

![Checklist Oficial de Locação](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/05_modal_checklist_locacao_oficial.png)

### 5.1. Campos Específicos e Críticos de Locação

#### Contas de Consumo & Concessionárias de Tangará da Serra
1. **ENERGISA (Energia Elétrica):**
   * **Nº da Unidade Consumidora (UC):** Campo obrigatório para anotação do código numérico de identificação presente na fatura;
   * **Foto do Medidor / Relógio:** O captador deve fotografar o relógio de energia no momento da vistoria, registrando a numeração do medidor e a leitura do consumo em kWh para evitar cobranças indevidas de períodos anteriores;
2. **SAMAE Tangará da Serra (Água e Esgoto):**
   * **Nº da Unidade Consumidora / Matrícula:** Código da ligação de água junto ao SAMAE;
   * Registrar o hidrômetro para conferência de vazamentos ocultos e leitura inicial de $m^3$.

#### Encargos & Condições de Devolução
1. **Condomínio:** Valor mensal estipulado e se será faturado diretamente pela administradora ou junto com a guia do aluguel;
2. **IPTU do Inquilino:** Registro se o imposto predial será transferido ao locatário na proporção mensal ($1/12$ avos por mês);
3. **Pintura do Imóvel:** Marcar explicitamente `[ x ] SIM - Cobrar pintura na saída / entrega repintado`. Esta cláusula obriga o inquilino a restituir o imóvel repintado com tintas de primeira linha ou quitar a taxa orçada de pintura na desocupação;
4. **Declaração de IR (DIMOB):** Indicação se o proprietário declara seus rendimentos para inclusão na Declaração de Informações sobre Atividades Imobiliárias (DIMOB) enviada à Receita Federal.

#### Dados Bancários para Repasse Mensal do Aluguel
* **Banco:** Nome e número de compensação bancária (ex: Banco do Brasil 001, Sicredi 748, Sicoob 756, Caixa 104, Bradesco 237, Itaú 341);
* **Agência e Conta:** Dados completos com dígito verificador;
* **Chave PIX:** Chave (CPF, e-mail, telefone ou aleatória) de mesma titularidade do proprietário.

---

## 6. TERMOS OFICIAIS DE AUTORIZAÇÃO (CONTRATOS DE EXCLUSIVIDADE)

Ao clicar na aba interna **"2. Termo de Autorização"** no modal, o sistema redige a autorização jurídica correspondente.

### 6.1. Autorização para Venda de Imóvel
![Termo de Autorização de Venda](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/04_modal_autorizacao_venda_oficial.png)

* **Razão Social Oficial:** RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (GUIMARÃES IMÓVEIS);
* **Registros Oficiais:** CRECI/MT J 6949 | CNPJ 07.804.150/0001-05;
* **Sede:** Rua Antônio Hortolani, nº 581 – W, Centro, Tangará da Serra – MT;
* **Honorários de Corretagem:** Fixados em **5% (cinco por cento)** calculados sobre o valor total da venda, assegurados mesmo após o prazo caso o comprador tenha sido apresentado pela imobiliária;
* **Autorização de Divulgação:** Permissão para instalação de placa na fachada do imóvel (com QR Code do acervo), anúncios em portais imobiliários (Zap, VivaReal, Imovelweb), redes sociais e gravação de tour virtual;
* **Termo de Consentimento e Privacidade (LGPD - Lei nº 13.709/2018):** Guarda regulamentar de documentos e dados pelo prazo de **180 dias**;
* **Foro:** Foro da Comarca de Tangará da Serra/MT.

### 6.2. Autorização para Aluguel e Administração de Imóvel
![Termo de Autorização de Locação](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/06_modal_autorizacao_locacao_oficial.png)

* **Honorários de Intermediação:** **50% (cinquenta por cento)** sobre o valor do primeiro aluguel;
* **Taxa de Administração Mensal:** **10% (dez por cento)** sobre o valor do aluguel recebido nos meses seguintes;
* **Renovação Contratual:** Percentual resguardado em eventual prorrogação com o mesmo locatário;
* **Poderes Outorgados:** Autorização para emitir boletos bancários, promover cobranças administrativas, emitir notificações e realizar vistorias técnicas.

---

## 7. ELABORAÇÃO DE MINUTAS NA CENTRAL DE CONTRATOS

Após a captação e aprovação do negócio, a elaboração da minuta contratual final ocorre na Central de Contratos:  
**URL de Produção:** [https://guimaraes.kytto.com.br/plataforma/contratos-minutas](https://guimaraes.kytto.com.br/plataforma/contratos-minutas)

![Central de Contratos e Minutas da Imobiliária](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/08_central_contratos_imobiliaria.png)

### 7.1. Guardrails Jurídicos Automáticos Homologados
A plataforma da Guimarães possui um motor de IA Jurídica que injeta automaticamente cláusulas protetivas obrigatórias:
1. **Cláusula Resolutiva Expressa (Art. 474 do Código Civil):** Em caso de inadimplemento grave de parcelas ou sinal de compra, o contrato rescinde-se de pleno direito, sem necessidade de interpelação judicial morosa;
2. **Lei do Distrato (Lei Federal nº 13.786/2018):** Fixação de limites legais de retenção (até 25% ou 50% sob patrimônio de afetação) e fruição de 0,5% ao mês pelo uso do imóvel;
3. **Segurança Notarial:** Exigência expressa de certidões negativas de ônus reais, ações cíveis, fiscais e trabalhistas de Tangará da Serra/MT.

---

## 8. FLUXO DE ASSINATURA DIGITAL PONTA A PONTA (SEM PAPEL)

A Guimarães Imóveis opera com assinatura digital com validade jurídica plena (Lei nº 14.063/2020 e Medida Provisória nº 2.200-2/2001).

```
[Corretor gera Minuta] ➔ [Disparo via WhatsApp] ➔ [Cliente abre no celular] ➔ [Digita CPF + OTP 6 dígitos] ➔ [Hash SHA-256 gerado]
```

### 8.1. Como Disparar o Link para o Cliente
1. Na Central de Atendimento da plataforma ([https://guimaraes.kytto.com.br/plataforma/atendimento](https://guimaraes.kytto.com.br/plataforma/atendimento)), localize a conversa do cliente;
2. Envie a mensagem padronizada contendo o token exclusivo:
   ```text
   Olá, [Nome do Cliente]! Segue o link seguro para conferência e assinatura digital da sua Autorização / Contrato da Guimarães Imóveis:
   https://guimaraes.kytto.com.br/assinar/[TOKEN_DO_DOCUMENTO]
   ```

Ao clicar no botão de destaque **"Gerar PDF & Link de Assinatura"**, o sistema cria imediatamente o envelope digital com QR Code e atalho para o WhatsApp:

![Link de Assinatura Gerado com QR Code](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual_digital/03_modal_link_assinatura_gerado.png)

![Atendimento WhatsApp para Envio de Links](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/12_atendimento_whatsapp_envio_links.png)

### 8.2. A Experiência do Cliente ao Assinar no Celular
* O cliente toca no link pelo WhatsApp e a tela de assinatura abre imediatamente;
* O cliente lê a íntegra do documento em PDF na tela do próprio celular;
* Para assinar, preenche seu **CPF** e o **Código de 6 dígitos (OTP)** enviado para confirmação;

![Tela Pública de Assinatura com Documento Timbrado](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual_digital/04_tela_assinatura_publica_cliente.png)
* Marca o aceite digital do termo de consentimento e clica em **"Assinar o documento"**;
* O sistema carimba no arquivo as seguintes evidências probatórias:
  * Endereço IP do dispositivo do cliente;
  * Porta lógica e geolocalização aproximada;
  * Marca e modelo do navegador/celular;
  * Carimbo de data/hora oficial sincronizado com o horário de Cuiabá/MT;
  * Código criptográfico Hash SHA-256 único do arquivo assinado.

![Confirmação de Documento Assinado Digitalmente](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual_digital/05_documento_assinado_digitalmente_sucesso.png)

### 8.3. Verificação Pública de Autenticidade
Qualquer pessoa, banco financiador ou cartório pode validar o documento assinado acessando:  
**URL Pública:** [https://guimaraes.kytto.com.br/verificar-assinatura](https://guimaraes.kytto.com.br/verificar-assinatura)

Basta digitar o código impresso no rodapé (ex: `NC-AUT-2026-0042`) ou anexar o arquivo PDF para receber o atestado público de integridade documental:

![Verificação Pública de Assinatura Eletrônica](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/09_tela_verificar_assinatura_publica.png)

---

## 9. CADASTRO DE CLIENTE INQUILINO & ANÁLISE DE CRÉDITO

Para aprovação de novos inquilinos, a imobiliária segue critérios técnicos de conformidade:

![CRM Cliente 360 - Lista e Busca](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/10_cliente_360_lista_e_busca.png)

### 9.1. Documentação Exigida do Inquilino
* **Identificação:** Cópia de documento oficial com foto (RG ou CNH) e CPF;
* **Certidão Civil:** Certidão de nascimento ou de casamento atualizada;
* **Comprovação de Renda:** Mínimo de **3 vezes o valor mensal da locação + encargos** (holerites dos últimos 3 meses, IRPF com recibo de entrega ou extratos bancários consolidados de 90 dias).

### 9.2. Análise de Risco na Plataforma
Antes da entrega do contrato, submete-se o CPF à análise em:  
**URL de Produção:** [https://guimaraes.kytto.com.br/plataforma/analise-credito](https://guimaraes.kytto.com.br/plataforma/analise-credito)

![Análise de Crédito e Locação](/home/ubuntu/workspace/Imob_facil/evidencias_prd/manual/11_analise_credito_locacao.png)

* Verificação de negativações no SPC/Serasa;
* Protestos em cartórios de Mato Grosso;
* Histórico de ações de despejo por falta de pagamento.

### 9.3. Entrega de Chaves & Regra Inegociável de Concessionárias
A chave do imóvel captado **jamais** será entregue ao inquilino sem a comprovação do protocolo de transferência de titularidade da **ENERGISA** e do **SAMAE** para o CPF do novo locatário.

---

## 10. CHECKLIST DEFINITIVO DO CAPTADOR DIGITAL (15 ITENS)

Antes de considerar a captação finalizada e liberada para divulgação, certifique-se de cumprir todos os itens:

- [ ] **1.** Dados do imóvel cadastrados com código de site e número do claviculário preenchidos;
- [ ] **2.** Fotos de alta qualidade registradas em formato horizontal;
- [ ] **3.** Proprietário localizado e vinculado no CRM Cliente 360;
- [ ] **4.** Dados completos do proprietário (Nome, CPF, RG, Profissão, WhatsApp, Endereço);
- [ ] **5.** Cônjuge cadastrado caso o proprietário seja casado (com outorga uxória);
- [ ] **6.** Matrícula do 1º Ofício de Tangará da Serra/MT informada;
- [ ] **7.** Metragem do terreno ($m^2$) e área construída ($m^2$) preenchidas;
- [ ] **8.** Na locação: Número da UC da ENERGISA anotado com foto do relógio medidor;
- [ ] **9.** Na locação: Número da UC do SAMAE Tangará anotado;
- [ ] **10.** Na locação: Encargos de Condomínio e IPTU devidamente configurados;
- [ ] **11.** Na locação: Dados bancários completos (Banco, Agência, Conta e PIX) para repasse;
- [ ] **12.** Na locação: Cláusula de pintura marcada para devolução no mesmo padrão;
- [ ] **13.** Termo de Autorização oficial (5% venda ou 50%/10% locação) gerado no sistema;
- [ ] **14.** Link seguro de assinatura disparado pelo WhatsApp do cliente;
- [ ] **15.** Assinatura confirmada com carimbo de tempo e hash SHA-256 antes da instalação da placa.

---
*Manual aprovado pela Diretoria da Guimarães Imóveis · Tangará da Serra/MT*  
*Rayanna Rodrigues Casagrande e Cia Ltda · CRECI/MT J 6949*  
*Dúvidas operacionais: suporte@guimaraesimoveistga.com.br | (65) 3325-1310*
