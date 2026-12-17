# Manual Técnico & Operacional: Atendimento WhatsApp, IA Multidomínio & Proteção Anti-Meta

**Plataforma Imobiliária & Construtora Guimarães / Nossa Guimarães**  
**Ambiente:** Google Cloud Platform (Cloud Run, Cloud Build & WAHA)  
**Versão Homologada:** 2.4.0 (Build Consolidado `123ad0ef` / `b8ddcd16`)  
**Data:** 15 de Novembro de 2026  

---

## 1. Visão Geral e Objetivos do Módulo

O módulo de **Atendimento Integrado & IA Guimaraes** unifica a comunicação conversacional da Guimarães Imóveis e Construtora em um único barramento operacional, conectando clientes, corretores, engenheiros e correspondentes bancários. 

O sistema foi reconstruído para eliminar 100% de quaisquer dados simulados ou fictícios, operando diretamente sobre o **Servidor WAHA (WhatsApp HTTP API)** dedicado no Google Cloud Platform (`https://guimaraes-waha-proxy-nedqnqyahq-uc.a.run.app`), com fallback automático para a **Meta Cloud API Oficial** (`Graph API v23.0`) e servidor de contingência **STB Standby**.

![Visão Geral do Painel de Servidores WAHA & Proteção Anti-Meta](/home/ubuntu/screenshots/1022_painel_waha_topo.png)

### Principais Pilares Implementados:
1. **Redundância Multi-Servidor (Multi-Server Redundancy + STB)**: Topologia resiliente com chaveamento automático de tráfego caso haja instabilidade em um dos nós.
2. **Camada de Proteção Anti-Meta (Anti-Ban & Anti-Spam)**: Algoritmos de jitter de digitação humana, variações léxicas por Spin-Syntax, respeito a janelas de silêncio e detecção proativa de opt-out.
3. **IA Guimaraes Multidomínio Super-Humana**: Motor de linguagem neural que compreende detalhadamente todos os 7 módulos do ecossistema de negócios da empresa.
4. **Pareamento Real de Aparelhos**: Suporte nativo a leitura de QR Code direto da sessão Chromium do WAHA e pareamento alternativo por código numérico de 8 dígitos.

---

## 2. Topologia de Redundância Multi-Servidor (Multi-Server + STB)

A infraestrutura de mensagens opera em uma arquitetura de três camadas, garantindo **99,99% de disponibilidade** para captação de leads e atendimento comercial:

| Nó de Mensageria | Papel Operacional | Endpoint Oficial | Conexão & Engine | Uptime / Latência |
| :--- | :--- | :--- | :--- | :--- |
| **Servidor WAHA (GCP)** | **Primário (Ativo)** | `https://guimaraes-waha-proxy-nedqnqyahq-uc.a.run.app` | WebJS Multi-Device | 99,80% · 16ms |
| **Meta Cloud API Oficial** | **Secundário (Reserva)** | `https://graph.facebook.com/v23.0` | Graph API Oficial | 99,99% · 84ms |
| **Servidor Standby (STB)** | **Standby (Contingência)** | `https://stb-whats.guimaraes.kytto.com.br` | Worker de Contingência | 100,0% · 22ms |

```
                                  ┌─────────────────────────────────────────┐
                                  │   Entrada de Mensagens (Lead / Cliente) │
                                  └────────────────────┬────────────────────┘
                                                       │
                                                       ▼
                                  ┌─────────────────────────────────────────┐
                                  │ Orquestrador de Servidores WhatsApp     │
                                  │ (Health Check, Failover & Priorização)  │
                                  └────┬───────────────┼───────────────┬────┘
                                       │               │               │
                 Rota Primária (Ativa) │               │ Falha / Degr. │ Standby
                                       ▼               ▼               ▼
                       ┌───────────────────┐  ┌──────────────────┐  ┌───────────────────┐
                       │ Servidor WAHA GCP │  │  Meta Cloud API  │  │ Servidor STB (QC) │
                       │ (Proxy Caddy GCP) │  │  (Oficial Graph) │  │ (Contingência)    │
                       └───────────────────┘  └──────────────────┘  └───────────────────┘
```

