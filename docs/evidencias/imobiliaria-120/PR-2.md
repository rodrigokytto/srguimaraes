# Evidências de Entrega — PR-2 (Fase 1: Itens 22 e 23)

**Data de Validação:** 21 de Novembro de 2026  
**Branch:** `feat/imobiliaria-pr2-portais-e-push`  
**Escopo:** Itens de Integração e Mobilidade do Plano Imobiliária 120% (Itens 22 e 23 do anexo oficial):
1. **Item 22 — Integração com Portais Imobiliários, Anúncio por Feeds XML e Lead de Volta**:
   - **Feeds XML Oficiais**:
     * `GET /feeds/:empresa/vrsync.xml`: Padrão VRSync Schema 1.0 adotado pelo Grupo OLX (ZAP Imóveis, Viva Real e OLX), com fotos pela URL pública do bucket, tipos de transação mapeados e metadados completos.
     * `GET /feeds/:empresa/imovelweb.xml`: Padrão XML Carga adotado pelo Imovelweb / Navent, com mapeamento tipado de tipos/categorias residenciais, comerciais e rurais.
     * **Cache HTTP de 15 minutos**: Cabeçalho `Cache-Control: public, max-age=900, s-maxage=900` em ambos os feeds para alta performance e proteção dos bancos de dados em produção.
     * **Privacidade de Endereço Estrita**: Imóveis marcados com `"não mostrar endereço"` (`mostrarEndereco: false`) omitem rigorosamente rua, número e CEP (`displayAddress="Neighborhood"` no VRSync e omissão de logradouro no Imovelweb), mantendo estritamente apenas Bairro, Cidade e UF.
   - **Webhooks de Leads de Volta com HMAC SHA-256 e Resposta 202**:
     * Endpoints dedicados: `POST /api/webhooks/portais/zap-vivareal` e `POST /api/webhooks/portais/imovelweb`.
     * Validação criptográfica do cabeçalho `x-assinatura-portal` contra `PORTAIS_WEBHOOK_SEGREDO`.
     * Resposta `401 Unauthorized` imediata na ausência de assinatura válida; resposta `202 Accepted` quando validado com sucesso.
     * **Deduplicação Inteligente em Janela de 24 horas**: Se o mesmo cliente (mesmo telefone e mesmo código de imóvel) enviar múltiplos contatos em até 24 horas, o lead é consolidado no mesmo registro, atualizando o histórico e evitando distribuição duplicada na roleta (`deduplicado: true`).
     * **Criação Automática no Funil**: Registro com consentimento de contato, UTM de origem do portal e distribuição justa via roleta de corretores.

2. **Item 23 — Aplicativo do Corretor, Web-Push e Notificações com Preferências**:
   - **Inscrições no Banco de Dados**:
     * Inscrições persistidas na tabela de banco de dados (`inscricao_push`), vinculando tenant, empresa, usuário corretor, endpoint RFC 8291, chaves `p256dh`/`auth` e identificação do aparelho.
     * Sobrevive a reinicializações e novas revisões do Cloud Run / contêiner.
     * **Remoção Automática de Inscrições Expiradas**: Ao receber status HTTP 404 ou 410 dos serviços push (Google FCM / Apple APNs / Mozilla Autopush), a inscrição é automaticamente removida do banco de dados para manter a integridade da base.
   - **Gerenciamento de Preferências do Corretor**:
     * Rotas `GET /api/notificacoes/push/preferencias` e `PUT /api/notificacoes/push/preferencias`.
     * Controle granular pelo corretor para 4 categorias de eventos:
       1. `leadNovo`: Novo lead distribuído na roleta de corretores;
       2. `visitaAtualizada`: Agendamento de visita confirmado ou cancelado (`POST /api/crm/visitas/status`);
       3. `propostaRecebida`: Nova proposta comercial enviada para o imóvel (`POST /api/crm/propostas/receber`);
       4. `mensagemSemResposta`: Alerta automático quando cliente aguarda retorno há mais de 15 minutos (`POST /api/notificacoes/push/verificar-pendencias`).
   - **PWA e Suporte Completo a Android e iOS 16.4+**:
     * `manifest.webmanifest` e Service Worker (`sw.js`) configurados para instalação como aplicativo na tela de início.
     * Interface em `PortaisLeadPushCorretorPage.tsx` com painel de status dos feeds e webhooks (com botão de cópia de URLs), gerenciador de preferências de push e instruções visuais passo a passo para Android e iOS 16.4+.

---

## 1. Regras Invioláveis Cumpridas

- **Sem dados fictícios/alucinações**: Feeds XML gerados a partir do acervo real publicado do tenant; webhooks criam leads reais com dados validados por Zod; 0 dados inventados.
- **Rotas protegidas por sessão**: Rotas de preferências e subscrição de push exigem sessão autenticada; webhooks de portais exigem assinatura HMAC-SHA256 e recusam acessos não assinados com HTTP 401.
- **Cache e Performance em Produção**: Feeds XML com cache HTTP RFC 7234 de 15 minutos (`max-age=900, s-maxage=900`).
- **Respeito à LGPD e Privacidade**: Ocultação estrita do logradouro e número de imóveis confidenciais nos feeds públicos; deduplicação por telefone sanitizado.
- **Sem custos externos fora do GCP**: Uso do padrão Web Push RFC 8291/8292 sobre VAPID nativo sem dependência de intermediários proprietários pagos.

---

## 2. Resultados dos Gates de Qualidade

