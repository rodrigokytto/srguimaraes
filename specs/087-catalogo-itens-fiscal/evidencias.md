# Evidências — catálogo ERP

Validação local em 18/11/2026, na branch `feat/catalogo-itens-fiscal-20261118`, com base atualizada de `main` (`0b95412ad37f00c0a7b9035365f259124a2c16a3`). Testes com dados fictícios, API em memória na porta 3128 e Vite na porta 5198; nenhum acesso de escrita a dados, pagamentos, mensagens ou emissão de produção.

## Verificação obrigatória

Comando final: `pnpm verificar`, código de saída **0**.

```text
@plataforma/api:test: Test Files 104 passed | 1 skipped (105)
@plataforma/api:test: Tests 587 passed | 23 skipped (610)
Tasks: 44 successful, 44 total
Cached: 40 cached, 44 total
✔ no dependency violations found (1604 modules, 5305 dependencies cruised)
✓ Licenças conferidas em 22 workspaces.
[LGPD / Dados Pessoais] Verificados 1554 arquivos: 0 dados pessoais reais ou marcas externas.
```

A primeira execução paralela teve timeouts de 5 segundos em testes existentes de documentos/integrações. Sem alterar ou retirar testes, foi repetida a etapa completa `pnpm exec turbo run typecheck test --concurrency=2`, com **44/44 tarefas aprovadas**; em seguida o comando obrigatório acima passou. O site teve **31 arquivos / 157 testes aprovados**.

Os skips existentes dependem de serviços/credenciais de integração não disponíveis nesta validação local. Não representam homologação de produção.

## Testes novos

`pnpm --filter @plataforma/api exec vitest run src/erp-catalogo.test.ts`: **16 testes aprovados**. Cobrem persistência e rollback com PGlite no schema existente, isolamento de tenant/empresa, permissões, unicidade de SKU, versionamento otimista, CRUD, exclusão lógica, auditoria, duplicação sem persistir, projeção pública, PDV e pendências fiscais. A regressão adicional aceita CST ICMS de dois dígitos com origem separada e MVA de 137,42%, rejeitando CST concatenado de três dígitos e margem negativa.

Os testes de helpers/conversores do site foram adicionados ao script existente, sem retirar testes: uma regressão de duplicação e cinco de conversão comercial, fetch, filtros do PDV e identificadores de bipagem.

## Jornadas de interface

`pnpm exec playwright test --config playwright.catalogo.config.ts` executou oito cenários, quatro em Desktop Chrome e quatro em Pixel 7. A execução ampliada aprovou sete e identificou um defeito real no layout móvel do PDV: ação de finalização fora da viewport.

Após a correção CSS responsiva, o reteste direcionado `pnpm exec playwright test --config playwright.catalogo.config.ts --grep 'PDV consulta'` aprovou **os dois cenários afetados, desktop e celular**. Os oito cenários ficam cobertos pelas execuções, sem usar clique forçado ou eliminar o teste que revelou o defeito.

As jornadas comprovam:

- Novo Item abre formulário; cancelar não grava. Salvar cria item, recarregar mantém o cadastro e editar persiste alterações.
- Duplicar abre cópia não persistida, limpa SKU, permite mudar marca/características; a cópia salva mantém os novos dados e pode ser excluída com confirmação. Inativação é refletida na lista.
- Serviço novo usa NFS-e, não apresenta NCM e não permite ativar controle de estoque.
- A loja exibe item ERP publicado a partir de projeção comercial sem fiscal, custo ou tenant.
- O PDV consulta itens reais, bloqueia pendências e, mesmo com cadastro parametrizado, não fabrica autorização, histórico ou baixa de estoque.

## Builds e estilo

`pnpm --filter @plataforma/api build` e `pnpm --filter @plataforma/site-imobiliaria build`: **código de saída 0**, após integrar a base remota e corrigir o PDV responsivo. O Vite mantém avisos de chunks acima de 500 kB; não houve falha de build.

Biome nos arquivos novos/alterados: **sem erros**. Permanece o aviso preexistente de `any` em `servidor.ts`, fora da implementação do catálogo. `git diff --check`: sem problemas de whitespace.

## Limites para aprovação

A persistência PostgreSQL usa o `RepositorioRegistros`/RLS já existente; não há migration nova. A integração local de persistência usou PGlite, não PostgreSQL externo ou testcontainers. A validação de tabelas tributárias vigentes, perfis por operação, certificado e autorização do provedor fiscal **não foi homologada**. A marcação de revisão do contador é informativa e não libera emissão.

A revisão independente apontou CST ICMS e MVA; os dois defeitos foram corrigidos e cobertos por regressão. O PR ainda precisa de checks remotos e revisão/aprovação humana. Nenhum self-merge, push em `main`, deploy ou disparo de workflow de publicação faz parte desta entrega.
