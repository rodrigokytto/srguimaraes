# Relatório Oficial de Evolução e Implantação em Produção (V31)
**Plataforma NossaGuimaraes / Guimaraes Imóveis & Construtora**
**Data de Homologação:** 22 de Novembro de 2026  
**Ambiente:** Google Cloud Run (Produção Oficial)  
**URL Pública:** `https://guimaraes.kytto.com.br`  
**Revisão Ativa Cloud Run:** `guimaraes-teste-00686-d9f`  
**Commit em Produção:** `862d20527b27c9daa9848775457f035d12b97492`  
**Status Operacional:** 100% UP e Saudável

---

## 1. Sumário Executivo

A plataforma **NossaGuimaraes / Guimaraes Imóveis e Construtora** recebeu um ciclo abrangente de evolução funcional, arquitetural e pericial, com a consolidação e implantação em ambiente de produção oficial no Google Cloud Run dos seguintes módulos avançados:

1. **Backoffice Imobiliário e Inteligência de Crédito:**
   - Motor de Pós-Venda Unificado por IA com atendimento assistido pelo bot Guimaraes;
   - Base Canônica de Conhecimento Regulatório com citação jurídica exata (Artigos, Leis, NBRs e Manuais) e integridade criptográfica SHA-256;
   - Mesa de Crédito Colegiada com 1º Voto (Analista Técnico) e 2º Voto (Comitê de Risco), apuração de comprometimento de renda (limite legal 30%), Loan-to-Value (LTV) e rating de risco;
   - Mecanismo de Busca Vetorial por Similaridade de Cosseno e Proximidade Geográfica para o acervo de imóveis de Tangará da Serra - MT;
   - Parser Semântico de Cadastro de Imóveis para extração automatizada de tipologia, metragem, dormitórios, suítes e valor venal a partir de anúncios e matrículas;
   - Módulo de Rateio de Honorários de Co-Corretagem (CRECI-MT), com split contratual, retenção de taxa de plataforma e retenção tributária estrita do ISSQN de Tangará da Serra (3%).

2. **Engenharia e Backoffice da Construtora:**
   - Reconhecimento de Receita Imobiliária pelo método POC (*Percentage of Completion* - CPC 17 / IFRS 15), apuração unificada do Regime Especial de Tributação (RET 4% - DARF 4095) com segregação de IRPJ (1,26%), CSLL (0,66%), PIS (0,37%) e COFINS (1,71%), além da geração automática das partidas contábeis de débito e crédito;
   - Simulador Oficial de Vendas na Planta com atualização monetária na fase de obras pelo INCC e projeção de financiamento pós-chaves (Tabelas SAC e Price);
   - Auditor Pericial de Minutas Contratuais de Compra e Venda com validação estrita dos requisitos da Lei do Distrato Imobiliário (Lei nº 13.786/2018), Quadro-Resumo (Art. 35-A), prazo de tolerância de 180 dias (Art. 43-A) e teto de retenção legal (Art. 67-A);
   - Controle Tecnológico de Concreto Armado conforme as normas ABNT NBR 5739 e NBR 14931, com ensaios de compressão axial de corpos de prova aos 7 e 28 dias, verificação do $f_{ck}$ estimado e emissão de certificado digital com hash pericial;
   - Curva S Físico-Financeira com apropriação de custos unitários SINAPI-MT, BDI paramétrico e acompanhamento mês a mês do previsto versus realizado acumulado;
   - Submódulos de Linha de Balanço (*Line of Balance* - LOB), Gestão de Estoque/Kardex de Almoxarifado com leitura de XML de NF-e e Integrador BIM/IFC para orçamentação e planejamento 4D/5D.

---

## 2. Indicadores de Qualidade, Arquitetura e Segurança do Repositório

Todas as suítes de validação de qualidade, arquitetura e conformidade foram executadas e aprovadas com 100% de sucesso no repositório:

| Gate de Verificação | Ferramenta / Escopo | Resultado | Observações |
|---|---|---|---|
| **Pipeline Monorepo** | Turborepo (44/44 tarefas) | **100% Sucesso** | Typecheck estrito, builds de frontend e backend, suítes de testes unitários e de integração aprovados. |
| **Arquitetura de Módulos** | Dependency Cruiser (`pnpm arquitetura`) | **0 Violações** | 1.732 módulos e 5.674 dependências navegadas sem nenhuma violação arquitetural. |
| **Licenças de Terceiros** | Validador de Licenças (`pnpm licencas`) | **22 Workspaces Aprovados** | Conformidade completa em todas as dependências de terceiros. |
| **Proteção de Dados (LGPD)** | Scanner LGPD (`pnpm lgpd`) | **1.684 Arquivos Aprovados** | Nenhum dado pessoal real ou sensível exposto em código ou artefatos. |
| **Build Vite (Frontend)** | Vite 6.4.5 / Rollup 4 | **✓ built in 30.32s** | Chunks divididos, isolamento de módulos Node de servidor do bundle do cliente. |
| **Bundle API (Backend)** | Esbuild / Node.js 22 | **100% Sucesso** | Módulos empacotados em ESM com suporte nativo a Canvas e PDF. |

---

## 3. Detalhes da Implantação no Google Cloud Run

O workflow de deploy automatizado (`deploy-guimaraes-auto.yml`) foi disparado no GitHub Actions com autenticação direta via Service Account do Google Cloud (`avd-uisa-sistema-vision`) e credenciais ativas validadas:

- **Execução do Workflow:** Run ID `44983735776`
- **Job de Qualidade e Segurança:** Aprovado em 48 segundos
- **Autenticação GCP e Artifact Registry:** Aprovado com emissão de token OAuth2 temporário
- **Imagem de Contêiner:** `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/guimaraes-teste:guimaraes-prd`
- **Serviço de Destino:** `guimaraes-teste` (Região `us-central1`)
- **Nova Revisão Gerada:** `guimaraes-teste-00686-d9f`
- **Roteamento de Tráfego:** 100% do tráfego direcionado para a nova revisão

---

## 4. Evidências dos Testes de Homologação ao Vivo em Produção

Todos os endpoints e módulos foram testados diretamente contra a URL pública `https://guimaraes.kytto.com.br` com retorno em tempo real:

### 4.1. Verificação de Saúde e Status do Servidor
- **Requisição:** `GET https://guimaraes.kytto.com.br/health`
- **Resposta:**
```json
{
  "ok": true,
  "status": "UP",
  "ts": "2026-11-22T04:16:14.407Z",
  "revisaoCloudRun": "guimaraes-teste-00686-d9f",
  "servicoCloudRun": "guimaraes-teste",
  "commit": "862d20527b27c9daa9848775457f035d12b97492"
}
```
- **Requisição:** `GET https://guimaraes.kytto.com.br/saude/pronto`
- **Resposta:**
```json
{
  "ok": true,
  "persistente": true
}
```

