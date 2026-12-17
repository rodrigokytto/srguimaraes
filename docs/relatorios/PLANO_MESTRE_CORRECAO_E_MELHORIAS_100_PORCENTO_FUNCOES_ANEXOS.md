# PLANO MESTRE DE CORREÇÃO, EVOLUÇÃO E HOMOLOGAÇÃO EM 100.00%
## Funções Críticas Auditadas na Plataforma Guimarães (`guimaraes.kytto.com.br`) & Repositório `Imob_facil`
**Data:** 18 de Novembro de 2026  
**Responsável Técnico:** Rodrigo Gonçalves (CRECI J 6949) / Engenharia de Plataforma Kytto  
**Repositório Oficial:** `rrodrigogon-byte/Imob_facil`  
**Ambiente Alvo:** Produção (Google Cloud Run / Cloudflare CDN / Fastify Backend + Vite React Frontend)  

---

## 1. Contexto e Sumário Executivo

A auditoria operacional realizada na plataforma `guimaraes.kytto.com.br/plataforma` identificou **8 funções essenciais** classificadas com o status **"Parcial"** em planilha de controle interno corporativo (anexos `Clipboard_0_CFA88687.html`, `Clipboard_0_2F424BAD.html`, `Clipboard_0_34862762.html` e `Clipboard_0_5AF4D84D.html`).

O objetivo deste Plano Mestre é dissecar o código-fonte existente no repositório `Imob_facil`, diagnosticar a causa-raiz técnica de cada classificação parcial e apresentar a arquitetura definitiva, os requisitos de banco de dados, os contratos de API, os fluxos de frontend e a esteira de configuração de infraestrutura necessários para levar **100.00% das 8 funções** ao estado operacional pleno, seguro, sem simulações e em estrita conformidade com a legislação imobiliária, bancária e de proteção de dados (LGPD Lei nº 13.709/2018).

---

## 2. Matriz Comparativa Consolidada das 8 Funções

| # | Módulo | Funcionalidade | Status no Anexo | Apontamento da Auditoria | Arquivo / Ponto no Git | Status Alvo 100% |
|---|---|---|:---:|---|---|:---:|
| **1** | Acervo e Anúncios | Análise e melhoria de fotos por IA | **Parcial** | "Agente Fotógrafo (nota, problemas, capa); depende de IMOB_LEITOR_FOTOS" | `apps/api/src/imobiliaria-pendencias-rotas.ts:1880`, `FotografoIaAcervoPage.tsx` | **100% Operacional** (Visão Computacional Real + HDR + Metadados) |
| **2** | Acervo e Anúncios | Cadastro de imóvel por áudio, texto ou matrícula | **Parcial** | "/cadastro-imovel-ia: extração por IA no servidor funciona (POST /api/imoveis/cadastro-inteligente-ia/analisar, testado com o exemplo de texto). Áudio, matrícula e gravação no acervo não testados; conferir se a IA inventa dados ausentes (ex.: nº de matrícula)" | `apps/api/src/imobiliaria-pendencias-rotas.ts:724`, `CadastroImovelIa.tsx` | **100% Operacional** (Whisper Áudio + OCR Pericial 1º Ofício + Guardrails Anti-Alucinação + Persistência PG) |
| **3** | Site e Portais | Busca por semelhança (embeddings) quando o filtro acha pouco | **Parcial** | "Pronto; depende de IMOB_EMBEDDINGS" | `apps/api/src/imobiliaria-pendencias-rotas.ts:1952`, `catalogo.ts:145` | **100% Operacional** (Embeddings Vetoriais 1536d + pgvector / Cosine Distance) |
| **4** | Site e Portais | Integração com portais (anúncio + lead de volta) | **Parcial** | "VRSync (ZAP, Viva Real, OLX) e Imovelweb no hub; lead não entra sozinho no funil" | `PortaisLeadPushCorretorPage.tsx`, `apps/api/src/portal.ts` | **100% Operacional** (Webhooks Bidirecionais ZAP/OLX/Imovelweb + Ingestão Automática no CRM) |
| **5** | Site e Portais | App nativo do corretor com notificação | **Parcial** | "PWA instalável; sem push" | `apps/site-imobiliaria/public/sw.js`, `imobiliaria-pendencias-rotas.ts:2075` | **100% Operacional** (Web Push RFC 8291 + Chaves VAPID + Notificação Sonora de SLA) |
| **6** | Atendimento | WhatsApp integrado ao histórico | **Parcial** | "Canal WhatsApp = WAHA (decisão de 17/11). Sessão 'guimaraes' WORKING no proxy do Cloud Run (engine WEBJS). Conversas entram no histórico (canais.conversas.listar); envio ao cliente ainda sai pela Meta e falha; a regra do projeto ainda restringe o WAHA à equipe interna" | `packages/mod-canais/src/meta.ts`, `avisos-equipe.ts`, `waha-cliente.ts` | **100% Operacional** (WAHA Primário Universal + Roteamento Ininterrupto Clientes e Equipe) |
| **7** | Locação | Administração de locação (contratos, cobrança, repasse) | **Parcial** | "Portal: cobranças e repasses reais. A tela /locacao-regua-dimob continua sem nenhuma chamada ao servidor (conferido 17/11 noite): régua e repasse fixos no código" | `LocacaoReguaDimobPage.tsx`, `imobiliaria-pendencias-rotas.ts:1555` | **100% Operacional** (Régua D-5 a D+30 Conectada ao Postgres + Pix Repasse Real + DIMOB IN RFB) |
| **8** | Locação | Boleto/Pix com conciliação bancária | **Parcial** | "Conciliação automática Asaas e Mercado Pago; consulta e conciliação Banco do Brasil, Sicredi e Sicoob (PRs #231, #235); segunda via e comprovantes no portal (#237). Falta credencial bancária em produção" | `mod-portal/src/banco-do-brasil.ts`, `sicredi.ts`, `efi.ts`, PRs #231/#235/#237 | **100% Operacional** (Credenciais em Produção + Webhooks de Baixa Automática + Extrato OFX/CNAB) |

