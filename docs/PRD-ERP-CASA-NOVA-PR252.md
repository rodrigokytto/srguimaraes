# PRD — ERP Casa Nova: catálogo, cupons e fretes regionais

**Entrega:** [PR #252](https://github.com/rrodrigogon-byte/Imob_facil/pull/252) — `feat(erp): catálogo, cupons e fretes regionais completos`  
**Solicitante:** Rodrigo  
**Data de consolidação:** 19/11/2026; consulta do status remoto às 00:28 UTC, coleta visual a partir de 00:32 UTC.  
**Último código informado:** `49c7cd087dba7b58827c8706ee99100c4bee8a4b`  
**Último documental informado:** `3c790f7442aad460793975c472ebc74da1ccf057`  
**Status da entrega:** implementado e testado localmente; PR aberto e sem merge. Não aprovado nem publicado.

## 1. Objetivo e resultado esperado

Consolidar no ERP Casa Nova o cadastro persistente de produtos, materiais e serviços, seus parâmetros fiscais e projeções operacionais, além de cupons e da tabela regional de fretes de Tangará da Serra–MT. O resultado deve permitir que a operação cadastre, consulte, edite, duplique, ative/inative e exclua logicamente esses registros com segurança de tenant/empresa, controle de versão e auditoria, sem transformar cadastro ou simulação em emissão fiscal, cobrança, despacho ou consumo transacional.

O escopo corresponde ao que foi implementado no PR #252. Este documento não autoriza requisitos futuros, migração, dependência nova, publicação ou desenvolvimento adicional.

## 2. Escopo consolidado

### Incluído e implementado

- Catálogo persistente de **produto, material e serviço**, com identificação, SKU, descrição, categoria, marca, fabricante, modelo, referência, características, dados comerciais/logísticos, fornecedor e unidades.
- Parâmetros fiscais de mercadorias e serviços, incluindo unidades tributáveis/conversão, NCM, CEST, origem, CFOP, CST/CSOSN, ICMS/ST/MVA, PIS/Cofins/IPI, LC 116, códigos de serviço, NBS, município, ISS/retenções e IBS/CBS/classificação tributária.
- CRUD do catálogo, duplicação em rascunho, inativação, exclusão lógica com confirmação, auditoria, unicidade de SKU e versionamento otimista.
- Projeção comercial pública da loja sem custo, fiscal privado ou tenant; consulta autenticada do PDV, sem emissão, baixa de estoque ou autorização SEFAZ simulada.
- CRUD de **cupons**, duplicação, ativação/pausa, exclusão lógica, auditoria, regras comerciais, limites, validade, bairros, categorias e canais.
- CRUD de **faixas de frete regionais**, com cobertura, modalidade, cálculo, tarifas, limites, prazo, dias/janelas, veículo, prioridade, vigência, fonte e observações.
- Importação explícita de **32 rascunhos** de cobertura: 28 bairros da referência municipal de 2016 e quatro distritos do histórico de 2014, sem inventar CEP, preço, distância, prazo ou dia de atendimento.
- Consulta e simulação pública de cupons e fretes, com verificação no servidor.

### Fora do escopo desta entrega

- Emissão ou autorização de NF-e, NFC-e ou NFS-e, consulta certificada de tabelas tributárias vigentes, credenciamento, certificado ou provedor fiscal homologado.
- PostgreSQL externo/produção, deploy, homologação fiscal, cobrança, contratação, despacho, rastreamento ou operação real de entrega.
- Consumo de cupom, comprovação autoritativa de primeira compra/CPF, baixa de limite, aplicação automática em pedido transacional ou disparo de campanhas/WhatsApp.
- Migração silenciosa da base referencial SINAPI/Resolve ou criação de cadastro persistente a partir de itens mockados.
- Certificação de cobertura de todos os endereços de Tangará da Serra em 2026, geocerca, polígono, zoneamento legal, GPS, rota ou quilometragem inventada.

## 3. Requisitos funcionais e não funcionais

Os IDs abaixo são a referência de rastreabilidade deste PRD; não representam requisitos além das especificações entregues.

| ID | Requisito consolidado | Critério de aceite observável |
|---|---|---|
| **CAT-001** | Cadastro de produto, material e serviço | **Novo Item** abre formulário persistente. Produto, material e serviço exibem os campos pertinentes. Cancelar não grava; salvar só confirma após resposta do servidor; falhas são explícitas. Serviço usa NFS-e, não exibe NCM, não controla estoque e não fica disponível no PDV NFC-e. |
| **CAT-002** | CRUD persistente do catálogo | Consultar, editar, inativar e excluir refletem o registro persistido. SKU não vazio é único por empresa, ignorando caixa e espaços nas extremidades. PUT/DELETE exigem a versão vigente e conflito não sobrescreve alteração concorrente. Excluir exige confirmação, é exclusão lógica e preserva auditoria; item com saldo positivo é rejeitado pelo servidor. |
| **CAT-003** | Duplicação segura e estoque | Duplicar abre uma cópia não persistida, editável, sem reutilizar identidade, SKU/GTIN, saldo, revisão fiscal, histórico ou publicação. O servidor mantém a cópia em rascunho. O saldo é somente leitura e não pode ser alterado pelo formulário. |
| **CAT-004** | Dados fiscais e pendências | O cadastro aceita os parâmetros fiscais previstos para mercadoria e serviço, preserva opcionais ausentes como `null`, separa origem e CST ICMS de dois dígitos e trata MVA como margem. Pendências ficam visíveis; revisão contábil é informativa. Nenhum endpoint deste escopo autoriza emissão ou SEFAZ. |
| **CAT-005** | Projeção comercial e PDV | A loja recebe somente itens ativos explicitamente publicados e campos comerciais. O PDV consulta mercadorias autenticadas disponibilizadas, bloqueia pendências e não cobra, movimenta estoque, emite documento ou fabrica autorização/histórico. |
| **SEC-001** | Tenant, empresa, permissão e auditoria | Tenant e empresa vêm da sessão/site autenticado, nunca de empresa arbitrária no payload. Não há gravação consolidada pelo alias `todas`. A API aplica autenticação, permissão, RLS/transação, auditoria e proteção contra resposta de empresa anterior após troca de contexto. |
| **CUP-001** | Cadastro persistente de cupons | O formulário permite código único, título/descrição, tipo/valor, pedido mínimo, teto, validade, limites global/por CPF, primeira compra, bairros, categorias e canais. Salvar, recarregar e editar usam o servidor; valores monetários são centavos e datas são persistidas em UTC a partir do horário de Cuiabá. |
| **CUP-002** | Operação e simulação de cupons | Duplicar cria rascunho editável sem código; ativar/pausar altera status; excluir exige confirmação e mantém auditoria. Simulação verifica cupom real, status, vigência, mínimo, teto, canal e cobertura. Restrição de categoria exige categoria elegível; primeira compra/limite por CPF dependem de identidade e histórico autoritativos. Simulação não consome uso, não prova identidade e não executa brinde/campanha. |
| **FRE-001** | Cadastro persistente de faixas de frete | A faixa permite região, município/UF/IBGE, bairros/localidades, CEP opcional, descrição, modalidade, cálculo fixo/por km/combinado/sob consulta, tarifas, distância, km inclusos, retorno, mínimo, gratuidade, peso, prazo, dias/janela, veículo, prioridade, vigência, fonte e observações. CRUD, duplicação, ativação/pausa e exclusão lógica usam confirmação, versão e auditoria. Vazio é `null/a configurar`; zero é gratuidade explícita. |
| **FRE-002** | Importação regional como rascunho | A ação de carregar regiões só grava após confirmação e adiciona 28 bairros e quatro distritos como rascunhos. Não inventa CEP, tarifa, distância, prazo ou dias; códigos existentes são ignorados e falhas/conflitos aparecem em relatório. O Centro começa como central; demais bairros e distritos permanecem revisáveis/classificáveis. |
| **FRE-003** | Consulta e simulação pública de frete | A loja consulta faixas ativas no servidor. Cobertura por bairro/localidade/CEP é explícita; CEP enviado tem oito dígitos; ausência de distância/peso quando necessários impede cotação; sobreposição de mesma prioridade não é escolhida arbitrariamente. Sob consulta não vira grátis. A simulação não cobra, contrata, despacha, usa GPS/rota inventada nem altera registros. |
| **QUAL-001** | Verificação e entrega para revisão | Tipos, testes, arquitetura, licenças e LGPD devem passar localmente; jornadas têm evidência em desktop e celular. Resultados, limitações e skips permanecem explícitos. CI, aprovação humana, merge e produção são etapas distintas e não são declarados concluídos pela validação local. |

## 4. Jornadas principais

### J1 — Cadastrar e operar um item do catálogo

1. Usuário autorizado acessa `/plataforma/erp?area=loja_online&tab=catalogo_produtos` e seleciona **Novo Item**.
2. Escolhe produto, material ou serviço e preenche os dados comerciais, logísticos e fiscais pertinentes.
3. Salva e aguarda confirmação do servidor; recarrega para verificar persistência.
4. Consulta e edita com a versão vigente. Pode inativar para retirar o item dos consumidores operacionais.
5. Pode duplicar para abrir um novo rascunho, alterar marca/características e salvar com novo SKU; a cópia não herda identidade, saldo, revisão ou publicação.
6. Exclui com confirmação quando permitido; o histórico permanece por exclusão lógica.

### J2 — Revisar o fiscal sem prometer autorização

1. Usuário consulta os parâmetros fiscais e as pendências do item.
2. Mercadoria e serviço exibem conjuntos fiscais compatíveis com seu tipo; campos ausentes permanecem não informados.
3. A revisão contábil pode ser marcada, mas não libera emissão.
4. O PDV bloqueia item com pendência e informa a indisponibilidade de emissão; não cria documento ou autorização fictícia.

### J3 — Publicar comercialmente catálogo e consultar no PDV

1. Item ativo e explicitamente publicado é projetado para a loja somente com dados comerciais.
2. A loja recarrega a projeção sem expor custo, fiscal, tenant, empresa ou auditoria.
3. O PDV autenticado consulta apenas mercadorias disponibilizadas da empresa da sessão.
4. Seleção e finalização não cobram, não baixam estoque e não emitem nota.

### J4 — Cadastrar e simular cupom

1. Usuário autorizado cria o cupom com código, regra de desconto, validade, limites, cobertura e canais.
2. Salva, recarrega, edita, pausa/ativa ou duplica para rascunho sem código.
3. Exclui com confirmação quando necessário.
4. A loja envia a cesta e o contexto atual ao servidor para simulação. O servidor revalida status, validade, mínimo, teto, canal, cobertura e categoria.
5. A simulação exibe o resultado sem consumir uso, provar primeira compra/CPF, disparar mensagem ou executar brinde.

### J5 — Cadastrar, importar e revisar faixa de frete

1. Usuário cria ou duplica uma faixa e informa cobertura, cálculo, tarifas, limites, prazo, dias, vigência e fonte.
2. Valores monetários aceitam ponto/vírgula conforme o contrato; vazio continua `null` e zero significa gratuidade explícita.
3. A operação confirma **Carregar regiões de Tangará** para incluir 32 rascunhos importáveis.
4. Revisa e edita a classificação regional; confere localmente bairros, distritos, CEPs, tarifas e disponibilidade antes de ativar.
5. Ativação exige cobertura, dias e valores necessários ao modo de cálculo; sob consulta permanece sem cotação automática.
6. Duplicação exige nova conferência da cobertura; exclusão é confirmada e lógica.

### J6 — Consultar frete publicamente

1. A loja envia endereço/contexto e, quando aplicável, CEP de oito dígitos, distância e peso.
2. O backend compara cobertura explícita e retorna valor, prazo ou **sob consulta**.
3. Alteração de itens, categorias, endereço ou cotação invalida o resultado anterior.
4. A consulta não cobra, não contrata, não despacha e não altera cupom ou frete.

## 5. Contratos operacionais relevantes

- Catálogo autenticado: `GET /api/erp/loja/catalogo?empresa=<alias>`.
- Catálogo: `POST /api/erp/loja/catalogo`, `PUT /api/erp/loja/catalogo/:id`, `DELETE /api/erp/loja/catalogo/:id` e `POST /api/erp/loja/catalogo/:id/duplicar`.
- Fiscal/PDV: `GET /api/erp/loja/catalogo/:id/fiscal` e `GET /api/erp/loja/catalogo/pdv`.
- Projeção pública: `GET /api/loja-resolve/catalogo?site=<site>`.
- Cupons autenticados: `/api/erp/loja/cupons`.
- Fretes autenticados: `/api/erp/loja/fretes`.
- Simulações públicas: `POST /api/loja-resolve/cupons/simular?site=<site>` e `POST /api/loja-resolve/fretes/simular?site=<site>`; consultas de fretes usam também `GET /api/loja-resolve/fretes?site=<site>`.

As mutações autenticadas usam a empresa retornada pelo contexto válido, payload estrito, versão vigente e transação do repositório existente. O modo em memória é de desenvolvimento/demonstração; a instalação persistente configurada usa PostgreSQL por tenant e empresa.

## 6. Validação e evidências da entrega

### Resultado global final local

A verificação final local terminou com código de saída 0:

- **44/44 tarefas** concluídas.
- **API:** 607 testes aprovados, 23 ignorados; 107 arquivos de teste aprovados, 1 ignorado.
- **Site:** 187 testes aprovados em 34 arquivos.
- **Arquitetura:** 1.619 módulos e 5.352 dependências analisados, sem violações.
- **Licenças:** conferidas em 22 workspaces.
- **LGPD:** 1.567 arquivos verificados, 0 dados pessoais reais ou marcas externas.
- Builds de API e site aprovados; `git diff --check` aprovado. Permanecem apenas avisos já conhecidos de chunks maiores que 500 kB e `any` legado, sem falha de build.

Os testes novos cobrem persistência/rollback com PGlite no schema existente, isolamento de tenant/empresa, permissões, unicidade, versionamento, CRUD, exclusão lógica, auditoria, duplicação, projeção pública, PDV, pendências fiscais, conversão monetária, cupons, fretes, importação e simulações. Não houve remoção de teste anterior.

### Cobertura E2E

Os **18 casos E2E** estão cobertos por composição de execuções. O histórico de integração inclui 12 aprovados, reteste de quatro casos públicos e execução de seis casos públicos. Na coleta visual de 19/11, a execução dos 18 aprovou 16 e parou em dois seletores ambíguos do novo passo de captura, após verificar a importação. O seletor foi corrigido e o reteste aprovou 2/2 em 23,0 segundos; o reteste de enquadramento das capturas de frete/importação aprovou 4/4 em 38,0 segundos. **Não se afirma uma execução única de 18/18.** Os cenários incluem catálogo, cupons, fretes, vitrine, simulação pública e solicitação sob medida em Chrome desktop e Pixel 7, com API local em memória e integrações externas desabilitadas. O [índice de evidências visuais e logs](../specs/088-cupons-fretes-tangara/anexos/README.md) preserva 20 capturas reais e todas as falhas/retestes dessa coleta.

### Matriz requisito → teste/evidência

| Requisito | Teste/resultado local que o cobre | Evidência no repositório |
|---|---|---|
| CAT-001 | 16 testes de API; jornadas de Novo Item, cancelamento, persistência, edição e serviço NFS-e; 8 cenários de catálogo em desktop/celular por composição e reteste | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) · [operação do catálogo](CATALOGO-ERP-OPERACAO.md) |
| CAT-002 | CRUD, rollback, unicidade de SKU, versão otimista, inativação, exclusão lógica, auditoria e rejeição de saldo positivo; verificação global final | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) · [especificação 087](../specs/087-catalogo-itens-fiscal/spec.md) |
| CAT-003 | Testes de duplicação não persistida, limpeza de SKU/identidade/publicação e jornada de exclusão confirmada | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) |
| CAT-004 | Testes de pendências fiscais e regressão de CST ICMS/MVA; jornada de serviço sem NCM; endpoint sem autorização | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) · [operação do catálogo](CATALOGO-ERP-OPERACAO.md) |
| CAT-005 | Testes de projeção comercial e PDV; cenários de loja/PDV e reteste responsivo | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) |
| SEC-001 | Testes de isolamento tenant/empresa, permissões, troca de empresa, RLS/transação, auditoria e conflitos; regressões integradas de escopo de empresa | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) · [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) |
| CUP-001 | 15 testes de operação, CRUD/recarga, validação monetária/datas, edição e persistência; jornadas de inclusão, cancelamento e edição | [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) · [operação de cupons e fretes](CUPONS-FRETES-ERP-OPERACAO.md) |
| CUP-002 | Testes de ativação/pausa, duplicação editável, exclusão confirmada, categorias e simulação pública sem consumo | [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) · [especificação 088](../specs/088-cupons-fretes-tangara/spec.md) |
| FRE-001 | Testes de operação e integridade regional, CRUD, dinheiro com ponto/vírgula, datas, ativação/pausa, duplicação e exclusão; reteste dos 2 cenários de frete | [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) |
| FRE-002 | Testes de importação de 28 bairros e 4 distritos como rascunhos, preços `null`, sem CEPs inventados, relatório e prevenção de duplicação | [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) · [operação de cupons e fretes](CUPONS-FRETES-ERP-OPERACAO.md) |
| FRE-003 | 3 testes públicos de cupons e 6 de fretes; POST real de simulação com CEP `78300060`, tarifa de 1900 centavos e sem aplicação automática de cupom; 6 casos finais públicos | [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) |
| QUAL-001 | `pnpm verificar` final, 44/44 tarefas, builds, arquitetura, licenças, LGPD e E2E composto | [evidências do catálogo](../specs/087-catalogo-itens-fiscal/evidencias.md) · [evidências de cupons e fretes](../specs/088-cupons-fretes-tangara/evidencias.md) |

