---
title: "Solução de Campo para Tablet Android v4.0\nCorretor e Gestor de Campo"
subtitle: "Manual Operacional, Guia do Usuário e Plano de Homologação em Campo"
super_title: "MANUAL OPERACIONAL E HOMOLOGAÇÃO DE CAMPO"
version: "4.0"
organization: "Casa Nova Negócios Imobiliários Ltda."
platform: "Plataforma Imob Fácil / Casa Nova Imóveis"
department: "Diretoria de Operações e Vendas de Campo"
author: "Equipe de Engenharia Mobile & Produto — Plataforma Imob Fácil"
reviewer: "Gestor de Vendas & Operações de Campo — Casa Nova Imóveis"
approver: "Diretoria de Tecnologia & Operações — Casa Nova Imóveis"
emission_date: "24/11/2026"
validity: "24/11/2027"
system_url: "imobfacil.casanovaimoveis.com.br/campo/tablet"
classification: "Uso Interno e Operacional em Campo"
location_year: "Tangará da Serra — MT · 2026"
system_short: "Casa Nova Campo Tablet"
module: "Corretor e Gestor de Campo Mobile (APK Android v4.0)"
manual_type: "Manual Operacional e Técnico de Homologação"
synopsis: "Guia completo de operação móvel em tablets Android com suporte 100% offline, visualização mestre-detalhe, modo sol forte de alto contraste para o clima de Mato Grosso, simulações financeiras Caixa SAC/PRICE, garantias de locação (Lei 8.245/91), vistorias com fotos e laudo pericial, assinatura digital na tela (touch/stylus) e central de sincronização resiliente."
---

# PARTE I — VISÃO GERAL E ARQUITETURA DA SOLUÇÃO

## 1. Apresentação da Solução Tablet v4.0

A solução **Casa Nova Corretor e Gestor de Campo v4.0** foi concebida para atender à realidade operacional dos profissionais do mercado imobiliário em **Tangará da Serra e região do Médio-Norte de Mato Grosso**.

O trabalho de campo imobiliário — que engloba visitas a imóveis urbanos, plantões em loteamentos e glebas em expansão territorial, vistorias técnicas minuciosas de locação e atendimento presencial a clientes compradores — exige ferramentas robustas, ágeis e independentes de conectividade contínua à internet.

::: callout-blue
**Independência de Conexão (100% Offline-First):**
O aplicativo armazena todos os cadastros, propostas, checklists de vistoria, assinaturas na tela e simulações financeiras na memória criptografada local do tablet. Assim que o tablet identifica conectividade (Wi-Fi da imobiliária ou rede móvel 4G/5G), todos os dados são sincronizados de forma transparente e ordenada com os servidores centrais.
:::

### 1.1 Principais Características Técnicas e Funcionais

1. **Pacote APK Nativo Android v4.0:** Compilado e assinado com chave criptográfica RSA 2048 bits específica para Tangará da Serra/MT, otimizado para a linha **Samsung Galaxy Tab** (Active, S9/S8/S7 e A9+).
2. **Interface Otimizada para Tablet (Split-View):** Layout em duas colunas sincronizadas (painel mestre de navegação e busca à esquerda, painel de detalhes e execução de tarefas à direita) em proporções 60/40 ou 50/50.
3. **Modo Sol Forte MT (Alto Contraste):** Tema visual de alta legibilidade desenvolvido para ambientes externos com incidência solar intensa, elevando o contraste de textos, contornos e tabelas para evitar reflexos na tela.
4. **Entrada por Caneta Stylus e Toque Amplo:** Alvos de toque generosos (mínimo de 48x48 dp), campos com feedback háptico e canvas de assinatura digital de alta resolução com sensibilidade a pressão e canetas stylus ativas/passivas (S-Pen e similares).
5. **Motor Matemático Offline Integrado:** Cálculo exato de amortização de crédito imobiliário Caixa Econômica Federal (Sistemas SAC e PRICE), economia real de juros, garantias locatícias com teto de caução (Lei do Inquilinato nº 8.245/91) e cálculo de distância geodésica Haversine para check-in.

::: flowchart
- Instalação do APK v4.0 | Tablet Samsung Galaxy Tab com permissões de GPS e armazenamento
- Abertura no Campo | Detecção automática de sinal e ativação do modo offline resiliente
- Execução dos Módulos | Visita, Captação, Vistoria, Assinatura Digital e Simulação Caixa
- [FINAL] Sincronização Automática | Upload transparente dos laudos, fotos e propostas para a nuvem
:::

