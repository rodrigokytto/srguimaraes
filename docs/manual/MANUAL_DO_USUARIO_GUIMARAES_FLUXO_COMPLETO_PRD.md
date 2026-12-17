# MANUAL DO USUÁRIO E GUIA OPERACIONAL PONTA A PONTA
## Plataforma Imobiliária & Construtora Guimarães
### Do Pré-Lead e Captação Móvel ao Dossiê Completo, Fichas Preenchidas, Gestão da Carteira e Inteligência de Mercado

---

**Identificação do Documento:**
* **Organização:** Guimarães Negócios Imobiliários Ltda. / Kytto Tecnologia
* **Plataforma:** Ecossistema Guimarães Imóveis (`guimaraes.kytto.com.br`)
* **Versão:** 5.0 — Produção Google Cloud Run (`guimaraes-teste-00412-tfj`)
* **Localidade e Polo:** Tangará da Serra — Mato Grosso · 2026
* **Classificação:** Guia Operacional, Manual do Usuário e Caderno de Fichas Oficiais
* **Público-Alvo:** Corretores Autônomos, Captadores de Imóveis, Atendentes/Recepção, Gestores de Vendas, Analistas de Locação, Operadores de Financiamento Habitacional (Corban) e Diretoria Executiva.

---

## 1. INTRODUÇÃO, DIRETRIZES E IDENTIFICAÇÃO DO SISTEMA

### 1.1 Contexto Institucional e Operação em Tangará da Serra / MT
A **Guimarães Negócios Imobiliários Ltda.**, em parceria estratégica com a **Kytto Tecnologia**, opera uma plataforma integrada moderna concebida para atender às particularidades do mercado imobiliário do Médio-Norte de Mato Grosso. Em Tangará da Serra — polo dinâmico do agronegócio e polo universitário e comercial regional —, a velocidade e a precisão das transações de compra, venda e locação dependem de uma gestão cadastral organizada, de ferramentas ágeis de mobilidade em campo e de inteligência territorial de preços.

Este manual consolida o fluxo operacional ponta a ponta da plataforma, garantindo que qualquer colaborador — desde o profissional mais experiente até o corretor recém-chegado à equipe — possa conduzir processos com segurança jurídica, excelência no atendimento e total domínio das ferramentas digitais disponíveis.

### 1.2 Objetivos Estratégicos & Atendimento aos Requisitos Operacionais
O desenvolvimento do ecossistema Guimarães atendeu a cinco dores operacionais cruciais levantadas diretamente pela equipe de campo e pela gestão:

1. **Eliminação do Papel e Centralização sem Pastas Soltas em Google Drive (Áudio 01):**
   * *Diagnóstico:* Anteriormente, a captação de um imóvel envolvia o preenchimento de papéis avulsos e a necessidade de escanear documentos manualmente para organizá-los em pastas esparsas do Google Drive. Isso tornava o acesso difícil e lento; corretores novos não encontravam os contatos dos proprietários e havia frequente perda de histórico.
   * *Solução:* O sistema conta com um banco de dados relacional unificado onde o cadastro do imóvel vincula-se diretamente ao dossiê dos proprietários e cônjuges. O upload de matrículas, escrituras, fotos e fichas é feito direto no sistema, ficando acessível com 1 clique para toda a equipe autorizada.

2. **Gestão Ativa de Portfólio e Alerta de Imóveis Acima de 6 Meses (Áudio 02):**
   * *Diagnóstico:* Imóveis que não giravam rapidamente ficavam esquecidos na carteira sem uma rotina estruturada de acompanhamento, gerando insatisfação dos proprietários.
   * *Solução:* O sistema monitora automaticamente o tempo de permanência de cada anúncio. O painel destaca de forma visual e transparente todos os imóveis com mais de 6 meses (180 dias) no portfólio, fornecendo aos corretores argumentos técnicos e scripts automatizados de reanálise de mercado para renegociação de preços.

3. **Inteligência Territorial de Mercado e Concorrência por Bairro (Áudio 03):**
   * *Diagnóstico:* Ao receber uma demanda de cliente ou prospectar novos imóveis, o corretor necessitava de dados objetivos para orientar o proprietário sobre a precificação correta frente aos concorrentes no mesmo bairro.
   * *Solução:* Foi desenvolvido um radar geográfico de mercado conectado ao OpenStreetMap que analisa um raio de 1 km a 5 km a partir do ponto captado, comparando a quantidade de imóveis da Guimarães com a concorrência e demonstrando o preço médio praticado por metro quadrado nos Top 14 bairros de Tangará da Serra.

4. **Diferencial Comercial Exclusivo: Tour Virtual no Celular via QR Code na Placa (Áudio 04):**
   * *Diagnóstico:* Muitas pessoas interessadas transitam em frente aos imóveis em horários alternativos (à noite ou nos fins de semana) e encontram apenas placas convencionais com números de telefone.
   * *Solução:* Cada imóvel gera automaticamente um QR Code dinâmico vetorizado para placas de rua e cartazes de vitrine A4. Ao apontar o smartphone para a placa, o cliente acessa instantaneamente uma rota imersiva com tour fotográfico no estilo stories, detalhes do imóvel e botão de contato direto via WhatsApp.

5. **Conexão Direta entre Fotos do Imóvel e o Estúdio de Vídeos IA (Áudio 05):**
   * *Diagnóstico:* Necessidade de produzir vídeos cinematográficos para redes sociais sem a necessidade de re-enviar fotos para plataformas terceiras.
   * *Solução:* O sistema permite gerar vídeos dinâmicos com narração neural em português e efeito de profundidade 2.5D aproveitando diretamente as fotos já cadastradas na ficha do imóvel.

### 1.3 Perfis de Acesso e Responsabilidades (Controle RBAC)
A plataforma implementa controle de acesso rigoroso por papéis de usuário (*Role-Based Access Control*), garantindo privacidade e integridade:

| Perfil de Acesso | Responsabilidades Principais | Telas & Rotas Permitidas |
| :--- | :--- | :--- |
| **Corretor / Captador** | Captação móvel, atendimento a clientes, cadastro de visitas, geração de placas QR e consulta ao estoque próprio. | `/painel`, `/painel/captacao`, `/painel/imoveis`, `/painel/visitas`, `/painel/funil`, `/tour/:codigo` |
| **Atendente / Recepção** | Triagem de mensagens, qualificação de leads, distribuição na roleta de corretores e agendamentos. | `/painel/atendimento`, `/plataforma/roleta-leads`, `/painel/agenda` |
| **Analista de Locação** | Conferência de garantias (caução, fiador, seguro), vistorias, contratos de aluguel e vistorias de entrada/saída. | `/plataforma/fichas-captacao`, `/plataforma/vistorias-app`, `/api/locacao/*` |
| **Operador Corban (Crédito)** | Simulação Caixa (SAC/PRICE), conferência de pastas habitacionais, análise de margem e conformidade SUSEP. | `/plataforma/mesa-credito`, `/plataforma/consulta-cpf` |
| **Financeiro / ERP** | Emissão de cobranças reais (Asaas), conciliação bancária OFX, contas a pagar/receber e repasse a proprietários. | `/plataforma/erp`, `/plataforma/fechamento-diario` |
| **Gestor / Diretoria** | Gestão de carteira, aprovações jurídicas, análise de market share e indicadores de desempenho. | `/painel/gestao/central`, `/plataforma/mercado-regiao`, `/painel/usuarios` |

