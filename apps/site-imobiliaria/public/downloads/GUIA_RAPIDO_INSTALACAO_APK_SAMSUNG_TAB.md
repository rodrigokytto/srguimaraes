# GUIA RÁPIDO DE INSTALAÇÃO — APP CASA NOVA CAMPO v5.4.0
## Aplicativo Oficial para Tablets Samsung Galaxy (One UI / Android 8.0 a 14) e Smartphones
**Plataforma Integrada:** Casa Nova Imóveis & Ecossistema de Campo Mobile  
**Data da Build:** 02/12/2026 | **Versão Homologada:** 5.4.0 (Código 50400)  
**Pacote Android (applicationId):** `br.com.kytto.casanova.campo`  
**Arquivo APK Oficial:** `CasaNovaCampoTablet_v5.4.0.apk`  
**URL do Portal de Downloads:** `https://casanova.kytto.com.br/downloads/`  

---

## 1. ESPECIFICAÇÕES E INTEGRIDADE CRIPTOGRÁFICA DO APK

Antes de iniciar a instalação no tablet Samsung Galaxy Tab ou smartphone, confirme a integridade do arquivo através dos dados técnicos auditados pela equipe de QA:

| Parâmetro Técnico | Especificação Oficial |
| :--- | :--- |
| **Nome do Arquivo** | `CasaNovaCampoTablet_v5.4.0.apk` |
| **Package ID (`applicationId`)** | `br.com.kytto.casanova.campo` |
| **Versão e Código** | `5.4.0` (Código de Versão: `50400`) |
| **Tamanho do Arquivo** | `37.732` (`36.8 KB`) |
| **Digest SHA-256** | `bbc32aed391bbbdadc0f8578ddbf0b887f4eed55156563eb4b717a15c27620a5` |
| **Certificado Digital SHA-256** | `e7a59e4c9db8e7be07b64f72453685cf73745e24af33d0f16e5b304e0c466f7d` |
| **Compatibilidade de Sistema** | Android 8.0 (Oreo / API 26) até Android 14 (API 34) |
| **Banco de Dados Local** | IndexedDB (`imob-facil-campo`) — Persistência offline garantida |
| **Endpoints em Nuvem** | `https://casanova.kytto.com.br/painel/entrar` e `/api/imobiliaria/app-campo/sincronizar` |

---

## 2. PASSO A PASSO PARA INSTALAÇÃO NO TABLET SAMSUNG GALAXY

### Passo 1: Download do APK Oficial
1. Abra o navegador **Google Chrome** ou **Samsung Internet** no seu tablet Samsung Galaxy Tab.
2. Acesse o endereço oficial de downloads:
   **`https://casanova.kytto.com.br/downloads/`**
3. Localize o aplicativo **Casa Nova Campo (v5.4.0)** e toque em **"Baixar APK"**, ou acesse diretamente:
   `https://casanova.kytto.com.br/downloads/CasaNovaCampoTablet_v5.4.0.apk`
4. Se o navegador exibir o aviso padrão *"O arquivo pode ser nocivo. Deseja manter CasaNovaCampoTablet_v5.4.0.apk mesmo assim?"*, toque em **Fazer download mesmo assim**.

### Passo 2: Autorizar a Instalação de Fontes Desconhecidas
Por se tratar de um aplicativo corporativo interno (distribuição privada sem passar pela Google Play Store comercial):
1. Ao término do download, toque em **Abrir** na notificação ou abra o aplicativo nativo **Meus Arquivos** (pasta *Downloads*).
2. Toque sobre o arquivo `CasaNovaCampoTablet_v5.4.0.apk`.
3. Se for a primeira vez que você instala um app por esse navegador/gerenciador, o Android exibirá: *"Para sua segurança, o smartphone não tem permissão para instalar apps desconhecidos desta fonte."*
4. Toque em **Configurações**.
5. Ative a chave seletora **Permitir desta fonte** (ao lado do Chrome ou Meus Arquivos).
6. Toque no botão de retorno (voltar) e toque em **Instalar**.