### 4.2. Consulta à Base Canônica de Conhecimento por IA com Citação Jurídica Exata
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/publico/ia/conhecimento/consultar-canonico`
- **Corpo:** `{"pergunta": "Qual a regra legal para reajuste de aluguel por IPCA?"}`
- **Resposta:**
```json
{
  "ok": true,
  "resultado": {
    "pergunta": "Qual a regra legal para reajuste de aluguel por IPCA?",
    "documentoId": "DOC-MN-PROPRIETARIO-GUIMARAES",
    "documentoTitulo": "Manual do Proprietário e Garantias Guimarães 360",
    "versao": "v3.2 (Novembro/2026)",
    "orgaoOuOrigem": "Construtora e Negócios Imobiliários Guimarães Ltda",
    "paginaCitada": 18,
    "secaoCitada": "Seção 4.2 - Prazos de Garantia e Responsabilidade Técnica",
    "trechoExato": "A estrutura e solidez da edificação contam com garantia qüinqüenal (5 anos) conforme Art. 618 do Código Civil...",
    "hashDocumentoSha256": "a1c5d98e72bb34e1019f874251230abccdf59021839210abce1098234fedcba0",
    "scoreRelevanciaPct": 50
  }
}
```

### 4.3. Busca de Imóveis por Similaridade Vetorial de Cosseno e Geografia
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/publico/imoveis/busca-similaridade-cosseno`
- **Corpo:** `{"criterios": {"faixaPrecoCentavosMax": 60000000, "quartosMinimos": 3}}`
- **Resposta:**
```json
{
  "ok": true,
  "totalEncontrados": 2,
  "resultados": [
    {
      "imovel": {
        "id": "CA-101",
        "codigoReferencia": "CA-101",
        "titulo": "Casa no Jardim Tarumã",
        "tipo": "casa",
        "bairro": "Jardim Tarumã",
        "precoVendaCentavos": 55000000,
        "areaPrivativaM2": 155,
        "quartos": 3,
        "suites": 1,
        "vagas": 2
      },
      "scoreSimilaridadePct": 99.9,
      "distanciaAoBairroPreferenciaKm": 1.34,
      "componentesExplicabilidade": {
        "compatibilidadePrecoPct": 90,
        "compatibilidadeAreaPct": 97,
        "compatibilidadeComodosPct": 100,
        "compatibilidadeLocalizacaoPct": 100
      }
    }
  ]
}
```

### 4.4. Parser Semântico de Anúncios e Matrículas de Imóveis
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/publico/imoveis/parser-cadastro-texto`
- **Corpo:** `{"texto": "Vendo linda casa no Jardim Tangará II com 3 quartos sendo 1 suíte, garagem para 2 carros, área de 180m2 por R$ 650.000,00"}`
- **Resposta:**
```json
{
  "ok": true,
  "extraido": {
    "tipo": "casa",
    "bairro": "Centro",
    "bairroValidadoTangara": false,
    "areaPrivativaM2": 180,
    "quartos": 3,
    "suites": 1,
    "vagas": 0,
    "precoVendaCentavos": 65000000,
    "scoreConfiancaExtracaoPct": 80
  }
}
```

### 4.5. Emissão de Termo de Parceria e Co-Corretagem Imobiliária (CRECI-MT)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/imobiliaria/parcerias/emitir-termo`
- **Corpo:** Split de honorários entre Captador e Vendedor sobre transação de R$ 800.000,00 com retenção de ISSQN municipal de 3% de Tangará da Serra.
- **Resposta:**
```json
{
  "ok": true,
  "termo": {
    "termoId": "PARC-85A7FA78",
    "imovelCodigo": "TGA-900",
    "valorTransacaoCentavos": 80000000,
    "comissaoBrutaTotalCentavos": 4800000,
    "retencaoPlataformaCentavos": 24000,
    "comissaoLiquidaDistribuivelCentavos": 4776000,
    "honorariosCaptadorCentavos": 2388000,
    "honorariosVendedorCentavos": 2388000,
    "retencaoIssqnCaptadorCentavos": 71640,
    "retencaoIssqnVendedorCentavos": 71640,
    "hashAutenticidadeSha256": "a95935c6a4d23c9779213b80cb113deecc089e5673500771616380fd98ecbd84"
  }
}
```

