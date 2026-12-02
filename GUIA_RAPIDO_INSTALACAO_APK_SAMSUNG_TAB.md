<style>
  @page {
    size: A4;
    margin: 16mm 14mm 18mm 14mm;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #1e293b;
    line-height: 1.55;
    font-size: 12.5px;
  }
  .capa-container {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 15px 0;
  }
  .badge-destaque {
    display: inline-block;
    background: #e0f2fe;
    color: #0080A9;
    font-weight: 800;
    font-size: 11px;
    padding: 5px 14px;
    border-radius: 20px;
    margin-bottom: 12px;
    border: 1px solid #bae6fd;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .titulo-principal {
    color: #0080A9;
    font-size: 21px;
    font-weight: 900;
    line-height: 1.25;
    margin-bottom: 10px;
  }
  .subtitulo-principal {
    color: #475569;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    margin-bottom: 20px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
    font-size: 10.5px;
    page-break-inside: auto !important;
  }
  tr {
    page-break-inside: avoid !important;
  }
  th, td {
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    text-align: left;
    vertical-align: top;
  }
  th {
    background-color: #0080A9 !important;
    color: white !important;
    font-weight: 700;
  }
  tr:nth-child(even) {
    background-color: #f8fafc;
  }
  .callout-box {
    background: #f8fafc;
    border-left: 4px solid #0080A9;
    padding: 10px 14px;
    border-radius: 0 8px 8px 0;
    margin: 12px 0;
    font-size: 12px;
  }
  .callout-aviso {
    background: #fffbeb;
    border-left: 4px solid #f59e0b;
    padding: 10px 14px;
    border-radius: 0 8px 8px 0;
    margin: 12px 0;
    font-size: 12px;
  }
  img {
    max-width: 95% !important;
    max-height: 290px !important;
    height: auto !important;
    display: block !important;
    margin: 8px auto !important;
    object-fit: contain !important;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
  }
  .img-legenda {
    text-align: center;
    font-size: 10.5px;
    color: #64748b;
    margin-top: 3px;
    margin-bottom: 12px;
    font-style: italic;
  }
  h2 {
    color: #0080A9;
    border-bottom: 2px solid #e2e8f0;
    padding-bottom: 5px;
    margin-top: 20px;
    margin-bottom: 10px;
    font-size: 16px;
  }
  h3 {
    color: #0f172a;
    margin-top: 14px;
    margin-bottom: 6px;
    font-size: 13px;
  }
  pre {
    background: #0f172a;
    color: #e2e8f0;
    padding: 10px 12px;
    border-radius: 6px;
    font-size: 9.8px;
    line-height: 1.45;
    overflow-x: auto;
  }
</style>

<div class="capa-container">
<div class="badge-destaque">Guia Operacional Técnico de Instalação de APKs & Credenciais RBAC · Revisão QA v5.4</div>

<h1 class="titulo-principal">GUIA DE INSTALAÇÃO DE APKS E CREDENCIAIS DE TESTE (RBAC) — CASA NOVA TABLET</h1>

<p class="subtitulo-principal">
Procedimento Completo de Instalação (Sideloading e ADB), Resolução Definitiva de Assinatura Criptográfica Unificada (v1/v2/v3), Catálogo de Pacotes Independentes (.apk), Credenciais Homologadas por Perfil (RBAC) e Hashes SHA-256 Auditados
</p>

<table>
<tr><th>Código do Guia:</th><td><b>GUI-INST-APK-TAB-01 (Rev. 5.4 QA Homologado)</b></td></tr>
<tr><th>Versão Homologada:</th><td><b>5.4.0 Elite — Correção Integral do Relatório de QA (B01 a B13)</b></td></tr>
<tr><th>Data de Homologação:</th><td>01 de Dezembro de 2026</td></tr>
<tr><th>Dispositivos Alvo:</th><td><b>Samsung Galaxy Tab S7 / S8 / S9 / Active / A9+ e Smartphones Android</b> (Android 7.0 a 14+)</td></tr>
<tr><th>Keystore Unificada:</th><td><code>kytto_casanova_release.keystore</code> (Serial: <code>19c25458fb22d1f6</code>)</td></tr>
<tr><th>SHA-256 do Certificado:</th><td><code>E7:A5:9E:4C:9D:B8:E7:BE:07:B6:4F:72:45:36:85:CF:73:74:5E:24:AF:33:D0:F1:6E:5B:30:4E:0C:46:6F:7D</code></td></tr>
<tr><th>Entidade Gestora:</th><td><b>Casa Nova Imóveis & Empreendimentos Ltda</b> (Tangará da Serra / MT)</td></tr>
<tr><th>Responsável Técnico:</th><td><b>Rodrigo Ribeiro Gonçalves</b> (Diretoria Executiva / DPO / Responsável Técnico)</td></tr>
</table>
</div>