---

# PARTE II — ESPECIFICAÇÕES DO DISPOSITIVO E INSTALAÇÃO

## 2. Requisitos de Hardware e Instalação do APK

A tabela abaixo estabelece as diretrizes de hardware recomendadas para a melhor experiência em campo:

| Componente | Requisito Mínimo | Recomendado (Homologado) |
| :--- | :--- | :--- |
| **Modelo Tablet** | Android Tablet 10 polegadas | Samsung Galaxy Tab S9 FE / Active 4 Pro / A9+ |
| **Sistema Operacional** | Android 8.0 (Oreo / API 26) | Android 13 ou Android 14 (One UI 5/6) |
| **Memória RAM** | 4 GB | 6 GB ou 8 GB |
| **Armazenamento** | 32 GB livres | 64 GB ou 128 GB (fotos de vistorias em alta definição) |
| **Conectividade** | Wi-Fi 802.11ac + GPS dedicado | Wi-Fi + 4G/5G LTE + GPS/GLONASS/Galileo |
| **Stylus / Caneta** | Toque capacitivo padrão | Caneta S-Pen ativa ou stylus com ponta fina |
| **Proteção Física** | Capa com suporte de apoio | Capa emborrachada reforçada anti-queda e película fosca anti-reflexo |

::: callout-orange
**Película Anti-Reflexo e Capa de Campo:**
Para corretores e gestores que atuam diretamente em plantões de loteamentos sob sol intenso de Tangará da Serra, recomenda-se a aplicação de película fosca anti-reflexo (matte) para máxima eficiência visual combinada com o **Modo Sol Forte MT**.
:::

::: pop code="POP-01" title="Instalação e Primeiro Acesso do APK v4.0 no Tablet" role="Corretor de Imóveis ou Gestor de Campo" pre="Tablet carregado (mínimo 50%), acesso ao arquivo APK ou portal da imobiliária"
1. Conecte o tablet à rede Wi-Fi da imobiliária Casa Nova ou ative os dados móveis.
2. Acesse pelo navegador do tablet o link: `https://imobfacil.casanovaimoveis.com.br/downloads/CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk`.
3. Ao concluir o download, toque na notificação do arquivo baixado ou abra a pasta **Downloads**.
4. Se o Android solicitar permissão para instalar aplicativos de fontes desconhecidas para o navegador ou gerenciador de arquivos, toque em **Configurações** e ative a opção **Permitir desta fonte**.
5. Toque em **Instalar** e aguarde a conclusão do processo.
6. Abra o aplicativo **Casa Nova Campo**, conceda a permissão de **Localização (Durante o uso do app)** para validação de check-in GPS e permissão de **Câmera/Armazenamento** para fotos de vistoria.
7. Efetue a primeira carga de dados enquanto conectado para inicializar a base local de imóveis, loteamentos e rotas de Tangará da Serra.
outcome: Aplicativo v4.0 instalado com ícone corporativo na tela inicial e banco local offline 100% abastecido.
:::

---

# PARTE III — GUIA OPERACIONAL DOS MÓDULOS DE CAMPO

## 3. Módulo 1: Agenda e Visitas com Check-in Georreferenciado

O módulo de visitas foi desenvolvido para organizar a rotina diária do corretor em Tangará da Serra, permitindo roteirização inteligente e comprovação presencial da visita por meio de coordenadas GPS.

::: callout-blue
**Regra de Check-in GPS (< 150 metros):**
Para garantir a integridade dos atendimentos e respaldar a atuação do corretor perante o cliente e o proprietário, o check-in presencial compara as coordenadas do tablet com as coordenadas cadastradas do imóvel utilizando a fórmula de Haversine. Caso o corretor esteja a uma distância superior a 150 metros, o app exibe uma advertência de distância e registra a ocorrência como visita remota ou justificada.
:::

### 3.1 Procedimento de Visita em Campo

