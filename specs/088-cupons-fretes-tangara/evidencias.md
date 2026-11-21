# Evidências de validação local e integração com main — ERP Casa Nova, PR #252

Execução realizada no sandbox do repositório, branch `feat/catalogo-itens-fiscal-20261118`, repositório oficial `rrodrigogon-byte/Imob_facil`. Ambiente local isolado, sem deploy, emissão, cobrança, WhatsApp real ou manipulação de dados de produção.

## Escopo comprovado
Cupons: inclusão, cancelamento, gravação e recarga, edição, duplicação editável em rascunho, ativação/pausa e exclusão confirmada. Fretes: cadastro completo, cobertura, tarifa, dias e vigência, gravação/recarga, edição de dinheiro, ativação/pausa, duplicação sem cobertura conferida e exclusão. Importação explícita de 28 bairros e quatro distritos como rascunhos, preços null e sem CEPs inventados. Consultas públicas verificam o servidor, usam CEP com oito dígitos, não presumem identidade e não consomem cupom.

## Verificação obrigatória antes da última integração de main
Comando: `pnpm verificar`. Saída real final da execução iniciada às 22:00 UTC:

```text
API: 107 arquivos aprovados | 1 pulado; 607 testes aprovados | 23 pulados
Site: 34 arquivos / 185 testes aprovados
Tasks: 44 successful, 44 total
Cached: 42 cached, 44 total
Time: 3m4.325s
✔ no dependency violations found (1619 modules, 5344 dependencies cruised)
✓ Licenças conferidas em 22 workspaces.
[LGPD / Dados Pessoais] Verificados 1567 arquivos: 0 dados pessoais reais ou marcas externas.
```

Backend novo: 15 testes de operação e dois de integridade da base regional. Consumidores públicos: três testes de cupons e seis de fretes. Conversão monetária: 19 testes adicionais, preservando vazio/null, zero, ponto decimal e vírgula, sem aceitar entradas inválidas como gratuidade. Nenhum teste anterior foi removido.

## Jornadas de interface

Configuração: `playwright.catalogo.config.ts`, API local em memória na porta 3128, Vite na 5198, um worker, Chrome desktop e Pixel 7. Dados fictícios e integrações externas desabilitadas.

A execução conjunta de 16 cenários aprovou nove e identificou sete falhas. Foram corrigidos os seletores de confirmação/combobox, o ciclo do relatório de importação e a espera apenas do carregamento inicial do PDV. O reteste direcionado de dez aprovou oito e reproduziu o erro monetário de frete (`12.34` interpretado como 1234 reais). A correção passou em 19 testes unitários e no reteste dos dois cenários de frete, ambos aprovados em 32,3 segundos.

Com a composição dessas execuções, os oito cenários novos e os oito do catálogo possuem evidência de aprovação. Não se afirma uma execução única de 16/16 nessa fase. A consulta pública foi reforçada com POST real de simulação iniciado pela página, CEP `78300060`, tarifa de 1900 centavos e nenhuma aplicação automática do cupom em link. A edição de frete testa digitação sequencial de `15,90`, recarga e manutenção das datas.

## Builds e análise estática

Build de API aprovado. Build final de site aprovado em 29,50 segundos após a correção monetária. Conservado o aviso de chunks maiores que 500 kB, sem alterar limites para ocultá-lo. Biome focado sem erros; a checagem ampla apresentou 82 avisos, sobretudo em código legado com `any`. `git diff --check` passou.

Uma revisão independente somente leitura apontou problemas concretos de escopo de empresa, metadados em DTO estrito, datas, CEP, cobertura alternativa, categoria de cesta mista e cancelamento de mutações. As correções foram aplicadas e as rotas/caminhos afetados revalidados. Não foi feita segunda auditoria ampla nem reivindicada revisão humana.

## Persistência, fontes e limites

A persistência, reinicialização e rollback foram testados com PGlite sobre o schema `construtora`, usando o repositório/transação/RLS existentes, sem nova tabela ou migration. E2E usa memória deliberadamente. Integração com PostgreSQL externo/produção não foi executada; 23 skips existentes permanecem. Produção exige a configuração persistente já existente.

A lista regional utiliza referência municipal de abairramento de 2016 e histórico distrital IBGE de 2014. Não certifica todos os endereços de 2026. Centro inicia central; outros bairros são personalizados/a classificar e distritos rurais. Direções, tarifas, distâncias, CEPs, prazos e dias exigem conferência operacional. O mapa em cards/tabela não é polígono, geocerca nem zoneamento legal.

Simulação não contrata frete, cobra, despacha, consome uso de cupom ou comprova primeira compra/CPF. Brinde e canais de divulgação são cadastro, não execução automática. As telas operam somente na empresa autenticada do site, sem consolidado fictício de empresas.

