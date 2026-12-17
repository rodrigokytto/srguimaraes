# Manual Operacional de Publicação e Distribuição
## Apple App Store: Guimarães Cliente & Guimarães Corretor

**Documento:** MAP-IOS-2026-V1  
**Plataforma:** Kytto / Guimarães Imóveis  
**Emissão:** 02 de Dezembro de 2026  
**Responsável Técnico / DPO:** Rodrigo Ribeiro Gonçalves  
**Target:** iOS 16.0+, iPadOS 16.0+ | Apple Developer Program  

---

### 1. Resumo Executivo e Identificação dos Aplicativos

A **Guimarães Imóveis**, em parceria com a **Kytto Tecnologia**, estruturou seus dois principais ecossistemas operacionais móveis nativos para a plataforma **Apple iOS e iPadOS**, atendendo a 100% dos requisitos técnicos e de conformidade da **Apple App Store Review Guidelines**.

```
┌────────────────────────────────────────────────────────────────────────┐
│               ECOSSISTEMA MÓVEL NATIVO APPLE APP STORE                 │
├────────────────────────────────────┬───────────────────────────────────┤
│        GUIMARÃES CLIENTE           │        GUIMARÃES CORRETOR         │
├────────────────────────────────────┼───────────────────────────────────┤
│ • Bundle ID:                       │ • Bundle ID:                      │
│   br.com.kytto.guimaraes.cliente    │   br.com.kytto.guimaraes.corretor   │
│ • Versão / Build: 1.0.0 (1)        │ • Versão / Build: 1.0.0 (1)       │
│ • Subtítulo:                       │ • Subtítulo:                      │
│   Autovistoria IA & Aluguel        │   Showroom, Simulador & Leads     │
│ • Categoria: Imobiliário/Estilo    │ • Categoria: Negócios/Produtivid. │
│ • Target: iPhone & iPad            │ • Target: iPhone & iPad           │
│ • Pacote: GuimaraesCliente.ipa      │ • Pacote: GuimaraesCorretor.ipa    │
└────────────────────────────────────┴───────────────────────────────────┘
```

---

### 2. Arquitetura Técnica do Pacote Nativo iOS

Os aplicativos foram desenvolvidos sobre a arquitetura híbrida nativa de alta performance da Apple (**Swift 5 + WKWebView + Native Hardware Bridges**), garantindo o equilíbrio perfeito entre agilidade de atualização em produção e acesso irrestrito ao hardware dos aparelhos Apple:

1. **Acesso Nativo à Câmera Traseira HD:**
   - Integração com `AVFoundation` para captura fotográfica de ambientes e cômodos com alta fidelidade de cor e foco macro para leitura de medidores Energisa e SAMAE.
   - Aplicação de carimbo digital indelével com latitude/longitude GPS e hash criptográfico **SHA-256**.
2. **Assinatura Touch na Tela do iPhone:**
   - Captura de assinatura biométrica em canvas retina com resolução de subpixel e selagem digital com padrão ICP-Brasil e carimbo de tempo.
3. **Biometria Face ID e Touch ID:**
   - Autenticação por `LocalAuthentication.framework` (`LAContext`), permitindo ao locatário e ao corretor acesso instantâneo e seguro sem digitação repetitiva de senhas.
4. **Armazenamento Offline e Cache de Campo:**
   - Suporte completo a operação desconectada em áreas de sinal instável em Tangará da Serra e fazendas da região.
5. **Apple Privacy Manifest (`PrivacyInfo.xcprivacy`):**
   - Atendimento obrigatório à diretriz da Apple vigente desde 1º de maio de 2024, declarando formalmente os tipos de dados coletados (Localização Precisa para laudo de vistoria, Contato para atendimento de leads) e os motivos de API (`NSPrivacyAccessedAPICategoryUserDefaults` com razão `CA92.1` e `NSPrivacyAccessedAPICategoryFileTimestamp` com razão `C617.1`).

---

### 3. Matriz de Permissões e Chaves `Info.plist`

Ambos os projetos contam com strings descritivas em língua portuguesa que cumprem os critérios de transparência exigidos pelos revisores da Apple:

| Chave iOS | Finalidade no Aplicativo | Texto Exibido ao Usuário (pt-BR) |
| :--- | :--- | :--- |
| `NSCameraUsageDescription` | Autovistoria & Fotos de Cômodos | *"O aplicativo Guimarães necessita de acesso à câmera para fotografar os cômodos durante a realização da Autovistoria com hash SHA-256 e análise de IA."* |
| `NSLocationWhenInUseUsageDescription` | Geolocalização e Vistoria | *"Sua localização é utilizada para validar a presença física no imóvel durante a vistoria e roteirizar visitas a imóveis."* |
| `NSPhotoLibraryAddUsageDescription` | Exportação de Laudos e Boletos | *"Permite salvar laudos de vistoria em PDF A4 e comprovantes de quitação Pix no seu dispositivo."* |
| `NSFaceIDUsageDescription` | Autenticação Segura | *"Permite login biométrico rápido e seguro para inquilinos e corretores via Face ID / Touch ID."* |

---

### 4. Guia Passo a Passo de Submissão no App Store Connect

#### Etapa 1: Provisionamento de Certificados na Conta Apple Developer
1. Acesse o portal [developer.apple.com](https://developer.apple.com) com a conta corporativa da Kytto / Guimarães.
2. Em **Certificates, Identifiers & Profiles**:
   - Crie um certificado **Apple Distribution** e baixe para o Keychain do Mac.
   - Registre os dois App IDs:
     - `br.com.kytto.guimaraes.cliente`
     - `br.com.kytto.guimaraes.corretor`
   - Habilite os serviços: *Associated Domains* (`applinks:guimaraes.kytto.com.br`) e *Push Notifications*.
   - Crie os perfis de provisionamento de distribuição (**App Store Distribution Provisioning Profile**) para cada App ID.

#### Etapa 2: Abertura e Compilação no Xcode
1. Baixe o pacote compactado `Guimaraes_Projetos_Xcode_iOS.zip` disponível na Central de Aplicativos (`/aplicativos`).
2. Descompacte e abra o projeto desejado no Xcode (`GuimaraesCliente.xcodeproj` ou `GuimaraesCorretor.xcodeproj`).
3. Na aba **Signing & Capabilities**:
   - Selecione a Team oficial da empresa.
   - O Xcode configurará automaticamente o certificado de assinatura e o perfil de provisionamento.
4. No menu superior, selecione o destino de compilação: **Any iOS Device (arm64)**.
5. Execute o menu **Product** -> **Archive**.

#### Etapa 3: Validação e Upload para o App Store Connect
1. Ao concluir o Archive, a janela **Organizer** do Xcode se abrirá.
2. Clique no botão **Distribute App**:
   - Escolha o método: **App Store Connect**.
   - Destino: **Upload**.
   - Assinatura: **Automatically manage signing**.
3. O Xcode executará a validação estática de símbolos, assets e manifesto de privacidade.
4. Clique em **Upload**. Em 5 a 10 minutos, o build estará disponível no console do App Store Connect.

#### Etapa 4: Distribuição Automatizada via Fastlane (Alternativa CLI)
Para builds automatizados em esteira de CI/CD, execute na raiz do projeto:
```bash
# Para compilar e enviar o App do Cliente:
bundle exec fastlane release_cliente

# Para compilar e enviar o App do Corretor:
bundle exec fastlane release_corretor
```

---

### 5. Configuração no App Store Connect e Metadados Homologados

Para cada aplicativo no console do App Store Connect, preencha os campos obrigatórios conforme metadados já gerados no diretório `fastlane/metadata/`:

#### 5.1. Guimarães Cliente
- **Nome:** Guimarães Cliente
- **Subtítulo:** Autovistoria IA & Aluguel
- **Categoria Primária:** Estilo de Vida (Lifestyle) ou Imobiliário
- **Classificação Indicativa:** 4+ (Não contém conteúdo adulto, jogos de azar ou violência)
- **URL de Suporte:** `https://guimaraes.kytto.com.br/contato`
- **URL de Política de Privacidade:** `https://guimaraes.kytto.com.br/politica-privacidade`
- **URL de Marketing:** `https://guimaraes.kytto.com.br/aplicativos`

#### 5.2. Guimarães Corretor
- **Nome:** Guimarães Corretor
- **Subtítulo:** Showroom, Simulador & Leads
- **Categoria Primária:** Negócios (Business) ou Produtividade
- **Classificação Indicativa:** 4+

---

### 6. Informações de Auditoria para a Equipe de Revisão da Apple (App Review)

A Apple exige que aplicativos com área restrita disponibilizem credenciais funcionais de teste para os auditores em Cupertino. As credenciais abaixo foram configuradas e constam no arquivo `fastlane/review_information/notes.txt`:

```
CREDENCIAIS DE DEMONSTRAÇÃO PARA AUDITORIA APPLE:

1. APLICATIVO DO CLIENTE:
   • Conta Oficial Apple: cliente.apple@guimaraes.com.br
   • Senha Oficial: Guimaraes@Cliente2026!
   • Conta de Contingência: locatario.homologado@guimaraes.com.br / Guimaraes2026!Cliente
   • Roteiro de Teste:
     - Ao autenticar, o cliente acessa diretamente a Área do Cliente moderna.
     - No topo ou na barra de atalhos, toque no botão [ ☰ Menu ] para abrir o Menu Lateral Deslizante (Drawer off-canvas).
     - O Menu Lateral apresenta 4 categorias estruturadas:
       1. Operação & Imóvel (Vistorias do Imóvel, Contratos Assinados).
       2. Financeiro & Pagamentos (Boletos Sicredi Pix, Extrato & Recibos, Pendências & Acordos, Declaração de Quitação Lei 12.007/09, Informe IRPF).
       3. Serviços & Relacionamento (Resolve 360 O.S., Financiamento Corban, Atendimento).
       4. Conta & Aplicativos (Meu Acesso & Senha, PWAs e APKs).
     - Para testar a Autovistoria: toque em "Vistorias de Locação" (ou no card no topo), visualize o imóvel CA2588 (Jardim Tarumã), teste a captura fotográfica com hash SHA-256, o comparador Entrada x Saída e a assinatura pericial touch.

2. APLICATIVO DO CORRETOR:
   • Conta Oficial Apple: corretor.apple@guimaraes.com.br
   • Senha Oficial: Guimaraes@Corretor2026!
   • Conta de Contingência: corretor.plantao@guimaraes.com.br / Guimaraes2026!Corretor
   • Roteiro de Teste:
     - Visualizar showroom de imóveis com fotos em alta resolução.
     - Simular crédito Caixa nas tabelas SAC e PRICE.
     - Testar roleta de distribuição de leads.
```

---

### 7. Distribuição Prévia via Apple TestFlight

Antes da liberação pública mundial na App Store, os aplicativos podem ser instalados imediatamente no iPhone de corretores e clientes convidados através do **Apple TestFlight**:
1. No App Store Connect, acesse a aba **TestFlight**.
2. O build 1.0.0 (1) processado pela Apple ficará disponível automaticamente para **Testes Internos** (até 100 membros da equipe, sem necessidade de revisão da Apple).
3. Para **Testes Externos** (clientes e corretores terceiros, até 10.000 usuários):
   - Adicione o grupo "Corretores Tangará" ou "Inquilinos Piloto".
   - Submeta para a revisão rápida do TestFlight (tempo médio: 2 a 12 horas).
   - Compartilhe o link público do TestFlight ou convide por e-mail.

---

### 8. Instalação Corporativa e Sideloading dos Arquivos `.ipa`

Para aparelhos homologados, tablets institucionais e dispositivos sob gerenciamento de dispositivo móvel (MDM) da imobiliária:
- Os pacotes `.ipa` compilados estão disponibilizados diretamente para download nos seguintes links:
  - **Guimarães Cliente:** `/downloads/GuimaraesCliente.ipa`
  - **Guimarães Corretor:** `/downloads/GuimaraesCorretor.ipa`
  - **Projetos Xcode Completos:** `/downloads/Guimaraes_Projetos_Xcode_iOS.zip`
- Podem ser instalados via Apple Configurator 2, Xcode Devices & Simulators, AltStore ou servidores MDM empresariais.

---

### 9. Evidências Visuais da Interface no iPhone (Homologação em Produção)

As telas abaixo foram capturadas diretamente no ambiente de produção (`guimaraes.kytto.com.br/cliente`) em viewport padrão Apple iPhone (390 x 844 px):

#### 9.1. Menu Lateral Deslizante (Drawer Off-Canvas Categorizado)
![Menu Lateral Deslizante no iPhone](/home/ubuntu/imob-facil/relatorios/iphone_drawer_lateral_aberto.png)

#### 9.2. Barra Moderna de Seções, Chips Horizontais e Autovistoria Direta
![Barra de Seções e Chips de Navegação no iPhone](/home/ubuntu/imob-facil/relatorios/iphone_vistorias_seletor_chips.png)

#### 9.3. Categorias de Serviços, Crédito Corban e Atendimento no Drawer
![Módulos Inferiores do Drawer Lateral no iPhone](/home/ubuntu/imob-facil/relatorios/iphone_drawer_lateral_scrolled.png)

---