## 7. Limites, pendências e status de aprovação

### Limites comprovados

- A validação de persistência usou PGlite e o `RepositorioRegistros`/RLS existente; não houve PostgreSQL externo, testcontainers ou produção. O modo em memória usado no E2E é deliberadamente demonstração. A persistência depende da configuração persistente já existente.
- Não houve migration nem dependência nova. Não houve alteração de infraestrutura, deploy, emissão, cobrança, WhatsApp real ou manipulação de dados de produção.
- O cadastro fiscal valida estrutura, domínio e coerência, mas não certifica tabelas oficiais, incidência por operação, regime, município, vigência, credenciamento, certificado ou autorização do provedor fiscal. Revisão contábil não libera emissão.
- A importação regional é uma base de rascunho operacional: referência de abairramento municipal de 2016 e distritos de 2014. Não certifica a cidade inteira nem todos os endereços de 2026. Preços, distâncias, CEPs, prazos e dias não foram inventados.
- Simulações são apenas comerciais. Não cobram, contratam, despacham, emitem documento, consomem cupom, comprovam primeira compra/CPF, baixam estoque ou executam brinde/campanha.

### Pendências de entrega e conferências

1. O PR #252 estava **aberto e sem merge** na data desta consolidação. CI remoto e revisão/aprovação humana ainda são necessários.
2. A revisão Vertex `run44412324494` falhou com **HTTP 429**. Não há aprovação humana registrada.
3. **Saneamento dos apontamentos de code review do commit `229b2d8`**:
   - *Apontamento 1 (Exclusão com saldo negativo)*: **Sanado**. A regra no serviço de catálogo (`erp-catalogo-servico.ts`) foi estendida de `estoqueAtual > 0` para `estoqueAtual !== 0`. Qualquer item com saldo em aberto (positivo ou negativo) tem sua exclusão bloqueada com mensagem clara orientando ajuste prévio de inventário. Teste unitário de regressão aprovado.
   - *Apontamento 2 (`codigoBarras` nulo no PDV balcão)*: **Sanado**. A projeção de itens para o PDV balcão agora normaliza defensivamente `codigoBarras: item.codigoBarras || ""` na API e no helper de bipagem do frontend (`catalogoErpPublico.ts`), evitando erros de runtime em métodos de busca por substring (`.includes()`).
