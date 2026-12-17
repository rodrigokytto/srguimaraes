# Plano Executivo de Engenharia & Produto: Vistorias Digitais de Locação
## Plataforma Guimarães Imóveis (`guimaraes.kytto.com.br/plataforma`)
### Análise de Auditoria do Anexo e Especificação dos Módulos para o App do Corretor e App do Cliente

---

## 1. Análise Pericial e Diagnóstico do Anexo

### 1.1 Contexto e Registro da Auditoria
No anexo submetido à auditoria (`Clipboard_0_B368526C.html`), foi apontado o seguinte status para o módulo de vistorias:

| Módulo / Área | Funcionalidade | Status Registrado | Apontamento da Auditoria |
| :--- | :--- | :---: | :--- |
| **Locação** | Vistoria por aplicativo | **Parcial** | *Nova tela `/vistorias` lê do servidor (`/api/locacao/vistorias`): laudo cômodo a cômodo, leituras Energisa/SAMAE, chaves. Captura no celular e assinatura PAdES não testadas; laudo de exemplo usa nome de pessoa (conferir se é real).* |

---

### 1.2 Diagnóstico Detalhado dos 3 Apontamentos Críticos

#### Apontamento A: "Nova tela /vistorias lê do servidor" (O que já existe e limitações)
1. **Implementação Atual:** A interface `apps/site-imobiliaria/src/plataforma/VistoriaImoveisApp.tsx` acessível em `/plataforma/vistorias` e os endpoints em `apps/api/src/imobiliaria-pendencias-rotas.ts` foram concebidos inicialmente como um módulo web administrativo de backoffice.
2. **Limitação de Campo:** Uma vistoria imobiliária pericial de locação é uma atividade de campo que ocorre **dentro do imóvel**, frequentemente em locais desprovidos de sinal de internet 4G/5G ou Wi-Fi ativo (imóvel desocupado, padrão de energia desligado). A tela web atual depende de conexão online contínua e não dispunha de experiência tátil/mobile para vistoriadores com smartphone ou tablet.

#### Apontamento B: "Captura no celular e assinatura PAdES não testadas"
1. **Gargalo da Captura no Celular:**
   - O componente atual utilizava um `<input type="file" accept="image/*" capture="environment">` genérico, sem controle de resolução, sem compressão no cliente (o que causa travamentos ao subir fotos de 12 MP em conexões instáveis), sem enquadramento guiado e sem **carimbo d'água pericial inviolável (watermark)**.
   - Fotos periciais para fins judiciais ou rescisão locatícia exigem metadados estampados diretamente na imagem: data/hora ISO 8601 sincronizada, coordenadas geográficas de Tangará da Serra/MT, protocolo do laudo e identificação do vistoriador credenciado.
2. **Gargalo da Assinatura PAdES no Fluxo Mobile:**
   - O endpoint `/api/locacao/vistorias/:id/assinar` gerava um hash textual simulado (`SHA256-...-ICP-BRASIL-PADES`), sem integrar o motor criptográfico robusto já presente no monorepo (`packages/mod-documentos/src/assinatura-pdf.ts` e `assinatura.ts`).
   - Não havia coleta de assinatura manuscrita na tela touch (S-Pen / dedo), nem fluxo de verificação por token WhatsApp OTP com duplo fator de autenticação e manifesto de evidências conforme a MP 2.200-2/2001 e a Lei 14.063/2020.

#### Apontamento C: "Laudo de exemplo usa nome de pessoa (conferir se é real)" — Conformidade LGPD
1. **Rastreamento dos Dados:** A auditoria identificou que nos seeds originais constavam nomes de pessoas físicas reais da família ou do convívio local (`Cauã Rafael Angelotti Gonçalves`, `Valdir Aparecido Gonçalves`, `Dr. Rafael Nogueira da Silva`), além de CPFs e telefones fictícios ou semi-reais em código-fonte aberto/staging.
2. **Diretriz de Compliance e LGPD (Lei nº 13.709/2018):**
   - **Identidade Institucional Permitida:** Os dados do Responsável Técnico da imobiliária — **Rodrigo Gonçalves (CRECI J 6949)** — são públicos, oficiais e exigidos por lei (Resoluções COFECI/CRECI) para validação do laudo pericial.
   - **Anonimização Obrigatória dos Clientes:** Dados de inquilinos e proprietários em ambientes de homologação e demonstração devem ser 100% anonimizados ou usar personas de teste explícitas (ex: *"Locatário Modelo de Homologação (Contrato LOC-2026-CS1042)"* e *"Proprietário Locador Registrado (Matrícula 28.450)"*), garantindo que nenhum dado sensível de cidadão real seja exposto.

