# Ótica — primeira versão do módulo

Módulo `packages/mod-otica` (nome `otica`), tela `/plataforma/otica` e ligação na API. Atende a linha "Ótica" de `docs/PLANO-PRODUTO-UX.md`: venda baixa estoque uma vez, devolução reverte, receita acessível só no domínio e perfil autorizados.

## O que existe

- **Lojas e catálogo.** As quatro óticas são lojas (unidades) da empresa ótica do grupo. Catálogo de armações e lentes com código, descrição, marca, tipo, categoria, preço de venda e custo em centavos.
- **Estoque por loja.** Saldo por loja e produto, alterado só por movimentos (`entrada`, `venda`, `devolucao`, `transferencia`, `ajuste`), cada um com autor, referência e saldo após o movimento. O saldo nunca fica negativo: a operação inteira é recusada e nada é gravado.
- **Venda.** Itens, cliente (`pessoaId` do cadastro de pessoas; a ótica não lê tabelas de outro módulo), forma de pagamento, parcelas, desconto e status `aberta → paga`, `aberta → cancelada`, `paga → devolvida`. A venda baixa o estoque na mesma transação em que é gravada, com **chave de idempotência**: repetir a mesma venda devolve a original sem nova baixa; repetir a chave com outro conteúdo é recusado. Cancelamento e devolução devolvem os itens ao estoque uma única vez (o status impede segundo estorno). A tela gera a chave ao abrir o formulário e só a troca depois da venda aceita.
- **Ordem de serviço de laboratório.** Ligada à venda (lentes vêm dos itens da venda), laboratório, medidas da armação, prazo prometido, protocolo `OS-AAAA-NNNNNN` e etapas `aberta → enviada_laboratorio → recebida → conferida → entregue`, uma por vez, na ordem. Atraso calculado no fuso de Cuiabá; a tela lista as atrasadas primeiro e marca o atraso com texto, não só com cor. A OS guarda apenas o **id** da receita, conferido sem ler seus valores.
- **Receita oftalmológica isolada (LGPD art. 11).** Tabela própria `otica.receita` (data do exame, validade — padrão um ano —, profissional, OD/OE com esférico, cilíndrico, eixo, adição, DNP e altura) e trilha `otica.receita_acesso` com cada leitura e gravação (quem, quando, de qual pessoa; sem valores). Acesso só com `otica.receita.ler` / `otica.receita.gravar`. Não há evento de receita; eventos da ótica levam só ids e valores da venda; nenhuma ferramenta de agente lê receita; o registro genérico do schema recusa tipo `receita*` por constraint.
- **Régua de recompra.** Lista, por loja, clientes com receita vencida ou vencendo (vale a receita mais recente da pessoa) e clientes sem compra há N meses. Devolve só `pessoaId`, loja, data de vencimento e motivo. Para oferta de **outra empresa do grupo** (`empresaOfertaId`), só entra quem já tem vínculo com aquela empresa (`pessoas.vinculos`) ou consentiu com `compartilhamento_grupo` (`core.consentimentos`, como o mod-crm); sem os serviços ou em erro, bloqueia. A régua não envia mensagem: contato ativo continua sujeito ao limite do grupo (`crm_pode_contatar`).
- **Ferramentas de agente.** `otica_status_os` (andamento por protocolo: etapa, prazo, atraso, loja e laboratório) e `otica_lembretes_recompra` (régua da própria loja). Ambas exigem `otica.ler`, conferem a permissão também na execução e não revelam receita, medidas nem observações.
- **Eventos publicados.** `otica.venda.registrada` (vendaId, lojaId, pessoaId, total), `otica.venda.paga`, `otica.venda.cancelada`, `otica.venda.devolvida` (vendaId) e `otica.os.atualizada` (osId, protocolo, etapa). Replay idempotente não republica.

## Permissões e perfis

| Permissão | Uso |
| --- | --- |
| `otica.ler` | resumo, vendas, saldos, movimentos, OS, recompra, ferramentas |
| `otica.vender` | registrar, pagar, cancelar e devolver venda |
| `otica.estoque` | lojas, catálogo, entradas, ajustes e transferências |
| `otica.os` | abrir e avançar OS |
| `otica.receita.ler` / `otica.receita.gravar` | consultar / registrar receita (com trilha) |

Perfis na API: **administrador** recebe `otica.ler`, `otica.vender`, `otica.estoque` e `otica.os`, **sem receita**. Perfis novos: **Ótica · atendente** (`ler`, `vender`, `os`, `receita.ler`) e **Ótica · optometrista** (`ler`, `os`, `receita.ler`, `receita.gravar`). Os perfis existentes (operação, financeiro, consulta) não mudaram.

## Persistência e configuração

- Migration `packages/mod-otica/migrations/0001_otica.sql`: schema `otica` com `registro` (mesmo formato dos módulos dados/fiscal/automacao), `receita` e `receita_acesso`, todas com `tenant_id` e a política `isolamento_tenant` (`FORCE ROW LEVEL SECURITY`). Aplicada pelo servidor com `GRUPO_REPOSITORIO=postgres` e `DATABASE_URL`; a imagem Docker copia a pasta para `/app/migrations/otica`.
- Sem banco, roda em memória e mostra **dados de exemplo** identificados ("(exemplo)" nos nomes e aviso na tela): quatro lojas, seis produtos, vendas, uma OS atrasada e um cliente sem compra recente. Sem receita e sem dado pessoal. `OTICA_EXEMPLO=0` desliga.
- `OTICA_EMPRESA_ID` (e `OTICA_EMPRESA_NOME`) indicam a empresa ótica cadastrada no core. Sem ela, usa um id estável derivado do tenant, para nunca misturar a ótica com a empresa da imobiliária.

## Verificação

Testes em `packages/mod-otica/src/*.test.ts` (Vitest; PGlite com papel sem privilégio para RLS): baixa única com replay da chave, chave reaproveitada com outro conteúdo, saldo nunca negativo (venda, ajuste e transferência), devolução/cancelamento revertendo uma vez, transferência, OS só na ordem e atraso, receita negada sem permissão e com trilha, receita fora dos eventos e das ferramentas, RLS isolando tenants nas três tabelas, persistência entre instâncias e régua respeitando consentimento.

## Limites desta versão (não feitos)

- **NFC-e/NF-e da venda** fica para o mod-fiscal; a venda não emite documento fiscal nem integra caixa/TEF.
- **Integração com laboratórios reais** (envio de pedido, retorno de status, envio da receita ao laboratório) não existe: o avanço das etapas é manual.
- **Integração com os sistemas atuais das quatro óticas** (importação de catálogo, saldos, clientes e histórico) não foi feita; nada nesta tela veio deles.
- Sem nome do cliente na tela: a ótica guarda só o `pessoaId` e não lê o cadastro de pessoas. Falta o serviço/evento para exibir nome e criar vínculo pessoa–ótica a partir da venda.
- Sem reserva de estoque, custo médio, inventário cíclico, comissão, crediário com parcelas a receber ou convênios detalhados.
- A trilha de receita não é imutável no banco (não há `REVOKE UPDATE/DELETE` por papel); depende dos papéis da instalação. Correção ou exclusão de receita (direitos do titular) ainda não tem fluxo.
- Os lembretes de recompra listam sem limite de idade da receita vencida e sem integração com o envio de mensagens.
- Teste de integração com Postgres real (Docker) não foi executado nesta estação; RLS e persistência foram verificados com PGlite.
