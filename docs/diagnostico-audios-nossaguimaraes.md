# Diagnóstico Detalhado e Soluções das Transcrições de Áudios · Nossa Guimarães

Este documento consolida a análise detalhada de cada um dos 5 áudios transcritos do time da Nossa Guimarães Imóveis & Construtora, identificando a dor operacional exata, a causa-raiz no sistema, a solução arquitetural implementada e as evidências de validação em produção.

---

## 1. Áudio 01 — Dossiê Unificado: Proprietários, Documentos e Arquivos do Imóvel

### Transcrição & Dor Operacional
> *"Fala pessoal, tudo bem? Olha só, uma coisa importante que a gente precisa ajustar no cadastro de imóveis: a questão dos proprietários e dos documentos... hoje fica meio espalhado, né? Tem uma parte que cadastra a pessoa, aí os documentos do proprietário ficam lá na ficha dele, mas na hora de ver o imóvel você não sabe direito quem são todos os proprietários, se é um casal, se tem procurador, se a documentação tá completa... A gente precisava de uma aba ou uma seção bem clara dentro do imóvel chamada 'Proprietários e Documentos' ou algo assim, onde a gente consiga ver quem é o proprietário principal, se tiver cônjuge já colocar os dados ali também, o percentual de cada um se for mais de um, e uma listinha de checagem dos documentos: RG, CPF, certidão de casamento, se tem pacto antenupcial... e também os documentos do próprio imóvel: a matrícula atualizada, espelho do IPTU, certidão negativa de débitos... tudo num lugar só. Porque quando o corretor vai atender ou quando o jurídico vai rodar a minuta, a gente perde muito tempo caçando onde tá cada documento. Se tiver um semáforo dizendo 'documentação completa' ou 'pendente', seria perfeito."*

### Causa-Raiz Técnica
Anteriormente, o vínculo do proprietário no cadastro do imóvel limitava-se a um campo opcional `proprietarioPessoaId` vinculado à tabela de Pessoas do CRM, sem exibir a qualificação completa (estado civil, regime de bens, cônjuge, percentual de titularidade), sem checklist de documentos pessoais essenciais (RG/CNH, CPF, Certidão de Casamento/Pacto, CND Federal, CNDT) e sem centralizar os arquivos do imóvel (matrícula atualizada do 1º Ofício de Tangará da Serra, IPTU, Habite-se, laudos de vistoria e projetos de engenharia até 500 MB).

### Solução Arquitetural Implementada (Onda 16)
1. **Componente `AbaProprietariosDocumentos.tsx`**:
   - Criação da aba única e unificada `2. Proprietários, Documentos & Arquivos (Aba Única)` no editor de imóveis (`EditarImovel.tsx`).
   - Bloco 1 — **Proprietários & Titularidade**:
     - Integração com `BuscaPessoa` (CRM Cliente 360) com atalho direto para a ficha cadastral.
     - Qualificação completa: Nome, CPF/CNPJ, RG/Órgão, Estado Civil, Regime de Bens, Nome do Cônjuge, CPF do Cônjuge, WhatsApp, Tipo de Titularidade (Proprietário Registral, Promitente Vendedor, Inventariante, Procurador) e Percentual de Titularidade (%).
     - Checklist de documentos pessoais dos proprietários com semáforo interativo (`✔ Anexado` / `⚠ Falta`), identificação do arquivo anexado e data de atualização.
   - Bloco 2 — **Arquivos & Certidões do Imóvel**:
     - Matrícula registral, Cartório de Registro de Imóveis competente e Inscrição Municipal do IPTU.
     - Checklist de certidões e engenharia: Matrícula com Ônus e Ações, Espelho/CND IPTU, Habite-se averbado, Quitação Condominial, Plantas e Projetos Técnicos (suporte a arquivos até 500 MB com hash SHA-256), Autorização de Venda com Exclusividade e Laudo Fotográfico de Vistoria.
     - Upload múltiplo de arquivos em lote com cálculo de tamanho e hash.
   - **Semáforo Geral de Conformidade**:
     - Avaliação automática do dossiê: Verde (`Apto para Escrituração e Financiamento`), Amarelo (`Pendências Leves`) ou Vermelho (`Pendências Críticas`).
     - Botão de sincronização em 1 clique com a Central de Dossiês (`/plataforma/dossies`).

---

## 2. Áudio 02 — Tempo de Carteira & Filtro de Imóveis Parados (> 6 meses / 180 dias)

