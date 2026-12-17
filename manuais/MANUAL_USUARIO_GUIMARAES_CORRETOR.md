# MANUAL OFICIAL DE UTILIZAÇÃO E PROCEDIMENTOS
## Aplicativo Oficial Guimarães Corretor · Showroom, Simulador Caixa & Leads
**Guimarães Imóveis · Tangará da Serra / MT**  
*Rayanna Rodrigues Casagrande e Cia Ltda · CRECI/MT J 6949 · CNPJ 07.804.150/0001-05*  
*Desenvolvimento e Infraestrutura Tecnológica: Kytto Tecnologia*  
*Versão do Aplicativo: 1.0.0 (Build 1) · Homologação Apple App Store (ID: 6842108599)*  
*Ambiente de Produção (PRD): https://guimaraes.kytto.com.br*

---

## 1. Apresentação e Identidade da Solução

O **Guimarães Corretor** é o aplicativo corporativo nativo e multiplataforma desenvolvido exclusivamente para corretores de imóveis credenciados, captadores, gerentes de vendas e correspondentes bancários da **Guimarães Imóveis** em Tangará da Serra e região.

O aplicativo centraliza em uma única ferramenta móvel todas as funções essenciais para a alta performance comercial:
1. **Showroom Imobiliário em Alta Resolução:** Acesso instantâneo a todo o acervo ativo de casas, apartamentos, loteamentos e áreas rurais.
2. **Simulador Caixa MCMV / SBPE Oficial:** Simulação de crédito habitacional com regras exatas da Caixa Econômica Federal nas tabelas SAC e PRICE.
3. **Roleta de Leads em Tempo Real:** Distribuição automatizada e transparente de novos contatos qualificados vindos de campanhas do Meta Ads (Facebook/Instagram) e WhatsApp.
4. **Roteirizador de Visitas com Mapa Real:** Traçado inteligente do melhor caminho para visitas em Tangará da Serra com integração ao Waze/Google Maps.
5. **Claviculário Digital com RFID / QR Code:** Controle rigoroso da retirada e devolução de chaves físicas no plantão.

### 1.1. Padrão Visual e Experiência do Usuário (UX)
Seguindo as diretrizes corporativas da Guimarães Imóveis:
- **Cores Oficiais:** Azul Institucional Primário (`#0080A9`), Azul Petróleo Secundário (`#005F7E`), Fundo Claro e Limpo (`#F4F7F8` e `#FFFFFF`), com alta legibilidade e contraste WCAG AAA.
- **Tipografia:** Sistema de fontes sem serifa de alta legibilidade corporativa.
- **Superfícies:** Cards brancos elevados com sombras suaves, eliminando fundos escuros ou elementos visuais poluídos.

![Tela Principal - Guimarães Corretor](/home/ubuntu/imob-facil/manuais/assets/evidencia_aplicativos_guimaraes_corretor.png)

---

## 2. Instalação e Primeiro Acesso

O aplicativo está homologado para utilização no bolso (smartphones) e na mesa de atendimento (tablets):