4. A aprovação/publicação em produção, a homologação fiscal e a conferência operacional da cobertura regional não fazem parte da validação local apresentada.

### Evolução de completude operacional do ERP

Para elevar a robustez e eficiência diária dos operadores do ERP Casa Nova na Kytto, foram adicionadas capacidades operacionais aos 3 módulos:
- **Catálogo e Fiscal**:
  - Resumo de métricas operacionais no topo (total, ativos, pendências fiscais, estoque crítico/zerado).
  - Filtros avançados combinados por situação fiscal (*todas*, *com pendências*, *sem pendências*, *revisado*, *pendente de revisão*) e por nível de estoque (*todos*, *zerado*, *baixo*, *disponível*, *negativo*).
  - Exportação completa em CSV com delimitador compatível com Excel pt-BR (UTF-8 com BOM) contemplando identificação, NCM, CEST, tributação ICMS/PIS/COFINS, estoque e preços.
- **Cupons Promocionais**:
  - Métricas operacionais em tempo real (total de cupons, ativos, economia proporcionada, volume de vendas geradas).
  - Testador/simulador integrado de regras de cupom dentro do painel do ERP para que o operador valide regras de valor mínimo, desconto máximo, alcance por bairro e primeira compra antes de divulgar.
  - Exportação da lista de cupons e políticas comerciais em CSV.