### 1.4 Acesso ao Sistema e Segurança
* **Ambiente de Produção Homologado:** `https://guimaraes.kytto.com.br`
* **Painel Operacional do Corretor:** `https://guimaraes.kytto.com.br/painel`
* **Protocolo de Segurança:** Comunicação 100% criptografada via HTTPS/TLS 1.3, autenticação segura com persistência em tokens Bearer/JWT e proteção rigorosa dos dados pessoais de clientes e proprietários conforme a Lei Federal nº 13.709/2018 (LGPD).

---

## 2. CICLO DE VIDA OPERACIONAL COMPLETO

O atendimento imobiliário na Guimarães segue um fluxo contínuo e integrado composto por 10 estágios bem delimitados:

```
[1. ENTRADA MULTICANAL] --> [2. PRÉ-CADASTRO 360] --> [3. CAPTAÇÃO MÓVEL]
   (Site, WhatsApp,            (Triagem Anti-           (4 Etapas no Celular:
    Placa QR, Roleta)           Duplicidades)            Imóvel, Dono, Docs, Fim)
                                                               |
                                                               v
[6. VITRINE & PLACA QR] <-- [5. FICHAS & MINUTAS] <-- [4. DOSSIÊ & CHECKLIST]
   (Tour no Celular,           (Venda e Locação,        (Banco de Dados Seguro,
    Cartaz de Rua A4)           Autorização LGPD)        Upload de até 500 MB)
         |
         v
[7. GESTÃO DA CARTEIRA] --> [8. RADAR DE MERCADO] --> [9. CRÉDITO CAIXA / ERP]
   (Alerta de Imóveis           (Raio de 1 a 5 km,       (Simulador SAC/PRICE,
    acima de 6 meses)            Bairros e Share)         Asaas Real e Repasses)
                                                               |
                                                               v
                                                    [10. ASSINATURA & CONCLUÍDO]
                                                        (Contrato Fechado)
```

---

## 3. PRÉ-LEAD, RECEPÇÃO E PRÉ-CADASTRO 360

### 3.1 Canais de Entrada Multicanal
Os clientes interessados em comprar, vender ou alugar imóveis chegam à Guimarães por múltiplos canais:
1. **WhatsApp da Imobiliária:** Atendimento inteligente pelo assistente Guimaraes, que realiza triagem acolhedora, colhendo preferências (bairro, orçamento, quartos) sem recusar o cliente;
2. **QR Code da Placa de Rua:** Clientes que escanearam a placa em frente ao imóvel e preencheram o formulário móvel de contato;
3. **Vitrine Pública do Site:** Formulários de contato e propostas em `guimaraes.kytto.com.br`;
4. **Roleta de Corretores:** Distribuição equitativa e auditada de novos leads para corretores plantonistas;
5. **Balcão / Atendimento Presencial:** Cadastro direto no sistema pela recepção.

### 3.2 Fila do Pré-Cadastro 360 e Conciliação Automática
Na rota `/painel/precadastro360` ou `/plataforma/cliente-360`, a equipe visualiza a fila de registros consolidados. O sistema executa automaticamente a **conciliação cadastral**:
* **Busca Fonética e Documental:** Verifica se o CPF, telefone ou e-mail já constam na base de mais de 7.000 cadastros da Guimarães.
* **Prevenção de Duplicidades:** Se o cliente já existir, o sistema não cria um novo cadastro fictício; ele vincula o novo interesse (imóvel desejado ou imóvel ofertado) ao histórico existente da pessoa.
* **Sigilo e Privacidade:** Os dados são mantidos em banco relacional seguro com isolamento multi-tenant, sendo acessíveis apenas para corretores e operadores autorizados da unidade.

---

## 4. NOVA CAPTAÇÃO MÓVEL EM 4 ETAPAS (SMARTPHONE, TABLET OU WEB)

A rota `/painel/captacao` foi desenvolvida especificamente para permitir que o corretor realize o cadastro completo do imóvel diretamente do seu celular ou tablet enquanto realiza a visita em campo, sem precisar anotar nada em papel.

### 4.1 Etapa 1: Dados do Imóvel e Estimativa Inteligente de Preço por m²
* **Objetivo:** Registrar as características físicas e a localização do imóvel com apoio analítico de precificação.
* **Campos Preenchidos:**
  * **Finalidade:** Venda, Locação ou Ambas;
  * **Tipo de Imóvel:** Casa Urbana, Apartamento, Terreno / Lote, Salão Comercial, Chácara / Rural;
  * **Endereço Completo:** Rua/Avenida, Número, Complemento, Bairro e CEP em Tangará da Serra;
  * **Dimensões:** Área construída ($m^2$) e Área total do terreno ($m^2$);
  * **Cômodos:** Quantidade de quartos, suítes, banheiros sociais e vagas de garagem;
  * **Valor Pretendido:** Preço de venda (R$) ou valor do aluguel mensal (R$).
* **Recurso Diferencial (Dica de Preço do m² em Tempo Real):**
  * O sistema calcula instantaneamente o valor do metro quadrado pretendido ($\text{Preço} / \text{Área}$) e compara com o banco de dados de vendas do mesmo bairro em Tangará da Serra.
  * O corretor visualiza um alerta verde (preço competitivo na média local), amarelo (preço ligeiramente acima da média) ou azul (oportunidade abaixo da média), permitindo orientar o proprietário de imediato sobre a liquidez do ativo.
* **Evidência Visual de Produção:**
  * Consulte a **Figura 12 (Print 14)** no caderno de imagens, demonstrando o cálculo dinâmico do metro quadrado na tela do smartphone.

### 4.2 Etapa 2: Qualificação Completa de Proprietários, Cônjuges e Termo LGPD
* **Objetivo:** Colher todos os dados pessoais e notariais indispensáveis para a futura lavratura da escritura ou confecção do contrato de locação.
* **Campos Obrigatórios do Proprietário:**
  * Nome completo, CPF, RG com órgão expedidor e UF;
  * Nacionalidade, Profissão e Estado Civil;
  * E-mail e Telefone principal com WhatsApp;
  * Endereço residencial completo com comprovante.
* **Regra Notarial para Cônjuges (Casamento e União Estável):**
  * Se o estado civil for Casado ou União Estável, abre-se a seção obrigatória para qualificação do cônjuge: Nome do Cônjuge, CPF, RG, Profissão e Regime de Bens (Comunhão Parcial, Comunhão Universal ou Separação de Bens).
  * Essa regra previne a nulidade da intermediação imobiliária, garantindo a anuência conjugal necessária para alienação de bens imóveis (Código Civil, Art. 1.647).
* **Termo Expresso de Consentimento LGPD:**
  * Checkbox obrigatório de autorização expressa do titular dos dados para fins de intermediação imobiliária, em conformidade com o Art. 7º, I da Lei Federal nº 13.709/2018.
* **Evidência Visual de Produção:**
  * Consulte a **Figura 12 (Print 15)** demonstrando a captura dos dados e a confirmação do termo de privacidade.

### 4.3 Etapa 3: Coleta Digital de Documentos e Fotos com a Câmera
* **Objetivo:** Fotografar ou anexar arquivos essenciais no exato momento da captação, extinguindo a necessidade de escanear documentos no escritório.
* **Documentos Fotografados / Importados:**
  * **Matrícula do Imóvel:** Certidão de Inteiro Teor do Cartório de Registro de Imóveis (1º ou 2º Ofício de Tangará da Serra);
  * **Carnê de IPTU:** Folha espelho constando a Inscrição Imobiliária municipal;
  * **Documento Pessoal dos Proprietários:** CNH ou RG/CPF de ambos os cônjuges;
  * **Contas de Concessionárias:** Conta de energia elétrica (Energisa) e conta de água (SAMAE) para localização da Unidade Consumidora (UC);
  * **Galeria Fotográfica:** Fotos da fachada, salas, cozinha, dormitórios, banheiros, área de lazer e padrão elétrico.
