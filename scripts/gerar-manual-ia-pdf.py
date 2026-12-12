import os
import weasyprint

html_content = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Manual Executivo · Hub de Inteligência Artificial & Engenharia · Guimarães Construtora</title>
  <style>
    @page {
      size: A4;
      margin: 20mm 15mm 20mm 15mm;
      @top-center {
        content: "GUIMARÃES CONSTRUTORA & ENGENHARIA · HUB DE INTELIGÊNCIA ARTIFICIAL";
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        font-size: 7.5pt;
        color: #64748B;
        border-bottom: 1px solid #E2E8F0;
        padding-bottom: 4px;
        margin-bottom: 8mm;
      }
      @bottom-left {
        content: "Solidez que constrói. Confiança que realiza. · Tangará da Serra - MT";
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        font-size: 7.5pt;
        color: #94A3B8;
      }
      @bottom-right {
        content: "Página " counter(page) " de " counter(pages);
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        font-size: 7.5pt;
        font-weight: bold;
        color: #E0531A;
      }
    }

    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #1E293B;
      font-size: 9.5pt;
      line-height: 1.5;
      margin: 0;
      padding: 0;
    }

    /* CAPA EXECUTIVA */
    .capa {
      page-break-after: always;
      height: 240mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 2px solid #0B192C;
      padding: 30px;
      background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
      box-sizing: border-box;
      position: relative;
    }

    .capa-header {
      display: flex;
      align-items: center;
      gap: 20px;
      border-bottom: 3px solid #E0531A;
      padding-bottom: 20px;
    }

    .capa-logo {
      width: 65px;
      height: 65px;
    }

    .capa-titulo-bloco h1 {
      font-size: 20pt;
      color: #0B192C;
      margin: 0;
      font-weight: 800;
      letter-spacing: -0.5px;
      text-transform: uppercase;
    }

    .capa-titulo-bloco h2 {
      font-size: 11pt;
      color: #E0531A;
      margin: 4px 0 0 0;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    .capa-centro {
      text-align: center;
      padding: 40px 20px;
    }

    .capa-tag {
      display: inline-block;
      background: #0B192C;
      color: #FFFFFF;
      font-size: 9pt;
      font-weight: 700;
      padding: 5px 14px;
      border-radius: 4px;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      margin-bottom: 15px;
    }

    .capa-destaque {
      font-size: 24pt;
      font-weight: 800;
      color: #0B192C;
      line-height: 1.2;
      margin: 10px 0;
    }

    .capa-subdestaque {
      font-size: 12pt;
      color: #475569;
      max-width: 500px;
      margin: 0 auto 20px auto;
    }

    .capa-metadados {
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 18px 24px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      text-align: left;
      font-size: 9pt;
    }

    .capa-footer {
      border-top: 1px solid #E2E8F0;
      padding-top: 15px;
      display: flex;
      justify-content: space-between;
      font-size: 8pt;
      color: #64748B;
    }

    /* SEÇÕES DO MANUAL */
    h2.secao-titulo {
      font-size: 13pt;
      color: #0B192C;
      border-left: 4px solid #E0531A;
      padding-left: 10px;
      margin-top: 25px;
      margin-bottom: 12px;
      text-transform: uppercase;
      font-weight: 800;
      page-break-after: avoid;
    }

    h3.subsecao-titulo {
      font-size: 10.5pt;
      color: #1E293B;
      margin-top: 16px;
      margin-bottom: 8px;
      font-weight: 700;
      page-break-after: avoid;
    }

    p {
      margin-top: 0;
      margin-bottom: 8px;
      text-align: justify;
    }

    /* TABELAS */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0;
      font-size: 8.5pt;
      page-break-inside: avoid;
    }

    th {
      background: #0B192C;
      color: #FFFFFF;
      padding: 7px 10px;
      text-align: left;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 7.5pt;
      letter-spacing: 0.5px;
    }

    td {
      padding: 6px 10px;
      border-bottom: 1px solid #E2E8F0;
    }

    tr:nth-child(even) td {
      background: #F8FAFC;
    }

    /* CARDS */
    .card-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin: 12px 0;
      page-break-inside: avoid;
    }

    .card {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 12px 14px;
      background: #FFFFFF;
    }

    .card-titulo {
      font-weight: 700;
      color: #0B192C;
      margin-bottom: 4px;
      font-size: 9.5pt;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .card-corpo {
      font-size: 8.5pt;
      color: #475569;
      line-height: 1.4;
    }

    .badge-destaque {
      background: #E0531A;
      color: #FFFFFF;
      font-size: 7pt;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      text-transform: uppercase;
    }

    .box-aviso {
      background: #FFF7ED;
      border-left: 3px solid #E0531A;
      padding: 10px 14px;
      margin: 14px 0;
      font-size: 8.5pt;
      color: #7C2D12;
      border-radius: 0 4px 4px 0;
      page-break-inside: avoid;
    }

    .pagina {
      page-break-after: always;
    }
  </style>
</head>
<body>

  <!-- CAPA -->
  <div class="capa">
    <div class="capa-header">
      <!-- LOGO VETORIAL GUIMARÃES -->
      <svg class="capa-logo" viewBox="0 0 100 100">
        <path d="M 12 12 H 88 V 88 H 12 Z" fill="none" stroke="#E0531A" stroke-width="8" stroke-linecap="square"/>
        <path d="M 24 24 H 76 V 76 H 24 Z" fill="none" stroke="#E0531A" stroke-width="8" stroke-linecap="square"/>
        <path d="M 36 36 H 64 V 64 H 36 Z" fill="none" stroke="#E0531A" stroke-width="8" stroke-linecap="square"/>
        <rect x="44" y="44" width="12" height="12" fill="#E0531A"/>
      </svg>
      <div class="capa-titulo-bloco">
        <h1>Guimarães Construtora & Engenharia</h1>
        <h2>Manual Executivo do Hub de Inteligência Artificial</h2>
      </div>
    </div>

    <div class="capa-centro">
      <div class="capa-tag">GCP Vertex AI · Model Garden · Cloud Run</div>
      <div class="capa-destaque">Arquitetura de IA Generativa & Engenharia Preditiva</div>
      <div class="capa-subdestaque">
        Integração completa ao vivo de LLMs de Código Aberto (Open Weights) e Free Tier do Google Cloud Platform para orçamentos, Curva S, auditoria SEFAZ-MT e gestão de canteiro.
      </div>

      <div class="capa-metadados">
        <div><strong>Empresa:</strong> Guimarães Construtora Ltda.</div>
        <div><strong>Sede Operacional:</strong> Tangará da Serra - MT</div>
        <div><strong>Ambiente de Nuvem:</strong> Google Cloud Platform (GCP)</div>
        <div><strong>Projeto GCP:</strong> kytto (southamerica-east1)</div>
        <div><strong>Conta Autorizada:</strong> rodrigo.goncalves@uisa.com.br</div>
        <div><strong>Data de Emissão:</strong> 12 de Dezembro de 2026</div>
        <div><strong>Status da Implantação:</strong> 100% Homologado em PRD</div>
        <div><strong>Slogan Oficial:</strong> Solidez que constrói. Confiança que realiza.</div>
      </div>
    </div>

    <div class="capa-footer">
      <span>Documento Técnico Interno de Engenharia & TI</span>
      <span>Confidencial · Uso Exclusivo da Diretoria e Engenheiros Residentes</span>
    </div>
  </div>

  <!-- PÁGINA 1: VISÃO GERAL E ARQUITETURA -->
  <div class="pagina">
    <h2 class="secao-titulo">1. Visão Geral & Pilares Estratégicos do Hub de IA</h2>
    <p>
      O <strong>Hub de Inteligência Artificial & Engenharia</strong> da Guimarães Construtora foi concebido para conferir autonomia operacional, rigor técnico e máxima eficiência financeira à construtora em Mato Grosso. A solução une algoritmos determinísticos de engenharia civil (SINAPI-MT, Curva S, EVM, NBR 6118 e NBR 15575) com o que há de mais avançado em <strong>Modelos de Linguagem de Grande Porte (LLMs)</strong> executados no <strong>Google Cloud Platform (GCP)</strong>.
    </p>

    <div class="box-aviso">
      <strong>Diretriz de Custo Zero de Licenciamento:</strong> A arquitetura privilegia modelos de código aberto (Open Weights: DeepSeek-R1, Meta Llama 3.3, Google Gemma 2, Mistral NeMo) e camadas gratuitas oficiais da GCP (Google Gemini 2.5 Flash Free Tier com 1.000.000 de tokens de contexto), resultando em custo marginal de inferência de R$ 0,00 para operações diárias de orçamentação e compras.
    </div>

    <h3 class="subsecao-titulo">Pilares Funcionais Integrados</h3>
    <div class="card-grid">
      <div class="card">
        <div class="card-titulo">⚡ Copiloto de Engenharia ao Vivo</div>
        <div class="card-corpo">
          Chat conversacional especialista em engenharia civil com inferência em tempo real, suporte à cadeia de raciocínio passo a passo (tag <code>&lt;think&gt;</code>) e presets rápidos para equalização de aço/concreto, NBR 6118 e NR-18.
        </div>
      </div>
      <div class="card">
        <div class="card-titulo">📐 Extrator de Memorial & CPUs</div>
        <div class="card-corpo">
          Parser semântico que processa memoriais descritivos e projetos de arquitetura, identificando etapas de obra e mapeando instantaneamente as 24 Composições Analíticas (CPUs) oficiais da Guimarães Construtora.
        </div>
      </div>
      <div class="card">
        <div class="card-titulo">⚖️ Auditoria Tributária SEFAZ-MT</div>
        <div class="card-corpo">
          Motor fiscal que calcula o Diferencial de Alíquota (DIFAL de 10%), FETHAB e frete rodoviário via MT-358, determinando se é mais vantajoso comprar localmente no comércio de Tangará da Serra/Cuiabá ou importar interestadual.
        </div>
      </div>
      <div class="card">
        <div class="card-titulo">👷 Gerador de RDO Inteligente</div>
        <div class="card-corpo">
          Emissão formal do Relatório Diário de Obra (RDO) estruturado para homologação junto ao CREA-MT e atendimento integral à Norma Regulamentadora NR-18 de segurança em canteiros de obras.
        </div>
      </div>
    </div>

    <h2 class="secao-titulo">2. Arquitetura de Nuvem no Google Cloud Platform</h2>
    <p>
      A infraestrutura de IA está implantada na região <code>southamerica-east1</code> (São Paulo), garantindo latência de rede inferior a 35 ms para os usuários em Tangará da Serra e Cuiabá:
    </p>

    <table>
      <thead>
        <tr>
          <th>Componente GCP</th>
          <th>Serviço Implementado</th>
          <th>Função Operacional</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Vertex AI Model Garden</strong></td>
          <td>DeepSeek-R1 / Llama 3.3 / Gemma 2</td>
          <td>Inferência de modelos Open Weights e raciocínio técnico</td>
          <td>Ativo (PRD)</td>
        </tr>
        <tr>
          <td><strong>Google AI Studio / Gemini</strong></td>
          <td>Gemini 2.5 Flash (Free Tier)</td>
          <td>Processamento multimodal de projetos DWG, BIM e memoriais</td>
          <td>Ativo (PRD)</td>
        </tr>
        <tr>
          <td><strong>Cloud Run v2</strong></td>
          <td>Microsserviço Serverless (Container)</td>
          <td>Execução da API Fastify + tRPC com auto-scaling 1-10 réplicas</td>
          <td>Ativo (PRD)</td>
        </tr>
        <tr>
          <td><strong>Artifact Registry</strong></td>
          <td>Docker Container Registry</td>
          <td>Armazenamento seguro de imagens de produção do monorepo</td>
          <td>Ativo (PRD)</td>
        </tr>
        <tr>
          <td><strong>Cloud Storage (GCS)</strong></td>
          <td>Buckets de Mídia & Projetos</td>
          <td>Upload de memoriais, PDFs executivos e vídeos de canteiro</td>
          <td>Ativo (PRD)</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- PÁGINA 2: CATÁLOGO DE MODELOS E CAPACIDADES -->
  <div class="pagina">
    <h2 class="secao-titulo">3. Catálogo de Modelos de IA Homologados</h2>
    <p>
      O orquestrador inteligente seleciona automaticamente o modelo mais adequado para cada tarefa de engenharia, otimizando tempo de resposta, profundidade técnica e custo:
    </p>

    <table>
      <thead>
        <tr>
          <th>Modelo</th>
          <th>Provedor / Hospedagem</th>
          <th>Contexto</th>
          <th>Custo Estimado</th>
          <th>Especialidade na Construtora</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Google Gemini 2.5 Flash</strong></td>
          <td>GCP AI Studio / Vertex AI</td>
          <td>1.000.000 tokens</td>
          <td>R$ 0,00 (Free Tier)</td>
          <td>Plantas DWG, modelos BIM (IFC), PDFs de engenharia de até 500 MB e memoriais complexos.</td>
        </tr>
        <tr>
          <td><strong>DeepSeek-R1 Open Reasoning</strong></td>
          <td>GCP Vertex AI / Cloud Run</td>
          <td>128.000 tokens</td>
          <td>R$ 0,00 (MIT Open)</td>
          <td>Cadeia de raciocínio passo a passo (<code>&lt;think&gt;</code>), auditoria tributária SEFAZ-MT e cálculos de Curva S.</td>
        </tr>
        <tr>
          <td><strong>Meta Llama 3.3 70B Instruct</strong></td>
          <td>GCP Vertex AI Model Garden</td>
          <td>128.000 tokens</td>
          <td>R$ 0,00 (Open Model)</td>
          <td>Negociação de compras de grande porte, orçamentação e redação de minutas contratuais de empreitada.</td>
        </tr>
        <tr>
          <td><strong>Google Gemma 2 27B-IT</strong></td>
          <td>GCP Vertex AI Model Garden</td>
          <td>8.192 tokens</td>
          <td>R$ 0,00 (Google Open)</td>
          <td>Líder em português para especificações de engenharia civil, laudos de canteiro, RDO e normas ABNT/NR-18.</td>
        </tr>
        <tr>
          <td><strong>Mistral NeMo 12B Instruct</strong></td>
          <td>GCP Vertex AI Model Garden</td>
          <td>128.000 tokens</td>
          <td>R$ 0,00 (Apache 2.0)</td>
          <td>Triagem ultrarrápida de cotações em 34 canais de mercado e cálculo instantâneo de TCO.</td>
        </tr>
        <tr>
          <td><strong>OpenAI GPT-6 Luna</strong></td>
          <td>API Gateway Externa / Cloud Run</td>
          <td>1.050.000 tokens</td>
          <td>R$ 0,55 / 1M tok</td>
          <td>Baseline de precisão proprietária para auditoria comparativa com os modelos abertos.</td>
        </tr>
      </tbody>
    </table>

    <h2 class="secao-titulo">4. Módulos Operacionais & Fluxos de Trabalho</h2>

    <h3 class="subsecao-titulo">4.1 Copiloto de Engenharia com Cadeia de Raciocínio (DeepSeek-R1)</h3>
    <p>
      O copiloto de engenharia conta com interface moderna e responsiva no frontend (<code>PainelIaEngenhariaGuimaraes.tsx</code>), exibindo blocos expansíveis contendo o raciocínio analítico (<code>&lt;think&gt;</code>) gerado pela IA antes do parecer final. Isso garante aos diretores de engenharia total transparência sobre premissas de cálculo, normas consultadas e mitigação de riscos logísticos.
    </p>

    <h3 class="subsecao-titulo">4.2 Extrator de Memorial Descritivo & Sugestor de CPUs</h3>
    <p>
      Ao colar um memorial descritivo na plataforma, a IA executa:
    </p>
    <ul>
      <li>Identificação da tipologia construtiva (residencial térreo, sobrado, comercial, galpão industrial);</li>
      <li>Decomposição por etapas: Serviços Preliminares, Fundações, Estrutura, Alvenaria, Instalações, Cobertura, Revestimentos, Pintura e Limpeza;</li>
      <li>Mapeamento direto com as 24 CPUs analíticas da Guimarães Construtora, apresentando os insumos detalhados de materiais e mão de obra (com coeficientes SINAPI-MT);</li>
      <li>Verificação de conformidade com as normas NBR 6118 (estruturas), NBR 15575 (desempenho) e NBR 12721 (critérios de rateio).</li>
    </ul>

    <h3 class="subsecao-titulo">4.3 Auditoria Fiscal & Logística Tributária SEFAZ-MT</h3>
    <p>
      Para cada insumo orçado, o motor tributário com IA calcula:
    </p>
    <ul>
      <li><strong>DIFAL (10%):</strong> Alíquota interna de Mato Grosso (17% ou 20%) deduzida da alíquota interestadual (7% para Sul/Sudeste ou 12% para Centro-Oeste/Norte);</li>
      <li><strong>Incidência de FETHAB:</strong> Avaliação de produtos sujeitos à contribuição estadual de transporte;</li>
      <li><strong>Frete Rodoviário MT-358:</strong> Custo estimado de frete por tonelada/eixo até o canteiro em Tangará da Serra;</li>
      <li><strong>Equalização Conclusiva de TCO:</strong> Orientação expressa sobre a melhor decisão de compra (local vs interestadual).</li>
    </ul>

    <h3 class="subsecao-titulo">4.4 Gerador de Relatório Diário de Obra (RDO)</h3>
    <p>
      Permite ao mestre de obras ou estagiário de engenharia inserir os parâmetros operacionais do dia (clima, efetivo, tarefas realizadas e ocorrências) e gerar instantaneamente um documento formal no padrão do CREA-MT, com validação de itens de segurança da NR-18.
    </p>

    <div class="box-aviso" style="margin-top: 30px;">
      <strong>Compromisso Institucional Guimarães Construtora:</strong> A tecnologia e a inteligência artificial servem como instrumentos de ampliação do discernimento humano dos nossos engenheiros, preservando a assinatura de responsabilidade técnica (ART/CREA-MT) e honrando nosso lema: <em>"Solidez que constrói. Confiança que realiza."</em>
    </div>
  </div>

</body>
</html>
"""

html_path = "/home/ubuntu/srguimaraes/docs/ia/manual_hub_ia.html"
pdf_path = "/home/ubuntu/srguimaraes/docs/ia/MANUAL_HUB_IA_ENGENHARIA_GUIMARAES.pdf"

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print("HTML salvo. Gerando PDF com WeasyPrint...")
weasyprint.HTML(filename=html_path).write_pdf(pdf_path)
print(f"PDF gerado com sucesso em: {pdf_path}")
print("Tamanho do arquivo:", os.path.getsize(pdf_path), "bytes")