### 2.1. Instalação no iPhone e iPad (iOS / iPadOS)
- **Apple App Store (Oficial):** Busque por `GuimaraesCorretor` na App Store ou acesse a ficha do aplicativo (ID `6842108599`).
- **Apple TestFlight (Acesso Imediato para Equipe e Pilotos):** Disponível para testes internos e prévia de lançamentos via convite direto.
- **Versão PWA Web Nativizada (Safari iOS):** Acesse [https://guimaraes.kytto.com.br/plataforma/atendimento](https://guimaraes.kytto.com.br/plataforma/atendimento), toque no botão **Compartilhar** do Safari e selecione **"Adicionar à Tela de Início"**.

### 2.2. Instalação em Tablets Samsung Galaxy Tab / Android
- **Pacote APK de Distribuição Direta:** Disponível na Central de Aplicativos em [https://guimaraes.kytto.com.br/aplicativos](https://guimaraes.kytto.com.br/aplicativos).
- **Google Chrome PWA:** Ao acessar pelo tablet no showroom, selecione *"Instalar aplicativo"* para habilitar o modo quiosque/atendimento.

![Instalação em Tablets e Dispositivos Móveis](/home/ubuntu/imob-facil/manuais/assets/print_inst_01_samsung_chrome_prompt.png)

---

## 3. Módulo 1: Showroom Digital & Catálogo Canônico

O Showroom coloca na palma da mão do corretor o inventário imobiliário completo e atualizado em tempo real com o banco de dados de produção.

### 3.1. Navegação e Filtros Especializados por Bairro:
- Navegue pelos bairros mais demandados de Tangará da Serra: *Jardim Tarumã, Centro, Vila Alta, Jardim Shangri-lá, Parque das Gemas, Jardim Europa e Tangará II*.
- Filtre por tipologia (*Casa, Sobrado, Apartamento, Terreno em Condomínio, Imóvel Comercial, Chácara*), faixa de preço, número de quartos e vagas de garagem.
- **Status do Imóvel em Tempo Real:** Sinalização imediata de imóveis *Disponíveis, Reservados, Em Negociação ou Vendidos*, evitando propostas sobrepostas.

### 3.2. Ficha Completa e Compartilhamento com o Cliente:
1. Abra a ficha do imóvel selecionado para visualizar a galeria de fotos em alta resolução, memorial descritivo, metragem de terreno e área construída.
2. Toque no botão **"Compartilhar no WhatsApp"**:
   - O aplicativo gera um link encurtado e personalizado com o nome e telefone do corretor.
   - O cliente recebe um card visual profissional sem expor dados confidenciais do proprietário.

![Showroom Digital e Navegação no Tablet](/home/ubuntu/imob-facil/manuais/assets/tablet_01_acervo_imoveis.png)

---

## 4. Módulo 2: Simulador Habitacional Caixa MCMV & SBPE

O simulador nativo permite calcular o financiamento habitacional do cliente na hora, durante a visita ou na mesa de negociação.

### 4.1. Como Realizar a Simulação Oficial:
1. Na ficha do imóvel ou no menu inferior, toque em **"Simulador Caixa"**.
2. Preencha os parâmetros básicos do comprador:
   - **Renda Bruta Familiar Comprovada (R$);**
   - **Data de Nascimento do Proponente Mais Velho;**
   - **Saldo de FGTS Disponível para Entrada (R$);**
   - **Possui mais de 3 anos de trabalho sob regime do FGTS? (Sim/Não);**
   - **Possui dependentes ou mais de um comprador? (Sim/Não).**
3. **Escolha da Linha de Financiamento:**
   - **Programa Minha Casa Minha Vida (MCMV):** O sistema enquadra automaticamente na Faixa 1, 2 ou 3 e calcula o valor do **subsídio governamental a fundo perdido**.
   - **SBPE (Crédito Imobiliário Convencional):** Taxa de balcão ou bonificada para imóveis de médio e alto padrão.
4. **Comparativo Instantâneo entre Tabelas de Amortização:**
   - **Tabela SAC (Sistema de Amortização Constante):** Apresenta a primeira parcela (maior) e a última parcela (menor), demonstrando a redução contínua de juros.
   - **Tabela PRICE:** Apresenta parcelas lineares e fixas para clientes que preferem previsibilidade orçamentária.
5. **Geração do Espelho de Simulação em PDF:**
   - Toque em **"Gerar Proposta em PDF"** para criar um documento timbrado com a simulação detalhada para envio instantâneo ao WhatsApp do cliente.

![Simulador de Financiamento Caixa](/home/ubuntu/imob-facil/manuais/assets/03_corretor_showroom_1179x2556.png)

---

## 5. Módulo 3: Roleta de Leads em Tempo Real & Guimaraes IA

A Roleta de Leads garante a distribuição justa, transparente e veloz das oportunidades geradas pelo marketing digital.

### 5.1. Ciclo de Vida do Lead na Roleta:
1. **Entrada do Lead:** Um potencial comprador cadastra-se em um anúncio do Instagram/Facebook ou envia mensagem no WhatsApp oficial da Guimarães Imóveis.
2. **Triagem Automática pelo Guimaraes IA:**
   - A inteligência artificial acolhe o cliente imediatamente, sem fila de espera.
   - Realiza a qualificação no padrão **BANT (Orçamento, Autoridade, Necessidade e Tempo)**.
   - Identifica o imóvel de interesse ou perfil de busca em Tangará da Serra.
3. **Distribuição na Roleta para o Corretor de Plantão:**
   - O aplicativo do corretor da vez emite uma notificação sonora com o card do lead.
   - O corretor tem um cronômetro de atendimento (**SLA de 5 minutos**) para aceitar o lead.
   - Se o corretor aceitar, o histórico completo da conversa do Guimaraes IA é transferido para o seu WhatsApp corporativo.
   - Caso o corretor não responda no prazo, a roleta gira automaticamente para o próximo profissional da fila.

![Roleta de Leads e Atendimento Inteligente](/home/ubuntu/imob-facil/manuais/assets/04_corretor_roleta_1179x2556.png)

---

## 6. Módulo 4: Roteirizador Inteligente & Claviculário Digital

Para otimizar o tempo em campo e garantir a segurança das chaves do acervo:

### 6.1. Roteirizador de Visitas em Tangará da Serra:
- Selecione 2 ou mais imóveis que o cliente deseja visitar no mesmo dia.
- O aplicativo calcula a rota mais rápida considerando o trânsito e as vias asfaltadas de Tangará da Serra.
- Toque em **"Navegar com Waze / Google Maps"** para abrir o GPS com as coordenadas exatas do portão do imóvel.
- **Check-in no Imóvel:** Ao chegar no local, o GPS registra a presença do corretor e envia um alerta de visita iniciada para o sistema de gestão.

![Roteirizador de Visitas em Tangará da Serra](/home/ubuntu/imob-facil/manuais/assets/tablet_04_roteirizador_tangara.png)

### 6.2. Claviculário Digital de Chaves:
- No plantão de vendas, cada chaveiro possui um selo com código RFID ou QR Code inviolável.
- Ao retirar a chave para uma visita, o corretor aponta a câmera do aplicativo para o código da chave.
- O sistema registra automaticamente: *Corretor Responsável, Data/Hora da Saída, Imóvel de Destino e Previsão de Devolução*.
- Ao retornar, basta aproximar a chave do leitor para registrar a baixa, eliminando perdas de chaves e desencontros entre corretores.

![Claviculário Digital com RFID](/home/ubuntu/imob-facil/manuais/assets/print_proc_01_claviculario_rfid.png)

---

## 7. Módulo 5: Gestão de Propostas e Comissões

O corretor acompanha toda a esteira do fechamento comercial na tela do celular:
- **Envio de Proposta Digital:** Preencha os termos negociados com o comprador (valor ofertado, entrada, prazo e eventuais permutas) e colha a assinatura digital do proponente.
- **Acompanhamento com o Proprietário:** O proprietário recebe a notificação para aprovar, recusar ou enviar contraproposta em menos de 1 hora.
- **Esteira de Financiamento Bancário:** Monitore cada etapa da aprovação na Caixa: *Análise de Documentação ➔ Avaliação de Engenharia ➔ Emissão do Contrato ➔ Registro em Cartório*.
- **Extrato de Comissões e Repasses:** Visualize com total clareza as comissões a receber por venda ou intermediação de locação com recibo automático.

---

## 8. Melhorias e Inovações Técnicas Incorporadas

Nesta versão homologada e em produção, foram implementadas as seguintes melhorias:
1. **Modo Apresentação (Blindagem de Dados):** Ao mostrar a tela do aplicativo para um cliente durante um atendimento presencial, o corretor pode acionar o *Modo Apresentação*, que oculta comissões, margens de negociação e telefones particulares de proprietários.
2. **Proteção Anti-Bloqueio WhatsApp (WAHA Meta):** Fila de disparos de mensagens com espaçamento humanizado para evitar que números corporativos sofram bloqueios da Meta.
3. **Sincronização em Tempo Real via WebSockets:** Atualização instantânea da roleta de leads e status de imóveis sem necessidade de recarregar a tela.
4. **Segurança Corporativa:** Sessão segura com encerramento automático após inatividade e controle de permissões por perfil (Corretor, Gerente, Diretor).

---

## 9. Canais de Suporte e Contatos Oficiais

- **Central de Aplicativos:** [https://guimaraes.kytto.com.br/aplicativos](https://guimaraes.kytto.com.br/aplicativos)
- **Central de Atendimento e Roleta:** [https://guimaraes.kytto.com.br/plataforma/atendimento](https://guimaraes.kytto.com.br/plataforma/atendimento)
- **Painel de Imóveis:** [https://guimaraes.kytto.com.br/plataforma/imoveis](https://guimaraes.kytto.com.br/plataforma/imoveis)
- **Canal Interno de Suporte ao Corretor:** +55 (65) 99660-4681
- **Gerência Comercial e Suporte Técnico:** rodrigo.goncalves@kytto.com.br / suporte@guimaraes.kytto.com.br
- **Endereço Sede:** Tangará da Serra / MT
