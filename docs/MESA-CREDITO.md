# Mesa de crédito — entrega e operação

## Acesso e alcance

Rota implementada: `/plataforma/credito`. Usuários administrador e financeiro acessam a mesa pela permissão existente `portal.financeiro`. Operação e consulta não acessam a API da mesa. Revisão exige identidade diferente do criador do dossiê e do autor do parecer; portanto a operação deve cadastrar pelo menos duas pessoas com acesso financeiro. Não há nova permissão concedida automaticamente a perfis sem acesso financeiro.

O código fica em branch própria, derivada da entrega do portal (PR #9). Não houve alteração do checkout do Claude, merge, migração do banco real ou mudança do tráfego de produção. A URL publicada foi inspecionada e exige login; isso não comprova que o código desta entrega esteja publicado.

## Fluxo da equipe

1. Em Portal e financeiro, cadastrar o cliente e publicar seus PDFs privados. O documento deve pertencer ao mesmo cliente do dossiê.
2. Na mesa, criar dossiê de financiamento imobiliário, crédito com garantia, construção/repasse ou crédito próprio. Informar referência, responsável, prazo, valor do bem, entrada, renda e compromissos mensais. A seleção de uma solicitação do portal é opcional, validada pelo cliente e protegida contra duplicidade.
3. Conferir identificação, renda, documentação do bem e autorização. Este é um checklist interno de triagem; exigências específicas devem ser verificadas com cada instituição. Pode-se vincular PDF privado ou registrar referência a documento mantido no ambiente autorizado da instituição. Dispensa exige justificativa.
4. Simular SAC ou Price com taxa efetiva anual informada e prazo de 12 a 420 meses. A estimativa exclui seguros, tarifas, indexação e CET. Comprometimento total considera a primeira parcela mais os compromissos informados, dividido pela renda. Limite interno é uma premissa informada no dossiê, sem aprovação ou recusa automática.
5. Emitir parecer depois da conferência documental. Outra pessoa aprova o encaminhamento, devolve para documentação ou recusa internamente. Atualização cadastral só em documentação e exige nova conferência dos documentos.
6. Registrar envio manual para cada instituição ou parceiro com protocolo e evidência. Nomes são comparados sem diferenciar maiúsculas, depois de remover espaços nas pontas.
7. Registrar pendência, aprovação ou recusa da instituição. A aprovação requer validade não vencida, valor aprovado, parcela, prazo, taxa e CET anual informados pela instituição. Valor não pode superar a solicitação.
8. Registrar contratação somente após aprovação válida, e liberação somente após contratação. Um dossiê não aceita contratação simultânea com duas instituições. Não há transferência de dinheiro nem assinatura de contrato pelo sistema.
9. Acompanhar pendências, prazos e histórico. Encerrar as propostas externas antes de devolver ou cancelar o dossiê. Um registro de liberação é terminal; eventual estorno ou distrato requer tratamento operacional próprio, sem apagar a evidência anterior.

## Portal do cliente

A aba Financiamento mostra referência, etapas e retornos por instituição. Não compartilha pareceres, notas internas, renda, compromissos ou histórico de revisão. Os documentos privados e sua autenticação seguem o fluxo já existente do portal. Nenhuma consulta automática a bureau, SCR ou Open Finance foi habilitada.

## Persistência e API

Registros `credito_dossie` no schema `portal`, usando as transações existentes serializadas por tenant, RLS e filtro de empresa. Não exige tabela ou migração nova. A linha mantém histórico com ator, data, versão, justificativa e dados do comando. Falhas de validação ou concorrência não gravam alterações parciais. O histórico é preservado pela aplicação, sem alegar armazenamento WORM ou assinatura criptográfica.

- `GET /api/gestao-portal/credito?site=...`: fila autorizada.
- `POST /api/gestao-portal/credito?site=...`: cadastro validado.
- `POST /api/gestao-portal/credito/:id?site=...`: comando com versão obrigatória (documento, editar, parecer, revisar, instituição, anotar, cancelar).
- `POST /api/gestao-portal/credito/:id/simular?site=...`: simulação por dados canônicos do dossiê.

Sessão da equipe, empresa do site, permissão financeira, cabeçalho de proteção de origem e ausência de cache são verificados no servidor. Em produção, a mesa recusa repositório em memória. Usuários não devem editar o JSON no banco; a API registra auditoria e controla as transições.

## Integrações e pesquisa

[Pesquisa de projetos públicos](pesquisa/MESA-CREDITO-OSS.md). Os candidatos auxiliam a arquitetura e a futura extração documental; nenhum foi instalado. A execução bancária permanece externa, com evidência manual. Contratação comercial, credenciais e homologação são necessárias para conectores reais futuros. A aprovação interna não substitui a decisão da instituição nem autoriza automaticamente crédito próprio com desembolso.

## Evidências de validação desta entrega

- `pnpm verificar`: 313 testes passaram; 10 são condicionais (Docker ou Postgres externo) e foram ignorados nessa execução. Tipos, trilhos de arquitetura e licenças dos 17 workspaces aprovados.
- `pnpm test:prd`: seis testes em Postgres real temporário, incluindo persistência, isolamento e concorrência da mesa; pacote compilado com runtime restrito e oito jornadas no navegador, computador e celular.
- Jornada da mesa testa cadastro, cálculo, conferência, impedimento da autoaprovação, revisão por outro usuário e sequência de retornos externos até liberação registrada. Usuário de consulta recebe 403.
- Testes do domínio verificam documento de outro cliente, conflito de versão, nova conferência após edição, vínculo único com solicitação e resumo do cliente sem notas internas.
- Pesquisa e manual registram explicitamente os limites das integrações e da simulação. Não houve concessão real de crédito nem uso de dados de clientes reais.

## Imagem e verificações remotas

Imagem do código `680ad7d` construída com sucesso no Cloud Build `964e13ad-43e7-4270-b296-b9221df70bce`, testada com banco restrito e publicada por digest. Inventário SBOM com 81 componentes; scanner da imagem não encontrou vulnerabilidades HIGH/CRITICAL com correção disponível. O manifesto completo está em [MESA-CREDITO-VALIDACAO.json](MESA-CREDITO-VALIDACAO.json).

O CI funcional e Qualidade do PR #12 passaram no GitHub, incluindo navegador e produção local. OSV e licenças também passaram. **O conjunto de verificações ainda tem duas pendências**: a revisão por IA falhou com `API_KEY_INVALID`; o scanner do histórico remoto encontrou uma ocorrência em `docs/PRD-ROLLOUT-SEGURO.md`, linha 29, commit `8f3273e`, pertencente à outra branch `codex/prd-safe-rollout-20261022`. O mesmo scanner no histórico local da mesa, antes de buscar todas as branches, passou. O achado remoto não foi silenciado, e a outra branch não foi alterada.

O PR permanece em rascunho para revisão humana. A imagem publicada no registro não significa serviço implantado: não houve mudança de tráfego, banco ou URL de produção.