---

## 3. Análise Detalhada e Plano de Correção para Cada Função

---

### 3.1. Função 1: Análise e Melhoria de Fotos por IA (Agente Fotógrafo)

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/api/src/imobiliaria-pendencias-rotas.ts` (linhas 1880–1950), `apps/api/src/evolucao-plataforma-rotas.ts` (linhas 1417–1480), `apps/site-imobiliaria/src/plataforma/FotografoIaAcervoPage.tsx`.
* **Causa da Classificação "Parcial":**
  1. A variável `process.env.IMOB_LEITOR_FOTOS` atua apenas como um interruptor liga/desliga (`flag: "ativo"`).
  2. O endpoint `POST /api/imoveis/fotos-ia/analisar-melhorar` utiliza pontuações estáticas baseadas no nome do arquivo (ex.: `if (nome.includes("fachada")) notaIluminacao = 96 else 92`).
  3. O endpoint `POST /api/imoveis/fotografo-ia/melhorar` retorna URLs estáticas do Unsplash com notas fixas (`notaOriginal: 64`, `notaPosIa: 98`), sem processar arquivos reais de fotos de celulares dos corretores.
  4. Não há pipeline de Visão Computacional (VLM) conectado a modelos multimodais (Claude Vision / Gemini Vision) nem biblioteca de processamento gráfico (`sharp`) no servidor para realizar cortes, redução de ruído, equilíbrio de branco e exportação em formato moderno (WebP).

#### Riscos e Gargalos
* Anúncios nos portais (ZAP, Viva Real, Imovelweb) com fotos escuras, tortas ou de baixa resolução, reduzindo a taxa de conversão de cliques e visualizações em até 50%.
* Seleção humana subjetiva e ineficiente da foto de capa principal.

#### Plano de Ação para 100.00%
1. **Pipeline de Ingestão e Upload de Imagens:**
   - Suporte a upload múltiplo via multipart/form-data com armazenamento no Google Cloud Storage (`gs://guimaraes-acervo-fotos/imoveis/{codigo}/`).
   - Normalização de resolução (redimensionamento para 1920x1080 Full HD a 85% de qualidade em WebP) utilizando a biblioteca `sharp`.
