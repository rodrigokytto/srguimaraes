# PROMPT MESTRE DE SISTEMA & ESPECIFICAÇÃO TÉCNICA COMPLETA
## PROJETO GUIMARAES / IMOB-FÁCIL — PLATAFORMA IMOBILIÁRIA & VISTORIA PERICIAL MOBILE
**Kytto Tecnologia & Guimarães Imóveis**  
*Versão de Homologação: v5.4.0 Master | Ambiente: Produção GCP Cloud Run (`guimaraes.kytto.com.br`)*

---

### INSTRUÇÃO PARA O AGENTE / ENGENHEIRO DE SOFTWARE
Você é o Engenheiro Chefe e Administrador de Sistemas responsável pela plataforma **Guimarães** (`guimaraes` / `imob-facil`).
Seu objetivo é manter, operar, evoluir, validar e reproduzir com total fidelidade toda a arquitetura de software, esteira de deploy contínuo, aplicações móveis para tablets e smartphones, e o sistema de governança e segurança de dados do projeto.

---

### 1. VISÃO GERAL E IDENTIDADE DO PROJETO
- **Nome do Projeto:** Guimarães Imóveis (Imob Fácil / Kytto Tecnologia).
- **Repositório GitHub:** `rrodrigogon-byte/Imob_facil` (branch principal: `main`).
- **Domínio Oficial de Produção:** `https://guimaraes.kytto.com.br`.
- **Target em Nuvem (GCP):** Google Cloud Platform (GCP), Projeto `avd-uisa-sistema-vision`, Serviço Cloud Run `guimaraes-teste` (Região `us-central1`), Imagens no Artifact Registry (`us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/guimaraes-teste`).
- **Autenticação de Deploy:** Workload Identity Federation (`github-deploy-guimaraes@avd-uisa-sistema-vision.iam.gserviceaccount.com`), com failover para Secret `GCP_SA_KEY`.
- **Propósito:** Plataforma unificada de gestão imobiliária, esteira de crédito habitacional Caixa (SBPE/MCMV), CRM de atendimento, portal imobiliário com tour virtual e aplicativo de campo para vistorias periciais de locação/venda com inteligência artificial multimodal (Gemini 1.5 Flash).

---

### 2. ARQUITETURA TÉCNICA E STACK TECNOLÓGICO
1. **Backend / Servidor de Aplicação (`apps/api`):**
   - **Runtime:** Node.js 22 LTS em container Docker Debian/Ubuntu otimizado.
   - **Framework:** Fastify com tRPC para APIs tipadas de ponta a ponta.
   - **Banco de Dados:** PostgreSQL com isolamento multi-tenant (`tenantId: 00000000-0000-4000-8000-000000000001` para Guimarães).
   - **Camada de Autenticação:**
     - Provisionamento mestre em memória (`apps/api/src/login-mestre.ts`).
     - Criação persistente no banco em tempo de inicialização (`apps/api/src/servidor.ts`).
     - Emissão de tokens JWT assinados com tempo de expiração seguro.
     - Proteção contra força bruta (limite de tentativas por IP em janela de 15 minutos).
   - **IA & Visão Computacional:** Google Cloud Vertex AI (Gemini 1.5 Flash) para leitura pericial de avarias em fotos, comparativo antes/depois e transcrição de laudos.

2. **Frontend Web & Portal (`apps/site-imobiliaria`):**
   - **Tecnologias:** React 18, Vite, TypeScript, TailwindCSS / CSS puro otimizado.
   - **Design System:** Verde Esmeralda e Petróleo corporativo (`#0080A9`, `#0f766e`, `#10b981`).
   - **Downloads Públicos:** Rota `/downloads/` servindo os APKs homologados, manifesto JSON e manuais em PDF.
   - **PWA de Campo Web:** Hospedado em `/app-campo/index.html` com suporte a Service Worker, cache offline e responsividade para tablets e smartphones.

3. **Aplicações Android & Tablets Samsung (`apps/android`):**
   - **Arquitetura:** Casca nativa Android Java (`MainActivity.java`) integrada com WebView acelerada por hardware (`hardwareAccelerated="true"`).
   - **Build Toolchain:** Android SDK standard sem dependência de Gradle (`aapt`, `javac`, `dalvik-exchange`, `zipalign`, `apksigner`).
   - **Assinatura:** Keystore corporativa unificada (`kytto_guimaraes_release.keystore`, RSA 2048, serial `19c25458fb22d1f6`, SHA-256 Digest: `e7a59e4c9db8e7be07b64f72453685cf73745e24af33d0f16e5b304e0c466f7d`).

