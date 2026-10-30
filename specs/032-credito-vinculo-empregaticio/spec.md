# 032 — Vínculo empregatício na mesa de crédito

## Contexto

A carga do NossaGente no Cliente 360 (spec 031) levou só identificação e contato. O responsável decidiu em
30/10/2026 que salário, CNH e demais dados de vínculo devem servir à **análise de crédito** do grupo.

Esses dados não entram no Cliente 360: lá eles ficariam visíveis para todas as empresas do grupo e no resumo de
atendimento dos agentes, para uma finalidade (atendimento) diferente da coleta (RH). A mesa de crédito já tem o
mecanismo certo: consultas por dossiê, com consentimento vigente e registro na trilha.

## O que entra

- `packages/mod-credito/src/vinculo.ts`
  - `entradaVinculo` (contrato fechado): empregador, cargo, admissão, situação, salário mensal (centavos), estado
    civil e escolaridade (códigos do RH), CNH (número, categoria, emissão, validade) e a origem (sistema + id).
  - `salvarVinculo`: um registro por pessoa em `credito.registro` (tipo `vinculo_empregaticio`); regravar substitui.
  - `FonteVinculoEmpregaticio`: nova consulta `vinculo_empregaticio`, finalidade `analise_credito`. Segue a identidade
    do Cliente 360, então acha o vínculo mesmo se a pessoa for unificada depois da carga.
  - `resumoVinculo`: o que o analista vê. Renda, tempo de vínculo em meses, cargo, empregador, situação, códigos de
    estado civil e escolaridade, categoria e validade da CNH (com aviso de vencida) e só os 4 últimos dígitos da CNH.
- `apps/api`: `IMPORTACAO_TIPO=vinculos` no comando `importar-cliente360` (simular ou gravar), achando a pessoa pelo
  cadastro de origem já importado (`pessoaDaFonte`). Fonte ligada no catálogo.
- Tela da análise: botão "Vínculo empregatício" junto das outras consultas e rótulos legíveis no resultado.

## LGPD

- Sem consentimento `analise_credito` vigente da pessoa, a fonte nem é chamada (`bloqueada_sem_consentimento`).
- Toda consulta fica no dossiê e na trilha (`consulta_vinculo_empregaticio`), com autor e horário.
- Fica fora: PIS e demais campos de folha que a análise não usa.
- O resumo da carga traz só contagens, motivos e números de linha.

## Tarefas

- [X] Testes antes: contrato, resumo (sem número da CNH), unificação, consulta bloqueada e realizada com trilha.
- [X] Carga em lote testada: pessoa achada pela origem, simulação sem gravar, inválidos e sem pessoa contados.
