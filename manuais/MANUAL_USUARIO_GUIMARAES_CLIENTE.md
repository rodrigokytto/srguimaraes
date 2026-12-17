# MANUAL OFICIAL DE UTILIZAÇÃO E PROCEDIMENTOS
## Aplicativo Oficial Guimarães Cliente · Autovistoria IA & Gestão de Locação
**Guimarães Imóveis · Tangará da Serra / MT**  
*Rayanna Rodrigues Casagrande e Cia Ltda · CRECI/MT J 6949 · CNPJ 07.804.150/0001-05*  
*Desenvolvimento e Infraestrutura Tecnológica: Kytto Tecnologia*  
*Versão do Aplicativo: 1.0.0 (Build 1) · Homologação Apple App Store (ID: 6842105168)*  
*Ambiente de Produção (PRD): https://guimaraes.kytto.com.br*

---

## 1. Apresentação e Identidade da Solução

O **Guimarães Cliente** é a aplicação nativa e multiplataforma oficial desenvolvida para modernizar, agilizar e dar segurança jurídica completa a locatários (inquilinos) e locadores (proprietários) da **Guimarães Imóveis** em Tangará da Serra e região.

O aplicativo elimina a necessidade de laudos físicos em papel, pranchetas de vistoria manuscritas e deslocamentos ao cartório para reconhecimento de firma, integrando Inteligência Artificial proprietária para análise visual de conservação, georreferenciamento de precisão (GPS) e criptografia com carimbo de tempo (*timestamp*) inviolável.

### 1.1. Padrão Visual e Experiência do Usuário (UX)
Seguindo as diretrizes oficiais de identidade da Guimarães Imóveis:
- **Cores Oficiais:** Azul Institucional Primário (`#0080A9`), Azul Petróleo Secundário (`#005F7E`), Fundo Claro e Limpo (`#F4F7F8` e `#FFFFFF`), com alta legibilidade e contraste WCAG AAA.
- **Tipografia:** Sistema de fontes sem serifa de alta legibilidade corporativa.
- **Superfícies:** Cards brancos elevados com sombras suaves, eliminando fundos escuros ou elementos visuais poluídos.

![Tela Principal - Guimarães Cliente](/home/ubuntu/imob-facil/manuais/assets/evidencia_aplicativos_guimaraes_hero.png)

---

## 2. Instalação e Primeiro Acesso

O aplicativo foi homologado para atender a todos os dispositivos modernos utilizados pelos clientes:

### 2.1. Instalação no iPhone e iPad (iOS / iPadOS)
- **Apple App Store (Oficial):** Busque por `GuimaraesCliente` na App Store ou acesse a ficha do aplicativo (ID `6842105168`).
- **Apple TestFlight (Acesso Imediato para Equipe e Pilotos):** Disponível para testes internos e prévia de lançamentos via convite direto.
- **Versão PWA Web Nativizada (Safari iOS):** Acesse [https://guimaraes.kytto.com.br/plataforma/cliente-360](https://guimaraes.kytto.com.br/plataforma/cliente-360), toque no botão **Compartilhar** do Safari e selecione **"Adicionar à Tela de Início"**.

### 2.2. Instalação no Android (Tablets e Smartphones)
- **Pacote APK de Distribuição Direta:** Disponível na Central de Aplicativos em [https://guimaraes.kytto.com.br/aplicativos](https://guimaraes.kytto.com.br/aplicativos).
- **Google Chrome PWA:** Ao acessar pelo navegador, toque na notificação inferior *"Adicionar Guimarães Cliente à tela inicial"*.

### 2.3. Permissões de Dispositivo Homologadas
Para garantir o funcionamento pleno das ferramentas periciais, o aplicativo solicita autorização para:
1. **Câmera:** Utilizada para fotografar os cômodos, fechaduras, fiações, pinturas e eventuais avarias.
2. **Localização (GPS):** Utilizada exclusivamente para validar a presença física no imóvel no momento da vistoria.
3. **Fotos / Arquivos:** Utilizada para exportar e salvar o Laudo Pericial em PDF A4 e comprovantes de pagamento.

![Permissões do Dispositivo no iPhone](/home/ubuntu/imob-facil/manuais/assets/print_inst_07_permissoes_camera_gps.png)

---

## 3. Módulo 1: Autovistoria Digital com Inteligência Artificial

A autovistoria permite ao inquilino realizar a conferência detalhada do imóvel no momento da entrada ou entrega das chaves.

### 3.1. Roteiro Passo a Passo de Execução:
1. **Abertura do Chamado de Vistoria:**
   - Faça login com seu e-mail cadastrado e senha.
   - Na tela inicial, toque no card **"Minha Autovistoria Ativa"** (ex: *Imóvel CA2588 - Residencial Tarumã*).
2. **Seleção e Navegação pelos Cômodos:**
   - O aplicativo apresenta o checklist canônico do imóvel: *Sala de Estar, Cozinha, Quarto 1 (Suíte), Quarto 2, Banheiro Social, Área de Serviço e Garagem*.
3. **Captura Fotográfica Guiada por IA:**
   - Aponte a câmera para cada ambiente seguindo as marcações de enquadramento na tela.
   - A Inteligência Artificial analisa o nível de luminosidade, foco e enquadramento em tempo real.
   - O motor de visão computacional gera o **Escore de Conservação Automático** (0 a 100%) para paredes, pisos, esquadrias e louças.
4. **Registro de Avarias Pré-Existentes:**
   - Caso encontre qualquer imperfeição (ex: pintura riscada, furo na parede, azulejo trincado), toque em **"+ Adicionar Avaria"**.
   - Fotografe em ângulo aproximado e selecione a gravidade: *Leve, Moderada ou Crítica*.
   - Adicione descrição por texto ou gravação de áudio explicativo.

![Captura e Análise de Autovistoria IA](/home/ubuntu/imob-facil/manuais/assets/01_cliente_autovistoria_1179x2556.png)

---

## 4. Módulo 2: Comparativo Interativo de Entrada x Saída

Ao término da locação, o aplicativo oferece a tecnologia de **Comparativo Visual Interativo**, eliminando discussões subjetivas entre inquilinos e proprietários.

### 4.1. Como Funciona a Tecnologia do Comparativo:
- **Divisor Dinâmico (Split-Screen Slider):** Na tela do aplicativo, a foto registrada na Entrada do contrato é sobreposta à foto registrada na Saída.
- O usuário desliza o dedo horizontalmente na tela para comparar milimetricamente cada detalhe do imóvel.
- **Diferenciação Inteligente de Desgastes:** O algoritmo classifica automaticamente o que é **Desgaste Natural pelo Tempo** (de responsabilidade legal do proprietário, art. 23, III da Lei 8.245/91) e o que é **Dano Efetivo por Mau Uso** (de responsabilidade de reparo do inquilino).

![Comparativo Interativo Entrada x Saída](/home/ubuntu/imob-facil/manuais/assets/02_cliente_comparativo_1179x2556.png)

### 4.2. Orçamento Instantâneo com a Central Resolve:
Se houver danos a reparar, o aplicativo calcula na hora o valor estimado dos serviços com a rede de técnicos credenciados da **Resolve Soluções Imobiliárias**, permitindo autorizar o desconto na caução ou parcelar o reparo no Pix.

![Gestão de Avarias e Orçamento Resolve](/home/ubuntu/imob-facil/manuais/assets/tablet_03_vistoria_avaria_orcamento_caucao.png)

---

## 5. Módulo 3: Assinatura Digital Touch e Laudo Pericial A4

Ao concluir a conferência de todos os cômodos, o laudo é consolidado para validação jurídica.

### 5.1. Coleta da Assinatura na Tela:
1. Revise o resumo de todos os itens conferidos e fotos anexadas.
2. Na aba **"Assinatura do Laudo"**, assine diretamente com a ponta do dedo ou caneta stylus sobre a tela do smartphone/tablet.
3. Toque no botão verde **"Confirmar e Assinar Laudo"**.

### 5.2. Segurança e Validade Jurídica:
- O aplicativo calcula um código criptográfico único (**Hash SHA-256**) que sela o documento contra qualquer alteração posterior.
- O laudo recebe o carimbo de geolocalização com latitude/longitude e data/hora oficial de Brasília.
- Em conformidade com a **Lei Federal nº 14.063/2020** (Assinaturas Eletrônicas) e a **Lei do Inquilinato (Lei nº 8.245/1991)**.
- O documento final em PDF no padrão A4 oficial fica disponível para download imediato e é enviado automaticamente por e-mail e WhatsApp para o inquilino e proprietário.

![Conciliação e Assinatura Digital](/home/ubuntu/imob-facil/manuais/assets/print_proc_03_conciliacao_pix_caucao.png)

---

## 6. Módulo 4: Gestão Financeira da Locação & Boletos Pix

O inquilino tem acesso transparente à sua conta corrente de aluguel:
- **Segunda Via de Faturas:** Visualize aluguéis em aberto, condomínio, IPTU e seguro fiança.
- **Pagamento Instantâneo via Pix:** Clique em **"Copiar Chave Pix"** ou escaneie o QR Code dinâmico. A confirmação de quitação ocorre em menos de 10 segundos na plataforma.
- **Comprovantes e Declaração de Quitação Anual:** Emissão automática de extratos para fins de imposto de renda e comprovação de endereço.

---

## 7. Melhorias e Inovações Implementadas na Solução

Durante o ciclo de homologação e evolução contínua, foram implementadas as seguintes melhorias técnicas na aplicação:
1. **Modo Offline com Auto-Sync:** Caso o imóvel vistoriado esteja em área com sinal de celular fraco ou sem internet, o aplicativo salva todas as fotos em alta resolução localmente no aparelho e sincroniza tudo em segundo plano assim que detectar conexão Wi-Fi ou 4G/5G.
2. **Compressão Otimizada de Mídia:** Redução de 70% no consumo de franquia de dados móveis sem nenhuma perda de nitidez pericial nas imagens.
3. **Assistente Virtual Guimaraes IA Integrado:** Chat de atendimento inteligente para tirar dúvidas sobre o contrato de locação, prazos de desocupação e regras de conservação do imóvel.
4. **Proteção de Privacidade e LGPD:** Criptografia ponta a ponta de fotos pessoais, garantindo que nenhum documento familiar ou pessoal do inquilino fique exposto publicamente.

---

## 8. Canais de Atendimento e Links Oficiais

- **Central de Aplicativos:** [https://guimaraes.kytto.com.br/aplicativos](https://guimaraes.kytto.com.br/aplicativos)
- **Portal do Cliente:** [https://guimaraes.kytto.com.br/plataforma/cliente-360](https://guimaraes.kytto.com.br/plataforma/cliente-360)
- **Central de Vistorias:** [https://guimaraes.kytto.com.br/plataforma/imoveis](https://guimaraes.kytto.com.br/plataforma/imoveis)
- **Canal Oficial WhatsApp:** +55 (65) 99660-4681
- **Suporte Técnico:** suporte@guimaraes.kytto.com.br / rodrigo.goncalves@kytto.com.br
- **Endereço Sede:** Tangará da Serra / MT