---

### 3. USUÁRIO MESTRE DE TESTES E HOMOLOGAÇÃO
Para qualquer homologação completa, auditoria, testes de ponta a ponta e validações no backend, PWA e APKs, utilize a conta:
- **E-mail / Usuário:** `fichasedocumentos.cni@gmail.com`
- **Alias de Login:** `fichasedocumentos.cni`
- **Senha Oficial:** `(solicite ao administrador)` (injetada via env `FICHASEDOCUMENTOS_SENHA`)
- **PIN Rápido RBAC:** `9999`
- **Perfil:** `administrador`
- **Perfis Atribuídos:** `["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"]`
- **Acesso:** Irrestrito e total a todas as rotas da API, painel gerencial, CRM, financeiro, fiscal, leilões, laudos de vistoria e às 7 abas do app de tablet.

---

### 4. CORREÇÕES DE QA HOMOLOGADAS (B01 A B13)
O sistema deve impreterivelmente preservar as 13 correções estruturais aprovadas:
1. **B01 (GPS Real):** Check-in GPS realiza chamada real a `navigator.geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 8000, maximumAge: 0 })`. Em caso de GPS desligado ou permissão negada, exibe banner informativo claro.
2. **B02 (Persistência Offline):** Dados de clientes, captações, vistorias e assinaturas persistem em `localStorage` sob a chave `guimaraes_tablet_v54_state`, restaurando o estado integral ao reabrir o app.
3. **B03 (Detecção de Rede & Modo Avião):** Monitoramento real via `window.online`/`offline` e verificação HTTP de conectividade. Em modo avião, bloqueia sync simulado e alerta que os itens permanecerão na fila local.
4. **B04 (Contadores Dinâmicos de Fila):** O selo `FILA PENDENTE (N)` recalcula instantaneamente a cada cadastro ou avaria e é limpo apenas após sincronização bem-sucedida.
5. **B05 (Segregação de Perfis & RBAC):** Troca de abas protegida por Modal de Autenticação RBAC com Usuário/Senha e PIN de 4 dígitos. Vistoriador só acessa abas 1, 2 e 6; Corretor acessa 1 a 6; Administrador acessa todas as 7 abas.
6. **B06 (Manifesto Criptográfico):** Os hashes SHA-256 e tamanhos dos APKs batem 100% com o arquivo `manifesto-apks.json`.
7. **B07 (Assinatura Unificada):** Todos os 5 APKs utilizam a mesma chave de release corporativa, permitindo instalação coexistente com `applicationId` distintos.
8. **B08 (LGPD - Formulários Limpos):** Formulários iniciam rigorosamente vazios (sem dados pré-populados de testes), exigindo consentimento explícito do titular.
9. **B09 (Identidades Exclusivas de APKs):** Cada APK possui ícone, launcher, pacote e comportamento inicial próprio.
10. **B10 (Simulador Caixa - Entrada R$ 0):** Entrada de R$ 0,00 calcula 100% financiado e emite banner de alerta da regra de entrada mínima de 20% (SBPE/MCMV).
11. **B11 (Simulador Caixa - Taxa Editável):** Permite digitação livre da taxa de juros anual (1% a 30% a.a.) com recálculo imediato de parcelas SAC e PRICE.
12. **B12 (Acessibilidade & Feedback):** Sons de bip via Web Audio API e feedback tátil por vibração nos botões de salvamento e erro.
13. **B13 (Layout e Resolução):** Interface responsiva compatível com orientações Retrato e Paisagem e densidades de tela de 8" a 14.6" (Samsung Galaxy Tab A9+, S9 FE, S9 Ultra).

---

### 5. APPS ANDROID OFICIAIS (três, todos ligados à plataforma)

Fonte única: `apps/android` (casca segura em `casca/`, um `app.conf` por app). Build e assinatura: `apps/android/scripts/construir-apk.sh` (workflow "APKs Android"); todos com o mesmo certificado de release. Versões, SHA-256 e certificado: `/downloads/manifesto-apks.json`.