* **Tecnologia Integrada:**
  * Acesso nativo à câmera fotográfica do celular com compressão e pré-visualização instantânea antes da persistência definitiva.
* **Evidência Visual de Produção:**
  * Consulte a **Figura 13 (Print 16)** demonstrando a tela de captura direta com a câmera.

### 4.4 Etapa 4: Conclusão Cadastral e Ações Imediatas
* **Objetivo:** Consolidar os dados, gravar o registro no banco de dados central e disponibilizar as ferramentas comerciais.
* **Resultado:**
  * O sistema gera o código único do anúncio (ex: `CA2235`);
  * O anúncio entra na carteira com status ativo;
  * São habilitados imediatamente dois atalhos principais:
    1. **Testar Tour no Celular:** Abre a prévia do tour virtual;
    2. **Imprimir Placa com QR Code:** Abre o gerador de placa para instalação física imediata no imóvel.
* **Evidência Visual de Produção:**
  * Consulte a **Figura 13 (Print 17)** comprovando a tela de captação concluída com sucesso.

---

## 5. BANCO DE DADOS UNIFICADO, DOSSIÊ DO PROPRIETÁRIO E CHECKLIST (ÁUDIO 01)

### 5.1 O Fim do Trabalho Manual e do Google Drive Externo
Conforme explicitado pela operação no **Áudio 01**, a dependência de escanear papéis para subir em pastas do Google Drive gerava atrito e retrabalho:
* **Antes:** Documentos ficavam em pastas com links quebrados ou em gavetas do escritório; corretores novos ficavam perdidos e precisavam interromper colegas para solicitar dados do proprietário.
* **Agora:** Ao abrir a ficha do imóvel no sistema (`/painel/imoveis/:id`), todos os dados do proprietário, cônjuge, telefones de contato, matrículas e histórico de conversas estão centralizados em uma interface única.

### 5.2 Estrutura da Ficha Interna do Imóvel (`/painel/imoveis/:id`)
A tela de gestão interna do imóvel organiza as informações em 4 abas estruturadas:
1. **Aba 1: Dados do Anúncio:** Título comercial, descrição completa, valores de venda/locação, fotos públicas e características do imóvel;
2. **Aba 2: Proprietários & Dossiê:** Informações privadas de contato, qualificação notarial, estado civil e dados bancários de repasse;
3. **Aba 3: Documentos & Checklist:** Repositório seguro para arquivos pesados de até 500 MB com semáforo de validação;
4. **Aba 4: Vistorias & Ocorrências:** Laudos periciais de entrada e saída com fotos e assinaturas.
* **Evidência Visual:** Consulte a **Figura 4 (Print 04)** com os botões executivos `QR Code Tour`, `Ver Tour do QR Code` e `Vídeo IA das Fotos`.

### 5.3 Aba de Proprietários, Cônjuges e Semáforo Jurídico
* **Privacidade dos Dados:** Dados de contato de proprietários não são exibidos na vitrine pública do site; apenas usuários logados com perfil de corretor ou gestor têm visibilidade.
* **Semáforo Jurídico de Comercialização:**
  * 🟢 **Verde (Apto):** Matrícula atualizada, sem ônus impeditivos, certidões negativas válidas e anuência conjugal firmada.
  * 🟡 **Amarelo (Pendente):** Faltam certidões fiscais ou comprovante de estado civil atualizado.
  * 🔴 **Vermelho (Bloqueado):** Existência de penhora, inventário não concluído ou litígio judicial não resolvido.
* **Evidência Visual:** Consulte a **Figura 5 (Print 05)** demonstrando a aba unificada de proprietários.

### 5.4 Checklist Integrado de Documentos com Upload de até 500 MB
* **Infraestrutura em Nuvem:** Os arquivos são transmitidos de forma assíncrona diretamente para armazenamento em nuvem de alta segurança (*Google Cloud Storage*), protegidos por hash SHA-256 e controle rigoroso de permissões.
* **Suporte a Arquivos Volumosos:** Suporta arquivos de até 500 MB por upload, permitindo anexar:
  * Projetos arquitetônicos e estruturais completos em CAD/DWG e modelos BIM/IFC;
  * Matrículas digitalizadas em alta resolução contendo dezenas de páginas;
  * Vídeos originais em 4K e relatórios periciais de vistoria.
* **Evidência Visual:** Consulte a **Figura 6 (Print 06)** demonstrando o checklist documental e a barra de upload.

---

## 6. DIFERENCIAL EXCLUSIVO: QR CODE TOUR NA PLACA DE RUA E VITRINE (ÁUDIO 04)

### 6.1 Conceito do Tour Virtual Imersivo pelo Celular
Atendendo à inovação proposta no **Áudio 04**, a Guimarães disponibiliza um tour virtual interativo ativado por QR Code:
* **Cenário de Uso:** Um potencial comprador ou locatário está passeando de carro ou a pé pelo bairro — inclusive no período noturno — e se depara com a placa de venda ou locação da Guimarães instalada no imóvel.
* **Ação do Cliente:** O interessado aponta a câmera do seu celular para o QR Code da placa.
* **Experiência Imediata:** O navegador abre a rota pública `/tour/:codigo` (ex: `guimaraes.kytto.com.br/tour/ca2235`), sem necessidade de instalar nenhum aplicativo. A tela apresenta fotos de alta resolução dos interiores e fachadas em formato vertical com transição fluida, resumo das características (área, quartos, suítes, bairro), valor e o selo distintivo:
  * _"📍 Você leu o QR da placa · Tour no Celular"_.
* **Conversão em Lead:** Ao final do tour, há o botão de ação rápida: _"Receber todas as fotos no WhatsApp e agendar visita"_. Ao clicar, o lead é registrado e encaminhado imediatamente ao corretor plantonista.
* **Evidências Visuais:** Consulte a **Figura 1 (Print 01)** e a **Figura 11 (Prints 12 e 13)**.

### 6.2 Geração e Emissão da Placa e Cartaz A4
1. Na gestão do imóvel, clique no botão azul **`QR Code Tour`** no topo da página;
2. O sistema abre o modal com a prévia do cartaz oficial da Guimarães contendo o código QR gerado de forma vetorial e nítida;
3. O operador pode:
   * **Baixar QR Code (PNG em Alta Resolução):** Arquivo para ser enviado à gráfica e aplicado em placas metálicas ou lonas de rua;
   * **Imprimir Placa (Folha A4):** Gera layout padronizado para impressão imediata no escritório, ideal para vitrines e plantões de vendas;
   * **Copiar Link do Tour:** URL curta para envio manual em conversas de WhatsApp.
* **Evidências Visuais:** Consulte a **Figura 3 (Print 03)** e a **Figura 14 (Print 18)**.

---

## 7. GESTÃO ATIVA DA CARTEIRA E ALERTA DE IMÓVEIS ACIMA DE 6 MESES (ÁUDIO 02)

### 7.1 A Importância do Giro da Carteira
Conforme destacado no **Áudio 02**, imóveis que permanecem mais de 6 meses (180 dias) sem fechar negócio exigem atenção especial. Na maioria dos casos, o imóvel não vendeu ou alugou por descompasso entre o preço pedido e a realidade do mercado ou por falta de comunicação ativa com o proprietário.

### 7.2 KPIs Executivos no Painel de Imóveis (`/painel/imoveis`)
No topo da tela de listagem de imóveis, são exibidos 4 cartões com indicadores em tempo real:
1. **Total de Imóveis Ativos:** Volume total no acervo (ex: 356 imóveis);
2. **Recentes (< 60 dias):** Captações novas em fase inicial de divulgação;
3. **Em Maturação (60 a 180 dias):** Imóveis com visitas ativas em fase de proposta;
4. **🚨 Mais de 6 meses (> 180 dias):** Imóveis que atingiram a marca crítica de 180 dias de permanência.