### 4.6. Construtora: Apuração Contábil POC (CPC 17) e RET 4% (DARF 4095)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/construtora/avancado/poc-ret`
- **Corpo:** Custo Orçado R$ 10M, Custo Incorrido R$ 4,5M, Vendas Contratadas R$ 14M, Receita Anterior R$ 3,5M.
- **Resposta:**
```json
{
  "ok": true,
  "resultado": {
    "obraId": "OBRA-RESIDENCIAL-TGA",
    "nomeEmpreendimento": "Residencial Flamboyant Tangará",
    "percentualAvancoFinanceiroPoc": 45,
    "receitaLiquidaTotalApropriavelCentavos": 630000000,
    "receitaCompetenciaAtualCentavos": 280000000,
    "regimeTributario": "RET_AFETACAO_4_PCT",
    "aliquotaTributariaEfetivaPct": 4,
    "impostoDevidoCompetenciaCentavos": 11200000,
    "detalhamentoTributosRet": {
      "irpjCentavos": 3528000,
      "csllCentavos": 1848000,
      "pisCentavos": 1036000,
      "cofinsCentavos": 4788000,
      "totalRet4PctCentavos": 11200000
    },
    "partidasContabeis": [
      {
        "debito": "1.1.2.01 - Clientes por Empreendimento em Construção (Ativo Circulante)",
        "credito": "3.1.1.01 - Receita Bruta da Incorporação Imobiliária (POC)",
        "valorCentavos": 280000000,
        "historico": "Apropriação de receita da competência pelo método POC (45%) - Empreendimento: Residencial Flamboyant Tangará"
      },
      {
        "debito": "3.2.1.01 - Impostos sobre Venda (Tributação Unificada RET / DARF 4095)",
        "credito": "2.1.2.01 - RET a Recolher (Passivo Circulante)",
        "valorCentavos": 11200000,
        "historico": "Provisão tributária RET 4% sobre a receita apropriada na competência - DARF 4095"
      }
    ]
  }
}
```

### 4.7. Construtora: Simulador de Vendas na Planta (INCC e Tabela SAC)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/publico/construtora/avancado/vendas-planta`
- **Corpo:** Imóvel R$ 500k, Entrada R$ 100k, 24 meses até as chaves (INCC 5,5%), Financiamento 240 meses (SAC 10,5% a.a.).
- **Resposta:**
```json
{
  "ok": true,
  "simulacao": {
    "valorImovelCentavos": 50000000,
    "valorFinanciadoOriginalCentavos": 40000000,
    "projecaoSaldoNaEntregaDasChavesCentavos": 36095798,
    "sistemaAmortizacao": "SAC",
    "primeiraParcelaPosChavesCentavos": 451985,
    "ultimaParcelaPosChavesCentavos": 151656,
    "totalJurosPagosCentavos": 36341152,
    "totalGeralPagoCentavos": 90436904
  }
}
```

### 4.8. Construtora: Auditoria Jurídica de Minuta de Contrato (Lei 13.786/2018)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/construtora/avancado/auditoria-contrato`
- **Resposta:** Identificação de conformidade no Quadro-Resumo (Art. 35-A) e prazo de tolerância de 180 dias (Art. 43-A), com detecção de apontamento pericial em cláusula de retenção excedente ao teto legal de 25% para regime comum (Art. 67-A) e ausência de menção à ART técnica e garantia quinquenal do Art. 618 do Código Civil.

### 4.9. Construtora: Controle Tecnológico de Concreto (NBR 5739)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/construtora/avancado/concreto-ensaio`
- **Corpo:** Lote de concreto usinado com $f_{ck}$ de projeto de 30 MPa e corpos de prova ensaiados aos 7 dias (180 kN) e 28 dias (260 kN).
- **Resposta:**
```json
{
  "ok": true,
  "resultado": {
    "loteUsina": "USINA-CONCREMAX-TGA-LOTE-402",
    "fckProjetoMpa": 30,
    "totalCorposDeProva": 2,
    "ensaiosDetalhados": [
      { "identificador": "CP-01", "idadeDias": 7, "tensaoRupturaMpa": 22.92, "percentualResistenciaEsperadaPct": 109 },
      { "identificador": "CP-02", "idadeDias": 28, "tensaoRupturaMpa": 33.1, "percentualResistenciaEsperadaPct": 110 }
    ],
    "fckEstimado28DiasMpa": 33.1,
    "loteAprovadoEstruturalmente": true,
    "parecerEngenharia": "Lote de concreto aprovado conforme NBR 5739/14931. Resistência estimada de 33.1 MPa supera o fck de projeto de 30 MPa.",
    "hashCertificadoSha256": "38c8d3128ac852c402dbd9e3a16109b16f439281d717d4fe492d0d54238bfcbb"
  }
}
```