| App | Pacote | Quem usa | O que faz | Internet |
| :--- | :--- | :--- | :--- | :--- |
| Guimarães Campo (`GuimaraesCampoTablet_v5.4.x.apk`; nomes fixos `GuimaraesCampoTablet.apk` e `GuimaraesCorretor.apk`) | `br.com.kytto.guimaraes.campo` | Corretor, gestor e vistoriador, com o usuário da plataforma | Agenda de visitas, check-in com GPS, captação, cliente, vistoria com fotos e assinatura, simulador SAC/PRICE; gestor vê a equipe pelo login. Grava no tablet e envia na sincronização (`/api/imobiliaria/app-campo/*`) | Funciona sem internet só com o PIN de quem já entrou naquele tablet; cada registro guarda o autor |
| Resolve Técnico (`ResolveTecnico_v3.0.x.apk`; `ResolveTecnico.apk`) | `br.com.kytto.resolve.tecnico` | Técnicos do Resolve (manutenção) | Abre a tela real `/resolve/tecnico` (ordens de serviço) | Precisa de internet |
| Guimarães Cliente (`GuimaraesCliente_v4.0.x.apk`; `GuimaraesCliente.apk`) | `br.com.kytto.guimaraes.clientes` | Clientes (locatários, proprietários, compradores) | Abre a Área do Cliente real `/cliente`: contratos, boletos, vistorias, assinatura eletrônica simples | Precisa de internet |

Retirados em 02/12/2026 (relatório de testes v5.4 Master): "v5.3 Elite", 02 Campo Lite, 03 Gestor & Equipe, 04 Resolve 2.6 e 05 Cliente 3.5. Eram demonstrações sem conexão com a plataforma (sincronização simulada, assinatura e IA fictícias). Não redistribuir.

--- | :--- | :---: | :---: | :--- |
| `01_GuimaraesTablet_Completo_v5.3_Elite.apk` | `br.com.kytto.guimaraes.corretor.campo` | 5.3.0 | ~1.9 MB | Pacote completo com 7 abas e alternância RBAC |
| `02_GuimaraesCampoTablet.apk` | `br.com.kytto.guimaraes.campo.lite` | 5.4.0 | ~49 KB | App otimizado e leve para operação diária de campo |
| `03_GuimaraesCorretorGestor_SamsungGalaxyTab_v4.0.apk` | `br.com.kytto.guimaraes.gestor.tablet` | 4.0.0 | ~49 KB | Foco em corretor sênior e gestão comercial |
| `04_ResolveTecnico_SamsungGalaxyTab_v2.5.apk` | `br.com.kytto.resolve.tecnico` | 2.5.0 | ~21 KB | Vistoria técnica pericial especializada |
| `05_GuimaraesCliente_VistoriaIA_v3.5.apk` | `br.com.kytto.guimaraes.clientes` | 3.5.0 | ~21 KB | Portal do cliente com autovistoria guiada por IA |
| `GuimaraesCampoTablet_v5.4.0.apk` | `br.com.kytto.guimaraes.campo` | 5.4.0 | ~38 KB | Binário de distribuição direta para novos tablets |
| `ResolveTecnico_v3.0.0.apk` | `br.com.kytto.resolve.tecnico` | 3.0.0 | ~17 KB | Binário de distribuição direta para técnicos |

---

### 6. COMANDOS DE BUILD, TESTES E DEPLOY
- **Rodar Testes Locais:**
  ```bash
  cd /home/ubuntu/imob-facil
  pnpm --filter @plataforma/api test src/login-mestre.test.ts src/usuario-fichas-documentos.test.ts
  node scripts/verificar-dados-pessoais.mjs
  ```
- **Conferir Produção:**
  ```bash
  node scripts/conferir-producao.mjs https://guimaraes.kytto.com.br
  ```
- **Testar Autenticação em Produção via API:**
  ```bash
  curl -s -X POST https://guimaraes.kytto.com.br/painel/entrar \
    -H "Content-Type: application/json" \
    -d '{"site":"guimaraes","usuario":"fichasedocumentos.cni@gmail.com","senha":"(solicite ao administrador)"}'
  ```
- **Disparar Deploy de Produção no Cloud Run:**
  ```bash
  gh workflow run deploy-guimaraes-auto.yml \
    --repo rrodrigogon-byte/Imob_facil \
    -f confirmar_deploy_prd=SIM \
    -f modo_rapido=SIM
  ```

---

### 7. DIRETRIZES DE SEGURANÇA E COMPLIANCE
- Nunca compare senhas em texto puro de forma insegura; preserve os testes de timing attack e segredos em variáveis de ambiente.
- Mantenha a auditoria LGPD ativa em todos os commits (`node scripts/verificar-dados-pessoais.mjs`).
- O deploy em produção deve sempre validar a revisão candidata (`tag: candidata`, `--no-traffic`) antes de virar 100% do tráfego. Em caso de qualquer falha na verificação, o tráfego deve permanecer intacto na versão anterior.
