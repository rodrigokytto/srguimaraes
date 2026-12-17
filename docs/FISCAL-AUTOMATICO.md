# Fiscal automático — recibos, NFS-e e documentos

Implementação local de 26/10/2026. Tela: `/plataforma/fiscal`. A publicação e as configurações reais não foram alteradas.

## O que foi integrado

- Cadastro único de pessoas: busca por nome/CPF/CNPJ, contatos e vínculos da empresa; cadastro rápido; escolha de contato fiscal principal. O servidor resolve nome, documento e e-mail canônicos.
- Recibos: destinatário, recebimento ou pagamento, origem financeira, numeração existente e geração de PDF. Confirmação e criação da entrega são atômicas.
- NFS-e: o adaptador municipal Focus existente permanece. Notas autorizadas criam entregas; PDF e XML são recuperados no servidor, com host, tamanho e formato verificados.
- Portal financeiro: vínculo explícito entre cliente do portal e pessoa do cadastro único. Liquidações conciliadas geram recibos automaticamente, a partir da data configurada. Reprocessamento não reemite documentos.
- NFS-e automática: depende do perfil de serviço, da regra habilitada e da classificação explícita de cada cobrança como prestação de serviço. Aluguel, repasse e qualquer recebimento não se tornam serviço por inferência.
- Outros documentos: envio de declarações, contratos, cobranças e outros PDFs de até 2 MB, com armazenamento privado e download autenticado na tela fiscal.
- Entregas: fila no repositório fiscal, reservas entre trabalhadores, preparação de anexos, conteúdo preservado, aceitação SMTP e reenvio auditado. Falha de e-mail não cria outro documento fiscal.