### Passo 3: Concessão de Permissões Operacionais
Ao abrir o app **Casa Nova Campo** pela primeira vez:
1. **Permissão de Localização (GPS):** Toque em **"Durante o uso do app"** (obrigatório para que o check-in pericial capture as coordenadas geográficas reais em Tangará da Serra).
2. **Permissão de Câmera:** Toque em **"Durante o uso do app"** (necessário para fotos de vistoria e registro de avarias).

---

## 3. CREDENCIAIS HOMOLOGADAS PARA TESTES E OPERAÇÃO (RBAC)

O sistema conta com 3 perfis operacionais segregados com senha padrão corporativa **`(solicite ao administrador)`**:

| Perfil de Acesso | Usuário / E-mail | Senha Padrão | Escopo de Acesso no Tablet |
| :--- | :--- | :---: | :--- |
| **👑 Administrador CNI (Total)** | `fichasedocumentos.cni@gmail.com`<br>*(ou alias `fichasedocumentos.cni`)* | `(solicite ao administrador)` | Acesso total e irrestrito: Rota, Vistoria, Captação, Simulador, Clientes e painel gerencial de **Equipe / Auditoria**. |
| **🏡 Corretor de Campo** | `corretor@casanova.com.br` | `(solicite ao administrador)` | Rotas, visitas, formulário de captação, simulação habitacional Caixa e cadastro de clientes com LGPD. |
| **📋 Vistoriador Pericial** | `vistoriador@casanova.com.br` | `(solicite ao administrador)` | Focado em vistorias de entrada e saída, check-in GPS real e fotos periciais. Abas comerciais restritas. |

*Dica de Produtividade:* Na tela de login do aplicativo, há **botões de atalho rápido** que preenchem automaticamente o usuário e a senha de cada perfil para testes de homologação imediatos.

---

## 4. OPERAÇÃO EM CAMPO E MODO OFFLINE (ÁREA RURAL / SEM SINAL)

### 4.1. Trabalhando sem Conexão de Internet
Em áreas de Tangará da Serra ou zona rural onde não houver sinal 4G/5G:
1. Abra o app normalmente.
2. Na tela de login, toque no botão:  
   **`[📱 Continuar trabalhando offline no tablet]`**
3. O aplicativo exibirá o banner informativo de **Modo Offline Ativo** no topo da tela.
4. Você pode registrar check-ins GPS, realizar vistorias completas, cadastrar captações e fichas de clientes normalmente. Todos os registros ficam armazenados com segurança no banco de dados local **IndexedDB** do tablet.
5. Os contadores no rodapé indicarão a quantidade exata de itens pendentes na fila (ex: *"3 pendentes"*).

### 4.2. Sincronização com a Nuvem (Cloud Run)
Assim que o tablet conectar ao Wi-Fi da imobiliária ou sinal de dados móveis:
1. O selo de status no cabeçalho indicará: **"● Plataforma conectada"**.
2. Toque no botão **"Sincronizar"** na barra de status superior.
3. O aplicativo enviará automaticamente o lote completo de registros pendentes para o servidor em nuvem (`https://casanova.kytto.com.br/api/imobiliaria/app-campo/sincronizar`).
4. Ao receber a confirmação de gravação do servidor, a fila local será esvaziada e o aplicativo exibirá o feedback:  
   **"Sincronização concluída: registros enviados com sucesso"** e o contador passará a exibir **"Tudo sincronizado"**.

---

## 5. SUPORTE TÉCNICO E CONTATO

Em caso de dúvidas na instalação, atualização do aplicativo ou configuração em novos dispositivos da imobiliária:
- **Central de Engenharia Mobile:** Kytto Soluções Tecnológicas
- **Responsável Técnico / DPO:** Rodrigo Ribeiro Gonçalves
- **Portal de Produção:** `https://casanova.kytto.com.br`
- **Ambiente GCP:** Cloud Run `casanova-teste`