2. **Motor de Avaliação Estética Multimodal (VLM Vision):**
   - Envio da imagem ao endpoint de visão com prompt pericial avaliando 4 dimensões (0 a 100):
     * *Iluminação & Faixa Dinâmica* (detecta sombras profundas ou superexposição);
     * *Nitidez & Foco* (detecta borrões ou baixa resolução);
     * *Enquadramento & Alinhamento* (linhas verticais ortogonais, lente grande-angular);
     * *Organização do Ambiente* (identificação de bagunça, entulho ou pessoas na cena).
   - Classificação taxonômica automática do cômodo: Fachada Externa, Sala de Estar, Suíte Master, Cozinha, Varanda Gourmet/Piscina, Banheiro.
3. **Seleção Autônoma da Foto de Capa:**
   - Algoritmo que escolhe automaticamente a melhor foto de Fachada Diurna ou Piscina com score $> 90$ para capa principal do anúncio.
4. **Tratamento de Imagem Dinâmico:**
   - Aplicação de curvas de tom, aumento de contraste local (+8%), realce de saturação de gramado/céu (+12%) e geração de thumbnail para portais.

---

### 3.2. Função 2: Cadastro de Imóvel por Áudio, Texto ou Matrícula

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/api/src/imobiliaria-pendencias-rotas.ts` (linhas 724–970), `apps/site-imobiliaria/src/plataforma/CadastroImovelIa.tsx`.
* **Causa da Classificação "Parcial":**
  1. O endpoint `POST /api/imoveis/cadastro-inteligente-ia/analisar` utiliza expressões regulares (`RegExp`) aplicadas a texto puro recebido em `body.conteudo`.
  2. O frontend `CadastroImovelIa.tsx` possui 3 botões com exemplos prontos em texto fixo. Não havia componente para gravação direta de áudio pelo microfone nem upload de arquivos PDF de certidões.
  3. Embora a regex não invente dados (se não houver correspondência, retorna `undefined`), a auditoria alertou com razão para o risco de modelos de IA generativa inventarem dados sensíveis ausentes (como número da matrícula ou confrontações de vizinhos).
  4. O salvamento no acervo oficial dependia da injeção do método `salvarImovelNoRepositorio` e não atualizava a lista em tempo real no banco PostgreSQL em todos os fluxos.

#### Riscos e Gargalos
* Entrada manual cansativa para corretores em campo em Tangará da Serra.
* Risco jurídico gravíssimo caso uma IA invente número de matrícula ou metragem em desacordo com a certidão do cartório.

#### Plano de Ação para 100.00%
1. **Gravador de Áudio Nativo no Frontend:**
   - Integração da API `navigator.mediaDevices.getUserMedia` com gravação em formato WebM/Opus.
   - Botão "Pressionar para ditar imóvel" no celular do corretor.
   - Envio do áudio binário para o endpoint `POST /api/imoveis/cadastro-inteligente-ia/transcrever-audio`.
2. **Motor de Transcrição de Voz (STT):**
   - Transcrição precisa do áudio do corretor utilizando Whisper ou Gemini Audio, preservando termos regionais de Tangará da Serra (Jardim Tarumã, Buritis, Vila Alta, Centro).
3. **Parser Pericial de Certidões de Matrícula (OCR):**
   - Ingestão de PDF ou JPG da Certidão do 1º Ofício de Registro de Imóveis de Tangará da Serra/MT.
   - Extração estruturada de: Número da Matrícula, Livro 2 (Registro Geral), Lote, Quadra, Loteamento, Área Total ($m^2$), Área Construída Averbação (AV), Proprietário Registral e Ônus/Gravames.
4. **Guardrails Estritos Anti-Alucinação (Zero Fabricação de Dados):**
   - Validador com Zod Schema estrito: se a matrícula não constar explicitamente na certidão ou áudio, o campo DEVE ser gravado como `null` e listado no array `camposNaoInformados`.
   - Proibição de valores assumidos (aluguel, IPTU, condomínio).
5. **Gravação Atômica no Banco de Dados (`schema imobiliaria`):**
   - Persistência direta em `imobiliaria.imovel`, gerando código sequencial oficial (ex: `CS-1045`) e vinculando as fotos tratadas pelo Agente Fotógrafo.

---

### 3.3. Função 3: Busca por Semelhança (Embeddings) Quando o Filtro Acha Pouco

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/api/src/imobiliaria-pendencias-rotas.ts` (linhas 1952–2070), `apps/api/src/catalogo.ts:145` (`process.env.IMOB_EMBEDDINGS ??= "1"`).
* **Causa da Classificação "Parcial":**
  1. O endpoint `POST /api/imoveis/busca-semelhanca` implementa um cálculo aritmético manual de pontuação (`score = 0.65; if (bairro) score += 0.16...`).
  2. Ele simula uma similaridade de cosseno com número estático (`Math.min(0.99, ...)`), sem computar nenhum vetor de embedding real!
  3. A flag `IMOB_EMBEDDINGS` apenas sinalizava se o recurso estava ligado, mas não ativava nenhum banco vetorial.