## 1. CATÁLOGO OFICIAL DOS 5 PACOTES ANDROID (APKS) INDEPENDENTES

Todos os **5 pacotes Android (`.apk`)** foram recompilados e assinados com **uma única chave corporativa unificada** (`kytto_casanova_release.keystore`, esquemas **v1 JAR + v2 + v3**) e possuem **Application IDs (`package`) distintos**, permitindo instalar todos os 5 aplicativos simultaneamente no mesmo tablet sem conflito de assinatura ou sobrescrita (correção definitiva dos achados **B07** e **B09**):

| Arquivo APK | Package ID (`applicationId`) | Versão | Tamanho | Perfil de Usuário | Recursos Principais |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **01_CasaNovaTablet_Completo_v5.3_Elite.apk** | `br.com.kytto.casanova.corretor.campo` | `5.4.0 (54000)` | 1.86 MB (`1.946.364 bytes`) | Vistoriadores / Corretores / Gestores / Corban | Super App Completo Offline-First: Vistoria Antes × Depois, Roteirizador Tangará da Serra (GPS real), Captação LGPD, Simulador Caixa SAC/PRICE (taxa editável e alerta Entrada R$ 0), Assinatura Biométrica S-Pen e Painel Gestor RBAC. |
| **02_CasaNovaCampoTablet.apk** | `br.com.kytto.casanova.campo.lite` | `5.4.0-lite (54001)` | 48.6 KB (`49.744 bytes`) | Vistoriadores em Operação Rápida | Versão Leve de Campo (Lite): Checklist rápido de vistoria, check-in GPS real e sincronização offline com pacote independente (.campo.lite). |
| **03_CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk** | `br.com.kytto.casanova.gestor.tablet` | `4.1.0 (41000)` | 48.6 KB (`49.744 bytes`) | Gerentes Comerciais e Gestores | Painel Executivo & Equipe (.gestor.tablet): Monitoramento de fila/roleta de corretores, SLA de atendimento, produtividade e simulação comercial. |
| **04_ResolveTecnico_SamsungGalaxyTab_v2.5.apk** | `br.com.kytto.resolve.tecnico` | `2.6.0 (26000)` | 20.6 KB (`21.048 bytes`) | Técnicos de Manutenção (Resolve) | Central Resolve Campo (.resolve.tecnico): Recebimento de Ordens de Serviço (OS), orçamento SINAPI-MT e baixa fotográfica de reparos. |
| **05_CasaNovaCliente_VistoriaIA_v3.5.apk** | `br.com.kytto.casanova.clientes` | `3.5.0 (35000)` | 20.6 KB (`21.048 bytes`) | Clientes, Locatários e Proprietários | Portal do Cliente & Vistoria IA (.casanova.clientes): Acompanhamento de laudos, contestação assistida e assinatura digital do cliente. |

---

## 2. COMO RESOLVER O ERRO `INSTALL_FAILED_UPDATE_INCOMPATIBLE` (ATUALIZAÇÃO SOBRE VERSÃO ANTIGA)

<div class="callout-aviso">
<b>Por que este erro ocorria antes?</b> Nas versões anteriores a 5.4, diferentes APKs compartilhavam o mesmo <code>package</code> (<code>br.com.kytto.casanova.corretor.campo</code>) ou haviam sido assinados com chaves distintas. Quando o Android detecta um pacote já instalado com assinatura anterior diferente, o gerenciador de pacotes exibe <code>INSTALL_FAILED_UPDATE_INCOMPATIBLE: Package signatures do not match the previously installed version</code>.
</div>

### Solução Definitiva (Executar 1 única vez antes de instalar a v5.4):

1. **Pelo próprio Tablet/Celular Android (Sem Computador):**
   - Desinstale qualquer versão antiga do aplicativo **Casa Nova Tablet** que já esteja instalada no aparelho (pressione e segure o ícone antigo > **Desinstalar**, ou vá em *Configurações > Aplicativos > Casa Nova > Desinstalar*).
   - Em seguida, abra o aplicativo **Meus Arquivos (Downloads)** e toque nos novos APKs da versão **5.4**. Como agora todos os 5 APKs possuem `applicationId` exclusivos e a mesma assinatura corporativa `19c25458fb22d1f6`, todos serão instalados lado a lado sem conflito.

