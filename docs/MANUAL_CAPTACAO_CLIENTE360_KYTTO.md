# MANUAL OPERACIONAL DE PROCESSO (POP) — CAPTAÇÃO IMOBILIÁRIA NO CLIENTE 360
## Plataforma Corporativa Guimarães Imóveis × Ecossistema Kytto
**Código do Documento:** `POP-KYTTO-IMO-004` | **Versão:** `2.4.0` | **Status:** Homologado em Produção  
**Data de Emissão:** 27 de Novembro de 2026 | **Fuso Horário:** Horário Oficial de Cuiabá / Tangará da Serra - MT (`America/Cuiaba`)  
**URL Canônica de Produção:** [https://guimaraes.kytto.com.br/plataforma/cliente-360/0be07ba4-6f18-4def-a99d-49e83fdf041d?aba=onpage](https://guimaraes.kytto.com.br/plataforma/cliente-360/0be07ba4-6f18-4def-a99d-49e83fdf041d?aba=onpage)

---

## 1. IDENTIFICAÇÃO INSTITUCIONAL & METADADOS DA OPERAÇÃO

| Parâmetro Institucional | Especificação Oficial |
| :--- | :--- |
| **Entidade Intermediadora** | **RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (GUIMARÃES IMÓVEIS)** |
| **Registro Profissional** | **CRECI/MT Jurídico J 6949** |
| **Cadastro Nacional (CNPJ)** | **07.804.150/0001-05** |
| **Endereço Sede** | Rua Antônio Hortolani, nº 581 – W, Centro, Tangará da Serra – MT, CEP 78.300-000 |
| **Canal Institucional** | `contato@guimaraesimoveistga.com.br` |
| **Conformidade Legal** | Lei Federal nº 6.530/1978 (Regulamentação CRECI/COFECI), Lei nº 8.245/1991 (Lei do Inquilinato), Lei nº 10.406/2002 (Código Civil - arts. 722 a 729), Lei nº 13.709/2018 (LGPD - art. 6º) |
| **Ambiente de Produção (PRD)** | Google Cloud Run (`us-central1` / `guimaraes-teste-00981-nuq`) sob TLS 1.3 / HTTP/2 com chave pública corporativa |

---

## 2. OBJETIVO & ESCOPO DE APLICAÇÃO

### 2.1. Objetivo
Padronizar de ponta a ponta o processo operacional de **Captação de Imóveis (Venda e Locação)** realizado pela equipe da Guimarães Imóveis por meio da interface **Cliente 360** da Plataforma Kytto. O fluxo compreende a prospecção inicial, qualificação do proprietário, levantamento pericial do imóvel, conferência cartorária preliminar, preenchimento assistido por IA, geração automatizada da Minuta de Autorização de Intermediação e emissão das Fichas Cadastrais Padronizadas (versões Essencial e Completa) prontas para impressão e arquivamento físico/digital.

### 2.2. Escopo
Este manual aplica-se obrigatoriamente a:
1. **Corretores Associados e Captadores de Campo:** Responsáveis pela coleta física de dados, fotos periciais, dados cadastrais e colheita de assinaturas.
2. **Backoffice e Gestão de Contratos:** Responsáveis pela validação documental, conformidade da matrícula junto ao 1º Ofício de Tangará da Serra, conferência de encargos (SAMAE e Energisa) e ativação no portal.
3. **Gerência Comercial e Diretoria:** Supervisão da distribuição de carteira, análise de comissões negociadas e governança da base canônica de clientes.

---

## 3. MATRIZ DE RESPONSABILIDADES (RACI)

| Atividade do Fluxo de Captação | Captador de Campo | Corretor Responsável | Backoffice / Jurídico | Gerente Comercial |
| :--- | :---: | :---: | :---: | :---: |
| 1. Identificação ou cadastro do proprietário no Cliente 360 | **R** | **C** | **I** | **I** |
| 2. Levantamento físico do imóvel, medições e vistorias | **A/R** | **C** | **I** | **I** |
| 3. Preenchimento da Ficha de Captação no CRM (Venda/Locação) | **R** | **A/R** | **C** | **I** |
| 4. Conferência de encargos (UC SAMAE, UC Energisa, IPTU) | **R** | **R** | **A** | **I** |
| 5. Análise de Cônjuge e Outorga Uxória / Marital | **R** | **R** | **A** | **C** |
| 6. Aplicação do Modelo Institucional Guimarães & LGPD | **R** | **R** | **A** | **I** |
| 7. Emissão da Minuta do Termo de Autorização para Assinatura | **R** | **R** | **A** | **A** |
| 8. Upload dos Anexos Privados (Matrícula, RG, Comprovantes) | **R** | **R** | **A** | **I** |
| 9. Impressão da Ficha Cadastral (Essencial / Completa) | **R** | **A/R** | **I** | **I** |
| 10. Liberação do Imóvel para Anúncio e Portais | **I** | **C** | **R** | **A** |

*Legenda RACI: **R** = Responsável pela Execução (Responsible); **A** = Aprovador Final (Accountable); **C** = Consultado (Consulted); **I** = Informado (Informed).*

---

## 4. ARQUITETURA FUNCIONAL DA TELA CLIENTE 360

A tela do **Cliente 360** (`/plataforma/cliente-360/:pessoaId?aba=onpage`) é o centro de comando unificado de inteligência cadastral e comercial da Plataforma Kytto. Ela agrega múltiplos microsserviços em uma interface reativa de alto desempenho:

```
+---------------------------------------------------------------------------------------------------------+
|                                    PLATAFORMA KYTTO · CLIENTE 360                                       |
+---------------------------------------------------------------------------------------------------------+
| [Visão Geral / Geral]  [Histórico & Interações]  [Ficha & Oportunidades (onpage)]  [Anexos & Dossiês]   |
+---------------------------------------------------------------------------------------------------------+
|  • Motor de Resolução de Pessoa Canônica (agrupamento fonético, detecção par a par e deduplicação)     |
|  • Esteira Multitenant (isolamento entre Imobiliária Guimarães, Óticas Kytto e Construtora)            |
|  • Assistente IA de Relacionamento (organização heurística sem envio de dados protegidos à nuvem)       |
|  • Barramento tRPC (`crm.fichas.painel`, `crm.fichas.salvar`, `crm.fichas.prepararFichaCaptacao`)       |
|  • Módulo de Impressão A4 Reativo com Formatação Vetorial (@page CSS 12mm)                             |
+---------------------------------------------------------------------------------------------------------+
```

### 4.1. Roteamento de Abas e Parâmetro `?aba=onpage`
O parâmetro de querystring `aba=onpage` ativa diretamente o componente `FichaCliente360`, que concentra:
- **Painel de Oportunidades Ativas:** Demandas de compra/locação e Captações de venda/locação vinculadas à pessoa.
- **Assistente Comercial Integrado:** Algoritmo de cálculo de próximas ações e momento ideal de contato.
- **Integração com Dossiê de Crédito:** Atalho seguro para auditoria cadastral de CPF, PEP (Pessoa Exposta Politicamente) e sanções econômicas.
- **Área de Governança Documental:** Checklist automatizado de pendências para liberação de minutas jurídicas.

---

## 5. PASSO A PASSO OPERACIONAL DETALHADO (COM TELAS REAIS)

A seguir é apresentado o fluxo operacional completo executado no sistema homologado, detalhando cada comando, validação e resultado visual.

### ETAPA 1: Acesso ao Painel Central e Localização do Cliente
O operador acessa a plataforma em `https://guimaraes.kytto.com.br/plataforma/cliente-360`. A tela inicial apresenta os indicadores gerais da carteira, fila de revisão cadastral, segmentação dinâmica e o botão de cadastro rápido.

![Painel Central do Cliente 360](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_01_cliente360_painel.png)

**Ações do Operador:**
1. Pesquisar o cliente pelo nome, CPF, telefone ou e-mail na barra de pesquisa superior.
2. Caso o proprietário ainda não conste na base, clicar no botão azul **"Cadastrar cliente / interessado"**.
3. Selecionar obrigatoriamente a empresa **"Guimarães Imóveis"**, preencher o nome completo do proprietário e clicar em **"Salvar cliente e abrir ficha 360"**.

---

### ETAPA 2: Painel do Cliente 360 e Ficha de Oportunidades
Ao abrir o cadastro do cliente (ex.: Dr. Roberto Albuquerque Mendes), a plataforma exibe o cabeçalho com a foto/iniciais, os vínculos corporativos e a aba **Ficha e oportunidades**.

![Ficha e Oportunidades do Cliente 360](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_02_ficha_oportunidades.png)

**Funcionalidades em Destaque nesta Tela:**
- **Assistente do Cliente 360:** Exibe a próxima ação recomendada e orientações de abordagem comercial.
- **Banner de Análise de Crédito:** Permite verificar a regularidade do CPF na Receita Federal e conformidade cadastral antes do fechamento.
- **Botão "Nova demanda ou captação":** Inicia a abertura de uma nova esteira de negócio para este cliente.
- **Histórico de Atendimentos:** Permite registrar notas de ligações, reuniões presenciais e tratativas comerciais.

---

### ETAPA 3: Modo de Preenchimento — Wizard Interativo vs. Ficha Inteira
Ao clicar em **"Nova demanda ou captação"**, o sistema abre o editor reativo. O operador pode alternar entre duas modalidades de UX através do botão seletor:
1. **Mostrar ficha inteira:** Exibição linear com rolagem contínua de todos os blocos de campos.
2. **Preencher ficha por etapas (Wizard):** Apresentação sequencial com barra de navegação numerada e sumário lateral em tempo real.

![Preenchimento por Etapas - Modo Wizard](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_03_editor_etapas_wizard.png)

**Navegação do Wizard por Etapas:**
- **Etapa 1:** Digitação ou importação assistida (OCR de documentos, leitura em lote de fotos ou PDFs).
- **Etapa 2:** Necessidade e acompanhamento (Objetivo, Etapa do CRM, Cidade, Bairros e Tipo de Imóvel).
- **Etapa 3:** Captação do imóvel — uso interno da equipe (Endereço privado, Matrícula, Chaves, Dados prediais).
- **Etapa 4:** Qualificação e condições do modelo de captação (Proprietário, Cônjuge, IPTU, Encargos, Comissões).
- **Etapa 5:** Quem atende e quando (Corretor responsável, Próxima ação e Prazo oficial Cuiabá).
- **Etapa 6:** Revisão completa com validação de consistência.

---

### ETAPA 4: Preenchimento Completo dos Dados de Captação
O formulário de captação exige precisão máxima para garantir segurança jurídica e patrimonial à imobiliária.

![Formulário de Captação Completa](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_04_editor_completo_campos.png)

#### 4.1. Puxar Dados do Cadastro 360
O operador clica no botão **"Preencher dados disponíveis do cadastro 360"**. O sistema preenche automaticamente os campos que já constam na base (Nome, CPF e Captador), sem sobrescrever dados preenchidos manualmente.

#### 4.2. Campos Obrigatórios da Captação
- **Objetivo:** Selecionar `Vender imóvel` ou `Disponibilizar para locação`.
- **Referência do imóvel (código):** Código interno padrão (ex.: `CS-9840-TGA`).
- **Tipo principal:** Casa, Apartamento, Terreno, Chácara, Barracão, Sala Comercial, Sobrado, etc.
- **Endereço privado do imóvel:** Logradouro, número, complemento e bairro (visível apenas para a equipe interna).
- **Controle de Chaves e Acesso:** Descrição do local de custódia (ex.: `Cofre Guimarães, Gaveta 4, tag #9840`).
- **Dimensões do Imóvel:** Área do terreno (m²) e Área privativa construída (m²).
- **Valor Pretendido:** Preço à vista pretendido pelo proprietário (em Reais).
- **Descrição Completa:** Características construtivas, acabamentos, benfeitorias e diferenciais.

#### 4.3. Qualificação do Proprietário e Cônjuge (Outorga Uxória)
- **Identificação do Proprietário:** Nome completo, CPF, RG com órgão emissor, Estado Civil, Profissão, Endereço de domicílio e Bairro residencial.
- **Possui cônjuge ou companheiro?:**
  - Se `Não`: Prossegue normalmente.
  - Se `Sim`: O sistema abre os campos de qualificação do cônjuge (Nome, CPF, RG, Profissão, Contato e Residência). *Requisito legal do Art. 1.647 do Código Civil para a validade da intermediação imobiliária e posterior escritura.*

#### 4.4. Particularidades no Modelo de Locação
Quando o objetivo for `locar`, o sistema habilita os seguintes controles críticos:
- **UC Energisa:** Número da Unidade Consumidora de energia elétrica para conferência de débitos.
- **UC SAMAE:** Número da ligação de água e esgoto do município de Tangará da Serra.
- **Condomínio e IPTU:** Valor mensal/anual e definição de quem é o responsável contratual (`proprietário` ou `inquilino`).
- **Cobrança de Pintura:** Definição se haverá exigência de taxa de pintura na devolução do imóvel.
- **Declaração de Imposto de Renda:** Registro se o locador declara rendimentos e se autoriza retenção pelo locatário.
- **Checkbox:** `Encargos conferidos pela equipe` (trava operacional de auditoria).

#### 4.5. Remuneração, Intermediadora Guimarães e Termo LGPD
No painel **Remuneração e autorização**, o operador clica no botão:
> **"Aplicar dados do modelo Guimarães para revisão"**

O sistema preenche automaticamente as cláusulas institucionais:
- **Qualificação da Intermediadora:**
  > `RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (GUIMARÃES IMÓVEIS), CRECI/MT J 6949, CNPJ 07.804.150/0001-05, contato@guimaraesimoveistga.com.br, rua Antônio Hortolani, nº 581 – W, Centro, Tangará da Serra – MT, CEP 78.300-000`
- **Comissão Acordada:**
  - Venda: 5% (cinco por cento) sobre o valor total da transação.
  - Locação: 100% do primeiro aluguel + 10% de taxa mensal de administração + 5% sobre renovações.
- **Formas de Pagamento Aceitas:** Seleção múltipla entre `À vista`, `Parcelado`, `Financiado` e `Permuta`.
- **Cláusula de Privacidade e Tratamento de Dados (LGPD Art. 6º):**
  > `A Guimarães Imóveis esclarece que, devido à implantação da Lei Geral de Proteção de Dados (LGPD) e suas normas determinadas no art. 6º, somos responsáveis pela forma e extensão do tratamento dos seus dados pessoais coletados e mantidos em virtude da sua relação conosco... sendo certo que o armazenamento das informações será pelo prazo de 180 dias, quando então serão eliminados.`
- **Declaração de Revisão:** O operador deve marcar o checkbox obrigatório:
  > `[x] Conferi a intermediadora, as comissões e o texto da autorização para esta captação`

---

### ETAPA 5: Emissão da Minuta Jurídica de Autorização
Com todos os campos essenciais preenchidos e a ficha salva no CRM, o botão **"Preparar autorização preenchida"** torna-se ativo no cartão da captação. Ao ser clicado, a plataforma renderiza o documento legal completo:

![Minuta do Termo de Autorização Jurídica](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_05_minuta_autorizacao_juridica.png)

**Estrutura da Minuta Gerada:**
1. **Cabeçalho:** `MINUTA — AUTORIZAÇÃO PARA VENDA / LOCAÇÃO DE IMÓVEL`.
2. **Qualificação das Partes:** Qualificação do proprietário (Nome, CPF, RG, Endereço) e da intermediadora (Guimarães Imóveis, CRECI J 6949, CNPJ 07.804.150/0001-05).
3. **Objeto e Valores:** Identificação do imóvel em Tangará da Serra, valor pretendido e formas de pagamento autorizadas.
4. **Comissão e Remuneração:** Percentual estipulado e garantia de remuneração pós-vigência para clientes apresentados durante o contrato (Art. 727 do Código Civil).
5. **Divulgação:** Autorização para anúncios em canais físicos e digitais, redes sociais e placas no imóvel.
6. **Cláusula LGPD:** Texto oficial com retenção de 180 dias e finalidade estrita de prestação de serviços imobiliários.
7. **Local, Data e Campo para Assinatura:** Com referência interna do imóvel e versão da revisão gravada no sistema.
8. **Botões de Ação:** `Imprimir / salvar PDF` (dispara janela de impressão limpa sem toolbar) e `Fechar minuta`.

---

### ETAPA 6: Impressão da Ficha Cadastral — Modo "Essencial"
Ao clicar no botão **"Conferir / imprimir ficha completa"**, o sistema abre a visualização pericial da ficha cadastral. O modo padrão inicial é a **Visão Essencial**:

![Folha de Impressão - Modo Essencial](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_06_impressao_ficha_essencial.png)

**Características da Visão Essencial:**
- **Foco Executivo:** Exibe somente os dados que foram efetivamente preenchidos, omitindo campos sem valor para economizar papel e acelerar a leitura em campo.
- **Direção e Análise Assistida:** Destaca o próximo passo operacional, o prazo no fuso de Cuiabá e a lista de prioridades calculada pelo motor de regras do CRM ou IA.
- **Quadro de Indicadores:** Apresenta rapidamente Proprietário, Responsável, Valor pretendido e Status de preenchimento.
- **Checklist de Pendências:** Relação numerada dos campos que ainda faltam confirmar com links diretos (`.fci-pendencia-link`) que levam o operador diretamente ao campo para correção.

---

### ETAPA 7: Impressão da Ficha Cadastral — Modo "Completo"
Ao selecionar o botão **"Completa"** na barra de ferramentas superior, a ficha expande todas as seções e exibe todos os campos disponíveis no sistema, inclusive aqueles marcados como "A confirmar":

![Folha de Impressão - Modo Completo](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_07_impressao_ficha_completa.png)

**Seções Detalhadas na Visão Completa:**
1. **01 · Identificação da captação:** Data da captação, Código site, Chaves e acesso, Captador, Tipo do imóvel, Cidade, Valor pretendido.
2. **02 · Proprietário — dados privados:** Nome, Contato, CPF, RG, Estado civil, Profissão, Endereço residencial, Bairro, Referência, Comprovante de residência, Possui cônjuge.
3. **03 · Cônjuge — dados privados:** (Quando aplicável) Nome do cônjuge, CPF, RG, Profissão, Contato e Residência.
4. **04 · Imóvel e negociação:** Endereço privado, Bairro, Referência, Situação da matrícula, Área do terreno, Área construída, Descrição detalhada, Proposta e Condições.
5. **05 · Locação e encargos:** (Se locação) UC Energisa, UC SAMAE, Forma de cobrança de condomínio e IPTU, Declaração de IR, Pintura, Encargos conferidos.
6. **06 · Remuneração e autorização:** Percentual de comissão, Pagamentos aceitos, Intermediadora qualificada, Texto de privacidade revisado e Situação informada da autorização.
7. **07 · Acompanhamento interno:** Etapa do funil, Próxima ação, Prazo (Cuiabá), Corretor responsável e Observações confidenciais.
8. **08 · Repasse — acesso financeiro:** (Restrito ao perfil financeiro) Banco, Agência, Conta corrente e Chave Pix para repasse de aluguéis.

---

### ETAPA 8: Central de Documentos, Anexos e Dossiê Cartorário
Abaixo dos botões de ação do cartão de captação, o operador pode expandir a seção **"Documentos desta captação"**:

![Central de Documentos e Anexos](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_08_documentos_anexos_captacao.png)

**Categorias de Arquivos Suportadas:**
- **RG / CNH:** Identificação com foto do proprietário e do cônjuge.
- **Comprovante de Residência:** Conta de consumo emitida há menos de 90 dias.
- **Matrícula / Escritura / Título:** Certidão de Inteiro Teor atualizada emitida pelo Cartório do 1º Ofício de Tangará da Serra - MT.
- **Fotos do Imóvel:** Acervo fotográfico de alta resolução (fachada, cômodos, quintal).
- **Foto do Medidor:** Foto nítida do relógio de energia (Energisa) e hidrômetro (SAMAE) para marcação do consumo inicial.
- **Comprovante Bancário:** Cartão ou comprovante de chave Pix para repasse de aluguéis.
- **Autorização Assinada:** Termo físico digitalizado ou manifesto de assinatura eletrônica.

---

### ETAPA 9: Visualização Onpage Unificada do Cliente 360
A URL oficial `https://guimaraes.kytto.com.br/plataforma/cliente-360/:pessoaId?aba=onpage` entrega a visualização do perfil completo do cliente:

![Visualização Onpage Unificada](/home/ubuntu/repos/Imob_facil/docs/assets/captacao_09_cliente360_onpage.png)

Esta tela consolida em uma única visão:
- Resumo executivo de dados cadastrais (CPF mascarado, contatos validados).
- Indicador de consentimentos por canal (WhatsApp, Ligação, E-mail).
- Demandas e imóveis em atendimento.
- Linha do tempo append-only com auditoria de todas as alterações feitas pela equipe.

---

## 6. DIRETRIZES TÉCNICAS DE IMPRESSÃO E SALVAMENTO EM PDF

A impressão da Ficha de Captação e da Minuta Jurídica utiliza a folha de estilo corporativa `ficha-captacao-impressao.css` e regras CSS Paged Media (`@page`):

```css
@page {
  size: A4 portrait;
  margin: 12mm 12mm 12mm 12mm;
  @top-left {
    content: "CAPTAÇÃO IMOBILIÁRIA · USO INTERNO";
    font: 7pt Arial, sans-serif;
    color: #536a78;
  }
  @bottom-right {
    content: counter(page) " / " counter(pages);
    font: 8pt Arial, sans-serif;
    color: #536a78;
  }
}

@media print {
  /* Oculta automaticamente botões, menus e toolbars do sistema */
  .captacao-nao-imprimir,
  .fci-toolbar,
  nav,
  header.plat-topo,
  aside {
    display: none !important;
  }
  
  /* Garante quebra de página inteligente sem cortar blocos de campos */
  .fci-secao {
    page-break-inside: avoid;
    break-inside: avoid;
  }
}
```

### Procedimento para Salvar em PDF:
1. No modal de visualização, clicar no botão azul **"Imprimir ficha / salvar PDF"**.
2. Na caixa de diálogo do navegador:
   - **Destino:** Selecionar `Salvar como PDF` (ou selecionar a impressora de rede corporativa).
   - **Layout:** `Retrato` (Portrait).
   - **Tamanho do papel:** `A4`.
   - **Margens:** `Padrão` (ou `Nenhuma`, pois o CSS já estipula 12mm).
   - **Opções:** Marcar obrigatoriamente a opção **"Gráficos de segundo plano"** (para preservar cores dos cabeçalhos e caixas).
3. Clicar em **Salvar** e arquivar o documento no repositório de captações.

---

## 7. REGRAS DE NEGÓCIO, COMPLIANCE CARTORÁRIO & SEGURANÇA JURÍDICA

### 7.1. Validação de Titularidade Cartorária
- O nome constante no cadastro do Cliente 360 deve coincidir estritamente com o titular da Certidão de Inteiro Teor do Imóvel expedida pelo Cartório de Registro de Imóveis (1º Ofício de Tangará da Serra).
- Havendo coproprietários ou herdeiros, todos devem ser qualificados e assinar a autorização ou apresentar Procuração Pública com poderes específicos de venda/administração.

### 7.2. Outorga Uxória / Marital (Art. 1.647 do Código Civil)
- Em transações de venda de bens imóveis, exceto no regime de separação absoluta de bens, a assinatura do cônjuge é imperativa sob pena de nulidade do negócio jurídico.

### 7.3. Exclusividade e Divulgação
- Caso seja negociada cláusula de exclusividade com o proprietário, as condições e prazo devem constar explicitamente no campo `Observações privadas da negociação` e refletir na minuta impressa.

### 7.4. Governança LGPD (Lei nº 13.709/2018)
- Os dados do proprietário, fotos internas do imóvel e comprovantes de endereço são de classificação **Confidencial - Uso Interno**.
- É terminantemente vedado o compartilhamento externo de fichas com dados do proprietário desmascarados.
- O prazo oficial de retenção dos cadastros no modelo da Guimarães é de **180 dias**, conforme cláusula consentida.

---

## 8. LINKS OPERACIONAIS OFICIAIS & ATALHOS DA PLATAFORMA

| Funcionalidade / Destino | URL Oficial de Acesso | Finalidade Operacional |
| :--- | :--- | :--- |
| **Cliente 360 Canônico** | [Acessar Cliente 360 (onpage)](https://guimaraes.kytto.com.br/plataforma/cliente-360/0be07ba4-6f18-4def-a99d-49e83fdf041d?aba=onpage) | Tela direta do cliente em captação com aba de fichas ativa |
| **Painel Geral de Clientes** | [Acessar Painel 360](https://guimaraes.kytto.com.br/plataforma/cliente-360) | Listagem, busca e cadastro inicial de clientes |
| **Central de Negócios** | [Acessar Central de Negócios](https://guimaraes.kytto.com.br/plataforma/crm) | Pipeline do funil de vendas e locação |
| **Fotógrafo IA (Acervo HDR)** | [Acessar Fotógrafo IA Acervo](https://guimaraes.kytto.com.br/plataforma/fotografo-ia-acervo) | Tratamento profissional de fotos das captações com IA |
| **Dossiês de Crédito** | [Acessar Consulta CPF 360](https://guimaraes.kytto.com.br/plataforma/consulta-cpf) | Auditoria de crédito, histórico e sanções cadastrais |
| **Site Público Guimarães** | [Acessar Portal Guimarães](https://guimaraes.kytto.com.br) | Catálogo de imóveis ativos para consulta pública |

---

## 9. GUIA RÁPIDO DE TROUBLESHOOTING OPERACIONAL

| Sintoma / Dificuldade | Causa Raiz Provável | Ação Corretiva Imediata |
| :--- | :--- | :--- |
| **Botão "Preparar autorização preenchida" está desabilitado** | Existem campos essenciais do checklist que não foram preenchidos (ex.: CPF, valor, comissão ou revisão da intermediadora). | Verificar a mensagem explicativa abaixo do botão (ex.: *"Para gerar: CPF do proprietário; Comissão da venda"*). Preencher os campos e salvar a ficha. |
| **Na impressão aparece "Rascunho · X campos a completar"** | O formulário contém pendências cadastrais não preenchidas. | No modal de impressão, clicar sobre o nome do campo com link azul para que o sistema foque automaticamente no campo pendente. |
| **O logo da Guimarães não aparece na impressão** | O arquivo de logo institucional está bloqueado ou em carregamento lento. | O sistema possui salvaguarda automática que renderiza o nome textual da empresa em negrito sem interromper a impressão. |
| **Mensagem "Trocar a edição sem guardar as alterações?"** | Foi acionada uma nova ficha enquanto havia dados não salvos no rascunho anterior. | Clicar em Cancelar, rolar até o final da tela e clicar em **"Salvar ficha revisada"** antes de abrir outro registro. |
| **Acesso negado aos dados bancários de repasse** | O operador conectado não possui a permissão de perfil `financeiro`. | Solicitar ao gestor financeiro da Guimarães Imóveis o preenchimento ou autorização no módulo administrativo. |

---

## 10. TERMO DE HOMOLOGAÇÃO & ENCERRAMENTO

Este Manual de Processo Operacional foi gerado e validado com base no código-fonte, nos motores de cálculo tRPC e nas telas reais em produção da **Guimarães Imóveis**, representando a especificação técnica e operacional oficial da **Kytto Tecnologia e Gestão**.

**Elaborado por:** Equipe de Engenharia e Operações Imobiliárias Kytto  
**Aprovado por:** Diretoria de Operações e Compliance — Guimarães Imóveis  
**Distribuição:** Irrestrita à equipe autorizada da Guimarães Imóveis e franqueados da rede.
