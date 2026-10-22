# Portal do cliente e operação financeira

## Acessos

- Cliente: `/cliente` (link também no menu do site).
- Equipe: `/plataforma/portal-clientes` → clientes, contratos, cobranças, atendimento, bancos, contas a pagar e crédito.
- Administração de acesso exige `portal.gerenciar`; financeiro exige `portal.financeiro`. Administrador recebe as duas; perfil financeiro recebe a segunda. Login do cliente não permite entrar no painel da equipe.

## Jornada de uso

1. Administrador cria nome, login e relacionamento. O código é exibido uma vez, vence em 24 h e deve ser entregue por canal privado após verificar a identidade. Não é enviado automaticamente nem colocado em URL.
2. Cliente ativa o acesso em `/cliente`, cria senha de pelo menos 12 caracteres e entra. Sessão dura 2 h em cookie HttpOnly, SameSite Strict e Secure em produção. Recuperação pela equipe, desativação e troca de senha revogam sessões.
3. Equipe publica contratos em texto e documentos PDF privados de até 2 MB. O conteúdo binário não é enviado nas listagens; download exige sessão e vínculo do cliente. O contrato não ganha assinatura digital automaticamente. Cada registro pertence à empresa e ao cliente escolhidos.
4. Financeiro publica cobrança ou repasse com referência única. Pode registrar liquidação parcial ou integral, estorno e cancelamento justificado. Valores são inteiros em centavos; não há cobrança real emitida só por cadastrar o lançamento.
5. Cliente consulta cobranças, repasses, contratos, movimentos e baixa CSV autenticado. Pode abrir chamados e responder no mesmo protocolo.
6. Solicitações de financiamento guardam o cenário escolhido e seguem documentação → enviada → retorno da instituição. Envio e retorno exigem protocolo e evidência informados pela equipe; não existe aprovação bancária automática.
7. Contas a pagar exigem revisão por outra pessoa. A execução ocorre externamente no banco; só pode ser registrada após aprovação interna, com protocolo e evidência. Nenhuma transferência é iniciada por esta implementação.

## Persistência e ativação

Incluir `portal` em `MODULOS_HABILITADOS` quando essa variável for configurada explicitamente. O padrão da API já inclui o módulo. Configurar `GRUPO_REPOSITORIO=postgres` e `DATABASE_URL` pelo mecanismo existente do ambiente. O servidor aplica `packages/mod-portal/migrations/0001_registros.sql`; o Dockerfile inclui a migration em `/app/migrations/portal`.

Em produção, operações de escrita/autenticação do portal recusam modo em memória. Em desenvolvimento, o modo temporário é identificado na interface. Cada acesso ao schema passa pelo repositório transacional com tenant e RLS. Migrations e credenciais de produção não foram aplicadas nesta entrega.

Para desenvolvimento com frontend e API em origens diferentes via proxy, configurar `PORTAL_ORIGENS_PERMITIDAS` com origens exatas separadas por vírgula, por exemplo `http://localhost:5173`. Não usar curinga. No mesmo domínio publicado, o cabeçalho Origin deve corresponder ao Host. Mutações de navegador exigem o cabeçalho `x-portal-request: 1`; o webhook usa autenticação própria.

## Conexões bancárias

Cadastro é por empresa e ambiente. Há catálogo de 12 instituições/provedores; isso é planejamento de cobertura, não prova de integração ativa. Primeiro adaptador implementado: consulta e conciliação de cobrança já existente no Asaas, incluindo boleto/Pix quando disponibilizados pela API. Outros adaptadores permanecem planejados.

A conexão guarda apenas referência como `PORTAL_BANCO_CASANOVA_TOKEN`. No ambiente/cofre, associar à mesma referência os campos abaixo (valores reais não devem entrar no Git):

| Nome | Uso |
| --- | --- |
| `PORTAL_BANCO_CASANOVA_TOKEN` | Token da conta no provedor. |
| `PORTAL_BANCO_CASANOVA_TENANT_ID` | Tenant autorizado da conta. |
| `PORTAL_BANCO_CASANOVA_EMPRESA_ID` | Empresa autorizada da conta. |
| `PORTAL_BANCO_CASANOVA_AMBIENTE` | `homologacao` ou `producao`, igual à conexão. |
| `PORTAL_BANCO_CASANOVA_WEBHOOK_TOKEN` | Segredo privado para autenticar callback Asaas. |

A referência é um exemplo; o prefixo pode mudar por conexão. O adaptador não é disponibilizado se tenant, empresa ou ambiente não corresponderem. Credencial cadastrada não significa homologação concluída.

## Cobrança oficial e conciliação

No painel, selecionar cobrança → vincular boleto/Pix oficial → informar conexão, identificador da cobrança e identificador do cliente no provedor. A API confere cliente externo, valor e vencimento antes de guardar o vínculo. Linhas digitáveis e links vêm da consulta ao provedor; links aceitos são HTTPS de domínios oficiais Asaas.

Ao abrir o instrumento, a consulta é atualizada. Estado `CONFIRMED` não é tratado como dinheiro recebido; baixa ocorre com `RECEIVED` ou `RECEIVED_IN_CASH`. O botão de sincronização e o callback consultam o estado canônico na API autenticada. Repetição não duplica liquidação. Estorno integral confirmado gera reversão e cancelamento interno; sua data de reconhecimento é a data da consulta e a evidência orienta conferir a data no extrato bancário.

Callback: `POST /api/bancos/{tenantUUID}/{conexaoUUID}/asaas`, configurado no próprio provedor com o token privado enviado no cabeçalho `asaas-access-token`. O corpo só identifica o evento/cobrança. Valores e status recebidos no corpo não dão baixa sem consulta autenticada. Eventos sem cobrança vinculada são ignorados. Falhas respondem erro para nova tentativa pelo provedor. O webhook só funciona com módulo habilitado, conexão ativa e credencial vinculada.

Não implementado nesta etapa: emissão de novas cobranças via API, juros/multa automáticos, alteração de vencimento no banco, liquidação acima do valor original, devolução parcial externa e chargebacks. Esses casos exigem novo adaptador/regra e homologação. A API bloqueia divergências em vez de presumir saldo.

## Financiamento

O cliente pode comparar até três cenários pela tela (API aceita até doze), informando instituição, taxa efetiva anual, entrada, prazo e SAC/Price. A simulação usa o motor já existente. Seguros, tarifas, indexadores e CET não são calculados. Não há consulta a birô, envio automático de documentos ou contratação de crédito.

Protocolo e evidência representam registro de acompanhamento pela equipe; não são validação independente da autenticidade de uma decisão bancária. Para automatizar análise/aprovação será necessário convênio e integração específica de cada banco/correspondente.

## Verificação

- `pnpm verificar`: tipos, testes, arquitetura e licenças.
- `pnpm build`: compilação de API e site.
- `pnpm e2e:portal`: API real e frontend local com dados fictícios, desktop e celular. Não aponta para produção.
- `TESTES_INTEGRACAO=1 pnpm --filter @plataforma/mod-portal test`: Postgres real via Docker/testcontainers; testes PGlite também são executados sem Docker.

Pesquisa e lacunas: [concorrentes, portal e bancos](pesquisa/CONCORRENTES-PORTAL-E-BANCOS.md). Resultado desta execução será registrado na especificação `specs/008-portal-cliente-bancos`.