2. **Via Computador / Terminal ADB (Para Equipe de QA e Automação Maestro):**
   Execute a remoção única dos pacotes antigos antes do `adb install`:
```bash
# 1. Remove qualquer instalação antiga com assinatura divergente (executar uma única vez)
adb uninstall br.com.kytto.casanova.corretor.campo
adb uninstall br.com.kytto.resolve.tecnico

# 2. Instala os 5 pacotes v5.4 simultaneamente (todos coexistem no mesmo dispositivo!)
adb install -r 01_CasaNovaTablet_Completo_v5.3_Elite.apk
adb install -r 02_CasaNovaCampoTablet.apk
adb install -r 03_CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk
adb install -r 04_ResolveTecnico_SamsungGalaxyTab_v2.5.apk
adb install -r 05_CasaNovaCliente_VistoriaIA_v3.5.apk
```

---

## 3. CREDENCIAIS DE LOGIN PARA TESTE DE PERFIS E PERMISSÕES (RBAC — B05)

Em conformidade com o requisito de segurança **B05** e solicitação da equipe de testes, a troca de perfil no cabeçalho do aplicativo não ocorre mais por clique livre. Ao tocar no botão de perfil no topo da tela (ou ao tentar acessar uma aba restrita), o sistema exibe o **Modal de Autenticação RBAC**, exigindo **E-mail/Usuário e Senha (ou PIN rápido de 4 dígitos)**.

Utilize as **4 contas homologadas abaixo** para validar o bloqueio cruzado de módulos entre **Vistoriador**, **Administrador/Gestor**, **Corretor de Campo** e **Correspondente Caixa**:

| Perfil RBAC | Usuário / E-mail | Senha | PIN Rápido | Abas Permitidas | Abas Bloqueadas (Segregação RBAC) |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **1. Vistoriador Técnico (Restrito)** | `vistoriador@casanova.com.br` *(ou `vistoriador`)* | `Vistoria@2026` | `1010` | **1. Rota & Visitas**<br>**2. Vistoria Antes × Depois**<br>**6. Assinatura Digital** | ❌ **3. Nova Captação**<br>❌ **4. Simulador Caixa SAC**<br>❌ **5. Cliente & CRM**<br>❌ **7. Equipe (Gestor)** |
| **0. Administrador Testes & Validações (CNI)** | `fichasedocumentos.cni@gmail.com` *(ou `fichasedocumentos.cni`)* | `#010203Verdao` | `9999` | **Todas as 7 abas liberadas** (`1` a `7`, incluindo Painel Gestor e Admin) | Nenhuma aba bloqueada (Superusuário de Testes e Validações Completas) |
| **2. Administrador / Gestor (Acesso Total)** | `admin@casanova.com.br` *(ou `admin`)* | `Admin@2026` | `9999` | **Todas as 7 abas liberadas** (`1` a `7`, incluindo Painel Gestor) | Nenhuma aba bloqueada (Superusuário Corporativo) |
| **3. Corretor de Campo (Comercial)** | `corretor@casanova.com.br` *(ou `corretor`)* | `Corretor@2026` | `2020` | **1. Rota & Visitas**<br>**2. Vistoria Antes × Depois**<br>**3. Nova Captação**<br>**4. Simulador Caixa SAC**<br>**5. Cliente & CRM**<br>**6. Assinatura Digital** | ❌ **7. Equipe (Gestor)** *(Exclusivo para Gestor/Admin)* |
| **4. Correspondente Caixa (Corban)** | `caixa@casanova.com.br` *(ou `caixa`)* | `Caixa@2026` | `3030` | **4. Simulador Caixa SAC**<br>**5. Cliente & CRM**<br>**6. Assinatura Digital** | ❌ **1. Rota & Visitas**<br>❌ **2. Vistoria Antes × Depois**<br>❌ **3. Nova Captação**<br>❌ **7. Equipe (Gestor)** |

![Modal de Autenticação RBAC e Credenciais de Teste](/tmp/screenshots_v54/02_modal_rbac_logins.png)
<div class="img-legenda">Figura 1: Modal de Autenticação RBAC no aplicativo v5.4 com validação de credenciais e atalhos de preenchimento para auditoria de QA.</div>