::: pop code="POP-02" title="Execução de Visita com Check-in GPS e Navegação" role="Corretor de Campo" pre="Agenda carregada no tablet com visitas do dia"
1. No menu superior ou lateral do tablet, selecione o módulo **Agenda & Visitas**.
2. Na lista à esquerda (painel mestre), localize a visita agendada (ex.: Visita às 09:30 no Jardim Europa).
3. Toque na visita desejada. No painel de detalhes à direita, revise as informações do cliente, telefone, perfil de interesse e endereço do imóvel.
4. Para deslocamento, toque no botão **Abrir no Waze** ou **Abrir no Google Maps**. O tablet abre o aplicativo de navegação com as coordenadas exatas do imóvel.
5. Ao chegar ao local da visita com o cliente, retorne ao app e toque em **Realizar Check-in GPS**.
6. O sistema captura a latitude, longitude e precisão do tablet. Estando dentro do raio de 150m, o status da visita é atualizado imediatamente para **Concluída com Sucesso**.
7. Após o encerramento do atendimento, registre no campo de observações as impressões do cliente (ex.: "Gostou do espaço gourmet, solicitou simulação Caixa").
outcome: Registro georreferenciado da visita gravado na memória local e enfileirado para sincronização com o CRM central.
:::

---

## 4. Módulo 2: Captação Móvel de Imóveis e Loteamentos

A captação de novos imóveis e loteamentos em Tangará da Serra pode ser realizada inteiramente no local, mesmo em áreas sem sinal de operadora móvel.

### 4.1 Campos de Cadastro e Zoneamento LC 317

O formulário de captação para tablet organiza os dados de maneira estruturada:
- **Dados do Proprietário:** Nome completo, CPF/CNPJ, telefone WhatsApp, e-mail e autorização de venda/locação.
- **Tipologia e Finalidade:** Venda, Locação ou Venda/Locação simultânea; Residencial, Comercial, Terreno ou Rural.
- **Localização Tangará da Serra:** Bairro oficial, endereço, número, CEP e coordenadas geográficas colhidas via sensor do tablet.
- **Zoneamento Urbano LC 317:** Enquadramento automático com base no bairro selecionado (Zonas Z1, Z2, Z3, Z4, ZC, ZI e ZE), exibindo taxa de ocupação máxima, coeficiente de aproveitamento e recuos obrigatórios.
- **Valores e Condições:** Preço pedido, comissão pactuada (6% padrão CRECI-MT), aceita financiamento Caixa, aceita permuta ou veículo na negociação.

::: callout-green
**Dica de Produtividade:**
Utilize o botão **Capturar Posição Atual** enquanto estiver no portão do imóvel ou no marco topográfico do lote. O aplicativo preenche latitude e longitude com alta precisão, evitando erros de digitação de coordenadas.
:::

---

## 5. Módulo 3: Vistoria Técnica Digital & Laudo A4

A vistoria de entrada ou saída de imóveis locados é um dos processos mais sensíveis da administração imobiliária. O módulo de vistoria para tablet substitui pranchetas de papel por um fluxo digital intuitivo com geração de laudo pericial.

::: flowchart
- Início da Vistoria | Seleção do imóvel e identificação das partes (Locador, Locatário e Vistoriador)
- Checklist por Cômodo | Avaliação de pintura, piso, portas, elétrica, hidráulica e louças
- Apontamento de Avarias | Registro descritivo detalhado com fotografia comprobatória
- [FINAL] Emissão do Laudo A4 | Consolidação pericial e preparação para coleta de assinaturas
:::

### 5.1 Critérios de Avaliação Técnica

Para cada ambiente inspecionado (Sala, Quartos, Cozinha, Banheiros, Área Externa, Garagem), o avaliador classifica os itens com as seguintes opções:
- **Novo:** Item sem uso anterior, estado impecável de entrega de construtora.
- **Bom:** Item em perfeito estado funcional e estético, sem avarias perceptíveis.
- **Regular:** Item com marcas naturais de uso, sem comprometimento de funcionamento.
- **Ruim / Danificado:** Item quebrado, manchado, vazando ou com avaria evidente (obrigatoriedade de foto comprobatória e descrição detalhada).

---

## 6. Módulo 4: Assinatura Digital Touch & Stylus na Tela

A coleta de assinaturas em campo segue rigorosamente os preceitos do **Artigo 10, §2º da Medida Provisória nº 2.200-2/2001** e da **Lei Federal nº 14.063/2020** (Assinatura Eletrônica Avançada).