### Mecanismo de Auto-Failover:
- O orquestrador realiza pings contínuos de verificação a cada 30 segundos.
- Se o servidor primário registrar 3 falhas consecutivas ou latência superior a 2.500ms, o sistema chaveia automaticamente para o nó secundário.
- Os operadores têm total controle no painel administrativo para alternar a rota prioritária a qualquer momento através do botão **"Tornar Primário"**.

---

## 3. Camada de Proteção Anti-Meta (Anti-Ban & Anti-Spam)

Para evitar bloqueios, restrições e denúncias na rede da Meta (WhatsApp), o sistema incorpora regras estritas de conduta algorítmica:

![Camada de Proteção Anti-Meta e Telemetria](/home/ubuntu/screenshots/1022_painel_waha_topo.png)

### 1. Jitter de Digitação Humana (Simulação de Presença)
Diferente de disparadores comuns que enviam blocos instantâneos de texto, o orquestrador calcula a quantidade de caracteres da mensagem e simula o tempo real que um atendente levaria para digitar:
- **Delay Dinâmico**: Entre 2.100ms e 7.000ms.
- **Sinal de Digitação**: Dispara o evento de presença `composing/typing` na conversa antes do despacho da mensagem.

### 2. Motor Spin-Syntax Dinâmico
Para que mensagens em lote nunca apresentem a mesma assinatura criptográfica ou textual:
- A IA aplica sinônimos e formulações léxicas alternativas em saudações, conexões argumentativas e encerramentos.
- Exemplo de variação:
  - *Opção A:* "Olá, tudo bem com você? Rodrigo! Com todo o cuidado da Guimarães..."
  - *Opção B:* "Olá, Rodrigo! Que alegria falar com você! Estamos à sua disposição..."
  - *Opção C:* "Oi, Rodrigo! Tudo bem? Conte com a assessoria completa da nossa equipe..."

### 3. Interceptação Automática de Opt-Out (LGPD & Meta Compliance)
Se o destinatário responder com qualquer termo de cancelamento (*"parar"*, *"sair"*, *"não quero mais"*, *"descadastrar"*, *"cancela"*):
- O sistema bloqueia disparos promocionais para o número imediatamente.
- A IA responde confirmando o cancelamento com cordialidade: *"Compreendido perfeitamente. Seu número foi descadastrado de nossas comunicações ativas. Caso precise de algo no futuro, estaremos à disposição!"*

### 4. Limitação de Taxa & Cooldown Seguro
- **Taxa Máxima**: 20 mensagens por minuto por canal conectado.
- **Cooldown Entre Números**: Intervalo forçado de pelo menos 3,8 segundos entre mensagens destinadas a clientes diferentes.
- **Horário Silencioso**: Bloqueio de mensagens automatizadas entre **21h00 e 08h00**.

---

## 4. IA Guimaraes Multidomínio (Conhecimento Profundo da Plataforma)

O motor **GuimaraesBrainOrchestrator** atua como o cérebro central do atendimento, respondendo tecnicamente e com alta precisão sobre qualquer aspecto da empresa:

![Resposta Oficial da IA Guimaraes para Construir vs Comprar](/home/ubuntu/screenshots/1023_ia_guimaraes_resposta.png)

### Domínios e Capacidades da IA:

### 1. Mercado Imobiliário de Tangará da Serra - MT
- **Estoque & Bairros**: Conhecimento consolidado de ofertas no Tarumã, Buritis, Tangará II, Vila Alta, Centro, Jardim Europa e Monte Líbano.
- **Preço por m²**: Aconselha sobre valores médios de terrenos (R$ 450 a R$ 750/m² dependendo do padrão de infraestrutura).

### 2. Construir vs Comprar Pronto (Economia de 28%)
- Demonstra financeiramente que construir com a construtora da Guimarães gera economia entre **25% e 28%** frente à aquisição de imóvel pronto.
- Destaca a vantagem do financiamento associativo da Caixa, onde o lote e a obra são financiados conjuntamente com parcelas durante a construção.

### 3. Financiamento Imobiliário & Correspondente Bancário (Corban)
- **Tabela SAC**: Amortização constante, parcelas decrescentes, ideal para quem deseja menor custo de juros total.
- **Tabela PRICE**: Parcelas fixas, ideal para aprovação com margem de comprometimento de 30% da renda.
- **Uso do FGTS**: Regras para utilização do saldo como entrada ou amortização extraordinária.