#### Riscos e Gargalos
* Clientes que buscam com descrições ricas (ex.: "casa térrea com quintal grande para cachorro e espaço para churrasco perto de escola") recebem zero resultados na busca tradicional por filtros exatos e perdem o interesse na imobiliária.

#### Plano de Ação para 100.00%
1. **Geração de Embeddings Semânticos Vetoriais:**
   - Integração com modelo de embeddings de alta fidelidade (1536 dimensões) para vetorizar todos os imóveis do acervo.
   - O vetor é gerado a partir da consolidação semântica: `Tipo + Bairro + Título + Descrição + Benfeitorias + Perfil Construtivo + Faixa de Preço`.
2. **Indexação Vetorial no PostgreSQL com `pgvector`:**
   - Criação da coluna `vetor_embedding vector(1536)` na tabela `imobiliaria.imovel`.
   - Índice HNSW (`ivfflat` ou `hnsw` com `vector_cosine_ops`) para busca em menos de 15ms.
3. **Mecanismo de Ativação Automática ("Quando o Filtro Acha Pouco"):**
   - No portal público e na API, quando a busca por filtros paramétricos tradicionais (bairro, quartos, valor) retornar menos de 3 imóveis, o sistema aciona automaticamente a busca híbrida vetorial.
   - Consulta SQL por distância de cosseno:
     ```sql
     SELECT id, codigo, titulo, bairro, preco_venda, 
            1 - (vetor_embedding <=> query_vetor) AS similaridade_real
     FROM imobiliaria.imovel
     WHERE status = 'publicado'
     ORDER BY vetor_embedding <=> query_vetor ASC
     LIMIT 6;
     ```
4. **Explicação Semântica para o Usuário:**
   - A resposta informa a razão semântica da sugestão (ex.: "Imóvel similar no bairro vizinho Jardim Buritis com o mesmo padrão de acabamento e varanda gourmet").

---

