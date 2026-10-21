# Plataforma integrada — imobiliária, óticas e construtora

Plataforma modular, primeiro como SaaS multi-tenant e depois instalável no cliente, montada apenas com componentes de licença permissiva (MIT, Apache 2.0, BSD, PostgreSQL). O código próprio fica fechado; nada do que importamos obriga a abrir o produto.

## 1. Regra de licenças

| Aceito | Recusado |
|---|---|
| MIT, Apache 2.0, BSD, PostgreSQL License | GPL, LGPL, AGPL, SSPL, BUSL, Elastic License, "fair-code", Apache com cláusulas extras, repositório sem licença |

Regras práticas:

- Cada repositório entra com commit fixado em `vendor/repos.tsv`. Atualizar a versão exige rever a licença de novo, porque projetos mudam (o Medusa passou RBAC e SSO para licença comercial em 2026).
- Pastas `ee/` ou `enterprise/` são removidas automaticamente pelo `clone-all.sh`.
- Apache 2.0 exige manter os arquivos `LICENSE` e `NOTICE` e avisar alterações. O build final gera uma página "Licenças de terceiros" a partir do `vendor/LICENCAS.md`.
- Repositório sem arquivo de licença é tratado como "todos os direitos reservados": só referência.

### Recusados na triagem (e substitutos)

| Recusado | Motivo | Substituto |
|---|---|---|
| Twenty CRM | AGPL-3.0 | Atomic CRM + react-admin (MIT) |
| Odoo + OCA l10n-brazil | LGPL/AGPL | Serviço fiscal próprio com nfelib + erpbrasil.* (MIT) |
| ERPNext | GPL-3.0 | Módulos próprios (obra, financeiro) |
| Zingg | AGPL-3.0 | Splink (MIT) |
| Unleash | AGPL-3.0 | flagd / OpenFeature (Apache 2.0) |
| NFeWizard | GPL-3.0 | nfelib + erpbrasil.* (MIT) |
| sped-nfe (NFePHP) | LGPL-3.0 | idem |
| Evolution API | Apache 2.0 com condições extras (aviso obrigatório, licença comercial em certos usos) | WhatsApp Cloud API oficial (Meta) via whatsapp-api-js (MIT) |
| Baileys | MIT, mas viola os Termos do WhatsApp (risco de banimento do número) | idem, inclusive no piloto (número de teste da Meta) |
| Meilisearch | MIT + BUSL na parte EE | Busca do Postgres (full-text + pgvector) |
| Mastra | Apache 2.0 com pastas `ee/` comerciais | Google ADK / LangGraph.js |
| Formance Ledger | sem arquivo de licença no commit atual | Blnk (Apache 2.0) |
| Pluggy quickstart | sem licença | pluggy-node (MIT) |

## 2. Arquitetura em camadas

```
┌─────────────────────────── Interface (React + shadcn + Refine) ───────────────────────────┐
│ Portal do grupo │ CRM unificado │ Imobiliária │ Ótica (PDV) │ Obras │ Financeiro │ BI      │
└──────────────────────────────────────── tRPC / REST ──────────────────────────────────────┘
┌──────────────────────────── Núcleo (NestJS, um módulo por domínio) ───────────────────────┐
│ core: tenants, usuários, permissões, auditoria, LGPD (consentimentos), feature flags      │
│ pessoas: cliente/fornecedor único (Pessoa 360)   │   documentos (PDF, contratos)          │
│ imobiliaria │ otica │ construtora │ financeiro (ledger) │ fiscal │ bancos │ canais        │
└───────────── Eventos (NATS) ─────── Processos longos (Temporal) ─────── Jobs (BullMQ) ────┘
┌──────────── Dados ───────────┐   ┌──────────────── Agentes de IA ────────────────┐
│ dlt → warehouse → dbt         │   │ ADK / LangGraph + MCP                          │
│ Splink (Pessoa 360)           │   │ cada módulo publica ferramentas MCP            │
│ Cube (métricas) → Superset    │   │ pgvector (memória e documentos)                │
└───────────────────────────────┘   └────────────────────────────────────────────────┘
```

### Princípios de modularidade