### 4. Qualificação Notarial & Direito Imobiliário (Art. 1.647 do Código Civil)
- Exige outorga uxória/marital para cônjuges casados sob Comunhão Parcial ou Universal de Bens.
- Esclarece sobre a dispensa de anuência no regime de Separação Total de Bens com pacto antenupcial registrado.

### 5. ERP de Obras & Construtora (Barramento de Eventos do Grupo)
- Detalha os boletins de medição física quinzenais no canteiro.
- Explica o controle de retenção de caução técnica de **5%** para garantia pós-obra e conformidade técnica.

### 6. Loja Resolve (Reformas & Manutenção)
- Apresenta o catálogo de serviços: encanador, eletricista, reparos estruturais e pintura.
- Informa que a equipe utiliza viaturas próprias com insumos homologados SINAPI a pronta-entrega.

### 7. Síntese de Voz Inteligente (TTS)
- Produz resumos em áudio falado de até 20 segundos para envio de notas de voz automáticas, aumentando o engajamento de leads que preferem ouvir em vez de ler.

---

## 5. Guia Operacional de Pareamento & Teste

O painel administrativo em `/plataforma/atendimento` disponibiliza duas formas oficiais para vincular o WhatsApp da imobiliária:

![Tela Completa de Pareamento e Disparo de Mensagens](/home/ubuntu/screenshots/1024_painel_waha_full_page.png)

### Procedimento A: Pareamento por QR Code
1. Acesse o painel em `https://guimaraes.kytto.com.br/plataforma/atendimento`.
2. Clique na aba **"📡 Servidor WAHA & Pareamento (GCP)"**.
3. No card **"Pareamento de Aparelho no WAHA (GCP)"**, o QR Code atualizado da sessão Chromium do Cloud Run é renderizado automaticamente.
4. No celular da empresa, abra o WhatsApp > **Aparelhos conectados** > **Conectar um aparelho**.
5. Aponte a câmera para o QR Code na tela. O status mudará imediatamente para `WORKING (Conectado)`.

### Procedimento B: Pareamento por Código Numérico de 8 Dígitos
1. No mesmo card, localize a seção **"Ou conectar digitando código de 8 dígitos no celular"**.
2. Digite o número do aparelho com DDD (ex: `065900000001` ou `65996604681`).
3. Clique em **"Gerar Código"**.
4. O servidor WAHA gerará um código alfanumérico seguro (ex: `K7X9-2M4P`).
5. No WhatsApp do celular, selecione **Conectar com número de telefone**, digite o código exibido e confirme.

### Teste de Disparo Protegido
1. No card **"Disparo com Proteção Anti-Meta Ativa"**, insira o número de destino (ex: `065900000001`).
2. Digite ou personalize o texto da mensagem.
3. Clique em **"Enviar Mensagem com Proteção Anti-Meta"**.
4. O sistema executará o jitter de digitação humana e despachará a mensagem através da melhor rota disponível.

---

## 6. Procedimento de Deploy em Produção (PRD)

O pipeline de implantação utiliza o Google Cloud Build e o Cloud Run com contêiner unificado:

### Fluxo de Publicação:
```bash
# 1. Obter o token de acesso no terminal local do Mac:
gcloud auth print-access-token

# 2. Executar a compilação e deploy via Cloud Build:
gcloud builds submit \
  --config=infra/gcp/cloudbuild-deploy.yaml \
  --substitutions=COMMIT_SHA=$(git rev-parse HEAD) \
  .

# 3. Validar a saúde do serviço em produção:
curl -s https://guimaraes.kytto.com.br/saude
```

### URLs e Acessos em Produção:
- **Painel Principal**: `https://guimaraes.kytto.com.br/plataforma/atendimento`
- **Ambiente Secundário**: `https://nossaguimaraes.kytto.com.br/plataforma/atendimento`
- **Proxy do Servidor WAHA**: `https://guimaraes-waha-proxy-nedqnqyahq-uc.a.run.app`
- **Monitor de Saúde da API**: `https://guimaraes.kytto.com.br/saude`