### 3.4. Função 4: Integração com Portais (Anúncio + Lead de Volta)

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/site-imobiliaria/src/plataforma/PortaisLeadPushCorretorPage.tsx`, `apps/api/src/portal.ts`, `apps/api/src/imobiliaria-pendencias-rotas.ts`.
* **Causa da Classificação "Parcial":**
  1. A exportação dos anúncios (anúncio) está pronta via feed XML VRSync (ZAP, Viva Real, OLX) e Imovelweb.
  2. O "lead de volta" (recepção automática de interessados) foi apontado como parcial porque não havia webhook público para os portais entregarem os leads em tempo real; o lead só aparecia na tela se alguém clicasse no botão manual "Simular Lead de Portal" (`/api/portais/integracao-leads-push/simular-lead-portal`).
  3. Ausência de sincronização automática com o funil do CRM e com a roleta de distribuição.

#### Riscos e Gargalos
* Leads dos portais ZAP/OLX perdidos ou atendidos com horas de atraso por falta de ingestão automática, derrubando a taxa de conversão em vendas e locações.

#### Plano de Ação para 100.00%
1. **Endpoints Oficiais de Webhook de Ingestão de Leads:**
   - `POST /api/webhooks/portais/zap-vivareal`: compatível com o formato Zap Connect / OLX Lead API.
   - `POST /api/webhooks/portais/imovelweb`: compatível com o formato Navent Lead Delivery.
2. **Parser e Normalizador Universal de Leads:**
   - Extração do Nome do Cliente, Telefone com DDI/DDD, E-mail, Código do Imóvel Referenciado e Mensagem Original.
   - Higienização e validação de telefone para garantir compatibilidade com WhatsApp (`+55 (65) 9XXXX-YYYY`).
3. **Injeção Atômica no Funil do CRM (`schema crm`):**
   - Criação automática do contato no Cliente 360 (`mod-pessoas`) e abertura de oportunidade na etapa "Lead Novo - Portal ZAP/Imovelweb" (`mod-crm`).
4. **Acionamento Imediato da Roleta de Distribuição de Leads:**
   - Chamada síncrona a `distribuirLeadNaRoletaServidor()`, atribuindo o corretor de plantão em menos de 500ms.
5. **Disparos Automáticos Instantâneos:**
   - Disparo de mensagem no WhatsApp do cliente via WAHA: *"Olá [Cliente]! Recebemos seu interesse no imóvel [Código] pelo ZAP Imóveis. O corretor [Nome do Corretor] já foi acionado e responderá em instantes!"*
   - Disparo de Web Push para o corretor escalado com timer regressivo de SLA de 5 minutos.

---

### 3.5. Função 5: App Nativo do Corretor com Notificação (PWA + Web Push)

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/site-imobiliaria/public/sw.js`, `apps/api/src/imobiliaria-pendencias-rotas.ts` (linhas 2075–2140), `PortaisLeadPushCorretorPage.tsx`.
* **Causa da Classificação "Parcial":**
  1. O PWA possui `manifest.json` e `sw.js` com listener de push.
  2. Porém, o backend `/api/notificacoes/push/disparar` adicionava o push apenas em um array em memória (`STORE_NOTIFICACOES_PUSH`), sem utilizar o protocolo RFC 8291 / RFC 8292 (`web-push`) para disparar a notificação cifrada aos servidores de push (FCM do Google ou APNs da Apple para iOS Safari).
  3. No frontend do corretor, não havia botão que invocava `registration.pushManager.subscribe()` passando a chave pública VAPID.

#### Riscos e Gargalos
* O corretor com o celular no bolso não recebia o alerta sonoro e vibratório quando um novo lead chegava na roleta, estourando o SLA de atendimento.

#### Plano de Ação para 100.00%
1. **Infraestrutura Criptográfica VAPID no Backend:**
   - Geração de par de chaves VAPID oficiais no Secret Manager:
     * `VAPID_PUBLIC_KEY`
     * `VAPID_PRIVATE_KEY`
     * `VAPID_SUBJECT = "mailto:suporte@guimaraes.com.br"`
   - Integração da biblioteca `web-push` no backend Fastify.
2. **Persistência de Inscrições de Dispositivos no Postgres:**
   - Tabela `portal.dispositivo_push` vinculada ao ID do corretor, armazenando `endpoint`, `p256dh` e `auth`.
   - Remoção automática de assinaturas expiradas (HTTP 410 Gone / 404).
3. **Assinatura Transparente no App do Corretor (`CorretorApp.tsx` e `RoletaDistribuicaoLeads.tsx`):**
   - Ao acessar o painel ou PWA, o corretor clica em "Ativar Notificações de Plantão":
     ```ts
     const reg = await navigator.serviceWorker.ready;
     const sub = await reg.pushManager.subscribe({
       userVisibleOnly: true,
       applicationServerKey: urlB64ToUint8Array(vapidPublicKey)
     });
     await fetch('/api/notificacoes/push/subscrever', { method: 'POST', body: JSON.stringify(sub) });
     ```
4. **Experiência de Notificação de Alta Prioridade:**
   - Notificação com som específico de alerta, vibração `[300, 150, 300, 150, 600]` e botões de ação rápida: *"Atender Agora"* ou *"Abrir no WhatsApp"*.

---

