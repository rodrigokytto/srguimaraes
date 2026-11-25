# 089 — Perfil do entorno pelo Censo 2022

## Pedido

Ter mais informação de consumo e perfil para CPF, CNPJ e imóveis, com dados reais. Decisão do DPO (17/11/2026): nada de busca de pessoa física em fontes externas. O caminho é o perfil **agregado do território**, a partir de dado público oficial.

## Requisitos

1. Base real do IBGE (Censo 2022) por município (MT), bairro oficial (MT) e setor censitário (região imediata de Tangará da Serra), gerada por script reprodutível com hash de cada arquivo.
2. Rendimento médio e mediano do responsável, comparado ao município; moradia, tamanho das famílias, banheiros, saneamento, faixa etária e entorno urbanístico.
3. Busca por coordenada já existente (setor), por bairro e cidade (bairro) e por cidade (município). Nunca geocodificar endereço de pessoa nem enviá-lo para fora.
4. Cor ou raça fora da base.
5. Exibir no Cliente 360, na Consulta CPF/CNPJ, na ficha do imóvel e no Mercado do dia; ferramenta de agente só leitura.
6. Aviso visível: dado do território, não da pessoa; não usar sozinho para crédito, preço ou atendimento.

## Plano

- `scripts/censo2022/gerar_base_territorial.py` → `packages/mod-imobiliaria/dados/censo2022/*.json`.
- `packages/mod-imobiliaria/src/territorio-censo.ts`: busca, ponto no polígono, percentuais, leitura.
- Rotas `imobiliaria.admin.territorio.{consultar,bairros,porImovel}` e ferramenta `imobiliaria_perfil_bairro` (permissão `imobiliaria.ler`).
- `mod-pessoas`: `referenciaBairro(nome, cidade, uf)` devolve também o resumo do Censo; ligação em `apps/api/src/catalogo.ts`.
- Tela: `PerfilTerritorial.tsx` (cartão, carregadores e ranking).

## Tarefas

- [x] Script e base gerada (141 municípios, 635 bairros, 641 setores).
- [x] Biblioteca e testes contra os CSVs e a malha original.
- [x] Rotas, ferramenta de agente e testes de permissão e tenant.
- [x] Cliente 360, Consulta CPF/CNPJ, ficha do imóvel e Mercado do dia.
- [x] e2e `e2e/negocios/perfil-territorial.spec.ts` (computador e celular).
- [x] `pnpm verificar`.

Documentação: `docs/CENSO-2022-PERFIL-TERRITORIAL.md`.
