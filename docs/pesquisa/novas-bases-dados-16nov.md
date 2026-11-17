# Novas bases de dados: internet, APIs e redes sociais (16/11/2026)

Complementa `claude/catalogo-fontes-apis.md` (21/10), `claude/fontes-abertas-pessoas-prospeccao.md` (30/10), `claude/pesquisa-leiloes-oportunidades.md` e o prompt v2 (`claude/prompt-entrega-completa-16nov.md`).

Cada fonte tem um destino na plataforma:
- **Grafo:** grafo de relacionamento da Consulta CPF;
- **Ficha:** ficha de crédito 360;
- **Hub:** Hub de Dados (coleta automática);
- **Território:** mapas e indicadores agregados.

**Regra que separa o que entra do que não entra.** A pessoa só entra no grafo por fato ligado ao grupo:
- cadastro;
- contrato ou dossiê;
- mensagem que ela mandou para um canal do grupo;
- algo que ela mesma informou.

Fora disso, a coleta é **agregada** (território, mercado, empresa) ou **pontual no dossiê** (crédito, com consentimento).

---

## 1. Redes sociais: o que é lícito integrar

Redes sociais entram como **canal de atendimento e marketing da própria empresa**, nunca como fonte para investigar uma pessoa.

| Fonte | O que traz | Acesso | Destino | Observação |
|---|---|---|---|---|
| **Instagram API (login Instagram ou Facebook)** | DMs e comentários recebidos no perfil da empresa, menções, métricas | Webhooks (`messages`, `comments`, `mentions`) e Graph API; conta profissional; app review | Atendimento → Cliente 360 (evento com canal `instagram_*`) → nó "Canais oficiais" do Grafo | Responder em até 24 h dentro da janela de mensagens. Lead só vira cadastro com aviso de privacidade |
| **Facebook Messenger / Páginas** | Mensagens e comentários na página | Webhooks da página | Idem | Mesmo fluxo |
| **WhatsApp Cloud API (Meta)** | Conversas com clientes | Webhook oficial, templates aprovados | Atendimento, Cliente 360 e Grafo | **Único canal permitido com cliente** (regra do projeto). O WAHA fica só para a equipe |
| **Meta Lead Ads** | Leads dos formulários de anúncio | Webhook `leadgen` + `GET /{lead_id}` | Cliente 360 e roleta | Já existe `meta-leads.ts`: migrar para o Hub |
| **Meta Conversions API (Conversion Leads)** | Devolve as etapas do funil para a Meta otimizar campanhas | POST de eventos com e-mail e telefone em **hash** | Funil | Informar na política de privacidade |
| **Públicos personalizados (Meta e Google Customer Match)** | Anúncio para a própria base | Upload em hash | Marketing | **Só para quem tem `marketing_proprio` concedido.** Sincronizar o descadastro |
| **Google Business Profile** | Avaliações e perguntas das lojas | API v4 (acesso aprovado) | Reputação | Nome do avaliador só para responder |
| **TikTok / YouTube / LinkedIn (páginas da empresa)** | Métricas e comentários dos perfis da empresa | APIs oficiais de cada rede | Marketing | Não traz perfil de pessoa |
| **Login social no portal** ("Entrar com Google") | Nome e e-mail da pessoa que **escolheu** entrar | OAuth | Cliente 360 | Só os escopos básicos. Nada de lista de amigos ou de interesses |

**Fora, por não ter base legal:**
- buscar perfil de alguém por nome ou CPF;
- raspar perfis, seguidores ou fotos;
- "LinkedIn auditado";
- inferir parentes, colegas ou gostos a partir de redes sociais;
- "telefones prováveis";
- comprar bases de "enriquecimento" com presença online de pessoa física.

Precedente: a primeira sanção da ANPD foi justamente contra uma base montada com dados raspados.

---

## 2. Pessoa: conferência pontual no dossiê (com consentimento e trilha)

Já integradas na `feat/ficha-credito-360`:
- SERPRO;
- PEP/sanções (CGU);
- protestos (Direct Data);
- Open Finance (Pluggy);
- imóveis no ONR (registro manual);
- histórico de aluguel.