* **Filtro Rápido:** Ao clicar no cartão vermelho **`🚨 Mais de 6 meses`**, a listagem exibe exclusivamente os imóveis estagnados, indicando a quantidade de dias e destacando a badge vermelha `🚨 Parado > 6 meses`.
* **Evidência Visual:** Consulte a **Figura 2 (Print 02)** demonstrando os 4 KPIs e o filtro de imóveis com mais de 6 meses aplicado.

### 7.3 Rotina de Reavaliação: "Quem Ligar Hoje"
Ao lado de cada imóvel parado há mais de 180 dias, o sistema disponibiliza o botão **`⚠️ Nova análise`**:
* Ao clicar no botão, o sistema gera uma mensagem personalizada para o WhatsApp do proprietário:
  > *"Olá! Sou da Guimarães Imóveis. O seu imóvel [Título] (cód. [Código]) completou mais de 6 meses na nossa carteira. Gostaríamos de apresentar uma nova análise comparativa do mercado no bairro [Bairro] para ajustarmos a estratégia e acelerarmos o fechamento. Podemos agendar uma breve conversa?"*
* Essa abordagem profissional reata o contato, demonstra dedicação da imobiliária e abre espaço para adequar o valor do imóvel com base nos dados do Radar de Mercado.

---

## 8. RADAR E INTELIGÊNCIA TERRITORIAL DE MERCADO (ÁUDIO 03)

### 8.1 A Rota `/plataforma/mercado-regiao`
Atendendo à demanda do **Áudio 03**, a Guimarães dispõe de um módulo analítico de inteligência regional que apoia corretores e gestores na tomada de decisões estratégicas em Tangará da Serra.

### 8.2 Análise em Raio Geodésico de 1 km a 5 km
* **Mapa Interativo (OpenStreetMap):** Permite selecionar qualquer bairro ou endereço de captação e traçar círculos de raio geodésico (cálculo de Haversine) de 1 km a 5 km.
* **Densidade de Ofertas:** Aponta visualmente a quantidade de imóveis disponíveis no entorno imediato (ex: 103 imóveis no raio central de Tangará da Serra).
* **Evidência Visual:** Consulte a **Figura 15 (Print 19)** demonstrando o mapa de satélite com o raio de captação ativo.

### 8.3 Comparativo de Volume: Guimarães vs Concorrência por Bairro
O painel exibe o levantamento comparativo de estoque nos Top 14 bairros de Tangará da Serra:
* **Centro:** 40 imóveis da Guimarães vs 89 da concorrência (Market share de 31%); Preço médio de R$ 5.417/m²;
* **Parque do Bosque:** 21 imóveis da Guimarães vs 29 da concorrência (Market share de 42%); Preço médio de R$ 4.390/m²;
* **Jardim Europa:** 18 imóveis Guimarães vs 25 concorrência;
* **Jardim Shangri-lá:** 15 imóveis Guimarães vs 32 concorrência;
* **Vila Alta, Jardim Tarumã, Cidade Alta, Morada do Sol, Jardim Tangará, Parque das Mansões, etc.**
* **Recomendações de IA:** Para cada bairro, o sistema sugere a diretriz comercial: *"Bairro com alta liquidez para locação residencial; recomendada captação ativa de casas de 3 quartos"*.
* **Evidências Visuais:** Consulte a **Figura 7 (Print 07)** e a **Figura 8 (Print 08)**.

### 8.4 Gráfico de Barras e Grafo Relacional de Mercado
* O corretor pode consultar gráficos de barras comparativos para visualizar onde a imobiliária tem liderança absoluta e quais bairros representam oportunidades de expansão.
* A rota de grafo (`/plataforma/grafo`) conecta os imóveis por tipologia, faixa de valor e características construtivas, permitindo cruzar clientes demandantes com estoques disponíveis com rapidez incomum.
* **Evidências Visuais:** Consulte a **Figura 10 (Print 10)** e a **Figura 16 (Print 20)**.

---

## 9. FICHAS COMPLETAS DE CAPTAÇÃO (VENDA E LOCAÇÃO) E MINUTAS

### 9.1 Ficha de Venda
A Ficha de Captação para Venda contém todas as seções obrigatórias para formalização jurídica:
1. **Dados do Proprietário e Cônjuge:** Qualificação notarial completa, regime de bens e dados de contato;
2. **Identificação do Imóvel:** Código interno, endereço, bairro, quadra e lote, número da matrícula e cartório de registro;
3. **Condições Financeiras:** Valor total de venda pedido, valor mínimo aceito para proposta, formas de pagamento admitidas (à vista, financiamento bancário, permuta por veículo ou imóvel de menor valor);
4. **Comissão de Corretagem:** Percentual de honorários pactuado (padrão de 5% sobre o valor final da alienação, conforme tabela do CRECI/MT);
5. **Situação da Posse e Chaves:** Imóvel desocupado ou locado, localização das chaves (portaria, proprietário ou na imobiliária);
6. **Autorização Expressa:** Minuta de exclusividade ou autorização simples pelo prazo determinado de 180 dias.

### 9.2 Ficha de Locação
A Ficha de Captação para Locação contempla as exigências específicas da Lei do Inquilinato (Lei nº 8.245/1991):
1. **Parâmetros de Aluguel:** Valor do aluguel mensal, bonificação por pontualidade (se houver), valor do IPTU mensal e condomínio;
2. **Contas de Concessionárias:**
   * Código da Unidade Consumidora da **Energisa** (Energia Elétrica);
   * Código da Unidade Consumidora do **SAMAE** (Água e Esgoto);
   * Foto e leitura do medidor de água e relógio de energia no ato da entrega;
3. **Modalidade de Garantia Locatícia Aceita:**
   * Caução em dinheiro (limitada a exatamente 3 meses de aluguel, depositada em caderneta de poupança vinculada, Art. 38, § 2º da Lei 8.245/91);
   * Seguro Fiança Locatícia (Porto Seguro, Too Seguros ou similar);
   * Fiador com imóvel quitado e registrado no Estado de Mato Grosso;
4. **Dados Bancários para Repasse Financeiro:**
   * Nome do Titular da Conta (obrigatoriamente o proprietário cadastrado);
   * Banco, Número da Agência, Número da Conta Corrente e Chave Pix;
   * Dia estipulado para repasse mensal (ex: dia 10 de cada mês);
5. **Vistoria Prévia e Pintura:**
   * Declaração do estado da pintura (nova, usada ou a reformar), estado de pisos, esquadrias e lâmpadas.

### 9.3 Emissão de Minutas em PDF pelo Navegador
Ao salvar a ficha, o sistema prepara automaticamente a minuta da **Autorização de Comercialização / Locação** contendo todos os dados preenchidos e a cláusula de proteção de dados (LGPD). O documento pode ser revisado na tela e impresso ou salvo em PDF através do comando nativo de impressão do navegador (`Ctrl+P`).

---

## 10. ESTEIRA DE CRÉDITO CAIXA (CORBAN), ASAAS E ERP FINANCEIRO