1. **Módulo = pacote independente** no monorepo (`packages/mod-<nome>`), com schema próprio no Postgres, migrations próprias (Drizzle), rotas próprias e manifesto (`module.json`: nome, versão, dependências, permissões, eventos publicados e consumidos, ferramentas MCP).
2. **Módulos não leem tabelas uns dos outros.** Conversam por API interna ou por evento no NATS (`pessoa.criada`, `venda.ótica.concluída`, `proposta.imóvel.aprovada`, `medição.obra.lançada`).
3. **Licenciamento comercial nosso** via flags por tenant (flagd): o cliente contrata "Imobiliária + Ótica" e só esses módulos aparecem.
4. **Pessoa 360 é o centro.** Toda empresa do grupo grava pessoas no módulo `pessoas`; o Splink roda em lote e marca duplicados com um `id_global`.

## 3. Módulos

| Módulo | Base importada | O que construímos |
|---|---|---|
| core | better-auth, Keycloak, flagd | Tenants, RBAC, trilha de auditoria, consentimentos LGPD |
| pessoas (360) | Splink, dlt, dbt | Cadastro único, regras de match por CPF/CNPJ/telefone/e-mail, perfil consolidado |
| crm | Atomic CRM, react-admin | Funis por empresa, oportunidades cruzadas, tarefas |
| imobiliaria | MapLibre, Schedule-X, pdfme | Imóveis, captação, visitas, propostas, locação, repasse ao proprietário, contratos |
| otica | Medusa (catálogo, estoque, pedidos) | Receita (OD/OE: esférico, cilíndrico, eixo, adição, DNP), OS de laboratório, PDV, garantia, lembrete de troca |
| construtora | Frappe Gantt, Temporal | Casas próprias para venda (terreno → obra → venda → repasse), obras por encomenda no lote do cliente, orçamento, medições, compras de obra, documentos (alvará, CNO, habite-se, averbação) |
| ia (Cérebro) | AI SDK + provedores Anthropic, Google, OpenAI e compatível (Apache-2.0) | Rotas por tarefa com reserva, limite de gasto, aprendizados aprovados, custo por agente — **implementado** |
| administracao | better-auth/Keycloak | Usuários e perfis, regras do negócio, LGPD e titulares, auditoria, plano e instalação |
| financeiro | Blnk | Contas a pagar/receber, carteira de recebíveis, comissões, conciliação |
| bancos | pluggy-node, Efí SDK, BRCobranca | Pix, boleto/CNAB, Open Finance, simulador SAC/Price, esteira de financiamento |
| fiscal | nfelib, erpbrasil.*, brazil-fiscal-client | NF-e, NFC-e (ótica), NFS-e (imobiliária/serviços) em serviço Python isolado |
| canais | whatsapp-api-js (Cloud API oficial), Chatwoot | WhatsApp, inbox de atendimento, campanhas |
| agentes | ADK, LangGraph.js, MCP SDK, Vercel AI | Agentes de vendas, cobrança, cross-sell e análise |
| bi | Cube, Superset, Tremor | Painéis por empresa e do grupo |

## 4. Agentes de IA (primeira leva)

| Agente | Lê | Age |
|---|---|---|
| Cross-sell do grupo | Pessoa 360, compras em todas as empresas | Sugere oferta e cria oportunidade no CRM |
| Lead imobiliário | Leads, visitas, imóveis | Qualifica no WhatsApp, agenda visita |
| Retorno da ótica | Receitas e vendas | Avisa receita vencendo / troca de lente |
| Pré-crédito | Open Finance (com consentimento) | Simula SAC/Price e monta dossiê para o banco |
| Cobrança | Ledger, boletos/Pix | Régua de cobrança e renegociação |
| Analista | Cube (métricas) | Responde perguntas e aponta padrões |

Toda ação que muda dado ou fala com cliente passa por permissão do módulo e fica na auditoria. Envio em massa e aprovação de crédito sempre com humano no fluxo no início.

## 5. SaaS → instalação no cliente

