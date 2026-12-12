# GUIMARÃES CONSTRUTORA
## Manual Executivo · Cadastro, Importação em Lote & Gestão de Materiais com IA
### Base Oficial SINAPI-MT · Enquadramento Fiscal SEFAZ-MT · Controle de Marcas Homologadas

---

**Slogan Oficial:** *Solidez que constrói. Confiança que realiza.*  
**Sede:** Tangará da Serra - MT · Atuação Regional Mato Grosso  
**Versão:** 2.0 · Dezembro / 2026  
**Status do Sistema:** Produção Homologada · 7.602 Insumos Ativos  

---

### 1. Visão Geral da Expansão de Materiais

A **Guimarães Construtora** opera com uma matriz técnica e fiscal de suprimentos projetada para o mercado de Mato Grosso. A base de dados foi expandida para **7.602 insumos e serviços**, integrando os dados oficiais da Caixa/IBGE (SINAPI-MT) com insumos técnicos de alta especificação e serviços especializados demandados pela construção civil pesada e residencial de alto padrão em MT.

```
Total de Itens Ativos: 7.602 insumos e composições
├── Materiais Físicos de Obra: 4.931 itens (64,9%)
└── Serviços & Mão de Obra de Engenharia: 2.671 itens (35,1%)

Enquadramento Tributário Mato Grosso:
├── Sujeitos a Substituição Tributária (ICMS-ST MT): 1.516 itens (CEST mapeado)
├── Sujeitos ao Fundo Estadual FETHAB-MT: 48 itens (Agregados e Madeiras)
└── Políticas de Marcas Homologadas: 1.282 insumos com marcas qualificadas
```

---

### 2. Novos Insumos Técnicos Adicionados

Foram incorporados insumos de ponta com enquadramento NCM, CEST, alíquotas internas de MT e controle de marcas de primeira linha:

| Categoria | Descrição do Insumo | Unidade | Preço Ref. MT | NCM / CEST | Regramento MT |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Coberturas** | Telha Termoacústica Sanduíche PIR 30mm Pré-Pintada | m² | R$ 148,50 | 7308.90.10 / 10.058.00 | ICMS-ST MT · Marcas: Dânica, Termocanopus, Isoeste |
| **Aço & Estruturas** | Aço CA-50 Cortado e Dobrado em Central Tangará | kg | R$ 12,40 | 7214.20.00 / 10.001.00 | ICMS-ST MT · Marcas: Gerdau, ArcelorMittal |
| **Pisos & Revest.** | Porcelanato Acetinado Retificado 80x80cm Tipo A | m² | R$ 92,00 | 6907.21.00 / 10.034.00 | ICMS-ST MT · Marcas: Portobello, Eliane, Biancogres |
| **Argamassas** | Argamassa Colante AC-III Branca Grandes Formatos | sc 20kg | R$ 48,90 | 3824.50.00 / Isento | ICMS 17% MT · Marcas: Quartzolit, Votoran, Fortaleza |
| **Hidráulica** | Tubo PPR Termofusão PN 20 Água Quente DN 25mm | m | R$ 26,80 | 3917.39.00 / 10.015.00 | ICMS-ST MT · Marcas: Tigre, Amanco Wavin |
| **Elétrica / Solar** | Cabo Solar Fotovoltaico 6mm² 1.8kV Preto/Vermelho | m | R$ 9,80 | 8544.49.00 / Isento | ICMS 17% MT · Marcas: Prysmian, Cobrecom, Nexans |
| **Iluminação** | Painel Plafonier LED Embutir 36W 4000K Neutro | un | R$ 68,00 | 9405.11.90 / Isento | ICMS 17% MT · Marcas: Stella, Avant, Philips |
| **Pintura** | Tinta Acrílica Fosca Lavável Premium Anti-Mofo | lt 18L | R$ 489,00 | 3209.10.10 / 24.001.00 | ICMS-ST MT · Marcas: Suvinil, Coral, Sherwin-Williams |
| **Estrutura Madeira** | Viga de Madeira Tratada Itaúba / Garapeira em Bruto | m³ | R$ 3.850,00 | 4407.29.90 / Isento | FETHAB-MT Ativo · SEFAZ-MT Guia Florestal |
| **Serviços** | Instalação de Sistema Fotovoltaico 10 kWp Completo | cj | R$ 9.800,00 | LC 116 07.02 | ISSQN 3% TGA · Retenção INSS 11% |