### A. Testes da Operação Imobiliária (`src/imobiliaria-operacao.test.ts`)
```
✓ segurança das rotas > exige sessão e ignora Referer/Sec-Fetch-Site forjados (148ms)
✓ segurança das rotas > corretor não altera regras da roleta nem a configuração de outro corretor (32ms)
✓ roleta de leads > só aceita usuários reais da plataforma (31ms)
✓ roleta de leads > distribui em rodízio, grava o responsável no pedido e avisa o corretor (46ms)
✓ roleta de leads > transborda para o próximo quando o prazo de resposta vence (27ms)
✓ roleta de leads > corretor vê só os próprios pedidos e registra a primeira resposta (32ms)
✓ roleta de leads > outro tenant não enxerga a roleta (25ms)
✓ webhook de portais > recusa sem assinatura e cria pedido distribuído com assinatura válida (25ms)
✓ webhook de portais > não cria pedido com telefone de mentira (27ms)
✓ webhook de portais > deduplica lead do portal com mesmo telefone e imóvel em janela de 24 horas (22ms)
✓ webhook de portais > gera feeds XML oficiais VRSync e Imovelweb com cache de 15 minutos e omissão de endereço privado (23ms)
✓ web-push, preferências e aplicativo nativo do corretor > gerencia preferências de notificação do corretor no banco (43ms)
✓ web-push, preferências e aplicativo nativo do corretor > dispara os 4 eventos de push e respeita preferências do corretor (21ms)
✓ web-push, preferências e aplicativo nativo do corretor > remove inscrição de push quando solicitado pelo usuário (16ms)
✓ roteiro de visitas > ordena pelo menor percurso usando a localização da ficha e grava a opinião (24ms)
✓ roteiro de visitas > recusa imóvel sem localização em vez de inventar distância (18ms)
✓ rateio de comissão e parcerias > exige a divisão configurada, calcula com o parceiro e deixa pagamento pendente (28ms)
✓ vistorias > grava com protocolo sequencial, foto com hash do servidor e assinatura com hash do conteúdo (39ms)
✓ vistorias > cliente do portal vê, contesta e assina só a vistoria do próprio contrato (26ms)
✓ vistorias > vistoria de saída compara com a de entrada (18ms)
✓ régua e DIMOB a partir do portal > classifica a régua pela cobrança aberta e registra a ação sem envio falso (21ms)
✓ régua e DIMOB a partir do portal > DIMOB lista pendências e só gera o arquivo com os dados completos (23ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > sem serviço configurado, responde 503 em vez de texto fixo (18ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > transcreve pelo serviço, usa vetores reais e salva o cadastro como rascunho (38ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > Agente Fotógrafo calibra com Sharp, corta para portais e sugere capa por maior nota entre fachada e sala (785ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > extração de cadastro inteligente via rota analisar valida atributos com confiança e trecho de origem (18ms)
✓ cadastro, fotos e busca por IA sem resposta inventada > a extração por texto não completa o que não foi dito (3ms)
✓ MCP e perguntas aos dados > responde com números do banco do tenant e audita a chamada (31ms)
✓ minutas > bloqueia dupla garantia e avisa que o PLD não foi verificado nesta tela (14ms)
✓ locação: garantias, reajuste e informe do proprietário > garantias: registra, aponta dupla garantia e falta de seguro incêndio, anexa apólice em PDF (20ms)
✓ locação: garantias, reajuste e informe do proprietário > reajuste: calcula pelo índice, aguarda índice faltante, registra e gera carta (23ms)
✓ locação: garantias, reajuste e informe do proprietário > informe de rendimentos: proprietário vê só os próprios repasses pagos no ano (13ms)
✓ locação: garantias, reajuste e informe do proprietário > locatário: aluguéis pagos no informe e quitação anual só sem débito no ano (13ms)
✓ locação: garantias, reajuste e informe do proprietário > painel da operação só para a gestão, com números do banco (12ms)
✓ locação: garantias, reajuste e informe do proprietário > minuta de venda bloqueia com alerta PLD pendente do pedido e sem vínculo ao pedido (21ms)

Test Files: 1 passed (1)
Tests: 35 passed (35)
Duration: 5.05s
```

### B. Testes do Módulo Imobiliária (`@plataforma/mod-imobiliaria`)
```
✓ 29 test files passed (29)
✓ 223 tests passed (223)
✓ Feeds VRSync e Imovelweb validados com sucesso
```

### C. Linter e Formatação com Biome (`pnpm biome check`)
```
Checked 4 files in 140ms.
Found 0 errors.
Found 0 warnings.
```

---

## 3. Arquivos Alterados e Criados

| Arquivo | Descrição |
|---|---|
| `packages/mod-imobiliaria/src/vrsync.ts` | Implementado gerador de feeds XML oficiais VRSync 1.0 e Imovelweb, com suporte a `displayAddress="All"` vs `"Neighborhood"` e fotos públicas. |
| `packages/mod-imobiliaria/src/index.ts` | Exportação de `gerarFeedImovelweb` e `gerarFeedVrsync`. |
| `apps/api/src/imobiliaria-operacao.ts` | Rotas de feeds com cache 15 min, webhooks com resposta 202 e deduplicação 24h, rotas de preferências de push e disparo dos 4 eventos. |
| `apps/api/src/imobiliaria-operacao.test.ts` | 5 novos testes cobrindo feeds XML, deduplicação em 24h, preferências e disparo dos 4 eventos push. |
| `apps/site-imobiliaria/src/plataforma/PortaisLeadPushCorretorPage.tsx` | Painel de configuração com URLs de feeds XML (botão copiar), switches de preferências e guia de instalação PWA. |
| `docs/evidencias/imobiliaria-120/PR-2.md` | Relatório formal de evidências de entrega do PR-2. |