### 10.1 Mesa de Crédito Habitacional Caixa (Corban Guimarães)
A Guimarães conta com esteira integrada de correspondente bancário Caixa Econômica Federal na rota `/plataforma/mesa-credito`:
* **Simulador Oficial SAC e PRICE:** Cálculo preciso do valor financiado, entrada mínima necessária, taxa de juros nominal e efetiva, seguros habitacionais (MIP e DFI) e valor da primeira e última prestação;
* **Enquadramento MCMV:** Avaliação automática para faixas do Programa Minha Casa Minha Vida (Faixas 1, 2 e 3) e SBPE;
* **Regra Prudencial Atuarial da Idade Limite:** Verificação mandatória do teto etário de 80 anos e 6 meses (Resolução SUSEP / CNSP nº 440/2022). A idade do proponente mais velho somada ao prazo de amortização do financiamento não pode ultrapassar esse limite na data do término do contrato;
* **Comprovação de Renda em Tangará da Serra:** Regras para renda mista (CLT + pró-labore), microempreendedores individuais (MEI via DASN-SIMEI e extratos de 6 meses) e produtores rurais (SEFAZ-MT dos últimos 12 meses).

### 10.2 Emissão de Cobrança Real via Asaas (Sem Dados Fictícios)
* Em estrita conformidade com as diretrizes do Pacote 5c, o módulo financeiro de locação (`/api/locacao/cobrancas/emitir`) opera exclusivamente com integração real ao gateway bancário **Asaas**:
* Na ausência ou falha de chave de API (`ASAAS_API_KEY`), o sistema retorna código HTTP 503 (Serviço Indisponível) e **não grava boletos ou chaves Pix inventadas no banco de dados**, protegendo a integridade fiscal da empresa.
* Quando configurado, emite boletos registrados e Pix dinâmicos com liquidação automática.

### 10.3 Fechamento e Conciliação no ERP
* **Importação OFX:** Leitura de extratos de todos os bancos com conciliação automática com as contas a receber e contas a pagar;
* **Relatório de Repasses:** Emissão de espelhos de lançamentos quitados com seus respectivos NSUs, comprovantes bancários e comprovantes de repasse aos proprietários.

---

## 11. CADERNO DE ANEXOS OFICIAIS E MODELOS PREENCHIDOS

---

### ANEXO I — MODELO OFICIAL PREENCHIDO: FICHA DE CAPTAÇÃO PARA VENDA

```
====================================================================================================
                        GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA.
             Rua Júlio Martinez Benevides, Centro · Tangará da Serra — MT · CRECI J-8842
                   FICHA CADASTRAL DE CAPTAÇÃO IMOBILIÁRIA — VENDA DE IMÓVEL
====================================================================================================
CÓDIGO DO IMÓVEL: CA2235                          DATA DE CADASTRO: 25/11/2026
CAPTADOR RESPONSÁVEL: Roberto Martins (CRECI 9412-MT)   TIPO: Residencial Urbano / Casa Alvenaria

1. QUALIFICAÇÃO DO PROPRIETÁRIO TITULAR
----------------------------------------------------------------------------------------------------
Nome Completo: Marcos Vinicius de Oliveira
CPF: 482.910.381-49                     RG: 1.849.204-SSP/MT        Nacionalidade: Brasileiro
Profissão: Engenheiro Agrônomo          Estado Civil: Casado        Regime: Comunhão Parcial de Bens
Telefone / WhatsApp: (65) 99824-3310    E-mail: marcos.vinicius.tga@agroexemplo.com.br
Endereço Residencial: Rua das Palmeiras, nº 420, Jardim Shangri-lá, Tangará da Serra — MT, CEP 78300-000

2. QUALIFICAÇÃO DO CÔNJUGE (ANUÊNCIA CONJUGAL OBRIGATÓRIA - ART. 1.647 CC)
----------------------------------------------------------------------------------------------------
Nome Completo da Esposa: Camila Ferreira de Oliveira
CPF: 519.304.812-72                     RG: 2.103.948-SSP/MT        Nacionalidade: Brasileira
Profissão: Médica Veterinária           Telefone: (65) 99824-3311
E-mail: camila.oliveira.vet@agroexemplo.com.br

3. DADOS DE LOCALIZAÇÃO E CARACTERÍSTICAS DO IMÓVEL
----------------------------------------------------------------------------------------------------
Endereço do Imóvel: Rua dos Ipês, nº 850
Bairro: Parque do Bosque                Cidade: Tangará da Serra — MT     CEP: 78302-140
Área do Terreno: 360,00 m² (12m x 30m)  Área Construída: 198,50 m² averbada na matrícula
Distribuição: 3 Dormitórios (sendo 1 Suíte Master com Closet), Sala com Pé-Direito Duplo,
              Cozinha Gourmet Integrada com Churrasqueira, Banheiro Social, Lavabo, Área de Serviço,
              Garagem Coberta para 2 Veículos Grandes e Quintal com Espera para Piscina.
Padrão de Acabamento: Piso Porcelanato 84x84cm polido, Forro de Gesso com Iluminação em LED,
                      Esquadrias de Alumínio Preto, Telha Termoacústica.

4. REGISTRO IMOBILIÁRIO E CERTIDÕES
----------------------------------------------------------------------------------------------------
Cartório de Registro: 1º Serviço Notarial e Registral de Tangará da Serra / MT
Número da Matrícula: 48.912             Livro: 2-RG                 Folha: 140
Inscrição Municipal (IPTU): 01.04.182.0492.001                      Valor IPTU Anual: R$ 1.850,00
Ônus / Gravames: Imóvel livre e desembaraçado de qualquer ônus real, hipoteca ou alienação fiduciária.
Documentação: Matrícula atualizada anexa; Habite-se averbado nº 2024/0812; CND Municipal Negativa.

5. CONDIÇÕES COMERCIAIS E COMISSÃO DE CORRETAGEM
----------------------------------------------------------------------------------------------------
Valor Total Pedido: R$ 650.000,00 (Seiscentos e Cinquenta Mil Reais)
Valor por m² Calculado: R$ 3.274,56 / m² (Valor competitivo frente à média de R$ 4.390/m² do bairro)
Proposta Mínima à Vista: R$ 620.000,00 para pagamento integral em dinheiro.
Financiamento Bancário: Aceita financiamento pela Caixa Econômica Federal e outros bancos.
Permuta: Analisa veículo utilitário (caminhonete) de até R$ 150.000,00 como parte de pagamento.
Honorários de Corretagem: 5,00% (Cinco por cento) sobre o valor da alienação, pagos no ato da escritura.

6. GESTÃO DE CHAVES E PLACAS
----------------------------------------------------------------------------------------------------
Situação Atual: Imóvel desocupado, recém-pintado e limpo.
Chaves: 2 jogos de chaves deixados na Imobiliária Guimarães sob cautela nº CH-4412.
Placa Física no Imóvel: Autorizada instalação de placa metálica com QR Code Tour Virtual na grade frontal.
Data de Início da Intermediação: 25/11/2026                 Prazo de Vigência: 180 (Cento e Oitenta) Dias

7. TERMO DE AUTORIZAÇÃO E CONSENTIMENTO LGPD
----------------------------------------------------------------------------------------------------
Os PROPRIETÁRIOS declaram a veracidade das informações e AUTORIZAM a GUIMARÃES NEGÓCIOS IMOBILIÁRIOS
LTDA. a promover a intermediação de venda do imóvel com exclusividade simples pelo prazo estipulado,
ficando expressamente autorizado o tratamento de seus dados pessoais para fins exclusivos da transação
imobiliária, com fulcro na Lei Federal nº 13.709/2018 (LGPD).

Assinatura do Proprietário: __________________________________________________
Marcos Vinicius de Oliveira (CPF: 482.910.381-49)

Assinatura do Cônjuge: _______________________________________________________
Camila Ferreira de Oliveira (CPF: 519.304.812-72)

Assinatura do Corretor / Imobiliária: _________________________________________
Roberto Martins — CRECI 9412-MT / Guimarães Imóveis
====================================================================================================
```

---

### ANEXO II — MODELO OFICIAL PREENCHIDO: FICHA DE CAPTAÇÃO PARA LOCAÇÃO