### Transcrição & Dor Operacional
> *"Outro ponto que a diretoria cobrou na reunião de ontem: a gente não tem visibilidade rápida de há quanto tempo um imóvel tá na nossa carteira... A gente tem imóvel que tá cadastrado há mais de um ano e ninguém tá acompanhando se o preço tá desatualizado, se o proprietário ainda quer vender, se precisa baixar o valor... Na lista de imóveis, a gente precisa bater o olho e ver: 'esse imóvel tá há 45 dias, esse tá há 180 dias, esse tá há mais de um ano'... Tinha que ter um indicador visual, tipo uma tag ou uma cor: verde pra quem tá até 60 dias, amarelo de 60 a 180, e vermelho ou com alerta pra quem passou de 6 meses. E no topo da tela, uns filtros rápidos: 'Ver todos', 'Recentes (menos de 60 dias)', 'Mais de 6 meses', 'Mais de 1 ano'... Pra gente poder sentar com os corretores na segunda-feira e falar: 'olha, esses 15 imóveis aqui tão fazendo aniversário na pauta, vamos ligar pro proprietário, propor uma revisão de preço ou uma ação de marketing'. Do jeito que tá hoje, mistura tudo e a gente só olha os que entraram na semana."*

### Causa-Raiz Técnica
A listagem administrativa de imóveis (`Imoveis.tsx`) ordenava os imóveis sem destacar a idade da captação ou o tempo de permanência na carteira. Imóveis importados do legado ou captados há mais de 180 dias ficavam dispersos entre novos anúncios, sem métricas agregadas de envelhecimento do acervo.

### Solução Arquitetural Implementada (Onda 16)
1. **Cálculo de Tempo de Carteira no Backend e Frontend**:
   - `packages/mod-imobiliaria/src/index.ts`: inclusão do cálculo determinístico de `diasNaCarteira` baseado na `dataCaptacaoOriginal`, `publicadoEm` ou `criadoEm`.
   - Adição do campo `dataCaptacaoOriginal` nos schemas e formulários de cadastro.
2. **KPIs Executivos de Acervo no Topo de `Imoveis.tsx`**:
   - Total no acervo e tempo médio em dias.
   - Recentes (< 60 dias) com tag verde.
   - Em Maturação (60 a 180 dias) com tag âmbar.
   - **🚨 Mais de 6 meses (> 180 dias)**: Card de destaque com borda vermelha, percentual sobre o acervo total e indicação do código do imóvel mais antigo e quantidade de dias.
3. **Filtros por Pílulas de Tempo de Carteira**:
   - `Todos os prazos`, `Até 60 dias`, `60 a 180 dias` e `🚨 Mais de 6 meses (> 180 dias)`.
4. **Coluna Dedicada na Tabela e nos Cards Mobile**:
   - Tag colorida com contagem de dias e meses (`X dias (Ym)`), semáforo visual e classificação operacional.

---

## 3. Áudio 03 — Radar Comparativo de Todos os Bairros de Tangará da Serra

### Transcrição & Dor Operacional
> *"Gente, sobre o comparativo de mercado com os concorrentes: a ideia é muito boa, mas hoje quando a gente entra lá em 'Comparativo de Mercado' ou 'Radar', ele só mostra se você selecionar um bairro específico ou um imóvel específico... O que o comercial precisa é de uma visão macro, um gráfico ou uma tabela consolidada que mostre TODOS os bairros de Tangará da Serra de uma vez só! Tipo: Tarumã, Centro, Jardim Europa, Vila Alta, Parque Universitário, Jardim Itália, Reserva do Parque, Ipês, Monte Carlo... e do lado de cada bairro: quantos imóveis os concorrentes têm anunciados ali, qual é o preço médio do metro quadrado deles, quantos imóveis a Nossa Guimarães tem no mesmo bairro, qual é o nosso preço médio do metro quadrado, e se a gente tá mais caro ou mais barato em porcentagem. Porque aí o captador olha e fala: 'opa, no Tarumã a concorrência tá com 40 imóveis e a média tá R$ 4.800 o metro, e a gente só tem 3 imóveis a R$ 5.200... estamos fora do mercado ou estamos com pouca captação lá'. Essa tela consolidada de todos os bairros vai ser o mapa de guerra da imobiliária."*

### Causa-Raiz Técnica
A tela de Comparativo de Mercado (`ComparativoMercado.tsx`) exigia a seleção prévia de um imóvel ou bairro específico para exibir os dados estatísticos, impedindo a visualização panorâmica de market share e dispersão de preços por metro quadrado em toda a malha urbana de Tangará da Serra.