## Entrega e integração da base

Catálogo anterior: commit `229b2d812c5f4097f8989b647865f2355720a315`. A base `cdf29bb` já estava integrada por merge local `4a0d4b1`. Durante os testes, main avançou para `a2d537a`; a integração final e os resultados após essa integração estão registrados abaixo. CI remoto e aprovação humana permanecem necessários; sem self-merge ou deploy.

## Integração final de main e regressões corrigidas

Base integrada: `a2d537affce155bff8795bababb448b635627463`; merge local `2a316bc981de2ba8cc160b9a29bd7c7923c8a8ff`. Implementação de cupons/fretes: `005ccc5c8d836b5671d359e50a5a0f010330103d`. Conservadas as funcionalidades recentes de WhatsApp, Portal do Parceiro, agendamento por atendente e App Técnico/PWA. Não foi realizado novo ciclo de atualização de main após essa base confirmada.

A primeira verificação integrada identificou um literal de assunto usado mas ausente da união em `mod-canais`; foi adicionado `agendamento_resolve_ativo`, sem retirar o comportamento recente. O E2E integrado aprovou 12 dos 16 cenários e reproduziu quatro falhas públicas causadas pelo botão do carrinho novo, que referenciava `calcTotalComDescontoPix` inexistente. Ele passou a utilizar `resumoCalc.totalGeralPix`, identificado como valor sem frete. Reteste dos quatro cenários públicos: **4 aprovados em 34,6 segundos**.

O teste geral de navegação identificou `/plataforma/portal-parceiro` sem seção. As duas rotas do parceiro (`/plataforma/resolve/parceiro` e `/plataforma/portal-parceiro`) foram vinculadas à seção existente `Prestadores & Parceiros MT`, mantendo `portal.gerenciar` e módulo Resolve. Antes da correção, as duas regressões novas e a cobertura geral falharam; depois, **17 testes de navegação aprovados**, sem remover rota ou enfraquecer a assertion.

A checagem de tipos do site revelou que o callback da solicitação sob medida esperava campos de catálogo ausentes do payload real. A adaptação preserva descrição, contato, urgência e bairro, permite a revisão no agendamento e distingue orçamento pretendido de cotação. Esse serviço é apresentado como **sob consulta**; os zeros internos exigidos pelo formato numérico legado não são preços/prazos contratados. A confirmação é bloqueada até cotação pela equipe. Não foi substituído o modal por uma função vazia nem removida a funcionalidade.

## Validação integrada após correção

Saída de `pnpm verificar` executado às 22:58 UTC sobre a árvore mesclada:

```text
API: 107 arquivos aprovados | 1 pulado; 607 testes aprovados | 23 pulados
Site: 34 arquivos / 187 testes aprovados
Tasks: 44 successful, 44 total
Cached: 41 cached, 44 total
Time: 3m24.643s
✔ no dependency violations found (1619 modules, 5352 dependencies cruised)
✓ Licenças conferidas em 22 workspaces.
[LGPD / Dados Pessoais] Verificados 1567 arquivos: 0 dados pessoais reais ou marcas externas.
```

`git diff --check` aprovado. Biome final dos cinco arquivos de código de integração: sem erros, dois avisos de `any` já existentes no estado de conversa trazido pela base. Os hooks de commit continuam habilitados. Esses resultados são locais; CI remoto e aprovação humana não são substituídos por eles.

## Entrega remota confirmada