Não houve adoção de outro ERP nem criação de fila Redis. A transação serializada existente de `fiscal.registro` foi reaproveitada. Nova dependência de produção: [emailjs 5.0.3](https://github.com/eleith/emailjs), MIT. O adaptador usa anexos em memória, sem ler caminhos ou URLs fornecidos pelo usuário.

## Operação pela equipe

1. Em **Configurar automação**, salvar emitente e data inicial. Essa data limita o processamento de pagamentos históricos.
2. Para notas, cadastrar os parâmetros fornecidos pela contabilidade e habilitar a regra somente após homologação.
3. Vincular o cliente do portal à pessoa correta do cadastro único. Selecionar o e-mail e, se desejado, salvá-lo como contato fiscal principal.
4. Habilitar recibos para liquidações conciliadas. Marcar como serviço apenas as cobranças que efetivamente representam prestação para NFS-e.
5. Usar **Processar pendências** para uma rodada manual ou habilitar a execução agendada no servidor.
6. Conferir as abas Recibos, NFS-e, Entregas e Outros documentos. O botão de download da nota exige arquivos oficiais disponíveis no provedor.

O formulário manual continua disponível. Com cadastro selecionado, o navegador não decide o documento ou o endereço de e-mail: o servidor consulta a pessoa e seu contato. Sem e-mail válido, a entrega fica pendente de cadastro. Para documentos antigos, **Preparar envio por e-mail** cria a entrega sem reemitir o documento; depois é possível escolher o cadastro correspondente e justificar o reenvio.

## Configuração do servidor

Usar o cofre de segredos e o processo de configuração existente; não inserir senhas no formulário fiscal nem versioná-las.

| Variável | Finalidade |
|---|---|
| `GRUPO_REPOSITORIO=postgres` e `DATABASE_URL` | Persistência de documentos, pessoas, entregas e perfis. Produção bloqueia operações que dependem de persistência quando em memória. |
| `FISCAL_SMTP_HOST` | Servidor SMTP. Sem essa variável o transporte permanece indisponível e as entregas são preservadas. |
| `FISCAL_SMTP_PORTA` | Porta com TLS direto, padrão 465. Esta implementação não usa STARTTLS na porta 587. |
| `FISCAL_SMTP_USUARIO` e `FISCAL_SMTP_SENHA` | Credenciais SMTP mantidas somente no servidor. |
| `FISCAL_EMAIL_REMETENTE` | Endereço remetente autorizado no servidor de e-mail. Configurar domínio, SPF/DKIM/DMARC conforme o provedor. |
| `FISCAL_EMAIL_TENANT_ID` e `FISCAL_EMAIL_EMPRESA_ID` | Vinculam esse remetente à empresa e ao tenant; outras empresas não utilizam essas credenciais. |
| `FISCAL_AUTOMACAO_AGENDADA=1` | Permite a rodada fiscal no agendador autenticado. Não cria sozinho um agendamento externo. |
| `AGENDADOR_TOKEN` | Token já utilizado pelo agendador; enviado no cabeçalho `x-agendador-token`, nunca em URL. |

Permanecem as variáveis fiscais existentes: `FISCAL_AMBIENTE`, `FOCUS_NFSE_TOKEN`, `FOCUS_EMPRESA_ID`, `FOCUS_TENANT_ID`, `FOCUS_CNPJ`, `FISCAL_PADRAO_MUNICIPAL_VALIDADO` e `FISCAL_PRODUCAO_LIBERADA`. Homologação é o padrão. Administradores recebem a permissão de emissão em produção somente com a liberação de produção configurada; o módulo também verifica credencial, emitente, ambiente e persistência.

Aplicar a nova migration de pessoas junto às migrations já existentes. O servidor e a imagem incluem `packages/mod-pessoas/migrations/0001_pessoas.sql`. Ela cria a estrutura cadastral quando ausente e preserva tabelas já existentes; as políticas de tenant são habilitadas e forçadas. O esquema fiscal de registros existente não exigiu nova tabela.

## Agendamento e recuperação

O agendamento existente de `POST /agentes/rodar` pode executar a rodada fiscal quando a variável fiscal está habilitada. Também existe `POST /fiscal/rodar` com o mesmo autenticador e corpo `{ "site": "guimaraes" }`, para uma cadência independente. Recomenda-se avaliar uma rodada a cada poucos minutos conforme volume e limites dos provedores. O deploy/infraestrutura não foram alterados.

Cada rodada cria até 30 documentos de origem financeira, consulta até 10 notas pendentes por grupo e processa até 10 entregas. Novas rodadas concluem o restante. Não há daemon dependente da memória do processo; a execução externa chama a rota e os checkpoints ficam no banco.

Estados da entrega:

- **Pendente / preparando / enviando:** trabalho em andamento. A preparação pode ser repetida com espera progressiva, no máximo cinco tentativas.
- **Aceito:** o servidor SMTP aceitou a mensagem. Não significa confirmação de chegada à caixa do destinatário.
- **Incerto:** conexão interrompida durante envio ou reserva de envio abandonada. Não ocorre repetição automática; conferir antes de justificar reenvio.
- **Sem e-mail:** selecionar um contato válido e registrar reenvio.
- **Falhou:** revisar preparação/anexos e registrar nova tentativa autorizada.
- **Bloqueado:** documento cancelado, sem autorização, indisponível ou pagamento com estorno.

SMTP não garante entrega exatamente uma vez. O identificador da mensagem é estável para a tentativa; a fila impede processamento concorrente e não repete silenciosamente resultados incertos. O serviço de e-mail configurado deve oferecer acompanhamento próprio de devoluções; não foi implementado webhook de entrega/devolução nesta versão.

Estornos do portal bloqueiam o envio de recibos relacionados e geram pendência de revisão. Não cancelam automaticamente uma NFS-e, pois a decisão fiscal não é equivalente ao estorno financeiro. Pagamento a fornecedor gera comprovante declarado pela empresa pagadora, sem atribuir assinatura ou quitação ao beneficiário.

O conector atual permanece municipal Focus. Não presume suporte ao leiaute nacional por usar a mesma classe ou o mesmo cadastro: um adaptador nacional exige mapeamento e homologação próprios. Downloads aceitam a API Focus do ambiente e o bucket oficial `focusnfe.s3.sa-east-1.amazonaws.com`, documentado na coleção oficial da Focus no Postman. O bucket não recebe o token da API e seu caminho é conferido contra o CNPJ do emitente. Outros hosts ficam pendentes; não há download autenticado para destinos arbitrários. Fonte do contrato: https://www.postman.com/focusnfe/focus-nfe/request/zof4zpu/cancelamento. Outros tipos de nota, como NF-e/NFC-e, não foram implementados.

## Validação

Testes do módulo cobrem emissão idempotente, numeração, destino canônico, permissões, fonte financeira, data inicial, repasses, estornos, preparação/envio, concorrência, reenvio e anexos. Testes de PostgreSQL real verificam persistência e RLS com papel restrito, além da migration cadastral idempotente.

O teste `pnpm e2e:fiscal` verifica recibo manual e fila com API real. Com `TESTES_FISCAL_POSTGRES_URL` apontando para um banco descartável, verifica também cadastro único, PDF adicional e automação por liquidação do portal. A mesma variável permite executar os testes fiscais de PostgreSQL sem Docker. No CI, `TESTES_INTEGRACAO=1` usa testcontainers.

As capturas de computador e celular ficam em `output/fiscal-automatico/`. Todos os documentos, contas e endereços usados na validação são fictícios. Nenhum e-mail ou nota real foi transmitido.


### Resultado desta revisão

- `pnpm verificar`: 28 tarefas concluídas, tipos e testes de todos os pacotes, arquitetura sem violações e licenças conferidas em 14 workspaces. O verificador agora ignora pastas sem `package.json`, sem mudar as licenças permitidas.
- Fiscal: 37 testes de unidade/integração em processo aprovados; mais 2 testes com PostgreSQL 16 real e papel restrito aprovados em banco descartável.
- `pnpm e2e:fiscal` com PostgreSQL: 6 jornadas aprovadas, em computador e celular, incluindo geração por liquidação, cadastro e PDF adicional. A emissão Focus e o SMTP foram exercitados com transportes controlados; não houve validação fiscal externa nem entrega real em caixa postal.
- `pnpm build`: API e site compilados. Biome dos arquivos desta frente, Knip e `git diff --check` passaram.
- A licença MIT do emailjs está preservada em `packages/mod-fiscal/LICENCAS-TERCEIROS.txt` e incluída na imagem em `/app/licencas/fiscal.txt`.
- Nenhuma configuração de produção, publicação, push ou merge foi executado.


## E-mail com confirmação pelo provedor (opcional)

A revisão de entrega adiciona integração HTTP com Resend sem novo SDK. Para selecioná-la, definir no servidor `FISCAL_EMAIL_PROVEDOR=resend`, `FISCAL_RESEND_TOKEN`, `FISCAL_EMAIL_REMETENTE`, `FISCAL_EMAIL_TENANT_ID` e `FISCAL_EMAIL_EMPRESA_ID`. O remetente deve estar verificado no provedor. O padrão existente de SMTP continua válido; provedor desconhecido impede a inicialização da configuração.

Para receber confirmações, configurar `FISCAL_RESEND_WEBHOOK_SECRET` (segredo `whsec_` do endpoint) e cadastrar no provedor a URL HTTPS da API terminada em `/fiscal/email/resend`. Encaminhar essa rota à API, preservando corpo e cabeçalhos `svix-id`, `svix-timestamp` e `svix-signature`. Selecionar eventos `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`, `email.failed` e `email.suppressed`. A aplicação não cria o webhook nem configura contas externas automaticamente. Em produção, o endpoint exige persistência PostgreSQL. O corpo máximo é 128 KiB.

A fila usa chave estável e conteúdo congelado, até 5 tentativas com espera progressiva e no máximo 23 horas desde a primeira tentativa. Se a janela acabar, a conta mudar ou o resultado não puder ser repetido com segurança, exige conferência antes de novo envio. SMTP continua sem repetição automática de envio incerto. Reenvio explícito cria outra entrega e exige motivo.

As notificações são verificadas sobre o corpo original com HMAC-SHA256 e tolerância de 5 minutos no timestamp da tentativa. O horário original do evento pode ser antigo quando o provedor repete a notificação. Eventos são deduplicados e armazenam apenas identificadores, hash, estado e horário; não guardam o corpo bruto, assunto, destinatários ou erro remoto. O tenant, empresa e conta vêm da configuração do servidor. Uma notificação que chega antes da resposta do envio fica pendente de vínculo e é conciliada na próxima rodada fiscal. A tela mostra a última confirmação, contagens e filtros; entrega confirmada não significa mensagem lida.

A pesquisa e o motivo de não instalar o SDK estão em `docs/pesquisa/FISCAL-ENTREGAS-GITHUB-20261026.md`. Nenhuma credencial real foi configurada, nenhum e-mail foi transmitido e esta alteração ainda não foi publicada.


### Validação da revisão de entrega confirmada

- `pnpm verificar` aprovado: 28 tarefas, arquitetura e licenças em 14 workspaces. São 44 testes fiscais em processo; os 3 testes PostgreSQL também passaram em banco descartável, incluindo reabertura/deduplicação dos eventos e RLS. O teste HTTP da nova rota está na suíte da API.
- Seis jornadas Playwright com PostgreSQL aprovadas em computador/celular, incluindo filtro de entregas, cadastro e geração por liquidação. Capturas `fiscal-desktop-entregas.png` e `fiscal-celular-entregas.png` em `output/fiscal-automatico/`.
- Build, Biome dos arquivos desta frente e `git diff --check` aprovados.
- A checagem global opcional `pnpm codigo-morto` ainda aponta cinco exportações e dois tipos não usados em outros arquivos (`portal.ts`, `usuarios.ts`, `operacao.ts` da gestão, `comum.tsx`, `lib/api.ts` e `decisoes.ts`). Nenhum apontamento corresponde à integração de entrega desta revisão; esses arquivos não foram alterados para eliminar avisos alheios ao escopo.

## Emissão no ERP pela Focus NFe (NFS-e, NF-e 55 e NFC-e 65), cofre A1, NCM e SPED

Implementado em `packages/mod-fiscal` (`emissao-focus.ts`, `cofre-certificado-a1.ts`, `classificacao-ncm.ts`,
`sped.ts`) e nas rotas de `apps/api/src/fiscal-erp-rotas.ts` (sessão, permissão e empresa da sessão em todas).

| Variável | Finalidade |
|---|---|
| `FOCUS_NFE_TOKEN` | Token da conta Focus NFe (cai para `FOCUS_NFSE_TOKEN`). Sem ele, emissão, consulta e cancelamento respondem 503 "Focus NFe não configurada". |
| `FOCUS_NFE_TOKEN_HOMOLOGACAO` | Token próprio do ambiente de homologação, quando a conta separa os ambientes. |
| `FOCUS_WEBHOOK_TOKEN` | Valor que a Focus envia no cabeçalho `Authorization` do gatilho para `POST /api/fiscal/focus/retorno/<tenant>`. O retorno só dispara uma consulta à Focus pela referência; sem a variável, 503. |
| `KMS_CHAVE_CERTIFICADOS` | Chave do Google Cloud KMS (`projects/.../cryptoKeys/...`) que embrulha a chave de dados do cofre A1. Sem ela, o envio do .pfx responde 503. |

- Cadastro fiscal por empresa: `PUT /api/erp/fiscal/empresa` (CNPJ, IE/IM, município IBGE, regime, apuração do
  PIS/COFINS, ambiente e contador). Produção exige `fiscal.nfse.producao`.
- Emissão: `POST /api/erp/fiscal/{nfse,nfe,nfce}/emitir`, `POST /api/erp/fiscal/pdv/nfce` (itens do catálogo),
  `GET /api/erp/fiscal/notas`, `POST /api/erp/fiscal/notas/:id/{consultar,cancelar}`.
- Serviços para outros módulos (retorno de `registrarFiscalErp`): `emitirNfse(tenant, empresa, autor, entrada)` para a
  Resolve e `emitirNfce(tenant, empresa, autor, entrada)` para a ótica e o PDV. A entrada segue `nfseEmissaoSchema` e
  `nfceEmissaoSchema`; a chave de idempotência evita reemissão (use, por exemplo, `resolve:<protocolo>`).
- Cofre A1: `GET/DELETE /api/erp/fiscal/certificados`, `POST /api/erp/fiscal/certificados/upload` (administrador).
  Alerta de vencimento em 30, 15 e 7 dias, também na fonte de alertas da equipe.
- NCM/CEST: `POST /api/erp/fiscal/ncm/tabela` recebe o JSON oficial da Receita (Classif/NCM); `POST /ncm/classificar`
  sugere pelo Cérebro (ou pela regra, `origem: "regra"`), sempre com revisão humana em `/ncm/classificacoes/:id/revisar`.
- SPED: `GET /api/erp/fiscal/sped/{efd-contribuicoes,ecd}?inicio=AAAA-MM-DD&fim=AAAA-MM-DD` e o pacote mensal em
  `GET /api/admin/erp/fiscal/pacote-contador?competencia=AAAA-MM`, gerados do razão do ERP. O contador valida, completa
  os blocos M (EFD) e J (ECD) e transmite pelo PVA.