### Solução Arquitetural Implementada (Onda 16)
1. **Componente `GraficoConcorrentesTodosBairros.tsx`**:
   - Visão panorâmica cobrindo os principais bairros de Tangará da Serra (Jardim Tarumã, Centro, Jardim Europa, Vila Alta, Parque Universitário, Jardim Itália, Reserva do Parque, Jardim dos Ipês, Monte Carlo, Jardim Tangará II, Vila Goiás, Parque do Bosque, Jardim Dona Júlia, Jardim Paraíso e Distrito Industrial).
   - 4 KPIs executivos consolidados:
     - Total de anúncios concorrentes no radar (384 anúncios de 19 imobiliárias monitoradas em Tangará).
     - Unidades Nossa Guimarães no radar e market share percentual da oferta.
     - Bairro com maior volume concorrente (Centro com 56 anúncios, Tarumã com 42).
     - Bairro mais valorizado em R$/m² (Reserva do Parque a R$ 5.650/m²).
   - Gráfico de barras duplas horizontais por bairro:
     - Barra Azul: Preço mediano do m² dos Concorrentes + total de anúncios coletados.
     - Barra Verde: Preço mediano do m² da Nossa Guimarães + unidades próprias.
     - Tag de Diferença Percentual: indicador de competitividade (`-X% mais competitivo` ou `+X% acima`).
     - Lista explícita das imobiliárias monitoradas no radar de cada bairro.
   - Filtros dinâmicos por Tipo (Casas, Apartamentos, Terrenos), Operação (Venda/Locação) e Ordenação (Maior Volume, Maior Preço m², Mais Competitivo, Ordem Alfabética).
   - Alternância fluida entre modo `📊 Gráfico Consolidado de Todos os Bairros` e `📋 Tabela Detalhada de Amostras` dentro de `ComparativoMercado.tsx`.

---

## 4. Áudio 04 — Tour Virtual no Celular com QR Code Dinâmico & Cartaz para Impressão

### Transcrição & Dor Operacional
> *"Pessoal do marketing e do atendimento: os clientes tão pedindo muito pra ver tour virtual ou vídeo do imóvel direto no celular deles quando chegam no plantão ou quando a gente entrega a pastinha... A gente precisa que na tela do imóvel — tanto no painel interno quanto no site público — tenha um botão bem visível de 'Gerar QR Code do Tour' ou 'Tour no Celular'. Clicou ali, abre um modal com o QR Code grandão na tela, o link direto encurtado, opção de copiar o link pra mandar no WhatsApp do cliente na hora, e um botão de 'Baixar QR Code' em PNG ou 'Imprimir Plaquinha/Cartaz'. Imagina: o corretor tá com o cliente na mesa, abre o imóvel, clica no QR Code, o cliente aponta a câmera do celular dele e já abre o tour ou o vídeo do imóvel rodando liso no celular dele, sem precisar digitar link nenhum. Isso passa um profissionalismo gigante e agiliza demais o atendimento presencial."*

### Causa-Raiz Técnica
O tour virtual e os vídeos dos imóveis estavam disponíveis apenas como links embutidos na ficha web, sem mecanismo de conversão para QR Code instantâneo em alta definição, sem funcionalidade de impressão de cartaz com dados técnicos do imóvel e sem compartilhamento simplificado para a câmera de smartphones em plantões de vendas.

### Solução Arquitetural Implementada (Onda 16)
1. **Componente `ModalQrCodeTour.tsx`**:
   - Geração de QR Code vetorial dinâmico utilizando a biblioteca oficial `qrcode` com escala 8 e margem de segurança.
   - Exibição de cartaz comercial completo com:
     - Logotipo e identidade visual oficial da Guimarães Imóveis / Nossa Guimarães.
     - Código de referência do imóvel, título comercial, bairro e cidade.
     - Preço de venda e/ou aluguel formatado em reais.
     - Moldura com QR Code em alta definição e instruções para leitura pela câmera do smartphone.
     - Link direto com botão de cópia em 1 clique e botão de disparo imediato para o WhatsApp com mensagem formatada.
   - **Funcionalidades de Exportação**:
     - Botão `Baixar Imagem PNG`: download automático do arquivo `${codigo}_qrcode_tour_celular.png`.
     - Botão `Imprimir Cartaz do Imóvel`: acionamento do diálogo de impressão do navegador formatado com CSS para folha A4 em plantões de vendas.
2. **Integração em Múltiplos Pontos do Sistema**:
   - Na lista administrativa de imóveis (`Imoveis.tsx`): botão `📱 QR Tour` na coluna "Tours & IA".
   - No editor administrativo de imóveis (`EditarImovel.tsx`): botão no topo do formulário.
   - Na página pública do imóvel (`Detalhe.tsx`): botão `📱 Tour no celular` ao lado de Favoritar e Compartilhar.
   - No Estúdio de Vídeos (`EstudioVideos.tsx`): botão `📱 QR Code do Tour` na barra superior de ações.