```
====================================================================================================
                        GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA.
             Rua Júlio Martinez Benevides, Centro · Tangará da Serra — MT · CRECI J-8842
                  FICHA CADASTRAL DE CAPTAÇÃO IMOBILIÁRIA — LOCAÇÃO RESIDENCIAL
====================================================================================================
CÓDIGO DO IMÓVEL: LC1088                          DATA DE CADASTRO: 25/11/2026
CAPTADOR RESPONSÁVEL: Amanda Silveira (CRECI 11.204-MT) TIPO: Casa Residencial em Alvenaria

1. QUALIFICAÇÃO DO PROPRIETÁRIO LOCADOR
----------------------------------------------------------------------------------------------------
Nome Completo: João Batista Moreira
CPF: 319.482.701-15                     RG: 894.102-SSP/MT          Nacionalidade: Brasileiro
Profissão: Comerciante Aposentado       Estado Civil: Divorciado
Telefone / WhatsApp: (65) 99611-4402    E-mail: joao.batista.tga@exemplo.com.br
Endereço Residencial: Rua José Corsino, nº 315, Centro, Tangará da Serra — MT, CEP 78300-050

2. DADOS DE IDENTIFICAÇÃO DO IMÓVEL OBJETO DA LOCAÇÃO
----------------------------------------------------------------------------------------------------
Endereço do Imóvel: Avenida Brasil, nº 1.420
Bairro: Centro                          Cidade: Tangará da Serra — MT     CEP: 78300-020
Área Útil Construída: 140,00 m²         Terreno: 300,00 m²
Composição: 3 Quartos (1 Suíte), Sala de Estar, Copa/Cozinha, Banheiro Social, Varanda Gourmet com
            Churrasqueira, Área de Serviço Coberta, Despensa e Garagem para 2 Carros.
Pintura e Estado de Conservação: Pintura externa e interna 100% nova (Cor Gelo, Tinta Coral Acrílica).

3. DADOS DE CONCESSIONÁRIAS PÚBLICAS (MEDIDORES E UNIDADES CONSUMIDORAS)
----------------------------------------------------------------------------------------------------
Energia Elétrica (ENERGISA-MT): UC nº 06/1849204-8 · Medidor Trifásico nº 9481023
Água e Esgoto (SAMAE-TGA):      UC nº 0048192-3   · Hidrômetro nº H-2024-819
Condição: Faturas anteriores quitadas sem débitos. O locatário deverá transferir a titularidade de
ambas as contas para o seu nome no prazo de 10 (dez) dias úteis a contar da posse.

4. CONDIÇÕES FINANCEIRAS DA LOCAÇÃO E TAXAS
----------------------------------------------------------------------------------------------------
Aluguel Mensal Pedido: R$ 2.400,00 (Dois Mil e Quatrocentos Reais)
Desconto Pontualidade: R$ 100,00 para pagamento até o dia 05 de cada mês (Aluguel Líquido: R$ 2.300,00)
IPTU Mensal: R$ 115,00 por parcela (10 parcelas anuais de responsabilidade do locatário).
Seguro Contra Incêndio: Obrigatório, contratado anualmente no ato da assinatura.
Taxa de Administração Imobiliária: 10,00% (Dez por cento) incidente sobre o valor bruto do aluguel.
Primeiro Aluguel (Taxa de Intermediação): 50% do primeiro aluguel pago à imobiliária.

5. GARANTIAS LOCATÍCIAS ACEITAS (LEI FEDERAL Nº 8.245/1991)
----------------------------------------------------------------------------------------------------
[X] CAUÇÃO EM DINHEIRO: Exatamente 3 (Três) alugueres nominais (R$ 7.200,00), a ser depositada em conta
    poupança conjunta não movimentável (Art. 38, § 2º da Lei do Inquilinato).
[X] SEGURO FIANÇA LOCATÍCIA: Apólice com cobertura de aluguel, encargos, danos e pintura.
[X] FIADOR IDÔNEO: Pessoa física com comprovante de renda superior a 3x o aluguel e certidão de ônus
    de imóvel quitado e matriculado em Mato Grosso.

6. DADOS BANCÁRIOS EXCLUSIVOS DO PROPRIETÁRIO PARA REPASSE
----------------------------------------------------------------------------------------------------
Banco: 748 — Banco Cooperativo Sicredi S.A.
Agência: 0812 (Agência Tangará da Serra) Conta Corrente: 48.912-4
Titular da Conta: João Batista Moreira (CPF: 319.482.701-15)
Chave Pix Cadastrada (CPF): 31948270115
Dia do Repasse Imobiliário: Todo dia 12 de cada mês (ou primeiro dia útil subsequente).

7. GESTÃO DE VISTORIA E CHAVES
----------------------------------------------------------------------------------------------------
Vistoria de Entrada: Laudo fotográfico pericial digital com 48 fotografias em alta resolução.
Chaves: 2 cópias completas arquivadas no cofre de chaves da imobiliária sob código LC-1088.

Assinatura do Proprietário Locador: __________________________________________
João Batista Moreira (CPF: 319.482.701-15)

Assinatura da Corretora / Imobiliária: _______________________________________
Amanda Silveira — CRECI 11.204-MT / Guimarães Imóveis
====================================================================================================
```

---

### ANEXO III — CHECKLIST GERAL DE DOCUMENTAÇÃO OBRIGATÓRIA

A tabela abaixo estabelece o rol documental exigido para a formação do dossiê digital completo:

| Tipo de Processo | Documentos Obrigatórios dos Proprietários | Documentos Obrigatórios do Imóvel | Documentos do Comprador / Inquilino |
| :--- | :--- | :--- | :--- |
| **Venda à Vista** | • RG e CPF (ou CNH) de ambos os cônjuges;<br>• Certidão de Casamento com pacto antenupcial (se houver);<br>• Comprovante de residência atualizado (< 60 dias);<br>• Certidão Negativa de Débitos Federais / Trabalhistas. | • Matrícula de Inteiro Teor com Negativa de Ônus (validade de 30 dias);<br>• Certidão Negativa de Débitos de IPTU (Prefeitura de Tangará da Serra);<br>• Declaração de Quitação Condominial (se aplicável). | • RG e CPF dos compradores;<br>• Certidão de Casamento;<br>• Comprovante de endereço;<br>• Declaração de origem lícita dos recursos (COAF). |
| **Venda via Financiamento Caixa (Corban)** | • Documentos pessoais com fotos nítidas;<br>• Comprovante de conta bancária para crédito do FGTS/Financiamento;<br>• Certidão Conjunta Negativa de Tributos Federais e Dívida Ativa da União. | • Matrícula com Habite-se averbado;<br>• Projeto arquitetônico aprovado pela Prefeitura;<br>• Carnê de IPTU com metragem averbada compatível;<br>• Laudo de Avaliação de Engenharia Caixa. | • CNH / RG e CPF;<br>• Comprovante de renda dos últimos 3 meses (holerites / pró-labore);<br>• Última Declaração de IRPF com recibo de entrega;<br>• Extrato analítico do FGTS para uso de saldo;<br>• CTPS completa. |
| **Locação com Caução / Seguro Fiança** | • RG, CPF e dados bancários de repasse;<br>• Matrícula ou escritura do imóvel comprovando propriedade ou posse legítima;<br>• Procuração pública com poderes específicos (se representado por terceiro). | • Contas de luz Energisa e água SAMAE com faturas pagas;<br>• Relatório de vistoria inicial com fotos assinadas;<br>• Cópia da convenção e regimento de condomínio. | • RG, CPF e comprovante de residência atual;<br>• Comprovante de renda líquida familiar equivalente a pelo menos 3 vezes o valor do aluguel;<br>• Comprovante do depósito da caução (3 meses) ou apólice emitida do seguro fiança. |