| Aspecto | SaaS | Instalação no cliente |
|---|---|---|
| Tenancy | Postgres compartilhado com `tenant_id` + RLS | Um tenant, mesmo código |
| Identidade | better-auth | Keycloak ligado ao AD/LDAP do cliente |
| Deploy | Cloud Run + Cloud SQL (GCP) | Docker Compose (pequeno) ou Helm/Kubernetes (grande); o WhatsApp continua na nuvem da Meta (a API on-premises foi encerrada em 2025) |
| IA | Claude, Gemini, GPT por API (rotas configuráveis) | Os mesmos por API, ou modelo aberto local via endpoint compatível |
| Atualização | Contínua | Pacote versionado com migrations por módulo |

Para isso funcionar, nada no código pode depender de serviço gerenciado exclusivo de nuvem: Postgres, NATS, Redis, Temporal e armazenamento compatível com S3 rodam nos dois cenários.

## 6. LGPD desde o início

- Dados de receita oftalmológica são dados de saúde (sensíveis): módulo `otica` guarda em tabela separada, criptografada, com acesso restrito.
- Compartilhar dados entre as empresas do grupo para marketing exige base legal e consentimento registrado no módulo `core`; o agente de cross-sell só enxerga pessoas com consentimento válido.
- Open Finance só com consentimento do titular, pelo fluxo do agregador.

## 7. Dados entre as empresas

Uma base só para o grupo, sem misturar o que é de cada empresa:

1. **Cliente unificado.** Cada empresa grava seus cadastros; a unificação junta a mesma pessoa num `id_global`.
   - Regras exatas (implementadas em `mod-pessoas/unificacao.ts`): CPF/CNPJ válido → e-mail → telefone + primeiro nome. Telefone sozinho não junta (famílias dividem número).
   - Dois documentos válidos diferentes nunca são juntados: vira conflito para revisão humana.
   - O que sobra sem regra exata vai para a unificação por semelhança (Splink) e passa por revisão.
2. **Operações entre empresas.** Comissão da imobiliária sobre a casa da construtora, aluguel da loja da ótica, obra para outra empresa e indicações têm regra cadastrada e lançamento dos dois lados.
3. **Resultado consolidado.** Essas operações são eliminadas no consolidado (implementado em `mod-core/consolidacao.ts`), senão a receita do grupo aparece inflada.
4. **Camadas de dados.** Origem → bruto (cópia fiel, com data e fonte) → tratado (padronizado e unificado) → indicadores (uma definição só, usada pelo painel, pelo copiloto e pelos modelos) → ação (scores e momentos ideais voltam ao CRM e ao WhatsApp).
5. **Quem vê o quê.** Cada perfil vê os dados da sua empresa; a diretoria vê o consolidado; dados de saúde ficam só na ótica; agentes de IA acessam apenas por ferramentas com permissão.

## 8. Cérebro e IA

- **Qualquer modelo de mercado por API**, pela mesma interface: Claude (Anthropic), Gemini (Google), GPT (OpenAI) e qualquer API compatível com a da OpenAI — inclusive um modelo aberto rodando no servidor do cliente, para a instalação local.
- **Rotas por tarefa:** cada tarefa (atendimento, documentos, copiloto, parecer de crédito…) tem modelo principal e reserva. Se o principal falhar, estiver pausado ou passar do limite de gasto, o reserva assume.
- **Aprendizado com aprovação:** o sistema propõe aprendizados a partir de padrões e correções; só os aprovados por uma pessoa entram nas instruções, e valem para todos os provedores. Se um aprendizado piorar os resultados, é desligado.
- **Medição:** uso, custo e qualidade por agente; testes A/B entre modelos antes de trocar o principal.
- **Segurança:** chaves no cofre de segredos (Secret Manager na nuvem; Vault ou variável na instalação local), nunca expostas pela API; tarefas sensíveis exigem aprovação humana; transferência internacional de dados coberta por cláusulas-padrão da ANPD.

## 9. Próximos passos

1. Rodar `vendor/clone-all.sh` e criar o monorepo com Turborepo.
2. Construir `core` + `pessoas` + `crm` (base para todo o resto).
3. Importar as bases atuais do cliente com dlt e medir a duplicidade com Splink.
4. Primeiro módulo de negócio: o de maior volume de clientes (provavelmente ótica).
5. Bancos e fiscal em paralelo, em serviços isolados.