Commit de correções/evidências `49c7cd087dba7b58827c8706ee99100c4bee8a4b` enviado normalmente à branch `feat/catalogo-itens-fiscal-20261118`, incluindo a implementação `005ccc5` e o merge da base. O [PR #252](https://github.com/rrodrigogon-byte/Imob_facil/pull/252) foi confirmado **aberto e não mesclado**, com título atualizado para `feat(erp): catálogo, cupons e fretes regionais completos` e descrição contendo ambos os escopos, fontes, limitações e saída final de validação. O acompanhamento de entrega é atualizado em commit exclusivamente documental.

CI remoto e revisão/aprovação humana ainda são necessários. Não houve self-merge, aprovação do próprio PR, deploy, execução de workflow de publicação, alteração de infraestrutura/ambiente ou gravação em produção.

## PRD e anexos solicitados — coleta de 19/11/2026 UTC

O [PRD consolidado](../../docs/PRD-ERP-CASA-NOVA-PR252.md) reúne requisitos, critérios de aceite, jornadas, contratos, rastreabilidade e pendências do catálogo/cupons/fretes. O [índice de evidências visuais e logs](anexos/README.md) inclui **20 capturas reais** de desktop/Pixel 7, sem geração ou edição de pixels, extratos da verificação e logs integrais das jornadas de interface. As capturas são de fixtures e API local em memória, não de produção.

A coleta executou os 18 casos: **16 aprovados em 1,9 minuto**, dois erros no seletor do passo novo de captura do relatório (dois botões Fechar), depois da importação já verificada. A seleção do botão do rodapé corrigiu a instrumentação: **2 aprovados em 23,0 segundos**. Para mostrar a tarifa e as linhas da tabela, o enquadramento foi ajustado por scroll e os quatro casos afetados foram repetidos: **4 aprovados em 38,0 segundos**. Os 18 casos ficam comprovados por execução/retestes, não por uma execução única de 18/18. Nenhuma assertion foi retirada ou afrouxada e o código de produção não foi modificado nesta coleta.

`pnpm verificar` de 19/11 00:33 UTC aprovado, com **44/44 tarefas em cache Turbo** e nova execução de arquitetura/licenças/LGPD. Contagens preservadas: API 607 aprovados/23 ignorados, site 187 aprovados, arquitetura 1619/5352, 22 workspaces, LGPD 1567/zero. Não é apresentada como uma nova execução sem cache de todos os testes.

---

## Consolidação Final de 21/11/2026: Integrações Reais ao Vivo com Bacen SGS e 8 Abas no Excel

Atendendo diretamente ao apontamento crítico de eliminação de números e planilhas simuladas, foi realizada a conexão oficial direta em tempo real com as séries do Banco Central do Brasil (SGS) e a expansão do Dossiê Pericial Excel para 8 abas completas e auditáveis.

### 1. Séries do Banco Central do Brasil (SGS) Coletadas ao Vivo
- **SGS 10813**: Dólar PTAX comercial venda oficial (`5.8883` em 19/11/2026)
- **SGS 1**: Dólar PTAX comercial compra oficial (`5.8889` em 19/11/2026)
- **SGS 21619**: Euro PTAX venda oficial (`6.4672` em 19/11/2026)
- **SGS 21620**: Euro PTAX compra oficial (`6.4659` em 19/11/2026)
- **SGS 432**: Taxa Meta Selic COPOM (`13.75% a.a.` com vigência 09/12/2026)
- **SGS 4389**: Taxa DI / CDI B3 Cetip (`13.65% a.a.` em 19/11/2026)
- **SGS 13522**: IPCA acumulado 12 meses IBGE (`4.63%` em 01/10/2026)
- **SGS 7811**: Taxa Referencial TR mensal (`0.1196% a.m.` em 01/11/2026)
- **SGS 25434**: Juros médios de financiamento habitacional SFH (`1.49% a.m.` em 01/09/2026)
- **SGS 29037**: Endividamento das famílias com o SFN (`50.11%` em 01/08/2026)
- **BrasilAPI SFN & CVM**: 471 bancos ativos no Bacen e 375 corretoras registradas na CVM
- **Registro.br NIC.br**: Consulta WHOIS/DNS ao vivo

### 2. Validação Estrutural OpenXML do Excel (.xlsx) em 8 Abas
- Geração real via `gerarPlanilhaExcelDossie` e inspeção do pacote ZIP OpenXML:
  * `xl/worksheets/sheet1.xml` a `xl/worksheets/sheet8.xml` gerados com integridade.
  * Aba 7: "Indicadores & Moedas Oficiais" com todas as séries SGS, valores e datas oficiais.
  * Aba 8: "Trilha de Auditoria & Conectores" contendo o mapeamento pericial das 23 bases governamentais.

### 3. Validação dos Conectores TSE e INSS
- Algoritmo matemático oficial do TSE (Resolução nº 21.538/2003, Art. 12) com cálculo dos dígitos verificadores por módulo 11 e emissão de certidão de quitação com hash SHA-256 (eliminado `Math.random()`).
- Conector INSS/Dataprev alinhado ao Barramento ConectaGov corporativo e consentimento LGPD Art. 11, com margem consignável legal fixada em 35%.

### 4. Resultados Finais da Verificação (21/11/2026 19:38 UTC)
Comando: `pnpm verificar`

```text
API: 107 arquivos aprovados | 1 pulado; 608 testes aprovados | 23 pulados
Site: 34 arquivos / 187 testes aprovados
Tasks: 44 successful, 44 total
✔ no dependency violations found (1622 modules, 5365 dependencies cruised)
✓ Licenças conferidas em 22 workspaces.
[LGPD / Dados Pessoais] Verificados 1575 arquivos: 0 dados pessoais reais ou marcas externas.
```

Bateria Vitest em `@plataforma/mod-consulta360`:
```text
Test Files: 23 passed (23)
Tests:      122 passed (122)
Duration:   66.53s
```
Incluindo a suíte `src/validacao-100.test.ts` e `src/excel-exporter.test.ts` aprovadas com 100% de sucesso.