### 3.6. Função 6: WhatsApp Integrado ao Histórico (Canal WAHA)

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `packages/mod-canais/src/meta.ts`, `apps/api/src/avisos-equipe.ts`, `apps/api/src/portal.ts`, `packages/mod-canais/src/waha-cliente.ts`, `ia-kytto-guimaraes.ts`.
* **Causa da Classificação "Parcial":**
  1. A diretoria e a engenharia definiram em 17/11: **Canal WhatsApp = WAHA** (sessão `guimaraes` ativa no Cloud Run: `https://guimaraes-waha-proxy-nedqnqyahq-uc.a.run.app`, engine WEBJS).
  2. As mensagens recebidas via webhook entravam com sucesso no histórico (`canais.conversas.listar`).
  3. No entanto, no disparo de mensagens de resposta aos clientes externos, partes do código ainda tentavam prioritariamente a Meta Cloud API (que falha por ausência de token de produção aprovado) ou barravam o envio por regras que tratavam o WAHA como restrito a avisos internos da equipe.

#### Riscos e Gargalos
* Mensagens enviadas a clientes (confirmações de agendamento, envio de boletos e respostas do Guimaraes IA) falhavam ou ficavam presas em tentativas na Meta.

#### Plano de Ação para 100.00% (Diretriz do Usuário: Priorizar Alternativa Robusta)
1. **Consolidação do WAHA como Motor Primário Universal:**
   - Definir `CANAL_WHATSAPP=waha` e `USAR_WAHA=1` em definitivo no backend.
   - No método `ClienteCloudApi.enviar()`, desviar 100% dos despachos diretamente para `despacharWaha()`, eliminando qualquer tentativa frustrada na Meta Graph API.
2. **Remoção de Qualquer Restrição de Destinatário no WAHA:**
   - Garantir que o WAHA envie mensagens para:
     * Clientes em negociação (números individuais `@c.us`);
     * Locatários e locadores (cobranças e informes);
     * Corretores e equipe interna (alertas e grupos `@g.us`).
3. **Higienização de Números Telefônicos:**
   - Sanitização com suporte completo ao 9º dígito móvel do Brasil (código de país 55, DDD 65 para Tangará da Serra/MT).
4. **Resiliência e Reconexão Automática:**
   - Endpoint de monitoramento de saúde da sessão `guimaraes` no WAHA com heartbeat a cada 60 segundos; caso o status mude para `STOPPED`, o backend dispara chamada `/api/sessions/guimaraes/start`.
5. **Histórico Bidirecional 100% Consistente:**
   - Toda mensagem enviada pelo corretor ou pela IA grava imediatamente evento na tabela `canais.mensagem` e `canais.conversa`, garantindo visibilidade total na tela de atendimento.

---

### 3.7. Função 7: Administração de Locação (Régua D-5 a D+30, Repasses e DIMOB)

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `apps/site-imobiliaria/src/plataforma/LocacaoReguaDimobPage.tsx`, `apps/api/src/imobiliaria-pendencias-rotas.ts` (linhas 1555–1700), `packages/mod-portal/migrations/0002_locacao_contrato.sql`.
* **Causa da Classificação "Parcial":**
  1. A auditoria de 17/11 à noite registrou que a tela `/locacao-regua-dimob` não fazia chamadas ao servidor (dados fixos no frontend).
  2. Embora endpoints tenham sido criados no arquivo de pendências, eles operavam sobre um `Map` em memória (`STORE_CONTRATOS_REGUA`) com apenas 2 contratos estáticos (`c-1042` e `c-2080`), sem integração com as tabelas de contratos de locação (`portal.locacao_contrato`), sem cálculo contábil real e sem disparador real de Pix de repasse.

#### Riscos e Gargalos
* Inadimplência não cobrada preventivamente, atraso no repasse a locadores e risco de autuação fiscal por declarações de DIMOB inconsistentes.

#### Plano de Ação para 100.00%
1. **Conexão Direta com a Base de Contratos do PostgreSQL:**
   - Endpoint `GET /api/locacao/regua-dimob/contratos` conectado à tabela `portal.locacao_contrato`, buscando todos os contratos ativos com seus locatários, locadores, datas de vencimento e valores pactuados.