---

### 3. As 3 Formas de Cadastro e Gestão de Materiais

A plataforma dispõe de 3 caminhos complementares para gerenciar a base de suprimentos:

#### 3.1. Cadastro Assistido por Inteligência Artificial (ModalCadastroMaterial)
- **Preenchimento Preditivo com IA:** O engenheiro digita termos cotidianos (ex: *"telha sanduiche pir"* ou *"argamassa ac3"*) e clica em **"Auto-Preencher com IA"**.
- A IA preenche instantaneamente: Categoria, Unidade, NCM canônico, CEST de Mato Grosso, indicação de ICMS-ST ou FETHAB-MT, alíquota de ICMS (17%), PIS/COFINS e marcas homologadas de referência.
- **Abas Especializadas:**
  - *Dados Técnicos:* Descrição, norma ABNT, perda técnica padrão e estoque mínimo.
  - *Custos & Venda:* Preço de custo, margem BDI sugerida, preço de venda e perda técnica.
  - *Fiscal Mato Grosso:* NCM, CEST, CFOP de entrada, ST, FETHAB e retenções municipais.
  - *Ficha Técnica Homologada:* Pré-visualização timbrada instantânea com o logo e selo da Guimarães Construtora.

#### 3.2. Importação em Lote via Planilhas CSV / Excel (ModalImportacaoLoteMateriais)
- **Carga de Arquivos em Massa:** Suporta envio de arquivos `.csv`, `.xlsx` ou colagem direta de texto delimitado por ponto-e-vírgula (`;`) ou vírgula (`,`).
- **Template Padronizado Disponível:** O botão *"Baixar Modelo de Planilha (.csv)"* entrega uma matriz já formatada com 11 colunas canônicas.
- **Validação Sintática em Tempo Real:** Identifica divergências, ausência de colunas obrigatórias e calcula a prévia antes de gravar no sistema.

#### 3.3. Painel Executivo de Materiais (`/plataforma/construtora/cadastro-materiais`)
- **Visão Unificada em 3 Abas:**
  1. *Cadastro Rápido com IA:* Formulário expansivo com assistente neural integrado.
  2. *Importação em Lote:* Arraste e solte de planilhas com tabela de pré-visualização.
  3. *Gerenciador de Materiais:* Tabela completa com busca instantânea por NCM, código ou marca, paginação, filtros de ICMS-ST e FETHAB-MT, e ações de **Editar**, **Duplicar** e **Excluir**.

---

### 4. Integração ao Catálogo Oficial SINAPI-MT

O componente principal `CatalogoMateriaisMt.tsx` foi enriquecido com:
- **Botões de Ação no Topo:** *Cadastrar Material (IA)* e *Importar em Lote*.
- **Ações Rápidas em Cada Linha:** Ícones de edição direta, duplicação e exclusão com feedback via Toast flutuante.
- **Destaque Visual para Itens da Construtora:** Linhas e badges dedicados `★ GUIMARÃES` para materiais criados pela equipe.
- **Exportação CSV Dinâmica:** Permite exportar tanto a base oficial quanto os insumos filtrados em tempo real na tela.

---

### 5. Rota e Acesso Rápido

- **Endereço da Rota:** `/plataforma/construtora/cadastro-materiais`
- **Atalhos Rápidos:** `/cadastro-materiais` e `/materiais`
- **Menu da Plataforma:** Seção *"Mercado e suprimentos"* › *"Cadastro de Materiais (IA & Lote)"* com ícone `PlusCircle`.
- **Barra 360 da Construtora:** Módulo fixado na suíte de engenharia com acesso em 1 clique.

---

*Guimarães Construtora · Solidez que constrói. Confiança que realiza.*