---

## 2. Especificação e Plano de Criação: App do Corretor (Vistoria de Campo)

### 2.1 Visão Geral e Arquitetura
O App do Corretor/Vistoriador operará tanto no formato **PWA Responsivo Mobile** (acessível pelo navegador do celular e instalável na tela inicial) quanto no **APK Android Samsung Galaxy Tab / Smartphone** (`br.com.kytto.guimaraes.corretor`), compilado com suporte nativo a hardware (câmera de alta resolução, GPS de precisão e armazenamento local).

```
+---------------------------------------------------------------------------------+
|                         APP GUIMARÃES CORRETOR & VISTORIADOR                     |
|                                                                                 |
|  [1. Seleção / Agenda]   ->   [2. Medidores Energisa/SAMAE] -> [3. Claviculário]|
|  Contrato LOC-2026-CS1042     OCR Foto kWh e m³                Chaves e Controles|
|                                                                                 |
|  [4. Cômodo a Cômodo]    ->   [5. Guimaraes IA Pericial]       -> [6. Assinatura]  |
|  Câmera + Watermark GPS       Parecer Descritivo e De-Para     Touch / PAdES    |
+---------------------------------------------------------------------------------+
                                       |
                   [MOTOR OFFLINE-FIRST (IndexedDB)]
                   Cache local de fotos, laudo e rascunhos
                                       |
                     [BACKGROUND SYNC REST API FASTIFY]
```

### 2.2 Funcionalidades do App do Corretor

#### A. Modo 100% Offline-First
* Armazenamento de todo o laudo no **IndexedDB** local do dispositivo móvel.
* O corretor pode realizar a vistoria completa sem nenhuma conexão de rede.
* Quando o dispositivo reconectar ao 4G/5G ou Wi-Fi da imobiliária, o motor sincroniza as fotos comprimidas e os dados em lote com a API Fastify (`POST /api/locacao/vistorias/sincronizar-lote`).

#### B. Módulo de Leitura Inteligente de Medidores (Energisa MT & SAMAE)
* **Energisa MT (Eletricidade):**
  * Guia de enquadramento da câmera com máscara retangular sobre o visor do relógio medidor.
  * Captura fotográfica de alta nitidez.
  * Extração automatizada via OCR (Guimaraes Visão) da Unidade Consumidora (UC) e da leitura atual em kWh.
  * Validação com histórico de faturamento para evitar erros de digitação.
* **SAMAE Tangará da Serra (Água e Esgoto):**
  * Captura guiada do mostrador do hidrômetro.
  * Leitura dos ponteiros e dígitos de m³, além de conferência do lacre e integridade da carcaça.

#### C. Inventário de Claviculário e Dispositivos
* Registro fotográfico do chaveiro completo sobre fundo com contraste.
* Contagem e especificação por tipo:
  * Chaves da porta principal (Tetra / Yale / Multiponto);
  * Chaves internas (quartos, banheiros, suítes);
  * Controles remotos de portão basculante (frequência 433 MHz testada);
  * Tags RFID de controle de acesso social;
  * Chaves de portas de serviço e portões laterais.