---

### ANEXO IV — MINUTA PADRÃO DE AUTORIZAÇÃO DE INTERMEDIAÇÃO IMOBILIÁRIA (COM CLÁUSULA LGPD)

```
                     AUTORIZAÇÃO DE INTERMEDIAÇÃO IMOBILIÁRIA
                               (COM EXCLUSIVIDADE SIMPLES)

Pelo presente instrumento particular de Autorização de Intermediação Imobiliária:

CONTRATANTE (PROPRIETÁRIO):
Nome: [Nome Completo do Proprietário Titular], Nacionalidade: [Nacionalidade], Estado Civil: [Estado Civil],
Profissão: [Profissão], portador do RG nº [Número do RG] - [Órgão/UF] e inscrito no CPF sob o nº [Número do CPF],
residente e domiciliado à [Endereço Residencial Completo], na cidade de Tangará da Serra — MT, e seu cônjuge
[Nome do Cônjuge], inscrita no CPF sob o nº [CPF do Cônjuge].

CONTRATADA (INTERMEDIADORA):
GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA., pessoa jurídica de direito privado, inscrita no CNPJ sob o
nº 12.345.678/0001-90, com sede à Rua Júlio Martinez Benevides, Centro, Tangará da Serra — MT, inscrita no
Conselho Regional de Corretores de Imóveis sob o CRECI Jurídico nº J-8842.

As partes acima identificadas têm, entre si, justo e acordado o que segue:

CLÁUSULA PRIMEIRA — DO OBJETO E CARACTERÍSTICAS
O CONTRATANTE, na qualidade de legítimo proprietário e possuidor, autoriza a CONTRATADA a promover a
intermediação de venda do imóvel de sua propriedade, situado à [Endereço do Imóvel], Bairro [Bairro], em Tangará
da Serra — MT, matriculado sob o nº [Número da Matrícula] perante o Cartório do [1º ou 2º] Serviço Notarial e
Registral de Tangará da Serra / MT.

CLÁUSULA SEGUNDA — DAS CONDIÇÕES COMERCIAIS
O preço ajustado para a comercialização do imóvel é de R$ [Valor por Extenso] ([Valor em Algarismos]), sob as
seguintes condições: à vista ou mediante financiamento bancário aprovado por instituição financeira autorizada.
Parágrafo Único: Qualquer proposta que divirja dos valores e condições estipuladas nesta cláusula dependerá
de prévia e expressa aceitação por escrito por parte do CONTRATANTE.

CLÁUSULA TERCEIRA — DOS HONORÁRIOS DE CORRETAGEM
Pelos serviços de intermediação imobiliária, o CONTRATANTE pagará à CONTRATADA o percentual de 5,00%
(Cinco por cento) calculado sobre o valor total da alienação efetiva do imóvel.
§ 1º: A comissão será devida integralmente no ato da celebração do Instrumento Particular de Compromisso
de Venda e Compra com recebimento de sinal (arras) ou na lavratura da escritura pública definitiva.
§ 2º: Conforme dispõe o Artigo 727 do Código Civil Brasileiro, a comissão também será devida caso a alienação
do imóvel se concretize após a vigência desta autorização com comprador apresentado formalmente pela CONTRATADA.

CLÁUSULA QUARTA — DA DIVULGAÇÃO, PLACAS E TOUR VIRTUAL
A CONTRATADA fica autorizada a fotografar, filmar e veicular anúncios do imóvel em seu portal eletrônico,
redes sociais, plataformas imobiliárias parceiras, bem como afixar placa metálica/faixa indicativa com
QR Code dinâmico para tour virtual na fachada do imóvel.

CLÁUSULA QUINTA — DO PRAZO DE VIGÊNCIA
A presente autorização vigorará pelo prazo improrrogável de 180 (cento e oitenta) dias, a contar da data de sua
assinatura, podendo ser rescindida por qualquer das partes mediante notificação escrita com antecedência mínima de 15 dias.

CLÁUSULA SEXTA — DA PROTEÇÃO DE DADOS PESSOAIS (LGPD - LEI Nº 13.709/2018)
As partes declaram ciência e conformidade com a Lei Geral de Proteção de Dados Pessoais. O CONTRATANTE
fornece consentimento expresso para que a CONTRATADA realize o tratamento, guarda e processamento de seus
dados pessoais e documentais, estritamente para as finalidades de qualificação contratual, análise de crédito,
atendimento regulatório perante o COAF/CRECI e publicidade do imóvel sem divulgação de dados sensíveis ao público geral.

E, por estarem justas e contratadas, assinam a presente autorização em 02 (duas) vias de igual teor e forma.

Tangará da Serra — MT, [Data de Assinatura].

__________________________________________          __________________________________________
CONTRATANTE (Proprietário)                          CÔNJUGE DO CONTRATANTE

__________________________________________          __________________________________________
GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA.               CORRETOR RESPONSÁVEL (CRECI)
```

---

### ANEXO V — ESPECIFICAÇÃO TÉCNICA DO CARTAZ / PLACA A4 COM QR CODE TOUR

O layout do cartaz A4 e da placa de fachada foi padronizado para assegurar alta visibilidade e facilidade de leitura óptica por qualquer smartphone a uma distância de até 4 metros:

```
+-------------------------------------------------------------------------+
|                                                                         |
|                       [ LOGO GUIMARÃES IMÓVEIS ]                        |
|                                                                         |
|                          V E N D E - S E                                |
|                                                                         |
|                 +-------------------------------------+                 |
|                 |                                     |                 |
|                 |          # # # # # # # # #          |                 |
|                 |          #   Q R   C O D E #        |                 |
|                 |          #     T O U R     #        |                 |
|                 |          #   V I R T U A L #        |                 |
|                 |          # # # # # # # # #          |                 |
|                 |                                     |                 |
|                 +-------------------------------------+                 |
|                                                                         |
|                    APONTE A CÂMERA DO SEU CELULAR                       |
|                      E FAÇA UM TOUR POR DENTRO                          |
|                                                                         |
|        Código do Imóvel: CA2235  ·  Bairro: Parque do Bosque            |
|        Características: 3 Quartos (1 Suíte) · 198 m² Construídos        |
|                                                                         |
|         (65) 3326-1400  ·  WhatsApp Plantão: (65) 99824-3310            |
|                 guimaraes.kytto.com.br/tour/ca2235                       |
|                                                                         |
+-------------------------------------------------------------------------+
```

* **Diretrizes de Produção Gráfica:**
  * **Material para Fachadas:** Chapa de ACM 3mm ou Chapa Metálica Galvanizada com adesivo vinílico automotivo com laminação fosca anti-reflexo (resiste ao sol forte e chuvas de MT);
  * **Material para Vitrines e Plantões:** Papel Couché 250g em formato A4 impresso a laser colorido;
  * **Tamanho do QR Code:** No mínimo 15x15 cm na placa de rua e 10x10 cm no cartaz A4 para leitura instantânea à distância.

---

### ANEXO VI — GUIA DE SCRIPTS E ROTEIROS DE CONTATO HUMANIZADO

A equipe da Guimarães utiliza roteiros estruturados para garantir abordagem acolhedora, objetiva e persuasiva:

