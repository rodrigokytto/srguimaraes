# Pacote de evidências — ERP Casa Nova, PR #252

**Coleta:** 19/11/2026, a partir de 00:32 UTC (18/11 no horário de Cuiabá). **Origem:** execução local de Playwright e logs do repositório oficial. **Código funcional validado:** `49c7cd087dba7b58827c8706ee99100c4bee8a4b`; base documental anterior: `3c790f7442aad460793975c472ebc74da1ccf057`.

Este pacote acompanha o [PRD consolidado](../../../docs/PRD-ERP-CASA-NOVA-PR252.md) e o [PR #252](https://github.com/rrodrigogon-byte/Imob_facil/pull/252). As imagens são capturas reais, sem composição, edição de pixels ou geração por IA. São dados fictícios de teste em API de memória local, não registros ou valores operacionais de produção. Uma captura documenta o estado da interface; os testes e as respostas do servidor comprovam as ações descritas.

## 1. Resultado e proveniência

A verificação funcional anterior passou: **44/44 tarefas**, **607 testes de API aprovados + 23 ignorados** e **187 testes do site aprovados**. Arquitetura sem violações (1.619 módulos / 5.352 dependências), licenças conferidas em 22 workspaces e LGPD com 1.567 arquivos / zero dados pessoais reais. Builds de API e site aprovados.

A verificação de 19/11 às 00:33 UTC também terminou com exit code 0. Tipos e testes reutilizaram o cache Turbo: **44/44 em cache**. Arquitetura, licenças e LGPD foram executados novamente. Não se apresenta isso como uma nova execução sem cache de todos os testes.

Para a coleta visual, a execução de 18 cenários aprovou **16** e identificou **dois erros no seletor acrescentado para fechar o relatório antes de fotografar a tabela**. Ambos ocorreram depois das verificações de importação: os dois botões “Fechar” da tela tornavam o seletor ambíguo. O seletor foi direcionado ao rodapé, sem remover ou enfraquecer assertions. O reteste focal aprovou **2/2 em 23,0 segundos**. Os 18 casos ficam cobertos por execução e reteste, não por uma única execução de 18/18.

Para tornar visíveis as linhas da tabela e a tarifa editada, foram ajustados apenas o scroll/enquadramento e repetidos os quatro casos de frete/importação: **4/4 aprovados em 38,0 segundos**. As 20 capturas finais incluem esses enquadramentos, sem alterar dados ou editar os pixels das imagens.

As evidências completas e o histórico de correções estão em [evidencias.md](../evidencias.md). O histórico do catálogo está em [evidências 087](../../087-catalogo-itens-fiscal/evidencias.md).

## 2. O que foi comprovado

| Área | Verificações realizadas |
|---|---|
| Catálogo | Novo/cancelar, salvar, recarregar, editar marca, duplicar somente ao salvar, modificar características, inativar e excluir com confirmação. |
| Fiscal | Serviço com NFS-e, sem NCM de mercadoria e sem controle de estoque; cadastro não equivale a emissão. |
| Cupons | Criar/cancelar, persistir e recarregar, editar desconto, duplicar para rascunho, pausar e excluir confirmado. |
| Fretes | Salvar cobertura/tarifa/dias/vigência, recarregar, editar `12.34` para `15,90`, ativar, simular 1.590 centavos, duplicar com cobertura não conferida, excluir e pausar. |
| Tangará | Importar 28 bairros e quatro distritos. API verifica 32 rascunhos, valores `null`, cobertura não conferida e ausência de CEPs inventados. |
| Loja pública | Projeção comercial do catálogo sem fiscal/custo/tenant, frete simulado no servidor, CEP de oito dígitos, cupom sem consumo ou identidade presumida. |
| PDV | Catálogo real, bloqueio de pendências, finalização sem emissão fictícia e estoque sem baixa. |
| Solicitação sob medida | Preservar descrição no agendamento, preço sob consulta e ausência de erro de página. |

As mesmas jornadas foram executadas em Chrome desktop e Pixel 7. As screenshots não substituem testes de isolamento, concorrência, rollback e auditoria; esses resultados vêm dos testes de API/PGlite registrados no relatório técnico.

## 3. Logs incluídos

- [Verificação funcional anterior](verificacao-final-20261118.txt): extrato fiel da saída obrigatória de 18/11 22:23 UTC.
- [Verificação documental atual](verificacao-documental-20261119.txt): extrato com indicação explícita de cache.
- [Execução das 18 jornadas](e2e-capturas-20261119.log): preserva os 16 aprovados e os dois erros de seletor, sem ocultar a primeira falha.
- [Reteste focal da importação](e2e-importacao-reteste-20261119.log): dois casos aprovados.
- [Reteste final de enquadramento](e2e-enquadramento-final-20261119.log): quatro casos de frete/importação aprovados.
- [Bloqueio da revisão Vertex](revisao-vertex-429.txt): extrato da execução remota [44412324494](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/44412324494), encerrada com HTTP 429.

Os extratos omitem somente logs não pertinentes; não alteram contagens. Os logs de Playwright são preservados integralmente. O manifesto SHA-256 registra a integridade dos anexos; não é certificação de homologação ou de autenticidade jurídica.

## 4. Índice das 20 capturas

| Estado fotografado | Desktop | Celular |
|---|---|---|
| Duplicação editável do item | [abrir](imagens/desktop-catalogo-duplicacao-editavel.png) | [abrir](imagens/celular-catalogo-duplicacao-editavel.png) |
| Fiscal de serviço NFS-e | [abrir](imagens/desktop-catalogo-fiscal-servico.png) | [abrir](imagens/celular-catalogo-fiscal-servico.png) |
| Formulário de novo cupom | [abrir](imagens/desktop-cupons-cadastro-completo.png) | [abrir](imagens/celular-cupons-cadastro-completo.png) |
| Cupom modificado e pausado | [abrir](imagens/desktop-cupons-erp.png) | [abrir](imagens/celular-cupons-erp.png) |
| Edição da tarifa de frete | [abrir](imagens/desktop-fretes-edicao-tarifa.png) | [abrir](imagens/celular-fretes-edicao-tarifa.png) |
| Faixa de frete persistida e pausada | [abrir](imagens/desktop-fretes-erp.png) | [abrir](imagens/celular-fretes-erp.png) |
| Relatório dos 32 rascunhos | [abrir](imagens/desktop-tangara-importacao-32-rascunhos.png) | [abrir](imagens/celular-tangara-importacao-32-rascunhos.png) |
| Tabela regional após importação | [abrir](imagens/desktop-tangara-tabela-regional.png) | [abrir](imagens/celular-tangara-tabela-regional.png) |
| Item publicado na vitrine | [abrir](imagens/desktop-vitrine-catalogo-real.png) | [abrir](imagens/celular-vitrine-catalogo-real.png) |
| PDV com emissão bloqueada | [abrir](imagens/desktop-pdv-emissao-bloqueada.png) | [abrir](imagens/celular-pdv-emissao-bloqueada.png) |

As capturas são do viewport, não fotografias de todo o formulário ou de todas as 32 linhas simultaneamente. Os campos e registros fora do enquadramento foram verificados pelos testes. Códigos aleatórios e preços visíveis são fixtures, não cupons ou tarifas comerciais publicados.

## 5. Seleção visual

### Catálogo: cópia ainda não salva e características modificáveis

![Duplicação editável do catálogo](imagens/desktop-catalogo-duplicacao-editavel.png)

O teste verifica que a cópia ainda não existe na tabela antes de salvar, e que marca/características modificadas persistem depois da gravação.

### Fiscal: serviço usa NFS-e e não promete autorização

![Campos fiscais de serviço](imagens/desktop-catalogo-fiscal-servico.png)

O teste verifica NFS-e, ausência de NCM e controle de estoque desabilitado. Revisão cadastral não homologa a emissão.

### Cupons: formulário comercial persistente

![Cadastro de cupom](imagens/desktop-cupons-cadastro-completo.png)

O teste grava, recarrega, altera o desconto, duplica, pausa e exclui a cópia com confirmação. A simulação não consome usos.

### Fretes: cobertura e tarifa editáveis

![Tarifa de frete em edição](imagens/desktop-fretes-edicao-tarifa.png)

O valor `15,90` é usado somente no teste. Depois de salvar, a consulta de simulação retorna 1.590 centavos, preservando a conversão correta.

### Tangará: 32 rascunhos, não 32 tarifas publicadas

![Relatório real da importação](imagens/desktop-tangara-importacao-32-rascunhos.png)

A resposta autenticada verifica exatamente 32 faixas referenciadas, todas em rascunho, com tarifas `null`, sem CEPs e sem cobertura conferida.

### Tabela regional: registros sujeitos a configuração

![Tabela regional de fretes](imagens/desktop-tangara-tabela-regional.png)

As regiões e tarifas são editáveis. O total de 33 faixas na captura final corresponde aos 32 rascunhos referenciais mais uma faixa avulsa fictícia criada pelo teste de CRUD de frete; não são 33 bairros/distritos nem 33 tarifas publicadas. A lista municipal/IBGE é histórica e não certifica todos os endereços de Tangará em 2026.

## 6. Como reproduzir

No checkout do repositório oficial e da branch `feat/catalogo-itens-fiscal-20261118`, com as dependências do projeto já instaladas:

```bash
pnpm verificar
pnpm exec playwright test --config=playwright.catalogo.config.ts --reporter=list
pnpm exec playwright test --config=playwright.catalogo.config.ts --reporter=list --grep 'base de Tangará'
```

A configuração inicia API local na porta 3128 e Vite na 5198, usa memória e fixtures, e desabilita automações/integrações de emissão. Não executar esses testes contra produção. Este ZIP é documental; não contém uma instalação executável do ERP. Testes, configuração e implementação permanecem no repositório e no PR.

## 7. Pendências que continuam abertas

O PR está aberto, sem merge, sem publicação e sem aprovação humana registrada na consulta de 19/11 00:28 UTC. A revisão Vertex falhou por HTTP 429; isso não é uma falha dos testes locais. A permissão da integração não permite confirmar todos os check-runs remotos. Não se declara CI remoto totalmente aprovado.

Há dois apontamentos da revisão antiga do commit `229b2d8` (exclusão com saldo negativo e código de barras nulo no PDV) ainda a conferir na versão atual. Não são apresentados como defeitos já confirmados ou corrigidos neste pacote.

Não foram executados PostgreSQL externo/produção, homologação fiscal, cobrança, consumo transacional de cupom, despacho ou atualização de dados reais. Tarifas, regiões, CEPs, prazos e dias exigem conferência da operação antes de ativação. A aprovação/publicação são etapas posteriores e não fazem parte destas evidências locais.