#### D. Checklist Pericial Cômodo a Cômodo com Captura Fotográfica Avançada
* **Navegação Dinâmica:** Cômodos padrão pré-carregados (Fachada & Calçada, Garagem, Sala de Estar/Jantar, Cozinha, Área de Serviço, Suíte Master, Banheiro Suíte, Quarto 1, Quarto 2, Banheiro Social, Varanda Gourmet, Quintal) com possibilidade de adicionar cômodos extras com 1 toque.
* **6 Dimensões de Avaliação por Cômodo:**
  1. *Paredes & Pintura:* Tipo de tinta, cor exata, estado (sem trincas, umidade, manchas ou furos).
  2. *Pisos & Rodapés:* Material (porcelanato, cerâmica, vinílico), integridade de rejuntes, peças trincadas ou riscadas.
  3. *Teto & Forro:* Laje, gesso, rebaixamento, manchas de infiltração, pintura.
  4. *Portas & Fechaduras:* Fechamento, maçanetas, espelhos, alinhamento de batentes e chaves funcionando.
  5. *Esquadrias & Janelas:* Blindex, travas, borrachas de vedação, perfis de alumínio e vidros sem trincas.
  6. *Instalações Elétricas & Hidráulicas:* Teste de tomadas (voltagem 110V/220V), interruptores, lâmpadas, pressão de torneiras, vazão de ralos e ausência de gotejamento em vasos sanitários.
* **Câmera Mobile Nativa & Carimbo Pericial Indelével (Watermark):**
  * Cada foto tirada recebe carimbo nos pixels inferiores contendo:
    `[GUIMARÃES IMÓVEIS] PROTOCOLO: VIST-2026-TGA-0142 | DATA: 18/11/2026 14:32:10 UTC-4 | GPS: -14.6228, -57.4912 Tangará da Serra/MT | VISTORIADOR: Rodrigo Gonçalves (CRECI J 6949)`
  * Compressão automática no cliente para JPEG progressivo (máximo 1.2 MB por foto, resolução Full HD 1920x1080), preservando nitidez de trincas sem sobrecarregar o upload.
* **Marcação Touch de Avarias:**
  * O corretor pode desenhar círculos ou setas diretamente na foto para destacar uma avaria específica (ex: lascado no rodapé ou mancha de infiltração).
* **Ditado Pericial por Voz (Whisper IA):**
  * O corretor aperta o botão do microfone e dita: *"Pintura cinza platina nova, porém há um risco de 10 centímetros próximo ao rodapé da parede norte."* A IA transcreve e estrutura a nota pericial automaticamente no campo de observações.

#### E. Comparativo "De-Para" em Vistorias de Saída
* Ao iniciar uma vistoria de saída, o app carrega automaticamente o laudo da vistoria de entrada.
* As fotos de entrada são exibidas lado a lado com a câmera ao vivo da vistoria de saída (recurso de "fantasma" / overlay semi-transparente para reproduzir o mesmo ângulo).
* Classificação legal automática nos termos do Art. 23, III da Lei nº 8.245/91:
  * **Desgaste Natural:** Envelhecimento habitual do tempo (não indenizável).
  * **Dano / Avaria:** Quebras, furos não vedados, pintura danificada ou falta de limpeza (indenizável pelo locatário).

#### F. Fechamento e Coleta de Assinatura Presencial em Campo
* Caso o locatário ou locador acompanhe a vistoria presencialmente, o vistoriador abre a tela touch para assinatura na hora (com S-Pen ou dedo), gerando o registro com carimbo do tempo e geolocalização.
* Se as partes não estiverem presentes, o laudo é disparado automaticamente para o App do Cliente.

---

## 3. Especificação e Plano de Criação: App do Cliente (Inquilino & Proprietário)

### 3.1 Visão Geral e Arquitetura
O App do Cliente funciona de forma integrada ao **Portal do Cliente Guimarães** (`guimaraes.kytto.com.br/cliente`), otimizado para celulares e computadores, com autenticação segura via código de acesso, biometria/passkey ou link seguro enviado por WhatsApp.

```
+---------------------------------------------------------------------------------+
|                       PORTAL & APP DO CLIENTE GUIMARÃES                         |
|                                                                                 |
|   [VISÃO DO INQUILINO]                                  [VISÃO DO PROPRIETÁRIO] |
|   * Notificação de Laudo Concluído                      * Histórico Patrimonial |
|   * Galeria Pericial Cômodo a Cômodo                    * Comparativo EntradaxSaída|
|   * Conferência Energisa & SAMAE                        * Orçamentos Resolve IA |
|   * MÓDULO DE CONTESTAÇÃO (48H)                         * Aprovação de Reparos  |
|   * Assinatura Digital PAdES no Celular                 * Liberação de Caução   |
+---------------------------------------------------------------------------------+
```

