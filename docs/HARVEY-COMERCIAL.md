# Harvey comercial — ponte dentro da plataforma

## O que foi integrado

Em `/plataforma/automacoes`, o painel **Prospecção com evidências** importa um arquivo JSON com a resposta de `/api/prospects` do Harvey. A integração é uma ponte de dados e revisão, não a instalação do daemon Python. Não equivale ao produto jurídico Harvey.ai nem ao benchmark Harvey LAB.

Origem auditada: https://github.com/ethanplusai/harvey/tree/55866a1830ea73b7d96127b10dc7ad38b838a663 (MIT). Foram inspecionados LICENSE, pyproject.toml, harvey/models/prospect.py, harvey/export.py, harvey/dashboard.py e prompts/scout.md. Licença preservada em vendor/licencas/harvey-MIT.txt. Não foram instaladas dependências Python, executados scripts upstream nem copiadas instruções de repositório para o sistema.

O runtime upstream depende de CLI e assinaturas Claude Code/Codex e de provedores de prospecção/mensagens. A plataforma exige modelos próprios e ferramentas autorizadas; por isso não executa esse runtime com credenciais de desenvolvedores. O adaptador é TypeScript, sem novas dependências. A qualificação usa regras explícitas e confirmação humana; não utiliza a nota LLM upstream.

## Operação

1. Na instalação Harvey da equipe, obtenha a resposta autenticada de `/api/prospects` e salve como JSON. Não compartilhe tokens.
2. Importe até 100 registros/200 KB por lote na tela. O formato é uma lista de objetos com `id`, `company`, `industry`, `source_url`, `status`. Não é o CSV de `harvey export`.
3. A tela descarta campos pessoais antes de enviar à API. O servidor também aplica projeção estrita, ignorando nomes de contatos, e-mails, telefones, notas e pontuações. URLs são reduzidas à origem HTTPS, sem caminho, query ou credenciais.
4. Confirme setor (25), região (25), necessidade (30) e fonte (20). A equipe é responsável por conferir as evidências. Não há coleta automática nem previsão estatística de conversão.
5. Edite e salve o texto. Aprovar requer fonte e necessidade confirmadas, nota mínima 70 e estado upstream `new`. Aprovação se refere somente ao texto salvo, sem autorizar envio. Editar remove aprovação. Revisão com versão antiga retorna conflito.
6. Contatos já abordados no Harvey (`contacted`, `replied`, `meeting`, `closed`, `lost`) ficam bloqueados para aprovação de abordagem nesta ponte. Reimportação conserva a revisão local; mudanças upstream restritivas invalidam aprovação. A importação não é sincronização contínua.

Deduplicação: tenant + empresa + ID upstream. Lote inválido não grava parcialmente; máximo 1.000 empresas no piloto. Histórico de alterações limitado a 100 entradas por registro, sem texto no histórico. Dados no schema automacao, tabela registro, RLS e serialização transacional existentes. Os testes verificam isolamento e retomada em outra instância Postgres. Em memória a reinicialização perde os registros; a tela informa esse modo.

Permissões: automacao.ler para consultar, automacao.executar para importar/revisar, automacao.aprovar para aprovar. A sessão e o resolver de empresa existentes delimitam tenant e site.

## Ainda não conectado

Descoberta automática, scraping, processamento por IA, importação CSV, emails/WhatsApp, leitura de respostas, agenda e conversão para pedidos/CRM. Nenhum destes recursos é anunciado como ativo. O painel não contém botão de envio. A próxima etapa precisa conectar fontes e canais por ferramentas declaradas, validar base de contato e consentimentos aplicáveis, aplicar o limite de grupo existente (4/30 dias, 48h), opt-out, idempotência, aprovação do efeito externo e auditoria. Dados de saúde ficam excluídos. Não haverá reaproveitamento de assinatura do desenvolvedor.

## Validação desta entrega

`pnpm verificar` aprovado: tipos, testes, arquitetura (224 módulos) e licenças (15 workspaces). `pnpm build` aprovado. Conferência no navegador local: importação de empresa fictícia, pontuação inicial zero, confirmação dos quatro critérios, salvamento e aprovação da versão exata sem envio. Evidência visual harvey-comercial-validado.png no diretório da conversa.

A publicação inicial revelou schema ótica existente sem a marca desta migration: recriar a política duplicava o nome. A migration inicial agora reaplica atomicamente a mesma política RLS (sem apagar tabelas ou dados); teste reproduz a execução dupla e verifica USING/WITH CHECK nas três tabelas.
