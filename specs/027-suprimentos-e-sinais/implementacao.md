# Primeira versão funcional — suprimentos

## Entregue nesta branch

Rota privada `/plataforma/construtora/suprimentos`, com entrada pela tela de obras para perfis que podem orçar. API `construtora.compras.comparar` exige `construtora.orcar`, tenant e empresa resolvida no servidor. Dados comerciais seguem no corpo da requisição, sem preço/CEP em URL; nenhuma cotação é persistida, enviada a fornecedor ou usada para comprar automaticamente.

O motor compara até 50 cotações por demanda (a tela limita a dez), com mesma referência técnica/marca/modelo/unidade, CEP e condição de pagamento. Usa conteúdo/mínimo de embalagem, quantidade, estoque declarado, data de validade, entrega e custos confirmados. Valores ausentes não viram zero; cotações incompatíveis ficam fora do ranking com motivos. Cálculo monetário intermediário usa inteiros grandes para evitar estouro antes da checagem de limite.

Resultado editado é invalidado, inclusive quando uma resposta antiga chega depois de alteração do formulário. Datas e unidades aparecem em português. Computador e celular têm formulário responsivo e resultado com custo, embalagens, excedente e pendências. Não faz conversão entre marcas/modelos nem confirma disponibilidade real.

## Pesquisa incorporada

25 fontes/canais em `fontes.json`, com estado real, cobertura e limitações. OpenAPI oficial Compras.gov.br acessível e documentado; chamada pequena de catálogo HTTP 200, mas sem amostra de produto para a descrição testada. Duas observações de preços em anúncios indexados estão em `evidencias/precos-observados.json`, explicitamente sem frete/estoque/validade para TGA e inelegíveis para compra.

O plano prevê APIs/feeds permitidos de fornecedores, catálogo técnico, referência pública, logística, cronograma/estoque e eventos territoriais compartilhados por serviços declarados. Não há novas fontes ativas, agentes de coleta novos, segredos, IAM, migration, dependência ou produção alterados. Sem cotação enviada a fornecedor.

## Validação

- Testes antes da regra: falha inicial pela ausência do motor, seguida de implementação e 18 testes aprovados (17 regras/casos + um contrato de acesso).
- Playwright dedicado: duas jornadas aprovadas, computador e celular. Frete desconhecido exclui proposta e alterações invalidam o resultado.
- `pnpm verificar`: aprovado, 40 tarefas de tipos/testes; 878 testes aprovados nas saídas da suíte, além dos testes de integração condicionalmente desativados sem sua configuração.
- Arquitetura: 517 módulos e 1.779 dependências analisados, sem violações. Licenças conferidas em 20 workspaces.
- `pnpm test:prd`: aprovado com PostgreSQL real temporário, papel runtime restrito, bootstrap preservado, imagem compilada e 48 jornadas de navegador; quatro cenários preexistentes desativados. Inclui o comparador em computador/celular.
- Biome aprovado e `knip --include files,dependencies,unlisted,unresolved,binaries` sem achados. Nenhuma dependência adicionada.
- Compatibilidade com PR #36: simulação `git merge-tree --write-tree` com `6a050d492237a669ad7557b8f427b99efe980eb8` aprovada sem conflitos; árvore `d4673eaec5e9281827d427bab5bc4649ebcbe31f`. Conferidos os dois caminhos, links e procedimentos no resultado. Não houve merge real nem teste de execução dessa árvore combinada.

Os dados dos testes são fictícios. Preços reais de anúncios foram mantidos apenas no pacote de pesquisa e não carregados como propostas na plataforma.

Saída final da simulação:

```json
{"ok":true,"postgresReal":true,"runtimeRestrito":true,"imagemEstruturaValidada":true,"bootstrapPreservaConfiguracao":true,"modo":"production","portalDesktopCelular":true,"em":"2026-10-24T19:14:04.427Z"}
```

Validação documental: 25 fontes únicas/desligadas; dois JSON válidos; duas observações explicitamente inelegíveis como cotação e vinculadas ao catálogo; links relativos resolvidos. O teste inicial de domínio falhou pela ausência do motor e depois passou; não houve falha final de código. Sem merge/deploy, sem nova coleta automática e sem contato com fornecedores.