- **Fretes Regionais de Tangará da Serra–MT**:
  - Métricas operacionais de cobertura (total de faixas, ativas, com tarifa configurada, pendentes de parametrização).
  - Simulador rápido de cotação regional por bairro/distrito de Tangará da Serra integrado ao painel, permitindo consulta ágil por atendentes de balcão e suporte.
  - Exportação integral da tabela regional de fretes em CSV.

## 8. Fontes no repositório

- [Especificação 087 — catálogo de itens e fiscal](../specs/087-catalogo-itens-fiscal/spec.md)
- [Evidências 087 — catálogo ERP](../specs/087-catalogo-itens-fiscal/evidencias.md)
- [Operação do catálogo ERP](CATALOGO-ERP-OPERACAO.md)
- [Especificação 088 — cupons e fretes de Tangará](../specs/088-cupons-fretes-tangara/spec.md)
- [Evidências 088 — cupons e fretes regionais](../specs/088-cupons-fretes-tangara/evidencias.md)
- [Operação de cupons e fretes ERP](CUPONS-FRETES-ERP-OPERACAO.md)

**Conclusão:** o PR252 tem escopo implementado e evidência de validação local conforme a composição descrita, mas permanece pendente de CI/revisão/aprovação e não deve ser tratado como aprovado, homologado, publicado ou pronto para operação fiscal/logística de produção.