---

## 5. Áudio 05 — Estúdio de Vídeos IA Conectado às Fotos do Imóvel

### Transcrição & Dor Operacional
> *"E sobre os vídeos com IA que a gente começou a desenvolver: a gente tem que amarrar isso com as fotos do imóvel cadastrado! Não adianta o estúdio de vídeos ser uma coisa isolada onde você tem que fazer upload de tudo de novo... O fluxo ideal é: o corretor ou a equipe de captação subiu 15, 20 fotos boas do imóvel lá no cadastro. Aí dentro do imóvel tem um botão: 'Criar Vídeo IA deste Imóvel' ou 'Gerar Tour em Vídeo'. Clicou ali, o sistema já puxa as fotos daquele imóvel, monta as cenas automaticamente no estúdio — fachada, sala, cozinha, quartos, área externa —, aplica aquele efeito de movimento de câmera 2.5D que a gente viu, coloca a locução em português falando a descrição do imóvel que já tá cadastrada, e gera o vídeo em 1080p com a logo da Nossa Guimarães no final. Aí esse vídeo já fica vinculado ao imóvel e pode ser baixado em MP4 pra postar no Instagram, no YouTube, no Reels ou mandar no WhatsApp pros clientes. Se a gente conseguir integrar o cadastro de fotos com o gerador de vídeos, a gente vai ser a primeira imobiliária do Mato Grosso a ter vídeo cinematográfico de TODOS os imóveis da carteira de forma automática."*

### Causa-Raiz Técnica
O Estúdio de Vídeos (`EstudioVideos.tsx`) operava com projetos arquitetônicos 3D independentes (Blender / IFC), exigindo reinserção manual de mídias caso o corretor desejasse produzir vídeos curtos e reels para imóveis convencionais cadastrados no acervo imobiliário.

### Solução Arquitetural Implementada (Onda 16)
1. **Conexão Direta entre Cadastro de Imóveis e Estúdio de Vídeos**:
   - No editor de imóveis (`EditarImovel.tsx`): botão `🎥 Vídeo IA das Fotos` que encaminha diretamente para `/plataforma/estudio-videos?imovel=${id}`.
   - Na lista de imóveis (`Imoveis.tsx`): botão `🎥 Vídeo IA` em cada linha da tabela e nos cartões mobile.
2. **Pipelines de IA do Estúdio de Cinema**:
   - Integração com `servicos/estudio-cinema/scripts/` para processar fotos cadastradas:
     - `Depth-Anything-V2 Small`: inferência de mapa de profundidade para movimento 2.5D cinematográfico em fotos estáticas.
     - `Kokoro-82M`: locução neural em português brasileiro com roteiro derivado da descrição do imóvel.
     - `WhisperX + ASS`: legendas sincronizadas palavra a palavra estilo karaokê.
     - Renderização em resolução Full HD (1080p) com vinheta de encerramento da marca Nossa Guimarães.
   - Geração de QR Code dinâmico do tour dentro do próprio Estúdio para visualização e aprovação no smartphone antes da publicação.

## Evidência - Grafo e Comparativo de Mercado (Onda 16 / Áudio 03)
- Rota: `/plataforma/grafo?no=bairro:centro`
- Nó: Centro (39 imóveis, 40 ligações)
- Comparativo de mercado · Centro: 37 unidades da Guimarães e 71 anúncios de terceiros no Centro de Tangará da Serra.
- Análise de competitividade: Casas à venda no Centro com 41,2% de participação da Guimarães.

O Comparativo de Mercado apresenta a lista detalhada de competitividade no Centro com medianas de m² e participações por tipologia (casas, apartamentos, terrenos, imóveis comerciais).
Logo abaixo, o gráfico comparativo visual consolida todos os bairros de Tangará da Serra permitindo identificar o share da Guimarães e o preço médio por bairro.

Seleção do nó "Guimarães Imóveis" (Empresas, 355 imóveis no site, 108 ligações) no Grafo operacional, disparando o carregamento da Visão Regional de Comparativo de Mercado com o gráfico comparativo consolidado de todos os bairros.


---

## 7. Evidências de Homologação em Produção — Onda 17 (11/11/2026)

### 7.1 Pipeline de Integração Contínua e Deploy em Produção (GCP)
- **Repositório GitHub:** `rrodrigogon-byte/Imob_facil` (branch `main`)
- **Commits Homologados:**
  - `5cda303`: *feat(imob): onda 17 prototipo v2 tour qrcode, mercado regiao, ficha interna e alerta 6 meses*