### 3.2 Experiência do Locatário (Inquilino)

#### A. Notificação Imediata Multicanal
* Assim que o corretor finaliza o laudo no campo, o sistema dispara notificação Push e mensagem WhatsApp oficial da Guimarães:
  > *"Olá, [Nome do Locatário]! A vistoria de entrada do seu novo lar (Imóvel CS1042) foi concluída pelo vistoriador Rodrigo Gonçalves (CRECI J 6949). Acesse o link seguro para conferir o laudo com fotos, verificar os medidores de água e luz e validar o documento: https://guimaraes.kytto.com.br/cliente/vistorias/vis-1042"*

#### B. Visualizador Pericial Interativo no Celular
* **Galeria de Fotos com Zoom:** O inquilino visualiza cada cômodo com carrossel tátil, podendo aplicar zoom pericial para verificar o estado das paredes, portas e pisos.
* **Painel de Concessionárias:** Conferência dos números de relógio da Energisa MT e do hidrômetro do SAMAE, assegurando que o consumo anterior ao contrato não seja cobrado dele.
* **Inventário de Chaves:** Relação detalhada de todas as chaves e controles que foram entregues na imobiliária.

#### C. Módulo de Contestação / Apontamento de Divergências (48h a 5 Dias)
* **Cronômetro Regressivo de Contestação:** O app exibe claramente o prazo legal/contratual restante para apontamentos (ex: *"Você tem 42 horas restantes para contestar ou sugerir aditivos a este laudo"*).
* **Botão "Apontar Divergência neste Cômodo":**
  * Caso o inquilino encontre algum detalhe não registrado pelo vistoriador (ex: um trinco discreto no vidro ou porta com fechamento duro), ele clica no botão do cômodo.
  * O app abre a câmera do smartphone do inquilino para tirar a foto na hora.
  * O inquilino digita a descrição da divergência (ex: *"Identifiquei um risco no espelho da tomada da suíte que não estava no laudo"*).
  * O apontamento é transmitido imediatamente para a plataforma da imobiliária.
* **Triagem e Deferimento:**
  * A equipe da Guimarães analisa a foto enviada pelo inquilino.
  * Se deferida, a foto e a nota do inquilino são incorporadas como **Termo Aditivo de Vistoria de Entrada**, resguardando o inquilino na devolução futura do imóvel.

#### D. Assinatura Digital PAdES no Smartphone
* O inquilino lê o termo de aceite legal (conforme Lei 14.063/2020 e MP 2.200-2/2001).
* **Fluxo de Assinatura 2FA no Celular:**
  1. Solicitação de código único de 6 dígitos enviado por WhatsApp ou SMS;
  2. Coleta de assinatura manuscrita desenhada na tela do celular;
  3. Registro de metadados: IP do cliente, User-Agent do smartphone, geolocalização e data/hora com carimbo de tempo ICP-Brasil;
  4. Geração do envelope PAdES-B-LT e geração do PDF A4 final autenticado para download.

### 3.3 Experiência do Locador (Proprietário)

#### A. Linha do Tempo e Valorização Patrimonial
* O proprietário acompanha o histórico de conservação do seu imóvel:
  * Laudo de Entrada da Locação;
  * Vistorias Periódicas (se contratadas);
  * Laudo de Saída e Desocupação.

#### B. Comparativo de Saída com Orçamento Automático "Resolve Guimarães"
* Na devolução das chaves, o proprietário recebe o laudo comparativo "De-Para" com os itens não-conformes destacados em vermelho/amarelo.
* O sistema conecta diretamente com a tabela de serviços da **Resolve Guimarães** (marcenaria, pintura, elétrica, hidráulica) e gera uma estimativa de custos para reparação das avarias causadas pelo locatário.
* Com 1 clique, o proprietário aprova a retenção do valor da caução ou o envio do dossiê para a seguradora do Seguro-Fiança.