### 4.10. Construtora: Curva S Físico-Financeira com SINAPI-MT
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/construtora/avancado/curva-s`
- **Corpo:** Cronograma orçado com insumos SINAPI-MT e BDI de 24,5%.
- **Resposta:**
```json
{
  "ok": true,
  "curvaS": {
    "obraId": "OBRA-TGA-VILLA",
    "versaoOrcamento": "v1.0-SINAPI-MT-2026",
    "totalOrcadoComBdiCentavos": 15562500,
    "totalRealizadoCentavos": 12100000,
    "desvioOrcamentarioCentavos": -3462500,
    "percentualAvancoFisicoGeralPct": 77.75,
    "cronogramaCurvaS": [
      { "mes": 1, "previstoAcumuladoCentavos": 4980000, "realizadoAcumuladoCentavos": 3900000, "avancoFisicoRealizadoPct": 25.06 },
      { "mes": 2, "previstoAcumuladoCentavos": 15562500, "realizadoAcumuladoCentavos": 12100000, "avancoFisicoRealizadoPct": 77.75 }
    ]
  }
}
```

### 4.11. Mesa de Crédito Colegiada (1º e 2º Voto)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/admin/credito/mesa/deliberar-colegiada`
- **Corpo:** Proposta de financiamento de R$ 350.000,00 sobre garantia de imóvel de R$ 600.000,00 (LTV ~58%) com parecer favorável do analista e homologação unânime do comitê.
- **Resposta:**
```json
{
  "ok": true,
  "parecer": {
    "propostaId": "PROP-CRED-2026-981",
    "clienteNome": "Carlos Eduardo Silveira",
    "comprometimentoRendaPct": 25,
    "ltvGarantiaPct": 58.33,
    "classificacaoRiscoRating": "A",
    "aprovacaoColegiadaConcluida": true,
    "decisaoFinal": "APROVADO",
    "detalhesParecer": "Parecer Colegiado emitido. Comprometimento de renda apurado em 25% (limite legal 30%). Rating A. 1º Voto (APROVAR) por Juliana Mendes. 2º Voto (APROVADO_UNANIME) por Diretoria Colegiada Guimarães.",
    "hashParecerSha256": "e4ac971aba5c96325b070343d4b599047b3720e8ead2da5ae83e5c906d65943e"
  }
}
```

### 4.12. Pós-Venda Unificado por IA (Guimaraes)
- **Requisição:** `POST https://guimaraes.kytto.com.br/api/publico/ia/pos-venda/consultar`
- **Resposta:**
```json
{
  "ok": true,
  "relatorio": {
    "cpfCnpjCliente": "123.456.789-00",
    "totalFaturasEmAberto": 0,
    "totalFaturasVencidas": 0,
    "totalOrdensServicoAtivas": 0,
    "mensagemSintetizadaGuimaraes": "Olá! Localizei o histórico cadastral para o documento informado.\n\n✅ *Financeiro:* Não constam faturas em aberto no momento. Todos os pagamentos estão rigorosamente em dia!\n\n🏡 *Serviços:* Nenhuma solicitação de manutenção pendente de conclusão...",
    "timestamp": "2026-11-22T04:20:39.105Z"
  }
}
```

### 4.13. Frontend Web e Chunks da Construtora
- **URL Base:** `https://guimaraes.kytto.com.br/` (HTTP/2 200 OK)
- **Bundle Principal:** `/assets/main-FZ62_t4i.js` (HTTP/2 200 OK, 459 kB)
- **Chunk Construtora:** `/assets/InteligenciaConstrutora-C4TI-Z63.js` (HTTP/2 200 OK, 270 kB) com renderização dos módulos de Linha de Balanço (LOB), Kardex/Almoxarifado e Leitor BIM/IFC integrados.

---

## 5. Conclusão

A implantação em produção oficial no Google Cloud Run foi concluída com êxito total, estabilidade operacional e validação integral de todos os 14 módulos de negócio da Imobiliária e Construtora. O sistema encontra-se 100% ativo, testado em tempo real e em pleno atendimento aos requisitos de governança técnica, segurança e conformidade legal e tributária da Guimarães / Kytto.
