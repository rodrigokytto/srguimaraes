# Evidências — cupons e fretes regionais, PR #252

Validação em 18/11/2026 na branch `feat/catalogo-itens-fiscal-20261118`, repositório oficial `rrodrigogon-byte/Imob_facil`. Ambiente local isolado, sem deploy, emissão, cobrança, WhatsApp real ou manipulação de dados de produção.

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

Catálogo anterior: commit `229b2d812c5f4097f8989b647865f2355720a315`. A base `cdf29bb` já estava integrada por merge local `4a0d4b1`. Durante os testes, main avançou para `a2d537a`; a integração final e os resultados após essa integração serão registrados abaixo antes da atualização do PR. CI remoto e aprovação humana permanecem necessários; sem self-merge ou deploy.