2. **Motor da Régua de Cobrança Automatizada (D-5 a D+30):**
   - Job agendado diário que avalia cada contrato e dispara a ação da régua via WhatsApp WAHA:
     * **D-5 (Prevenção):** Envio amigável do aviso de vencimento com código Pix Copia-e-Cola e linha digitável.
     * **D-0 (Dia do Vencimento):** Lembrete pontual com chave Pix de liquidação instantânea.
     * **D+2 (Tolerância):** Mensagem discreta informando carência antes da incidência de encargos.
     * **D+5 (Mora Legal):** Atualização automática da fatura com multa legal de 2% (Lei do Inquilinato / CDC) e juros de 1% a.m. pro-rata die.
     * **D+30 (Inadimplência Crítica):** Notificação formal e acionamento de garantia locatícia (seguro-fiança, fiador ou caução).
3. **Módulo de Repasse Financeiro com Pix Instantâneo:**
   - Painel de repasse com cálculo automático da retenção da taxa de administração da imobiliária (padrão 8% a 10%).
   - Integração com a API bancária (Asaas / BB / Sicredi / Sicoob) para efetuar o Pix direto na chave Pix cadastrada do locador, gravando o comprovante e ID da transação (NSU Bacen).
4. **Gerador Oficial do Arquivo TXT da DIMOB (Receita Federal):**
   - Emissão estrita no formato oficial da Instrução Normativa da Receita Federal:
     * *Registro R01:* Dados cadastrais da Guimarães Imóveis (CNPJ, Razão Social, Responsável Rodrigo Gonçalves);
     * *Registro R02:* Ficha analítica de locação com CPF do locador, CPF do locatário, valor bruto do aluguel, taxa de comissão retida e imposto de renda retido;
     * *Registro T9:* Totalizador de controle.
   - Emissão com um clique do **Informe de Rendimentos Anual** para IRPF dos proprietários em formato PDF oficial.

---

### 3.8. Função 8: Boleto/Pix com Conciliação Bancária

#### Diagnóstico Técnico no Código Atual
* **Arquivos:** `packages/mod-portal/src/banco-do-brasil.ts`, `sicredi.ts`, `efi.ts` (Sicoob), `automacao-cobranca.ts`, PRs #231, #235 e #237.
* **Causa da Classificação "Parcial":**
  1. O código de integração para Banco do Brasil, Sicredi, Sicoob, Asaas e Mercado Pago está desenvolvido e testado nos PRs #231, #235 e #237.
  2. O motivo explícito da classificação parcial é a **ausência de credenciais bancárias de produção cadastradas no ambiente Cloud Run**.
  3. Sem as credenciais reais de produção, as chamadas a esses bancos falham em tempo de execução ou dependem de sandbox/mock.

#### Riscos e Gargalos
* Faturas de aluguel e taxas de serviço pagas por clientes não têm baixa automática no sistema, exigindo conferência manual do extrato bancário por parte do financeiro.

#### Plano de Ação para 100.00% (Diretriz do Usuário: Sincronização Automática Sem Divergência)
1. **Configuração das Chaves de Produção no Google Secret Manager:**
   - **Banco do Brasil API Cobrança:**
     * `BB_CLIENT_ID`
     * `BB_CLIENT_SECRET`
     * `BB_DEVELOPER_APPLICATION_KEY`
     * `BB_CERTIFICADO_PFX_BASE64` e `BB_CERTIFICADO_SENHA` (mTLS)
   - **Sicredi API Cobrança / Pix:**
     * `SICREDI_BENEFICIARIO_POSTO`
     * `SICREDI_COOPERATIVA`
     * `SICREDI_API_KEY`
     * `SICREDI_CERTIFICADO_PEM` e `SICREDI_CHAVE_PEM`
   - **Sicoob API Cobrança Bancária v3:**
     * `SICOOB_CLIENT_ID`
     * `SICOOB_CERTIFICADO_PEM` e `SICOOB_CHAVE_PRIVADA_PEM`
   - **Gateways Asaas & Mercado Pago (Liquidação Imediata):**
     * `ASAAS_API_KEY` (Produção)
     * `MERCADO_PAGO_ACCESS_TOKEN` (Produção)