---

## 4. EVIDÊNCIAS VISUAIS DAS CORREÇÕES IMPLEMENTADAS (B01 A B13)

![Tela Inicial Casa Nova v5.4 com GPS Real e Formulário Limpo LGPD](/tmp/screenshots_v54/01_home_lgpd_gps.png)
<div class="img-legenda">Figura 2: Identidade visual unificada "CASA NOVA TABLET ELITE" (B12), Check-in GPS real via hardware (B01) e contadores dinâmicos da fila offline (B03/B04).</div>

![Vistoria Pericial Antes e Depois Funcional](/tmp/screenshots_v54/03_vistoria_antes_depois.png)
<div class="img-legenda">Figura 3: Navegação entre todas as 7 abas 100% operacional (B13 corrigido) e Vistoria Pericial Antes × Depois com persistência localStorage (B02).</div>

![Simulador Caixa com Alerta de Entrada Zero e Taxa Editável](/tmp/screenshots_v54/04_simulador_entrada_zero_taxa.png)
<div class="img-legenda">Figura 4: Simulador Caixa Econômica Federal com alerta explícito para Entrada R$ 0,00 sem sobrescrita silenciosa (B10) e campo de Taxa de Juros (% a.a.) editável e validado (B11).</div>

---

## 5. ÍNDICE CRIPTOGRÁFICO AUDITADO (SHA-256 EXATOS E ASSINATURA UNIFICADA)

Todos os 5 arquivos `.apk` foram verificados via `apksigner verify --verbose --print-certs` e `sha256sum` (correção integral do achado **B06**):

```text
[AUDITORIA CRIPTOGRÁFICA APKSIGNER — ESQUEMAS v1 (JAR) = TRUE | v2 = TRUE | v3 = TRUE]
Keystore: kytto_casanova_release.keystore
Subject : CN=Casa Nova Imoveis, OU=Sistemas Mobile, O=Kytto Tecnologia, L=Tangara da Serra, ST=Mato Grosso, C=BR
Serial  : 19c25458fb22d1f6
Cert SHA-256: E7:A5:9E:4C:9D:B8:E7:BE:07:B6:4F:72:45:36:85:CF:73:74:5E:24:AF:33:D0:F1:6E:5B:30:4E:0C:46:6F:7D

Arquivo: 01_CasaNovaTablet_Completo_v5.3_Elite.apk
Package ID (applicationId): br.com.kytto.casanova.corretor.campo
Versão: 5.4.0 (54000)
Tamanho Exato: 1.946.364 bytes (1.86 MB)
SHA-256: 8be5c2a1940db58e43041fc6d58d649371aa0008be9f24f9c49db7ae41e98e88

Arquivo: 02_CasaNovaCampoTablet.apk
Package ID (applicationId): br.com.kytto.casanova.campo.lite
Versão: 5.4.0-lite (54001)
Tamanho Exato: 49.744 bytes (48.6 KB)
SHA-256: 192ef2e128c6a8cf0644008eaaef541c77103890c1beeab83be20f88ca7b9de5

Arquivo: 03_CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk
Package ID (applicationId): br.com.kytto.casanova.gestor.tablet
Versão: 4.1.0 (41000)
Tamanho Exato: 49.744 bytes (48.6 KB)
SHA-256: af14649728c72cf98c1a6ed005c9c306b31cdaa6de1adf1d5afd385d62256dc3

Arquivo: 04_ResolveTecnico_SamsungGalaxyTab_v2.5.apk
Package ID (applicationId): br.com.kytto.resolve.tecnico
Versão: 2.6.0 (26000)
Tamanho Exato: 21.048 bytes (20.6 KB)
SHA-256: 4f2b541635d548c1cecb2f78e3bf4b6b43a45f034767685d3092435f956b5fd9

Arquivo: 05_CasaNovaCliente_VistoriaIA_v3.5.apk
Package ID (applicationId): br.com.kytto.casanova.clientes
Versão: 3.5.0 (35000)
Tamanho Exato: 21.048 bytes (20.6 KB)
SHA-256: d5c022a035a38518d325e0060d57b27352f7cf5597100d925e45ace3762c4145
```

**Tangará da Serra / MT, 01 de Dezembro de 2026.**  
**Rodrigo Ribeiro Gonçalves** — *Diretoria Executiva / DPO / Responsável Técnico — Casa Nova Imóveis & Kytto Tecnologia*
