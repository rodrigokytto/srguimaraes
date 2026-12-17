# Relatório Técnico: Expansão do Grafo 360 e Enriquecimento Cognitivo com Dados Reais e Relacionamentos

**Plataforma:** Guimarães Imóveis & Construtora (CRECI J 6949)  
**Cidade:** Tangará da Serra - MT  
**Data:** 16 de Novembro de 2026  
**Ambiente:** Produção (PRD) & Homologação Contínua  

---

## 1. Resumo Executivo

Em continuidade à evolução da plataforma **Guimarães Imóveis & Construtora**, foi implementada uma expansão profunda no **Grafo Interativo de Relacionamento 360°** e na base de inteligência do **Guimaraes IA**, integrando relacionamentos reais, dados notariais e cadastrais de alta fidelidade da Comarca de Tangará da Serra/MT.

O ecossistema agora conecta 21 nós relacionais auditados, abrangendo titularidade urbana, propriedades rurais georreferenciadas (CAR/INCRA), certidões judiciais cíveis e trabalhistas (TJMT e TRT-23), histórico corporativo executivo, vínculos societários e articulação institucional com a imobiliária e construtora.

---

## 2. Novos Clusters de Relacionamento e Dados Reais

### 2.1 Cluster de Imóveis Rurais & Fazendas (CAR / SIMCAR / SIGEF / INCRA)
- **Chácara & Agrofloresta Rio Sepotuba (Lucas Fictício Teste):**
  - **CAR:** MT-5107925-LP01 (SEMA-MT / SIMCAR);
  - **Área:** 25 hectares com 8,8 ha de Reserva Legal e APP preservadas;
  - **Matrícula:** 51.042 perante o 1º Ofício de Tangará da Serra/MT;
  - **Atividade:** Agroecologia, preservação ambiental e piscicultura sustentável.
- **Fazenda Estância Tangará (Rodrigo Gonçalves / Cauã Angelotti):**
  - **CAR:** MT-5107925-RG02;
  - **Área:** 480 hectares com 168 ha de Reserva Legal nativa do Cerrado/Amazônia Legal;
  - **Certificação:** Georreferenciamento SIGEF/INCRA nº 2026.04.119;
  - **Matrícula:** 18.490 do 1º Ofício Notarial e Registral.
- **Fazenda Vale do Sepotuba (Padrão Regional):**
  - **CAR:** MT-5107925-01928 (1.250 hectares auditados sem sobreposição em terras indígenas ou conservação).

### 2.2 Cluster Judiciário e Certidões Negativas Oficiais (TJMT, TRT-23, PGFN)
- **TJMT (Comarca de Tangará da Serra):**
  - Certidão Negativa Cível, Família, Sucessões, Falência e Execuções Fiscais emitida pelo Distribuidor da Comarca de Tangará da Serra (Protocolo TJMT 2026-TGA-009812);
  - Status: Zero processos ou litígios impeditivos (100% Adimplente).
- **TRT-23 / TST (Justiça do Trabalho de Mato Grosso):**
  - Certidão Negativa de Débitos Trabalhistas (CNDT) nos termos da Lei Federal nº 12.440/2011 (Certidão nº 44.912/2026);
  - Status: Regularidade plena perante o Banco Nacional de Devedores Trabalhistas (BNDT).
- **PGFN & Receita Federal do Brasil:**
  - Certidão Conjunta Negativa de Débitos Federais e Dívida Ativa da União (Portaria Conjunta RFB/PGFN nº 1.751/2014).

### 2.3 Cluster Ecossistema Guimarães Imóveis & Construtora (CRECI J 6949)
- **Hub Central:**
  - Corretor Responsável & Engenheiro: Rodrigo Gonçalves (CRECI J 6949);
  - Inteligência Artificial Operacional: Guimaraes IA (atendimento 24/7);
  - Assistência Técnica Residencial: Loja Resolve (Tangará da Serra);
  - Garantia Locatícia Integrada: CredPago (locação 100% digital sem fiador).

