# 033 — Cadastro completo, por finalidade

## Contexto

O responsável (DPO) pediu em 30/10/2026 que todos os dados importados fiquem no sistema de forma completa e
detalhada, e que os potenciais clientes tenham informação mais rica. Decisão registrada: **completo, com
finalidade**. Cada módulo guarda e mostra o que a finalidade dele usa. Saúde e dado criminal continuam fora de
tudo que não seja o próprio RH.

| Dado do RH | Onde fica | Por quê |
|---|---|---|
| Nome, CPF, nascimento, contatos, endereço | Cliente 360 (já carregado, spec 031) | atendimento |
| Vínculo com o grupo: colaborador / ex-colaborador | Cliente 360, papel no vínculo com a empresa | atendimento e segmentação interna |
| Salário, admissão, cargo, empregador, CNH, estado civil, escolaridade | Mesa de crédito (spec 032) | análise de crédito, com consentimento |
| Situação da folha | Mesa de crédito, só genérica (Ativo, Aviso prévio, Admissão futura, Desligado, Afastado) | o motivo do afastamento é saúde ou criminal |
| PIS e demais campos de folha | não entram | a plataforma não usa |

Oferta entre empresas do grupo continua exigindo `compartilhamento_grupo`. Hoje ninguém da carga tem esse
consentimento, então nenhum colaborador vira lead de outra empresa até consentir (fatia 4).

## Fatias

1. **Papel de colaborador no Cliente 360** (esta entrega). Novos papéis `colaborador` e `ex_colaborador`, que se
   excluem: o desligamento encerra `colaborador` (preenche `ate`) e a readmissão reabre. Migration
   `pessoas/0003_papel_colaborador.sql`. Rótulos na tela e no construtor de segmentos.
2. **Dados públicos de PJ**. Completar cadastros com CNPJ pela base pública da Receita (razão social, atividade,
   situação, endereço) como uma origem própria, que entra pela unificação normal.
3. **Birôs pela mesa de crédito**. As fontes `biro`/`scr` já existem no contrato e exigem `analise_credito`.
   Falta o contrato com o birô (credenciais e termo) para ligar.
4. **Atualização pelo titular**. Fluxo para a pessoa conferir e completar os próprios dados e dar ou negar cada
   consentimento (incluindo `compartilhamento_grupo`), pelo site ou pelo WhatsApp oficial.

Pesquisa de pessoa física em internet ou redes sociais (dossiê) está fora de escopo.

## Tarefas da fatia 1

- [X] Teste antes: desligar encerra o papel, readmitir reabre, histórico preservado (memória e PGlite).
- [X] Papéis no tipo, na regra de exclusão, na migration, na tela e nos segmentos.
- [ ] Carga: extrator manda `colaborador`/`ex_colaborador` conforme a situação da folha; regravar a base.

## Tarefas da fatia 2

- [X] Cliente da fonte pública (`mod-integracoes/dados-cnpj.ts`): só dado da empresa; o quadro de sócios (pessoas
  físicas) não é lido. Erros distintos para CNPJ inválido, inexistente e fonte fora do ar.
- [X] `enriquecerCnpjs` (`apps/api`): percorre os CNPJs já cadastrados e grava a origem `cnpj_publico`, unida pela
  unificação normal. Simular consulta sem gravar; repetir não duplica.
- [X] Comando: `IMPORTACAO_TIPO=cnpj` no `importar-cliente360` (sem arquivo), com pausa entre consultas.
- [ ] Atividade (CNAE) e situação cadastral ainda não têm campo no Cliente 360; ficam para a fatia seguinte.
- Observação: a origem não pode se chamar "receita…": a barreira de saúde do Cliente 360 recusa a palavra.