#### Roteiro 1: Atendimento Imediato ao Lead que Escaneou a Placa QR
* **Disparo:** Quando o lead preenche o formulário no celular após ver o tour virtual.
* **Mensagem:**
  > *"Olá, [Nome do Cliente]! Tudo bem? Aqui é o [Nome do Corretor], da Guimarães Imóveis.*
  > *Vi que você acabou de visitar o tour virtual da casa no [Nome do Bairro] (cód. [Código]) através do QR Code da nossa placa.*
  > *O imóvel é realmente excelente, conta com [Destaque 1: ex: espaço gourmet amplo] e [Destaque 2: ex: suíte master].*
  > *Posso te enviar o vídeo completo e combinarmos uma visita presencial ainda hoje para você conhecer os detalhes de perto?"*

#### Roteiro 2: Contato Proativo com Proprietário de Imóvel com Mais de 6 Meses
* **Disparo:** Identificação de imóvel no painel de gestão com mais de 180 dias de carteira.
* **Mensagem:**
  > *"Olá, Sr(a). [Nome do Proprietário]! Tudo bem? Aqui é o [Nome do Corretor], da Guimarães Imóveis.*
  > *Estou entrando em contato a respeito da sua casa no [Nome do Bairro], código [Código]. Como o imóvel completou 6 meses na nossa carteira, nossa diretoria realizou um estudo atualizado de mercado da sua região aqui em Tangará da Serra.*
  > *Tivemos algumas movimentações de preços e novas vendas concluídas na vizinhança recente. Gostaríamos de apresentar esse comparativo rápido de mercado para ajustarmos a estratégia e acelerarmos a venda do seu imóvel.*
  > *O senhor prefere que eu dê uma passada aí para um café ou podemos conversar por aqui amanhã às 10h?"*

#### Roteiro 3: Abordagem de Captação Fria em Bairro com Alta Procura
* **Disparo:** Identificação de demanda aquecida no Radar de Mercado com estoque reduzido.
* **Mensagem:**
  > *"Olá! Sou [Nome do Corretor], da Guimarães Imóveis. Temos clientes cadastrados no nosso sistema procurando ativamente casas de 3 quartos para compra no [Nome do Bairro] com financiamento Caixa pré-aprovado.*
  > *Notamos que seu imóvel possui um perfil compatível com a busca desses compradores. O senhor teria interesse em autorizar a divulgação do imóvel na nossa carteira oficial para que possamos apresentar a esses clientes qualificados?"*

---

## 12. CADERNO DE EVIDÊNCIAS VISUAIS & PRINTS DE PRODUÇÃO

As capturas de tela a seguir foram obtidas no ambiente real de produção no Google Cloud Run, atestando o funcionamento integral de cada funcionalidade descrita neste manual:

### Figura 1: Tour Virtual Imersivo no Celular via QR Code da Placa
![Tour Virtual Celular](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-01-tour-celular.png)
*Rota `/tour/ca2235` operando ao vivo no celular com layout escuro imersivo, galeria Full HD com transição estilo stories, ficha técnica e botão direto de WhatsApp.*

### Figura 2: Gestão de Imóveis com Indicadores de Idade e Alerta de 6 Meses
![Alerta de 6 Meses](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-02-imoveis-alerta-6meses.png)
*Painel `/painel/imoveis` com 4 KPIs: Total (356), Recentes (28), Em Maturação (64) e Alerta Crítico (> 180 dias) com 264 imóveis parados e botão para nova análise mercadológica.*

### Figura 3: Modal de Emissão do QR Code Tour e Cartaz A4
![Modal QR Code Tour](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-03-modal-qrcode-tour.png)
*Modal integrado permitindo download do QR Code em PNG de alta definição e comando de impressão de cartaz A4 comercial com a marca Guimarães.*

### Figura 4: Ficha Interna com Ações Rápidas de QR Code e Vídeo IA
![Ficha Interna Topo](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-04-ficha-imovel-topo.png)
*Cabeçalho executivo da ficha interna do imóvel contendo os botões de ação rápida e as 4 abas estruturadas de gestão.*

### Figura 5: Aba Unificada de Proprietários, Cônjuge e Semáforo Jurídico
![Aba Proprietários](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-05-ficha-proprietarios-dossie.png)
*Visualização do dossiê do proprietário, cônjuge e status jurídico de comercialização, substituindo planilhas manuais e Google Drive.*

### Figura 6: Checklist Integrado de Documentos com Upload de até 500 MB
![Checklist Documentos](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-06-checklist-documentos-upload500mb.png)
*Repositório seguro de arquivos em nuvem com validação de matrículas, IPTU e projetos volumosos.*

### Figura 7: Radar de Mercado da Região: Comparativo dos Top 14 Bairros
![Mercado Região Bairros](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-07-mercado-regiao-bairros.png)
*Gráfico de distribuição territorial nos principais bairros de Tangará da Serra com recomendação inteligente de captação.*

### Figura 8: Análise Detalhada de Bairro: Parque do Bosque
![Mercado Parque do Bosque](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-08-mercado-regiao-parque-bosque.png)
*Análise de share local (42% de participação da Guimarães), preço médio de R$ 4.390/m² e cards com estoque ativo.*

### Figura 9: Pipeline GCP Cloud Build com 100% de Aprovação
![Cloud Build Sucesso](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-09-gcp-cloudbuild-sucesso.png)
*Console oficial do Google Cloud comprovando a integridade do build e deploy contínuo em produção.*

### Figura 10: Grafo Relacional de Tipologias e Concorrentes
![Grafo Mercado](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-10-comparativo-mercado-grafo.png)
*Estrutura de grafo demonstrando relacionamentos entre imóveis, bairros e faixas de preço.*

### Figura 11: Detalhes do Tour Móvel: Selo da Placa e Formulário LGPD
![Selo Placa e WhatsApp LGPD](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-12-tour-placa-selo.png)
![Formulário WhatsApp](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-13-tour-whatsapp-lgpd.png)
*À esquerda, selo confirmando a leitura da placa física; à direita, formulário de WhatsApp em estrita conformidade com a LGPD.*

### Figura 12: Captação Mobile em 4 Etapas: Dica de m² e Coleta de Proprietário
![Captação Etapa 1](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-14-captacao-etapa1-dica-m2.png)
![Captação Etapa 2](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-15-captacao-etapa2-lgpd.png)
*À esquerda, Etapa 1 com cálculo de m² frente à média de Tangará da Serra; à direita, Etapa 2 com coleta de proprietário e aceite LGPD.*

### Figura 13: Captação Mobile: Câmera para Documentos e Conclusão
![Captação Etapa 3](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-16-captacao-etapa3-camera-docs.png)
![Captação Etapa 4](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-17-captacao-etapa4-concluida.png)
*À esquerda, Etapa 3 utilizando a câmera para digitalizar matrículas e fotos; à direita, Etapa 4 com confirmação e geração de placa.*

### Figura 14: Emissão Vetorial de Placa A4 com QR Code
![Placa A4 QR Code](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-18-modal-qrcode-placa-a4.png)
*Modal vetorial para download e impressão em formato A4 padronizado para vitrines e fachadas.*

### Figura 15: Radar Geográfico de Mercado com Raio de 1 a 5 km
![Mapa Raio 1 a 5 km](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-19-mercado-mapa-raio-1a5km.png)
*Mapeamento OpenStreetMap com cálculo geodésico de Haversine exibindo imóveis no entorno de Tangará da Serra.*

### Figura 16: Gráfico de Barras: Guimarães vs Concorrência
![Barras Concorrência](/home/ubuntu/projects/Imob_facil/docs/manual/imagens/print-20-mercado-barras-concorrencia.png)
*Comparativo em barras da participação de mercado da Guimarães frente aos concorrentes mapeados.*

---

**Guimarães Negócios Imobiliários Ltda. & Kytto Tecnologia**  
*Tangará da Serra — Mato Grosso · 2026*  
*Documento homologado em conformidade com o Pacote 5c e verificado em ambiente de produção.*
