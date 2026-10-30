# 031 — Importação em lote do Cliente 360

## Contexto

O Cliente 360 (spec 008) recebe cadastros um a um por `ServicoCliente360.identificar`: leads do site
(evento `imobiliaria.lead.recebido`) e a rota `pessoas.identificar`. Falta um caminho para a carga inicial
de bases que já existem fora da plataforma (Agro-Open e NossaGente), aprovada pelo responsável em 29/10/2026.

Uma tentativa anterior gravava direto em `pessoas.registro_fonte`. Isso deixa cadastros sem pessoa, sem
identidades, sem consentimento e fora da unificação, porque a unificação não roda depois: ela acontece dentro
do próprio `identificar`. Além disso, o RLS barra qualquer gravação sem `app.tenant_id`.

## O que entra

- `apps/api/src/importacao-cliente360.ts`: lê JSONL no contrato `entradaRegistro` e chama `identificar`
  linha a linha. Linha inválida ou recusada por regra (dado de saúde, `ErroCliente360`) é contada e o lote
  segue; falha de banco interrompe (reimportar é seguro, a chave é empresa + sistema + id externo).
- `apps/api/src/importar-cliente360.ts`: comando de linha (`dist/importar-cliente360.mjs`).
  - `IMPORTACAO_MODO=simular` (padrão): tudo numa transação desfeita no fim, depois de medir o resultado
    real da unificação.
  - `IMPORTACAO_MODO=gravar` exige `IMPORTACAO_CONFIRMADA=1`; cada cadastro confirma na sua transação.
  - `IMPORTACAO_AUTOR` obrigatório: vai para a trilha do Cliente 360 como `importacao:<autor>`.

## Decisões do responsável (29/10/2026)

- Tenant do grupo: `00000000-0000-4000-8000-000000000001`.
- Consentimento registrado: finalidade `atendimento`, base legal `legitimo_interesse`, canal `importacao`.
  **Sem** `compartilhamento_grupo`: nenhuma oferta entre empresas do grupo nasce desta carga.
- Usuários do NossaGente entram sem vínculo: o modelo não tem papel de colaborador e não ganha um agora.

## LGPD

- O resumo traz só contagens, motivos (`json_invalido`, `campo_invalido:<campo>`, `regra:<erro>`) e até 20
  números de linha por motivo. Nunca nome, documento, e-mail, telefone, conexão ou credencial.
- Dado de saúde é recusado pelo próprio `identificar` (`garantirSemSaude`).
- O arquivo de entrada tem dado pessoal: o extrator o cria com permissão 600 e ele deve ser apagado após a carga.

## Fora do escopo

- Eventos de domínio (`pessoas.pessoa.criada`, `pessoas.pessoa.unificada`) não são publicados no barramento
  durante a carga em lote. Hoje nenhum módulo consome esses eventos; se isso mudar, a carga precisa publicar
  pelo outbox.
- Criação de linhas em `core.tenants` e `core.empresas`: o Cliente 360 não depende delas.

## Tarefas

- [X] Testes antes: contrato da linha, idempotência, rejeição sem vazar dado, regra de saúde, fluxo assíncrono.
- [X] Teste com Postgres (PGlite + migrations + RLS): simulação desfaz, gravação persiste e isola tenant.
- [X] Comando no build da API.