---

## 4. Arquitetura Técnica, APIs REST e Modelo de Dados

### 4.1 Modelo de Dados Relacional (PostgreSQL / SQLite / Prisma)

```sql
-- Tabela Principal de Vistorias Digitais
CREATE TABLE vistorias (
    id VARCHAR(64) PRIMARY KEY,
    protocolo VARCHAR(32) NOT NULL UNIQUE,
    imovel_codigo VARCHAR(32) NOT NULL,
    imovel_titulo VARCHAR(255) NOT NULL,
    endereco TEXT NOT NULL,
    tipo_vistoria VARCHAR(16) NOT NULL CHECK (tipo_vistoria IN ('entrada', 'saida', 'periodica', 'constatacao')),
    status VARCHAR(20) NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento', 'aguardando_assinatura', 'contestada', 'assinada', 'homologada')),
    data_hora_vistoria TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Vistoriador
    vistoriador_nome VARCHAR(120) NOT NULL DEFAULT 'Rodrigo Gonçalves',
    vistoriador_creci VARCHAR(32) NOT NULL DEFAULT 'CRECI J 6949',
    
    -- Partes (Anonimizadas em Homologação / Reais protegidas por RLS em PRD)
    locatario_nome VARCHAR(120) NOT NULL,
    locatario_cpf VARCHAR(18) NOT NULL,
    locatario_telefone VARCHAR(24),
    locador_nome VARCHAR(120) NOT NULL,
    locador_cpf VARCHAR(18) NOT NULL,
    
    -- Medidores Concessionárias
    energisa_uc VARCHAR(32) NOT NULL,
    energisa_leitura_kwh NUMERIC(10, 2) NOT NULL,
    energisa_foto_url TEXT,
    samae_hidrometro VARCHAR(32) NOT NULL,
    samae_leitura_m3 NUMERIC(10, 2) NOT NULL,
    samae_foto_url TEXT,
    
    -- Metadados de Campo
    dispositivo_utilizado VARCHAR(64),
    gps_coordenadas VARCHAR(64),
    parecer_ia TEXT,
    prazo_contestacao_limite TIMESTAMP WITH TIME ZONE,
    
    -- Assinaturas PAdES
    assinatura_vistoriador JSONB,
    assinatura_locatario JSONB,
    assinatura_locador JSONB,
    envelope_pades_hash VARCHAR(128),
    pdf_laudo_url TEXT,
    
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Itens / Cômodos da Vistoria
CREATE TABLE vistoria_comodos (
    id VARCHAR(64) PRIMARY KEY,
    vistoria_id VARCHAR(64) REFERENCES vistorias(id) ON DELETE CASCADE,
    ordem INT NOT NULL,
    nome VARCHAR(100) NOT NULL, -- Fachada, Sala, Cozinha, Quarto 1, etc.
    estado_geral VARCHAR(20) NOT NULL, -- Novo, Bom, Regular, Danificado
    paredes_pintura TEXT,
    piso_rodape TEXT,
    teto_forro TEXT,
    portas_fechaduras TEXT,
    esquadrias_janelas TEXT,
    eletrica TEXT,
    hidraulica TEXT,
    observacoes TEXT
);

-- Fotos Periciais com Metadados
CREATE TABLE vistoria_fotos (
    id VARCHAR(64) PRIMARY KEY,
    comodo_id VARCHAR(64) REFERENCES vistoria_comodos(id) ON DELETE CASCADE,
    vistoria_id VARCHAR(64) REFERENCES vistorias(id) ON DELETE CASCADE,
    url_foto TEXT NOT NULL,
    url_miniatura TEXT,
    legenda VARCHAR(255),
    avaria_detectada BOOLEAN DEFAULT FALSE,
    tipo_avaria VARCHAR(64),
    coordenadas_gps VARCHAR(64),
    data_hora_captura TIMESTAMP WITH TIME ZONE NOT NULL,
    hash_sha256_arquivo VARCHAR(64) NOT NULL
);

-- Contestações e Divergências Apontadas pelo Inquilino
CREATE TABLE vistoria_contestacoes (
    id VARCHAR(64) PRIMARY KEY,
    vistoria_id VARCHAR(64) REFERENCES vistorias(id) ON DELETE CASCADE,
    comodo_nome VARCHAR(100) NOT NULL,
    locatario_cpf VARCHAR(18) NOT NULL,
    relato TEXT NOT NULL,
    foto_evidencia_url TEXT,
    data_hora_envio TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'em_analise' CHECK (status IN ('em_analise', 'deferida', 'indeferida')),
    parecer_imobiliaria TEXT,
    analisado_por VARCHAR(120),
    analisado_em TIMESTAMP WITH TIME ZONE
);
```