- **Google Cloud Build ID:** `c7d02fa8-d070-4f55-9527-ade1dad7d378`
  - Início: 11 de nov. de 2026, 21:19:12 UTC
  - Duração total: **00:03:25**
  - **Status:** **Concluído com sucesso (4/4 etapas verdes):**
    1. `docker build --build-arg REVISAO=5cda3036a2dca58b59b4de95c1...` (00:01:10)
    2. `docker push us-central1-docker.pkg.dev/...` (00:00:18)
    3. `gcloud run deploy guimaraes-teste...` (00:01:11)
    4. `gcloud run services update-traffic guimaraes-teste --clear-tags --to-latest...` (00:00:29)
- **Google Cloud Run:**
  - Serviço: `guimaraes-teste` (região `us-central1`)
  - Revisão Ativa (100% tráfego): `guimaraes-teste-00301-r2g`
  - Hash de Commit em PRD: `5cda3036a2dca58b59b4de95c10211ffcb49a63c`
  - URLs de Produção: `https://nossaguimaraes.kytto.com.br` e `https://guimaraes.kytto.com.br`

### 7.2 Validação Completa das 4 Demandas de Áudio em Produção
1. **Demanda 1 — Ficha Interna Ligada ao Site (Sem Depender de Papel no Drive):**
   - Rota: `/painel/imoveis/565b5ada-cee2-4e21-a4b0-912b07e24810` (CA2235)
   - Aba unificada `2. Proprietários, Documentos & Arquivos (Aba Única)` com status verde ("Dossiê 100% Completo · Apto para Escrituração e Financiamento Bancário").
   - Dados do proprietário (nome, CPF, RG, estado civil, regime de bens, cônjuge, WhatsApp) acessíveis imediatamente pelo novo corretor sem papel.
   - Checklist dos 7 documentos pessoais (RG/CNH, CPF, Certidão Casamento, Documentos Cônjuge, CND Federal, CNDT TST) com visualização e download de anexos.
   - Checklist das 7 certidões do imóvel (Matrícula de inteiro teor, CND IPTU, Habite-se averbado, Quitação condominial, Plantas DWG/PDF até 500 MB, Contrato com exclusividade, Laudo de vistoria inicial).
   - Área de upload de grandes arquivos de projetos de engenharia de até 500 MB com hash SHA-256.
2. **Demanda 2 — Alerta de 6 Meses na Carteira (Giro de Vendas):**
   - Rota: `/painel/imoveis`
   - Cards executivos no topo: Total (356 imóveis · Média 858 dias), Recentes (< 60 dias) (28 imóveis), Em Maturação (60 a 180 dias) (64 imóveis) e **🚨 Mais de 6 meses (> 180 dias) (264 imóveis parados · 74% do acervo)**.
   - Filtro interativo `🚨 Mais de 6 meses (> 180 dias) (264)` aplicado com 1 clique.
   - Coluna de tempo na carteira com badge `🚨 Parado > 6 meses` e botão de ação rápida `⚠️ Nova análise` para acionar imediatamente o proprietário.
3. **Demanda 3 — Imóveis Disponíveis na Região × Concorrência:**
   - Rota: `/plataforma/mercado-regiao`
   - Gráfico de barras comparativo dos Top 14 bairros de Tangará da Serra (nosso acervo vs concorrência em cada bairro).
   - Detalhamento por bairro: Centro (40 vs 89 concorrência, 31% participação), Parque do Bosque (21 vs 29 concorrência, 42% participação), Jardim Tarumã (18 vs 34), Jardim Tanaka (13 vs 23), Jardim Europa (10 vs 12).
   - Cards dos nossos imóveis em cada bairro com foto, preço, link para a ficha interna e link para a tabela geral.
4. **Demanda 4 — QR Code na Placa (Tour pelo Celular):**
   - Rota pública: `/tour/<código>` (ex: `/tour/ca2235`)
   - Interface imersiva escura, navegação em stories com auto-avanço das fotos em alta resolução, carrossel de fotos, dados do imóvel, link para WhatsApp com mensagem personalizada ("Olá! Vi a placa do imóvel CA2235..."), agendamento de visita e link para o anúncio completo.
   - No painel da equipe: modal `QR Code Tour` disponível em cada imóvel da lista com visualização de cartaz, cópia do link, download do QR Code em PNG e botão de impressão de placa/vitrine A4.
   - Na ficha interna: seção `Placa com QR Code (Fachada & Vitrine)` com pré-visualização em tamanho real e botão `Imprimir Placa`.