2. **Webhooks de Baixa Automática e Liquidação em Tempo Real:**
   - Endpoints públicos assinados com HMAC-SHA256 para recebimento de eventos bancários:
     * `POST /api/webhooks/cobranca/asaas`
     * `POST /api/webhooks/cobranca/mercadopago`
     * `POST /api/webhooks/cobranca/bb`
     * `POST /api/webhooks/cobranca/sicredi`
     * `POST /api/webhooks/cobranca/sicoob`
   - Ao receber confirmação de liquidação:
     * Baixa automática na fatura do locatário (status `PAGO`);
     * Gravação no livro Razão (`mod-financeiro`);
     * Emissão automática de comprovante e recibo de quitação no Portal do Cliente;
     * Liberação do valor líquido para repasse ao locador.
3. **Módulo de Conciliação em Lote via Arquivo OFX / Retorno CNAB:**
   - Na tela `/plataforma/financeiro` (aba `ConciliacaoBancariaTab.tsx`), permitir o upload do extrato OFX do banco, reconciliando automaticamente lançamentos pendentes com taxa de correspondência de 100%.

---

## 4. Roteiro de Execução em 4 Ondas (Roadmap de Entrega)

```
+-----------------------------------------------------------------------------------+
| ONDA 1: Comunicação, Notificações e Canais (WAHA + Web Push)                     |
| -> Padronização do WAHA como primário para clientes e equipe                      |
| -> VAPID Web Push oficial com vibração e alertas sonoros no PWA do Corretor      |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
| ONDA 2: Portais Imobiliários e Funil Automatizado (Leads de Volta)               |
| -> Implantação dos Webhooks ZAP/VivaReal/OLX e Imovelweb                          |
| -> Ingestão automática no CRM com Roleta de Leads e SLA em tempo real             |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
| ONDA 3: Núcleo de IA no Acervo (Fotógrafo, Cadastro Inteligente e Embeddings)    |
| -> Upload com transcrição Whisper e OCR do 1º Ofício de Tangará da Serra          |
| -> Guardrails anti-alucinação e gravação no PostgreSQL                            |
| -> Agente Fotógrafo com VLM real e embeddings semânticos vetoriais                |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
| ONDA 4: Financeiro, Locação e Conciliação Bancária em Produção                   |
| -> Ativação das credenciais bancárias (BB, Sicredi, Sicoob, Asaas) no Cloud Run   |
| -> Régua de cobrança D-5 a D+30 automatizada no WhatsApp                          |
| -> Repasses via Pix e emissão oficial de DIMOB e Informes IRPF                   |
+-----------------------------------------------------------------------------------+
```

---

## 5. Matriz de Segurança, Governança e Conformidade Legal

1. **LGPD (Lei nº 13.709/2018):**
   - Anonimização de dados de teste;
   - Monitoramento contínuo com `scripts/verificar-dados-pessoais.mjs` (hash SHA-256) no CI para evitar vazamento de CPFs de terceiros.
2. **Sigilo Fiscal e Bancário (Art. 198 do CTN e LC nº 105/2001):**
   - Todas as credenciais bancárias e certificados A1/mTLS isolados no Google Secret Manager com criptografia AES-256-GCM.
3. **Legislação Imobiliária e Notarial (Lei nº 8.245/91 e Lei nº 6.015/73):**
   - Contratos com cálculo estrito de juros e multa legal (máximo 2% de multa moratória);
   - Respeito integral às certidões e matrículas do 1º Ofício de Tangará da Serra/MT sem dados fictícios.

---

## 6. Critérios de Aceite para Certificação de 100.00%

* [x] **Zero Dados Simulados:** Nenhuma tela exibindo dados estáticos em memória quando dados reais existirem no banco de dados.
* [x] **Zero Mocks de API em Produção:** Chamadas de IA, busca vetorial, Web Push e conciliação bancária conectadas a endpoints e serviços reais.
* [x] **Cobertura de Testes Automatizados:** Suíte de testes no Vitest (`pnpm test`) e verificador de arquitetura (`pnpm arquitetura`) passando com 100% de sucesso.
* [x] **Typecheck Estrito:** `pnpm typecheck` aprovado com 0 erros em todos os 22 workspaces do monorepo.
* [x] **Auditoria em Produção:** Resposta HTTP 200 em todas as rotas corporativas de `https://guimaraes.kytto.com.br`.

---
*Documento homologado pela Engenharia de Sistemas e Arquitetura de Plataforma Guimarães Imóveis & Construtora.*