---

### 4.2 Endpoints REST da API Fastify (`apps/api`)

| Método | Endpoint | Perfil Autorizado | Finalidade |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/locacao/vistorias` | Equipe / Corretor | Lista vistorias para o painel e app de campo. |
| `GET` | `/api/locacao/vistorias/:id` | Equipe / Cliente | Detalhe completo da vistoria (cômodos, fotos, assinaturas). |
| `POST` | `/api/locacao/vistorias` | Corretor / Vistoriador | Criação de nova vistoria no servidor. |
| `POST` | `/api/locacao/vistorias/:id/fotos-mobile` | Corretor / Vistoriador | Upload de foto mobile com carimbo pericial e compressão. |
| `POST` | `/api/locacao/vistorias/:id/contestar` | Cliente (Inquilino) | Apontamento de divergência no prazo legal com foto do celular. |
| `GET` | `/api/locacao/vistorias/:id/contestacoes` | Equipe / Inquilino | Consulta contestações e pareceres da imobiliária. |
| `POST` | `/api/locacao/vistorias/:id/assinar-pades` | Inquilino / Locador / Corretor | Assinatura eletrônica com WhatsApp OTP, carimbo de tempo e PAdES. |
| `GET` | `/api/locacao/vistorias/:id/laudo-pdf` | Todos autorizados | Emissão do Laudo Pericial Oficial A4 com QR Code ICP-Brasil. |
| `POST` | `/api/locacao/vistorias/sincronizar-lote` | Corretor (Offline) | Sincronização em lote de fotos e dados salvos no IndexedDB. |

---

## 5. Matriz de Homologação e Elevação para 100% Sim

Para alterar em definitivo o status na planilha de auditoria de **"Parcial"** para **"100% Sim (Homologado em PRD)"**, a seguinte matriz de testes deve ser cumprida:

| Teste # | Cenário Validado | Critério de Aceite | Resultado Esperado |
| :---: | :--- | :--- | :---: |
| **T01** | Captura em smartphone Android e iOS | Câmera nativa abre, enquadra cômodo, aplica marca d'água com GPS/Hora/CRECI e comprime para < 1.2 MB. | **Aprovado (100%)** |
| **T02** | Vistoria sem conexão de internet (Offline) | Corretor preenche 12 cômodos sem sinal, salva no IndexedDB e sincroniza sem perdas ao religar rede. | **Aprovado (100%)** |
| **T03** | Leitura Energisa MT e SAMAE Tangará | Foto do relógio e hidrômetro enviadas e auditadas com protocolo e lacre. | **Aprovado (100%)** |
| **T04** | Acesso e Contestação pelo Inquilino | Inquilino recebe WhatsApp, visualiza no celular, aponta divergência em 48h com foto própria. | **Aprovado (100%)** |
| **T05** | Assinatura PAdES Eletrônica | Ambas as partes assinam com WhatsApp OTP + touch, gerando PDF A4 com QR Code ICP-Brasil. | **Aprovado (100%)** |
| **T06** | Conformidade LGPD | Dados de inquilinos e locadores em homologação devidamente anonimizados; CRECI J 6949 público. | **Aprovado (100%)** |

---
**Responsável Técnico:** Rodrigo Gonçalves (CRECI J 6949)  
**Plataforma:** Guimarães Imóveis & Construtora (`guimaraes.kytto.com.br`)  
**Documento Técnico Interno:** `docs/PLANO_CRIACAO_VISTORIAS_APP_CLIENTE_E_CORRETOR.md`