| Nova fonte | O que traz | Acesso | Observação |
|---|---|---|---|
| **SERPRO Consulta CNPJ (QSA com CPF dos sócios)** | Empresa do cliente e sócios | Pago | Sócio só aparece para quem tem permissão |
| **SERPRO Datavalid** | Biometria facial e conferência de documento contra a base oficial | Pago | Antifraude no dossiê. **A biometria é dado sensível**: exige consentimento específico e RIPD |
| **DataJud (CNJ)** | Andamento de processo pelo **número** | API pública com chave pública ([termos](https://formularios.cnj.jus.br/wp-content/uploads/2023/11/Termos-de-uso-api-publica-V1.2.pdf)); há ato do CNJ de 08/2026 sobre o tema, a conferir | Não busca por CPF. Diligência do imóvel e do vendedor |
| **Certidões de distribuição (TJMT) e CNDT (TST)** | Ações e débitos trabalhistas | Portal com captcha, ou revendedor pago | Emissão humana ou revendedor contratado. Nunca contornar captcha |
| **Conselhos profissionais (CRECI, CRM, OAB, CREA)** | Situação do registro | Consulta pública; CFM tem webservice pago | Confirmar a profissão **declarada** pelo cliente |
| **Birô (Serasa, Boa Vista, Quod)** | Score, restrições, renda estimada | Contrato | Só para crédito, nunca para marketing |

---

## 3. Empresas e B2B (legítimo interesse, com LIA)

| Fonte | O que traz | Acesso | Observação |
|---|---|---|---|
| **CNPJ Dados Abertos (Receita)** | Empresas, CNAE, sócios (CPF mascarado), MEI | Carga mensal. O link vigente fica em gov.br/receitafederal/dados (antigo host desativado) | **Atenção: o CNPJ alfanumérico existe desde 31/07/2026.** O código que valida CNPJ só com 14 dígitos precisa aceitar letras (pessoas, crédito, protestos, fiscal). **Tarefa obrigatória** |
| **BrasilAPI / OpenCNPJ** | CNPJ em tempo real | REST gratuito | Sem garantia de disponibilidade. Usar com cache |
| **JUCEMAT** | Atos societários | Certidão paga, sem API | Pontual |
| **Portal da Transparência: contratos e convênios** | Fornecedores do poder público na região | API com chave | Prospecção B2B da construtora (obras públicas) |
| **Querido Diário** | Diários municipais | API aberta | Loteamentos, zoneamento e licitações de obra. **Nunca para perfilar pessoa** |

---

## 4. Mercado imobiliário e oportunidades (sem pessoa)

| Fonte | O que traz | Acesso |
|---|---|---|
| Caixa: imóveis à venda | CSV diário por UF + detalhe | Já existe; ampliar com alerta de imóvel compatível |
| SPU (imóveis da União) | Editais | Já existe |
| Leiloeiros de MT, BB, Zuk, Mega | Retomados e leilões | Só por parceria e feed |
| FipeZAP, DataZAP, Abrainc | Preço por m², lançamentos | PDF/planilha; DataZAP pago |
| Feeds VRSync (ZAP/Viva Real/OLX) e OpenNavent (Imovelweb) | Publicação da carteira | Já existe (VRSync); ampliar |
| Sentinela de mercado (sites de imobiliárias) | Anúncios da concorrência | **Só onde os termos e o `robots.txt` permitem**, com a conferência registrada |

---

## 5. Território (agregado)

| Fonte | O que traz |
|---|---|
| IBGE Censo 2022 por setor; Censo 2010 (renda por setor) | Perfil dos domicílios por quarteirão |
| RAIS/CAGED desidentificados (Base dos Dados) | Salário médio por ocupação no município |
| MCMV aberto (Ministério das Cidades) | Financiamentos por cidade e faixa (já na `dados-territoriais-076`) |
| OSM, Overture Places, MapBiomas, SIGEF, CAR | Vias, comércios, uso do solo, terras rurais |
| Alvarás, habite-se, ITBI, loteamentos | Só agregado (supressão abaixo de 10), por LAI ou convênio |

---

## 6. Dados próprios do grupo (a fonte mais rica)

- **Integração:** ERP, PDV da ótica e da Resolve, locação, construtora, agenda e atendimento, por eventos (NATS/CDC) no Cliente 360 em até 5 minutos.
- **O que alimenta o Grafo:**
  - compras;
  - visitas, propostas e contratos;
  - pagamentos;
  - interesses declarados;
  - canais usados.
- **Perfil de busca e preferências:** registrados pelo corretor a partir do que o cliente disse (entrega `feat/cliente360-perfil-busca`).

---

## 7. Entregue nesta etapa: branch `feat/grafo-relacionamento-360`

- **Commit:** `d7a94993`, sobre `feat/ficha-credito-360`. Está no Mac, falta o push.
- **Cliente 360 → grafo:**
  - empresas com papel;
  - contatos informados (mascarados sem permissão; id por hash para não vazar contato);
  - interesses declarados;
  - imóveis;
  - compras por empresa;
  - canais oficiais em redes sociais;
  - consentimentos.
  - O acesso fica na trilha do perfil.
- **Mesa de crédito:** pessoas do mesmo dossiê com o papel, e os assuntos da ficha de crédito.
- **Tela:** grafo sigma com filtros, busca e evidência por ligação (fonte, data, base legal). Conferida no computador e no celular (390 px, sem rolagem lateral).
- **Correção importante:** as fontes novas usavam propriedades de parâmetro do TypeScript, que o servidor (`--experimental-strip-types`) não aceita. A API não subiria. Corrigido e conferido subindo o servidor.
- **Validação:**

  | Pacote | Testes |
  |---|---|
  | mod-pessoas | 129 |
  | mod-credito | 75 |
  | api | 504 |
  | site | 135 |

  Tipos verdes nos quatro.

## 8. Próximas tarefas de dados (para o agente)

1. **CNPJ alfanumérico em todo o código** (validação, máscara, normalização): obrigatório.
2. Webhooks do Instagram, Messenger e WhatsApp Cloud API → atendimento → Cliente 360 (canal registrado no evento), alimentando o nó "Canais oficiais".
3. Hub de Dados (prompt v2, seção 3) com todas as fontes acima no catálogo, com base legal e retenção.
4. Widget Pluggy Connect e webhook `item/*`.
5. SERPRO Consulta CNPJ e DataJud por número de processo na diligência do imóvel.