::: callout-orange
**Validade Jurídica e Rastreabilidade Criptográfica:**
Ao colher a assinatura na tela do tablet, o aplicativo gera instantaneamente um **Hash Criptográfico SHA-256** do traçado vetorial, associando-o ao carimbo de data/hora (timestamp), coordenadas geográficas GPS do momento da assinatura e endereço IP do dispositivo. Este pacote de evidências é incorporado ao rodapé do laudo de vistoria e do termo de autorização.
:::

::: pop code="POP-03" title="Coleta de Assinatura na Tela com Caneta Stylus ou Toque" role="Vistoriador ou Corretor de Imóveis" pre="Checklist de vistoria concluído ou termo de visita preenchido"
1. No tablet, acesse a aba **Assinatura Digital**.
2. Selecione a parte que irá assinar: **Inquilino / Comprador**, **Proprietário / Vendedor** ou **Corretor Responsável**.
3. Verifique o nome completo e documento (CPF/RG) preenchido no cabeçalho da seção.
4. Apresente o resumo do documento ao signatário para conferência.
5. Peça para o signatário assinar dentro do campo demarcado na tela utilizando a caneta **S-Pen (Stylus)** ou o dedo indicador.
6. Caso ocorra erro ou traço inadequado, utilize o botão **Limpar Assinatura** e colete novamente.
7. Toque no botão verde **Salvar Assinatura & Gerar Hash SHA-256**.
8. O aplicativo exibe a chave de autenticidade (ex.: `a7f9c2...3d81`) e anexa a rubrica ao documento pericial.
outcome: Termo assinado eletronicamente com respaldo legal, sem necessidade de impressão em papel.
:::

---

## 7. Módulo 5: Simulador Financeiro Offline (Caixa SAC/PRICE e Locação)

O simulador financeiro do aplicativo opera com regras matemáticas bancárias oficiais, permitindo ao corretor demonstrar em tempo real a viabilidade de aquisição ao cliente no próprio plantão de vendas.

### 7.1 Comparativo Oficial entre os Sistemas SAC e PRICE

A tabela a seguir resume as principais diferenças operacionais entre os dois sistemas de amortização suportados:

| Característica | Sistema SAC (Amortização Constante) | Tabela PRICE (Prestações Fixas) |
| :--- | :--- | :--- |
| **Comportamento da Parcela** | Decrescente (primeira maior, última menor) | Constante ao longo de todo o contrato |
| **Composição da Parcela** | Amortização fixa mensal + juros sobre saldo devedor | Amortização crescente + juros decrescentes |
| **Total de Juros Pagos** | Menor volume total de juros desembolsados | Maior volume total de juros ao término |
| **Renda Mínima Exigida** | Mais alta (calculada sobre a 1ª parcela) | Mais baixa (calculada sobre a parcela fixa) |
| **Perfil Típico de Cliente** | Investidor, servidor público e renda com folga | Jovem casal, autônomos ou limite de comprometimento de renda |

::: pop code="POP-04" title="Simulação de Financiamento Caixa SAC vs. PRICE no Tablet" role="Corretor de Vendas" pre="Cliente em atendimento informando valor do imóvel e renda familiar"
1. No menu do tablet, selecione o módulo **Simulador Financeiro**.
2. Insira o **Valor do Imóvel** (ex.: R$ 380.000,00 no Parque das Mansões).
3. Insira o **Valor da Entrada** (mínimo de 20%, ex.: R$ 76.000,00) ou valor do FGTS a ser utilizado.
4. O sistema calcula automaticamente o saldo a financiar (R$ 304.000,00).
5. Defina o **Prazo em Meses** (ex.: 360 ou 420 meses) e a **Taxa de Juros Anual** (ex.: 9,5% a.a. Caixa SBPE ou Minha Casa Minha Vida).
6. Toque no botão **Calcular Simulação**.
7. O aplicativo gera instantaneamente o comparativo lado a lado:
   - **Tabela SAC:** Valor da 1ª parcela, valor da última parcela e custo total de juros.
   - **Tabela PRICE:** Valor da parcela fixa mensal e custo total de juros.
   - **Diferença de Economia:** Exibe em destaque verde a economia em reais ao optar pelo sistema SAC (ex.: Economia de R$ 42.150,00).
8. Toque em **Compartilhar Resumo** para gerar imagem ou PDF formatado para envio direto via WhatsApp ao cliente.
outcome: Simulação detalhada apresentada com clareza visual, acelerando o fechamento da proposta de compra.
:::

### 7.2 Garantias Locatícias e Caução (Art. 38, §2º da Lei 8.245/91)

