## O que muda

<!-- Uma ou duas frases. Se veio de uma especificação, link para specs/<nnn>-<nome>/spec.md -->

## Como foi testado

- [ ] `pnpm verificar` passou (tipos, testes, arquitetura e licenças)
- [ ] Regra de negócio nova tem teste; mudança de banco ou RLS tem teste de integração
- [ ] Tela pública alterada tem teste de ponta a ponta (`pnpm e2e`)

## Cuidados

- [ ] Acesso a banco por `comTenant`; tabela nova com `politicaRlsTenant`
- [ ] Nenhum dado pessoal em log, URL ou prompt; receita oftalmológica fora do Cliente 360
- [ ] Nenhuma dependência nova fora da regra de licenças
- [ ] Escrito por agente de IA? Um humano revisou o diff inteiro antes de aprovar
