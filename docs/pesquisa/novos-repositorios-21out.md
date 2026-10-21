# Nova rodada de repositórios — 21/10/2026

Três frentes pesquisadas em paralelo, sem repetir os 193 já avaliados. A licença de cada um foi conferida no arquivo LICENSE do repositório, além do package.json/pyproject e das pastas `ee/` e `enterprise/`. Regra do projeto: só MIT, Apache-2.0, BSD, ISC e PostgreSQL. Regra nova: **tudo open source e sem custo** (nada de API paga nem serviço comercial).

| Frente | Avaliados | Aprovados | Tabela |
|---|---|---|---|
| Legislação brasileira | 97 | 13 | `novos-legislacao.tsv` |
| Agentes autônomos, grafo, multiempresa e processos | 86 | 9 | `novos-agentes-grafo.tsv` |
| Negócios (imobiliária, ótica, construção, ERP, crédito, leilões, BI) | 188 | 36 | `novos-negocios.tsv` |

Os 57 aprovados novos entraram em `vendor/repos.tsv` com o commit fixado. O manifesto agora tem **225 repositórios**; `fm-s/open-nfse` saiu em duas frentes e conta uma vez.

## Destaques por necessidade do protótipo

- **Fiscal 2026:**
  - `sinete-dev/sinete` (NF-e/NFC-e com IBS/CBS, NFS-e Nacional, DANFE, A1/A3) e `fm-s/open-nfse` (NFS-e Nacional RTC 1.01, CNPJ alfanumérico).
  - `Mozurok/splitbr` (split payment) e `RAFAELDCOELHO/rfbcalc` (calculadora oficial de CBS/IBS).
  - `JoaoHenriqueBarbosa/FinOpenPOS`: PDV com NFC-e na mesma stack (tRPC + Drizzle + Turborepo). É a base da ótica.
- **LGPD:**
  - `ethyca/fides` (direitos do titular e mapa de dados), `sam247/openredaction` (PII com CPF/CNPJ) e `pgpartman/pg_partman` (retenção).
  - Já no código: consulta, exportação e eliminação com guarda legal, mais a trilha de auditoria.
- **PLD/COAF:**
  - `moov-io/watchman` (listas de sanções ONU/OFAC).
  - Já no código: Guardião PLD/COAF pela Resolução COFECI 1.336/2014.
- **Assinatura e pagamentos:** `xmldsigjs`, `xadesjs`, `signxml` e a especificação OpenAPI oficial do Pix (`bacen/pix-api`).
- **Agentes autônomos:**
  - `dbos-inc/dbos-transact-ts`: workflows duráveis no próprio Postgres, com cron, filas e espera de aprovação por dias.
  - OpenTelemetry com `openinference`.
  - Já no código: modo automático com alçada e rodada agendada.
- **Grafo:**
  - sigma + graphology (no código), `react-sigma`, `cosmos.gl` (mais de 50 mil nós, na GPU) e `dagre` (hierarquia).
  - `HKUDS/LightRAG`, que grava o GraphRAG direto no Apache AGE.
- **Multiempresa:** `stalniy/casl` (alçadas por perfil e por empresa, no back e no React) sobre o RLS que já temos.
- **Processos:** `paed01/bpmn-engine` (BPMN 2.0 em Node).
- **Imobiliária:**
  - `open-condo-software/condo` (cobrança e recibo).
  - `typst` e `docxtemplater` (contratos e laudos).
  - `signature_pad` (vistoria).
  - `gorse` (recomendação), `mgwr`/`spreg`/`interpret` (avaliação hedônica explicável).
  - `orama` e `instantsearch` (busca), `valhalla` e `OSRM` (isócronas).
- **Construção:** `dhtmlx/gantt` (só a Standard Edition, MIT).
- **Financeiro:** `actualbudget/actual` (regras de conciliação), parsers OFX.
- **Crédito e documentos:** `optbinning` e `toad` (scorecard), `RapidOCR` (CPU), `olmocr` (GPU) e `mrz` (CIN e passaporte).
- **BI:** `recharts`, `nivo`, `visx`, `echarts-for-react`, `Observable Plot`, `perspective` e `duckdb-wasm`.

## IA sem custo

A API paga de modelos saiu do caminho padrão. O redator usa um modelo aberto (Qwen ou Mistral, Apache-2.0) rodando num Ollama (MIT) próprio, pela API compatível que o `mod-ia` já tem (`IA_COMPATIVEL_URL`, `IA_MODELO_COMPATIVEL`). Sem modelo ligado, o texto é montado pela ficha.

## Lacunas sem nada aceitável (vamos construir)

- **Fiscal e trabalhista:** SPED, EFD-Reinf, DCTFWeb e FGTS Digital; eSocial e folha em TS (só há em Java, Go ou PHP).
- **Imobiliária:**
  - DIMOB (o único em TS é GPL), ITBI, ONR/e-Protocolo e matrícula.
  - Repasse e informe de IR do proprietário, garantias locatícias, vistoria comparativa e assinatura eletrônica completa (todas as opções são AGPL).
- **PLD:** comunicação ao Siscoaf e lista brasileira de PEP.
- **Ótica:** OS de laboratório, catálogo de lentes e receita.
- **Construção:**
  - Leitor de IFC permissivo (o `web-ifc` é MPL).
  - Curva S/EVM, medição por boletim, mapa de cotação e vendas na planta com INCC.
- **Leilões:** scrapers de leiloeiros, leitura de edital e custo total de arrematação.
- **ERP:** plano de contas brasileiro, DRE consolidada e centro de custo.
- **Crédito e documentos:** modelos de OCR treinados em documentos brasileiros e detecção de fraude em documento.

Já construído nesta rodada: Lei do Inquilinato (reajuste por IGP-M/IPCA do Banco Central e multa proporcional), CNPJ alfanumérico, Guardião PLD/COAF e direitos do titular.

## Recusados importantes

- `kalmonv/node-sped-nfe`: o package diz MIT, mas o arquivo é LGPL.
- `dlgiovani/salve-dimob`: o package diz MIT, mas o arquivo é GPL.
- `nfewizard-io` (GPL) e `PyNFe` (LGPL).
- Marble (Elastic) e Jube (AGPL), de PLD.
- Inngest (SSPL) e Restate (BUSL), de agentes.
- Phoenix (ELv2) e FalkorDB (SSPL).
- `bpmn-js`: a cláusula própria obriga manter a marca d'água.
- Camunda 8.
- n8n (fair-code) e Windmill (AGPL).
- Zitadel e Permify (AGPL); Logto (MPL).
- Twenty, Bigcapital, Midday e Lago (AGPL); Akaunting (BUSL); Invoice Ninja (ELv2).
- Metabase e Grafana (AGPL).
- DocuSeal, Documenso, OpenSign e LibreSign (AGPL).
- Typesense (GPL).
- `web-ifc` (MPL) e IfcOpenShell (LGPL).
- `microrealestate`: virou fair-code em fev/2026; só até o commit `479d0ad` é MIT.

## Cuidados ao usar

- **Mastra:** não usar as pastas `ee/`.
- **DBOS:** não instalar `@dbos-inc/dbos-enterprise`.
- **Cosmograph:** usar `@cosmos.gl/graph` (MIT), nunca `@cosmograph/cosmos` (CC-BY-NC).
- **OpenSanctions:** o código é MIT, mas os dados são CC-BY-NC.
- **Meilisearch:** tem arquivos BUSL.
- **dhtmlx/gantt:** o recurso PRO é comercial.
- **akretion/sped-extractor:** declara MIT só no pyproject, sem arquivo LICENSE. Fica de fora até o autor publicar a licença.