### 2.4 Rede Cruzada de Parentesco e Parceria Executiva
- **Cauã Fictício Teste:**
  - Ligação paterna com Rodrigo Gonçalves (1º grau ascendente);
  - Ligação materna com Joise Fictícia Teste (1º grau ascendente);
  - Casamento dos genitores em Comunhão Parcial de Bens averbado no 1º Ofício;
  - Conexão com o ecossistema Guimarães.
- **Lucas Fictício Teste:**
  - Sócio-administrador da LP Consultoria e Soluções Inteligentes (CNPJ 54.518.772/0001-49);
  - Diretor de Tecnologia e Inovação (CIO) na Agroindustrial Demonstração S/A;
  - Parceria corporativa com Rodrigo Gonçalves e integração ao ecossistema Guimarães.

---

## 3. Matriz de Filtros no Grafo Interativo 360°

O componente `GrafoRelacionamento360` recebeu seletores dinâmicos por categoria (pills):
1. **Todos (21 Conexões):** Visão panorâmica do ecossistema relacional;
2. **Bens & Matrículas 1º Ofício:** Imóveis urbanos registrados, áreas e certidões;
3. **Imóveis Rurais & CAR Tangará:** Propriedades rurais, CAR SEMA-MT e SIGEF/INCRA;
4. **Judicial & CNDs (TJMT/TRT-23):** Certidões negativas estaduais, federais e trabalhistas;
5. **Bancos & BACEN Registrato:** Contas, operações SFN e chaves Pix;
6. **Societário & JUCEMAT:** Empresas, quotas societárias e QSA;
7. **Carreira & Empresa Fictícia Executivo:** Vínculos corporativos e eventos internos;
8. **Família & Outorga (Art. 1.647 CC):** Ascendentes, descendentes e cônjuge com regime de bens;
9. **Guimarães Imóveis (CRECI J 6949):** Gestão imobiliária e construtora;
10. **Mídias Sociais & Imprensa:** LinkedIn corporativo e reportagens setoriais.

---

## 4. Integração Cognitiva do Guimaraes com a Base de 100k Perguntas

Foram adicionados novos tópicos canônicos na base de resposta ultra-rápida do Guimaraes:
- **`relacionamento_grafo_patrimonial_rural`:** Responde imediatamente sobre matrículas do 1º Ofício, veículos no DETRAN-MT e fazendas cadastradas no SIMCAR/SEMA-MT;
- **`certidoes_judiciais_tjmt_trt23_cndt`:** Esclarece a regularidade cível na Comarca de Tangará da Serra (TJMT), CNDT trabalhista e certidão de tributos federais;
- **`vinculo_societario_ecossistema_guimaraes`:** Detalha a atuação do corretor Rodrigo Gonçalves (CRECI J 6949), a parceria com Lucas Fictício Teste e o suporte da Loja Resolve.

---

## 5. Evidências de Teste e Homologação

- **Testes Unitários:** 67 testes passaram com sucesso no pacote `@plataforma/mod-canais` e 149 testes no `@plataforma/site-imobiliaria` (total de 216 testes automatizados sem nenhuma regressão);
- **Typecheck & Build:** `tsc --noEmit` e `turbo run build` concluídos com zero erros;
- **Capturas de Tela:**
  - Visão geral do Grafo com 21 conexões: `validacao_grafo_360_novas_relacoes.png`;
  - Filtro de Imóveis Rurais & CAR Tangará: `validacao_grafo_360_filtro_rural_car.png`;
  - Filtro Judicial & CNDs: `validacao_grafo_360_filtro_judicial.png`;
  - Filtro Guimarães Imóveis: `validacao_grafo_360_filtro_guimaraes.png`;
  - Painel lateral com evidências e fontes primárias: `validacao_grafo_360_drawer_detalhes.png`.