No modo de simulação para locação de imóveis, o motor matemático aplica as restrições estritas da legislação imobiliária brasileira:

::: callout-orange
**Proibição de Dupla Garantia e Limite de Caução:**
O Artigo 37, parágrafo único, veda expressamente exigir mais de uma modalidade de garantia num mesmo contrato de locação (nulidade de pleno direito). O Artigo 38, §2º, estipula que a caução em dinheiro não poderá exceder o equivalente a **três meses de aluguel**. O simulador valida automaticamente o valor digitado e bloqueia qualquer proposta que infrinja este teto legal.
:::

---

## 8. Módulo 6: Gestão da Equipe de Campo e Plantões em Loteamentos

O perfil de **Gestor de Campo** dispõe de uma interface gerencial dedicada para distribuição de escalas e acompanhamento de equipes em loteamentos de Tangará da Serra (ex.: Loteamento Buritis, Morada do Sol, Jardim Valência e Tangará II).

### 8.1 Funcionalidades da Gestão de Campo

- **Visão Geral dos Plantões:** Mapa de calor de atendimento, número de corretores ativos por estande e fila de atendimento presencial (roleta de leads de balcão).
- **Alocação de Corretores:** Transferência rápida de corretores entre plantões para suprir picos de movimento em lançamentos de fins de semana.
- **Painel de Metas em Tempo Real:** Vendas concluídas no dia, propostas em análise de crédito Caixa e cadastros de captação realizados no turno.
- **Quadro de Avisos e Comunicações Operacionais:** Envio de alertas de plantão com confirmação de leitura nos tablets da equipe.

::: pop code="POP-05" title="Alocação de Corretores em Plantão de Loteamento" role="Gestor de Campo / Gerente de Vendas" pre="Acesso perfil Gestor de Campo no tablet"
1. No menu superior, altere a visão de trabalho para **Gestão de Campo**.
2. Selecione o loteamento desejado na lista de plantões ativos (ex.: Loteamento Buritis - Estande Principal).
3. Visualize a lista de corretores escalados e os corretores disponíveis na base.
4. Toque em **Alocar Corretor**, selecione o nome do profissional e defina o horário de início e término do plantão.
5. O tablet do corretor alocado recebe a atualização na escala de forma automática assim que sincronizar.
6. Acompanhe pelo painel o número de atendimentos e propostas registradas pelo corretor ao longo do expediente.
outcome: Escala de plantão organizada com distribuição equilibrada de leads e presença garantida no lançamento.
:::

---

## 9. Módulo 7: Central de Sincronização e Fila Offline Resiliente

A central de sincronização gerencia toda a persistência de dados transitórios no tablet, assegurando que nenhuma informação coletada no campo seja perdida.

### 9.1 Política de Armazenamento e Resolução de Conflitos

- **Armazenamento Seguro em Cache e IndexedDB:** Todos os registros (visitas, fotos em base64/blob, coordenadas e assinaturas) são gravados em transações ACID locais.
- **Detecção Inteligente de Conectividade:** Monitoramento de eventos `navigator.onLine` e probes periódicos de rede.
- **Fila com Retry Exponencial:** Requisições que falharem devido a oscilações de sinal 4G são re-enfileiradas com tentativas espaçadas (1s, 2s, 4s, 8s, até 30s).
- **Regra de Prioridade na Sincronização:**
  1. Assinaturas e contratos digitais (Alta Prioridade).
  2. Check-ins de visita e laudos de vistoria técnica.
  3. Propostas e simulações de financiamento.
  4. Fotos de vistoria e anexos pesados (enviados em background com compressão automática).

---

# PARTE IV — RESOLUÇÃO DE PROBLEMAS (TROUBLESHOOTING)

A tabela abaixo orienta o corretor e o gestor sobre como agir diante de situações operacionais em campo:

| Sintoma Observado | Causa Provável | Ação Recomendada | Quem Acionar |
| :--- | :--- | :--- | :--- |
| **Check-in GPS falha ou exibe "Distância > 150m"** | Sinal de satélite obstruído por edificações ou corretor fora do perímetro | Aguardar 30 segundos a céu aberto para estabilização do sensor; conferir endereço cadastrado do imóvel | Corretor / Suporte Imob Fácil |
| **Tablet não conecta à internet após retornar do campo** | Modo avião ativo ou conexão Wi-Fi necessitando de login de rede | Desativar modo avião, reconectar ao Wi-Fi da imobiliária e tocar no botão **Sincronizar Agora** | Corretor de Campo |
| **Assinatura na tela apresenta traços falhos ou truncados** | Tela suja, umidade nos dedos ou ponta da caneta stylus desgastada | Limpar a tela com flanela seca de microfibra; substituir a ponta plástica da S-Pen se necessário | Corretor / Gestor de Campo |
| **Fotos da vistoria demoram para enviar na central** | Lote com mais de 20 fotos de alta resolução em rede móvel lenta | Aguardar conexão ao Wi-Fi de alta velocidade da sede da Casa Nova Imóveis | Corretor de Campo |
| **Mensagem "APK não pode ser instalado"** | Opção de fontes desconhecidas desmarcada ou versão antiga conflitando | Autorizar instalação pelo gerenciador de arquivos e confirmar substituição da versão anterior | Suporte de TI Interno |

---

# PARTE V — PLANO DE HOMOLOGAÇÃO E CASOS DE TESTE

A matriz a seguir reúne os 10 casos de teste executados para validação da solução no tablet Samsung Galaxy Tab:

| ID | Cenário de Teste | Passos de Execução | Resultado Esperado | Status |
| :--- | :--- | :--- | :--- | :--- |
| **CT-01** | Instalação do APK v4.0 | Baixar APK assinado e executar no Samsung Galaxy Tab com Android 13 | App instalado com sucesso, ícone visível na gaveta | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-02** | Abertura Offline | Desativar Wi-Fi e dados móveis; abrir o aplicativo | App abre em menos de 1 segundo com todas as telas disponíveis | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-03** | Check-in Georreferenciado | Selecionar visita no Jardim Europa e acionar GPS dentro do raio de 150m | Coordenadas capturadas e status alterado para Realizada | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-04** | Roteirização Externa | Toque nos botões Waze e Google Maps | Aplicativos nativos de mapa abrem com destino exato do imóvel | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-05** | Simulação Caixa SAC | Financiamento de R$ 300.000 em 360 meses a 9,5% a.a. | 1ª parcela calculada em R$ 3.208,33 e decrescente | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-06** | Simulação Caixa PRICE | Mesmo cenário com amortização pelo sistema de prestações fixas | Parcela calculada em R$ 2.522,61 constante | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-07** | Validação Caução Locação | Tentar inserir caução de 4 meses de aluguel | Bloqueio automático com alerta da Lei 8.245/91 (máximo 3x) | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-08** | Assinatura na Tela | Desenhar rubrica com caneta S-Pen e salvar | Traço nítido capturado e Hash SHA-256 gerado | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-09** | Alternância Modo Sol Forte | Clicar no botão de alto contraste do cabeçalho | Interface altera paleta para preto puro e amarelo de alto contraste | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-10** | Sincronização Resiliente | Religada a conexão Wi-Fi após coleta de vistoria e visita offline | Fila processada integralmente com zero perdas de dados | <span class="badge-status badge-status-done">Aprovado</span> |

---

# PARTE VI — TERMO DE ACEITE FORMAL E HOMOLOGAÇÃO

::: termo
Declaramos para os devidos fins de homologação e implantação técnica que a solução **Casa Nova Corretor e Gestor de Campo v4.0**, composta pelo pacote executável nativo Android APK, pela interface responsiva para tablets em split-view, pelo motor matemático offline de simulação de financiamento Caixa e locação, pelo módulo de vistoria técnica com coleta de assinatura digital na tela e pela central de sincronização resiliente, foi submetida aos testes de bancada e validações em campo em Tangará da Serra/MT.

Todos os 10 casos de teste especificados no Plano de Homologação foram executados e obtiveram aprovação integral, atestando conformidade com as exigências operacionais da Casa Nova Imóveis, o padrão legal do Art. 10 da MP 2.200-2/2001 e a Lei Federal nº 8.245/91. A solução está liberada para distribuição e uso oficial pela equipe comercial e de operações.

sign: Rodrigo Ribeiro Gonçalves | Diretor de Tecnologia e Produto | Casa Nova Imóveis Tangará da Serra
sign: Gerente Geral de Vendas e Locações | Diretoria de Operações | Casa Nova Negócios Imobiliários
sign: Responsável Técnico Mobile | Engenharia de Software | Plataforma Imob Fácil
:::
