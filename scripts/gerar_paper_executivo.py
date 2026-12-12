import os, base64
from playwright.sync_api import sync_playwright

ASSETS_DIR = "/home/ubuntu/srguimaraes/docs/identidade-visual/assets"

def get_b64(fname):
    p = os.path.join(ASSETS_DIR, fname)
    if os.path.exists(p):
        with open(p, "rb") as f:
            data = base64.b64encode(f.read()).decode("utf-8")
        ext = fname.split(".")[-1].lower()
        mime = "image/svg+xml" if ext == "svg" else "image/png"
        return f"data:{mime};base64,{data}"
    return ""

# Imagens Oficiais e Redesign
img_anexo_original = get_b64("logo_guimaraes_oficial_original.png")
img_logo_oficial_v = get_b64("logo-guimaraes-oficial-atual.png")
img_logo_oficial_h = get_b64("logo-guimaraes-oficial-horizontal.png")
img_logo_mod_v = get_b64("logo-guimaraes-moderno.png")
img_logo_mod_h = get_b64("logo-guimaraes-moderno-horizontal.png")
img_logo_mod_dark = get_b64("logo-guimaraes-moderno-dark.png")
img_mono_oficial = get_b64("monograma-g-oficial.png")
img_mono_oficial_dark = get_b64("monograma-g-oficial-dark.png")
img_comp = get_b64("comparativo-propostas-logos.png")

# Demais assets de aplicação e estratégia
img_paleta = get_b64("paleta-cores-guimaraes.png")
img_placa_trad = get_b64("guimaraes_placa_tradicional.png")
img_placa_mod = get_b64("guimaraes_placa_obra.png")
img_papel_trad = get_b64("guimaraes_papelaria_tradicional.png")
img_papel_mod = get_b64("guimaraes_papelaria.png")
img_epi = get_b64("guimaraes_epi_capacete.png")
img_villa = get_b64("guimaraes_arquitetura_villa.png")
img_brand_board = get_b64("guimaraes_brand_board.png")

html_content = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Paper Executivo — Guimarães Construtora & Engenharia</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&family=Montserrat:wght@600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800;900&display=swap" rel="stylesheet">
<style>
  @page {{
    size: 1920px 1080px;
    margin: 0;
  }}
  * {{
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }}
  body {{
    background-color: #0B1424;
    color: #F8FAFC;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }}
  .slide {{
    width: 1920px;
    height: 1080px;
    page-break-after: always;
    position: relative;
    overflow: hidden;
    padding: 80px 100px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #0B1424;
  }}

  /* Gradientes de fundo */
  .bg-dark {{ background: radial-gradient(circle at 85% 15%, #162C4E 0%, #0B1424 70%); }}
  .bg-navy {{ background: radial-gradient(circle at 15% 85%, #13243D 0%, #080F1D 80%); }}
  .bg-light {{ background: #F8FAFC; color: #0F172A; }}

  /* Cabeçalhos de Slide */
  .slide-header {{
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 40px;
    border-bottom: 1px solid rgba(255,255,255,0.1);
    padding-bottom: 24px;
  }}
  .slide-tag {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    color: #E0531A;
    text-transform: uppercase;
    letter-spacing: 2px;
    margin-bottom: 8px;
    font-weight: 700;
  }}
  .slide-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 40px;
    font-weight: 800;
    color: #FFFFFF;
    line-height: 1.15;
  }}
  .slide-sub {{
    font-size: 18px;
    color: #94A3B8;
    margin-top: 6px;
    font-weight: 400;
  }}
  .slide-badge {{
    background: rgba(224,83,26,0.15);
    border: 1px solid #E0531A;
    color: #FF7A45;
    padding: 8px 18px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }}

  /* Rodapé do Slide */
  .slide-footer {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid rgba(255,255,255,0.1);
    padding-top: 18px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 13px;
    color: #64748B;
  }}

  /* Grids e Layouts */
  .grid-2 {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 50px;
    flex: 1;
    align-items: stretch;
  }}
  .grid-3 {{
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 35px;
    flex: 1;
    align-items: stretch;
  }}
  .grid-4 {{
    display: grid;
    grid-template-columns: 1fr 1fr 1fr 1fr;
    gap: 25px;
    flex: 1;
  }}

  /* Cards */
  .card {{
    background: rgba(15, 23, 42, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 20px;
    padding: 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    backdrop-filter: blur(10px);
  }}
  .card-light {{
    background: #FFFFFF;
    border: 1px solid #E2E8F0;
    border-radius: 20px;
    padding: 32px;
    color: #0F172A;
    box-shadow: 0 10px 30px rgba(0,0,0,0.05);
  }}
  .card-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 24px;
    font-weight: 700;
    color: #FFFFFF;
    margin-bottom: 12px;
  }}
  .card-text {{
    font-size: 16px;
    line-height: 1.6;
    color: #94A3B8;
  }}
  .card-img {{
    width: 100%;
    border-radius: 14px;
    margin-bottom: 20px;
    box-shadow: 0 10px 25px rgba(0,0,0,0.3);
  }}

  /* Tipografia Hero */
  .hero-container {{
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    height: 100%;
    max-width: 1200px;
  }}
  .hero-tag {{
    display: inline-block;
    background: rgba(224, 83, 26, 0.15);
    border: 1px solid #E0531A;
    color: #FF7A45;
    padding: 8px 20px;
    border-radius: 30px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 2px;
    margin-bottom: 24px;
    text-transform: uppercase;
  }}
  .hero-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 68px;
    font-weight: 900;
    line-height: 1.1;
    color: #FFFFFF;
    margin-bottom: 24px;
  }}
  .hero-title span {{
    color: #FF7A45;
  }}
  .hero-desc {{
    font-size: 24px;
    line-height: 1.5;
    color: #94A3B8;
    max-width: 900px;
    margin-bottom: 40px;
  }}

  /* Tabela Comparativa */
  .comp-table {{
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
  }}
  .comp-table th {{
    background: rgba(30, 41, 59, 0.9);
    padding: 16px 20px;
    text-align: left;
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 16px;
    font-weight: 700;
    color: #FFFFFF;
    border-bottom: 2px solid #E0531A;
  }}
  .comp-table td {{
    padding: 18px 20px;
    border-bottom: 1px solid rgba(255,255,255,0.08);
    font-size: 15px;
    color: #CBD5E1;
    vertical-align: top;
  }}
  .comp-table tr:hover td {{
    background: rgba(255,255,255,0.02);
  }}
  .kpi-num {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 42px;
    font-weight: 800;
    color: #FFFFFF;
    line-height: 1;
    margin-bottom: 6px;
  }}
  .kpi-label {{
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #E0531A;
  }}
</style>
</head>
<body>

  <!-- ==================== SLIDE 1: CAPA EXECUTIVA ==================== -->
  <div class="slide bg-dark">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div style="display:flex; align-items:center; gap:16px;">
        <img src="{img_mono_oficial}" style="width:48px; height:48px; border-radius:10px;" />
        <span style="font-family:'Plus Jakarta Sans', sans-serif; font-weight:800; font-size:20px; letter-spacing:2px; color:#FFFFFF;">GUIMARÃES CONSTRUTORA</span>
      </div>
      <div class="slide-badge" style="background:rgba(224,83,26,0.15); border-color:#E0531A; color:#FF7A45;">PAPER EXECUTIVO ESTRATÉGICO · DEZ/2026</div>
    </div>

    <div class="hero-container">
      <div class="hero-tag">Relatório de Governança, Marca &amp; Modelos Construtivos</div>
      <h1 class="hero-title">Guimarães Construtora<br><span>Identidade Visual &amp; Propostas de Negócio</span></h1>
      <p class="hero-desc">Diagnóstico anatômico do logotipo oficial atual (do anexo), desenvolvimento do redesign corporativo moderno e apresentação de 3 rotas estratégicas de expansão imobiliária.</p>
      <div style="margin-top:14px; margin-bottom:22px; padding:12px 20px; background:rgba(224,83,26,0.12); border-left:4px solid #E0531A; border-radius:8px;">
        <div style="font-family:'Plus Jakarta Sans', sans-serif; font-size:20px; font-weight:800; color:#FF7A45; letter-spacing:0.5px;">Slogan Oficial: "Solidez que constrói. Confiança que realiza."</div>
        <div style="font-size:13.5px; color:#CBD5E1; margin-top:4px;">Escopo Operacional: Construção Civil, Obras de Engenharia e Compra &amp; Venda de Imóveis (Atuação estrita sem locação).</div>
      </div>
      
      <div style="display:flex; gap:30px;">
        <div style="background:rgba(255,255,255,0.05); padding:16px 28px; border-radius:14px; border:1px solid rgba(255,255,255,0.1);">
          <div class="kpi-num" style="color:#FF7A45;">100%</div>
          <div class="kpi-label">Fidelidade ao Anexo Oficial</div>
        </div>
        <div style="background:rgba(255,255,255,0.05); padding:16px 28px; border-radius:14px; border:1px solid rgba(255,255,255,0.1);">
          <div class="kpi-num" style="color:#38BDF8;">3 Modelos</div>
          <div class="kpi-label">Rotas de Expansão Construtiva</div>
        </div>
        <div style="background:rgba(255,255,255,0.05); padding:16px 28px; border-radius:14px; border:1px solid rgba(255,255,255,0.1);">
          <div class="kpi-num" style="color:#34D399;">40.558</div>
          <div class="kpi-label">Objetos Migrados no Git</div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA · PROJETO CORPORATIVO</div>
      <div>SLIDE 01 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 2: O QUE A PLATAFORMA ENTREGA ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Engenharia Digital &amp; ERP</div>
        <div class="slide-title">Plataforma Tecnológica Guimarães</div>
        <div class="slide-sub">Repositório `srguimaraes` configurado com governança, auditoria e gestão completa de obras</div>
      </div>
      <div class="slide-badge">ECOSSISTEMA INTEGRADO</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:12px;">🏗️</div>
          <div class="card-title" style="font-size:20px;">Gestão de Obras &amp; Canteiro</div>
          <div class="card-text" style="font-size:14px;">Diário de obras digital, medições de campo com georreferenciamento, Curva S em tempo real e requisições de compra vinculadas a centros de custo por empreendimento.</div>
        </div>
        <div style="color:#E0531A; font-weight:700; font-size:13px; margin-top:20px;">✓ Integração SINAPI &amp; Orçamentos</div>
      </div>

      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:12px;">📊</div>
          <div class="card-title" style="font-size:20px;">Controladoria &amp; ERP Financeiro</div>
          <div class="card-text" style="font-size:14px;">Conciliação bancária multi-contas, gestão de fluxo de caixa projetado com DRE automatizada e conformidade fiscal completa para SPEs da construção civil.</div>
        </div>
        <div style="color:#38BDF8; font-weight:700; font-size:13px; margin-top:20px;">✓ Multi-Empresas &amp; SPEs</div>
      </div>

      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:12px;">🤝</div>
          <div class="card-title" style="font-size:20px;">Comercial &amp; Relacionamento</div>
          <div class="card-text" style="font-size:14px;">Simulador de financiamento SAC e Price, correção automática pelo INCC, esteira de contratos digitais e portal do proprietário com acompanhamento fotográfico da obra.</div>
        </div>
        <div style="color:#34D399; font-weight:700; font-size:13px; margin-top:20px;">✓ Portal do Cliente &amp; INCC</div>
      </div>
    </div>

    <div class="slide-footer">
      <div>TECNOLOGIA APLICADA À CONSTRUÇÃO CIVIL</div>
      <div>SLIDE 02 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 3: CAPA DA IDENTIDADE VISUAL ==================== -->
  <div class="slide bg-dark">
    <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#E0531A; letter-spacing:3px;">SEÇÃO 01 · IDENTIDADE VISUAL &amp; BRANDING</div>

    <div class="hero-container" style="max-width:1150px;">
      <div class="hero-tag">Manual de Marca &amp; Posicionamento</div>
      <h1 class="hero-title">A Marca Guimarães:<br><span>Oficial Atual (Anexo)</span> vs. <span>Redesign Moderno</span></h1>
      <p class="hero-desc">Partindo do logotipo oficial fornecido em anexo — caracterizado pelo símbolo icônico dos 4 meandros/gregas laranjas e lettering com contorno vazado —, realizamos a vetorização geométrica de alta fidelidade e estruturamos a proposta de evolução contemporânea da construtora.</p>
    </div>

    <div class="slide-footer">
      <div>DIRETRIZES DE DESIGN &amp; BRANDING</div>
      <div>SLIDE 03 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 4: O LOGOTIPO OFICIAL ATUAL (DO ANEXO) ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Marca Oficial Atual · Registro Histórico</div>
        <div class="slide-title">Logotipo Oficial Atual: Guimarães Construções</div>
        <div class="slide-sub">Análise técnica e vetorização fidedigna do anexo fornecido: símbolo dos 4 meandros e lettering característico</div>
      </div>
      <div class="slide-badge" style="background:#E0531A; border-color:#E0531A; color:#FFFFFF;">MARCA DO ANEXO</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div>
        <div style="background:#FFFFFF; padding:24px; border-radius:18px; box-shadow: 0 15px 35px rgba(0,0,0,0.5); margin-bottom:24px;">
          <div style="font-size:12px; font-weight:800; color:#E0531A; letter-spacing:1.5px; margin-bottom:12px;">LOGOTIPO OFICIAL ATUAL VETORIZADO (ALTA DEFINIÇÃO)</div>
          <img src="{img_logo_oficial_v}" style="width:100%; border-radius:12px;" />
        </div>
        
        <div style="display:flex; gap:20px; align-items:center; background:rgba(255,255,255,0.05); padding:16px 20px; border-radius:14px; border:1px solid rgba(255,255,255,0.1);">
          <img src="{img_anexo_original}" style="width:160px; height:80px; object-fit:contain; border-radius:8px; background:#FFFFFF; padding:6px;" />
          <div>
            <div style="font-size:16px; font-weight:700; color:#FFFFFF;">Arquivo Original Anexado</div>
            <div style="font-size:13px; color:#94A3B8; margin-top:2px;">Imagem base fornecida: símbolo laranja dos 4 meandros em G e lettering com contorno duplo vazado.</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FF7A45;">Diagnóstico Técnico da Marca Oficial Atual</div>
        <ul style="color:#CBD5E1; font-size:16px; line-height:1.75; margin-left:22px; margin-bottom:20px;">
          <li><strong>Símbolo dos 4 Meandros:</strong> Quatro gregas geométricas concêntricas que remetem à letra "G" em espiral. Cor: Laranja Terracota (<code>#E0531A</code> / <code>#DD5119</code>). Grande força de reconhecimento e alusão a fundações e plantas baixas.</li>
          <li><strong>Tipografia Oficial:</strong> Lettering "Guimarães Construções" em versalete estilizado com traço contornado duplo (outline cinza <code>#4A5568</code> com miolo vazado).</li>
          <li><strong>Gargalos Técnicos Identificados:</strong>
            <ul style="margin-left:18px; margin-top:6px; font-size:14.5px; color:#94A3B8;">
              <li>Perda severa de legibilidade quando reduzido (mobile, crachás, cartões e favicons).</li>
              <li>Dificuldade de reprodução em corte a laser, serigrafia, bordados de uniforme e chapas de aço escovado.</li>
              <li>Ausência de versão horizontal oficial para cabeçalhos de pranchas CAD/BIM e navegação web.</li>
            </ul>
          </li>
        </ul>
        <div style="background:rgba(224,83,26,0.12); border-left:4px solid #E0531A; padding:12px 18px; font-size:14px; color:#FFA07A;">
          <strong>Patrimônio Visual:</strong> O símbolo é icônico e consagrado. A modernização preserva o símbolo integralmente e aprimora a tipografia para o padrão das grandes construtoras.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>MARCA OFICIAL ATUAL · ANÁLISE ANATÔMICA</div>
      <div>SLIDE 04 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 5: PROPOSTA DE REDESIGN MODERNO ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta de Redesign · Linha Contemporânea</div>
        <div class="slide-title">Evolução Contemporânea da Marca Guimarães</div>
        <div class="slide-sub">Preservação integral do DNA dos 4 meandros laranjas aliada à tipografia sólida de engenharia de precisão</div>
      </div>
      <div class="slide-badge" style="background:#10B981; border-color:#10B981; color:#FFFFFF;">EVOLUÇÃO RECOMENDADA</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div>
        <div style="margin-bottom:24px;">
          <img src="{img_logo_mod_dark}" style="width:100%; border-radius:18px; box-shadow: 0 15px 35px rgba(0,0,0,0.5);" />
        </div>
        <div style="display:flex; gap:20px; align-items:center;">
          <img src="{img_logo_mod_h}" style="width:100%; border-radius:14px; box-shadow: 0 10px 20px rgba(0,0,0,0.3);" />
        </div>
      </div>

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#34D399;">Atributos da Proposta Moderna</div>
        <ul style="color:#CBD5E1; font-size:16px; line-height:1.75; margin-left:22px; margin-bottom:20px;">
          <li><strong>Continuidade Histórica:</strong> O símbolo dos 4 meandros laranjas é mantido como núcleo da marca, garantindo 100% de reconhecimento imediato pelos clientes tradicionais.</li>
          <li><strong>Tipografia Sólida Contemporânea:</strong> Substituição das letras vazadas por tipos geométricos sólidos (<em>Plus Jakarta Sans Bold</em> e <em>Inter</em>), eliminando ruídos visuais.</li>
          <li><strong>Hierarquia Arquitetônica:</strong> "GUIMARÃES" em caixa alta imponente; "CONSTRUTORA" com tracking generoso (+14px), criando uma base estável como uma fundação de concreto armado.</li>
          <li><strong>Paleta Corporativa Nobre:</strong> Laranja Terracota Mineral (<code>#E0531A</code>), Azul Noturno Profundo (<code>#0B192C</code> / <code>#0F172A</code>) e Cinza Grafite Estrutural (<code>#1E293B</code>).</li>
          <li><strong>Eficiência Operacional:</strong> Legibilidade perfeita em canteiro, placas de ACM, bordados de uniforme, aplicativo móvel e projetos executivos CAD/BIM.</li>
        </ul>
        <div style="background:rgba(16,185,129,0.12); border-left:4px solid #10B981; padding:12px 18px; font-size:14px; color:#A7F3D0;">
          <strong>Posicionamento de Valor:</strong> Alinha a imagem institucional da Guimarães Construtora ao patamar das principais incorporadoras e construtoras de alto padrão do Brasil.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>REDESIGN CORPORATIVO · EVOLUÇÃO ESTRATÉGICA</div>
      <div>SLIDE 05 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 6: QUADRO COMPARATIVO LADO A LADO ==================== -->
  <div class="slide bg-light">
    <div class="slide-header" style="border-bottom: 2px solid #CBD5E1; margin-bottom:24px; padding-bottom:18px;">
      <div>
        <div class="slide-tag" style="color:#E0531A;">Diagnóstico &amp; Decisão de Marca</div>
        <div class="slide-title" style="color:#0F172A;">Quadro Comparativo: Oficial Atual vs. Redesign Moderno</div>
        <div class="slide-sub" style="color:#64748B;">Análise direta das características visuais, viabilidade técnica de produção e impacto comercial</div>
      </div>
      <div class="slide-badge" style="background:#0F172A; border-color:#0F172A; color:#FFFFFF;">MATRIZ COMPARATIVA</div>
    </div>

    <div style="display:flex; justify-content:center; align-items:center; flex:1; margin-bottom:16px;">
      <img src="{img_comp}" style="width:100%; max-height:720px; object-fit:contain; border-radius:18px; box-shadow: 0 15px 40px rgba(0,0,0,0.1);" />
    </div>

    <div class="slide-footer" style="border-top:1px solid #CBD5E1; color:#64748B;">
      <div>MATRIZ DE DECISÃO TÉCNICA · GUIMARÃES CONSTRUTORA</div>
      <div>SLIDE 06 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 7: PALETA CROMÁTICA COMPLETA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Cores Institucionais</div>
        <div class="slide-title">Sistema de Cores da Marca Guimarães</div>
        <div class="slide-sub">Paleta cromática balanceada entre calor da terracota mineral e sobriedade da engenharia civil</div>
      </div>
      <div class="slide-badge">PADRÃO CROMÁTICO</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <img src="{img_paleta}" style="width:100%; border-radius:18px; box-shadow:0 15px 35px rgba(0,0,0,0.5);" />

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FF7A45;">Significado das Cores Institucionais</div>
        
        <div style="display:flex; flex-direction:column; gap:18px; margin-top:14px;">
          <div style="display:flex; gap:16px; align-items:flex-start;">
            <div style="width:36px; height:36px; border-radius:8px; background:#E0531A; flex-shrink:0; margin-top:3px; box-shadow:0 4px 10px rgba(224,83,26,0.4);"></div>
            <div>
              <div style="font-size:16px; font-weight:700; color:#FFFFFF;">Laranja Terracota Mineral (<code>#E0531A</code>)</div>
              <div style="font-size:13.5px; color:#94A3B8; margin-top:2px;">Cor primária do símbolo oficial. Remete à terra vermelha, argila, tijolos nobres e energia construtiva. Grande calor e personalidade.</div>
            </div>
          </div>

          <div style="display:flex; gap:16px; align-items:flex-start;">
            <div style="width:36px; height:36px; border-radius:8px; background:#0B192C; border:1px solid #334155; flex-shrink:0; margin-top:3px;"></div>
            <div>
              <div style="font-size:16px; font-weight:700; color:#FFFFFF;">Azul Noturno Profundo (<code>#0B192C</code> / <code>#0F172A</code>)</div>
              <div style="font-size:13.5px; color:#94A3B8; margin-top:2px;">Cor de contraste e base corporativa. Comunica rigor de engenharia, governança, segurança jurídica e solidez patrimonial.</div>
            </div>
          </div>

          <div style="display:flex; gap:16px; align-items:flex-start;">
            <div style="width:36px; height:36px; border-radius:8px; background:#C5A059; flex-shrink:0; margin-top:3px;"></div>
            <div>
              <div style="font-size:16px; font-weight:700; color:#FFFFFF;">Ouro Champagne / Nobre (<code>#C5A059</code>)</div>
              <div style="font-size:13.5px; color:#94A3B8; margin-top:2px;">Acabamentos nobres, detalhes da Linha Signature e materiais promocionais de alto padrão para clientes VIP.</div>
            </div>
          </div>

          <div style="display:flex; gap:16px; align-items:flex-start;">
            <div style="width:36px; height:36px; border-radius:8px; background:#64748B; flex-shrink:0; margin-top:3px;"></div>
            <div>
              <div style="font-size:16px; font-weight:700; color:#FFFFFF;">Cinza Concreto &amp; Titânio (<code>#64748B</code> / <code>#1E293B</code>)</div>
              <div style="font-size:13.5px; color:#94A3B8; margin-top:2px;">Cor de suporte para memoriais descritivos, linhas de cota em plantas baixas e tipografia secundária do ERP.</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>ESPECIFICAÇÕES PANTONE / CMYK / RGB / HEX</div>
      <div>SLIDE 07 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 8: TIPOGRAFIA E REGRAS DE USO ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Tipografia Institucional</div>
        <div class="slide-title">Sistema Tipográfico de Engenharia</div>
        <div class="slide-sub">Famílias tipográficas oficiais para títulos, contratos, memoriais descritivos e dados tabulados</div>
      </div>
      <div class="slide-badge">PADRONIZAÇÃO TÉCNICA</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="slide-tag" style="color:#FF7A45;">TÍTULOS &amp; IDENTIDADE</div>
        <div style="font-family:'Plus Jakarta Sans', sans-serif; font-size:42px; font-weight:900; color:#FFFFFF; margin:16px 0;">Plus Jakarta Sans</div>
        <div class="card-text" style="font-size:14px; margin-bottom:16px;">Tipografia geométrica contemporânea com proporções perfeitas e cortes precisos. Utilizada na assinatura do logotipo moderno, títulos de propostas e placas de canteiro.</div>
        <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:8px; font-size:13px; color:#FF7A45; font-family:'Plus Jakarta Sans'; font-weight:800;">
          GUIMARÃES CONSTRUTORA · ENGENHARIA DE PRECISÃO
        </div>
      </div>

      <div class="card">
        <div class="slide-tag" style="color:#38BDF8;">TEXTOS &amp; CONTRATOS</div>
        <div style="font-family:'Inter', sans-serif; font-size:42px; font-weight:700; color:#FFFFFF; margin:16px 0;">Inter</div>
        <div class="card-text" style="font-size:14px; margin-bottom:16px;">Projetada para máxima legibilidade em telas e impressos técnicos. Adotada em cláusulas contratuais, memoriais descritivos, diários de obra e correspondências executivas.</div>
        <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:8px; font-size:13px; color:#94A3B8; font-family:'Inter';">
          O presente contrato estabelece as normas técnicas e prazos executivos da edificação.
        </div>
      </div>

      <div class="card">
        <div class="slide-tag" style="color:#34D399;">DADOS &amp; SINAPI</div>
        <div style="font-family:'JetBrains Mono', monospace; font-size:42px; font-weight:700; color:#FFFFFF; margin:16px 0;">JetBrains Mono</div>
        <div class="card-text" style="font-size:14px; margin-bottom:16px;">Monoespaçada de engenharia com alinhamento vertical rigoroso. Empregada em tabelas orçamentárias SINAPI, Curva S, códigos de insumos e relatórios de medição pericial.</div>
        <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:8px; font-size:12px; color:#34D399; font-family:'JetBrains Mono';">
          ITEM 04.02 | CONCRETO USINADO FCK 30MPA | R$ 485,00/m³
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>HIERARQUIA TIPOGRÁFICA OFICIAL</div>
      <div>SLIDE 08 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 9: PLACAS DE OBRA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Canteiro de Obras &amp; Fachadas</div>
        <div class="slide-title">Placas Oficiais de Obra: Sinalização de Campo</div>
        <div class="slide-sub">Simulação real da sinalização externa em chapa de alumínio composto (ACM) conforme normas do CREA/CAU</div>
      </div>
      <div class="slide-badge">APLICAÇÃO DE CAMPO</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:24px;">
        <img src="{img_placa_trad}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#C5A059;">Placa Linha Clássica / Patrimonial</div>
        <div class="card-text" style="font-size:14px;">Chapa moldurada em Azul Oxford com lettering em ouro nobre, selo CREA/CAU e moldura monumental para sedes tradicionais.</div>
      </div>

      <div class="card" style="padding:24px; border-color:#E0531A;">
        <img src="{img_placa_mod}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#FF7A45;">Placa Linha Moderna &amp; Sustentável</div>
        <div class="card-text" style="font-size:14px;">Chapa contemporânea com QR Code dinâmico que direciona clientes e fiscais ao Diário de Obra e Curva S digital do ERP Guimarães.</div>
      </div>
    </div>

    <div class="slide-footer">
      <div>SINALIZAÇÃO OFICIAL DE CANTEIRO (3,00m x 2,00m)</div>
      <div>SLIDE 09 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 10: PAPELARIA EXECUTIVA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Papelaria &amp; Documentos</div>
        <div class="slide-title">Papelaria Corporativa Executiva</div>
        <div class="slide-sub">Apresentação para contratos, orçamentos SINAPI, pastas de projetos e cartões executivos</div>
      </div>
      <div class="slide-badge">IMAGEM INSTITUCIONAL</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:24px;">
        <img src="{img_papel_trad}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#C5A059;">Papelaria Linha Clássica</div>
        <div class="card-text" style="font-size:14px;">Pasta em couro legítimo azul marinho, papel linho com marca d'água, cartões com hot stamping e caneta executiva de metal.</div>
      </div>

      <div class="card" style="padding:24px; border-color:#0F2036;">
        <img src="{img_papel_mod}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#38BDF8;">Papelaria Linha Moderna</div>
        <div class="card-text" style="font-size:14px;">Cartões de visita soft-touch em terracota e bronze, pasta contemporânea com bolsa interna para pranchas ABNT e papel timbrado pericial.</div>
      </div>
    </div>

    <div class="slide-footer">
      <div>DOCUMENTAÇÃO TÉCNICA E COMERCIAL</div>
      <div>SLIDE 10 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 11: EPIS E SEGURANÇA ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Equipamentos &amp; Campo</div>
        <div class="slide-title">Uniformes &amp; EPIs de Engenharia</div>
        <div class="slide-sub">Padronização visual e segurança rigorosa para engenheiros, mestres de obras e fiscais</div>
      </div>
      <div class="slide-badge">SEGURANÇA &amp; RIGOR</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div style="display:flex; justify-content:center;">
        <img src="{img_epi}" style="width:580px; height:580px; border-radius:24px; object-fit:cover; box-shadow:0 20px 45px rgba(0,0,0,0.6);" />
      </div>

      <div class="card" style="padding:40px;">
        <div class="card-title" style="color:#FF7A45; font-size:28px;">Padronização de Campo</div>
        <div style="display:flex; flex-direction:column; gap:20px; margin-top:20px;">
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Capacete Oficial de Engenharia</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Capacete Classe A/B branco com suspensão de catraca e o símbolo oficial Guimarães estampado na fronte em alta resolução.</div>
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Colete Refletivo de Fiscalização</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Colete azul noturno com faixas retrorrefletivas padrão 3M, bolsos para trena laser, caderneta de campo e crachá funcional.</div>
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Camisas Polo de Campo</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Polo piquet pesada com proteção UV 50+, cor cinza grafite com detalhes em terracota e monograma bordado no peito.</div>
          </div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>CONFORMIDADE NR-6 &amp; NR-18</div>
      <div>SLIDE 11 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 12: ARQUITETURA DE ALTO PADRÃO ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Empreendimentos &amp; Projetos</div>
        <div class="slide-title">Linguagem Arquitetônica Contemporânea</div>
        <div class="slide-sub">Residências e edifícios sob medida concebidos pela engenharia Guimarães</div>
      </div>
      <div class="slide-badge">PADRÃO CONSTRUTIVO</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <img src="{img_villa}" style="width:100%; border-radius:20px; box-shadow:0 20px 45px rgba(0,0,0,0.6);" />

      <div class="card" style="padding:40px;">
        <div class="card-title" style="color:#C5A059; font-size:28px;">Diretrizes Construtivas de Excelência</div>
        <ul style="color:#CBD5E1; font-size:16px; line-height:1.8; margin-left:22px; margin-top:14px;">
          <li><strong>Grandes Vãos Livres:</strong> Lajes protendidas que eliminam pilares intermediários, integrando salas, varandas gourmet e áreas externas.</li>
          <li><strong>Eficiência Bio-climática:</strong> Esquadrias do piso ao teto com vidros de controle solar térmico e acústico, ventilação cruzada e brises metálicos.</li>
          <li><strong>Materiais Nobres e Atemporais:</strong> Concreto aparente ripado, pedras naturais (travertino e quartzito), madeira teca certificada e painéis em alumínio ripado.</li>
          <li><strong>Sustentabilidade Integrada:</strong> Geração solar fotovoltaica, reuso de águas pluviais para irrigação automatizada e infraestrutura para recarga veicular rápida.</li>
        </ul>
      </div>
    </div>

    <div class="slide-footer">
      <div>ARQUITETURA RESIDENCIAL DE ALTO PADRÃO</div>
      <div>SLIDE 12 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 13: CAPA DAS 3 PROPOSTAS ==================== -->
  <div class="slide bg-dark">
    <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#C5A059; letter-spacing:3px;">SEÇÃO 02 · MODELOS DE NEGÓCIO &amp; EXPANSÃO</div>

    <div class="hero-container" style="max-width:1150px;">
      <div class="hero-tag">Planejamento Estratégico de Construtora</div>
      <h1 class="hero-title">3 Propostas Estratégicas<br>para a <span>Guimarães Construtora</span></h1>
      <p class="hero-desc">Para alavancar o faturamento, posicionamento de mercado e governança de obras, estruturamos três rotas de negócio complementares com projeção de margens e público-alvo dedicado.</p>
    </div>

    <div class="slide-footer">
      <div>MODELOS DE NEGÓCIO DA CONSTRUTORA</div>
      <div>SLIDE 13 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 14: PROPOSTA 1 - SIGNATURE ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta Estratégica 1</div>
        <div class="slide-title">Linha "Guimarães Signature · Alto Padrão"</div>
        <div class="slide-sub">Casas nobres sob medida e sedes corporativas boutique de altíssimo padrão</div>
      </div>
      <div class="slide-badge" style="background:rgba(197,160,89,0.2); border-color:#C5A059; color:#E5C77A;">ALTO VALOR AGREGADO</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#C5A059;">Visão Geral do Modelo</div>
        <div class="card-text" style="font-size:15px; margin-bottom:20px;">
          Foco em clientes de alta renda que exigem projetos autorais assinados por arquitetos renomados, automação residencial de ponta, acabamento impecável e governança contratual blindada.
        </div>
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#E5C77A; font-weight:700;">Ticket Médio por Obra:</span> R$ 2,5M a R$ 8,0M+
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#E5C77A; font-weight:700;">Margem Bruta Projetada:</span> 22% a 28%
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#E5C77A; font-weight:700;">Prazo Médio de Execução:</span> 14 a 22 meses
          </div>
        </div>
      </div>

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FFFFFF;">Diferenciais Competitivos</div>
        <ul style="color:#CBD5E1; font-size:15px; line-height:1.75; margin-left:22px;">
          <li><strong>Contrato a Preço Fechado ou Administração:</strong> Flexibilidade contratual com taxa de administração de 14% a 18% sobre insumos e mão de obra.</li>
          <li><strong>Engenheiro Residente Dedicado:</strong> Acompanhamento diário in loco com checklist digital de qualidade e relatórios fotográficos semanais no portal do cliente.</li>
          <li><strong>Curadoria de Acabamentos Exclusivos:</strong> Parcerias estratégicas com fornecedores de mármores importados, esquadrias minimalistas e marcenaria premium.</li>
        </ul>
      </div>
    </div>

    <div class="slide-footer">
      <div>LINHA GUIMARÃES SIGNATURE · LUXO E PRESTÍGIO</div>
      <div>SLIDE 14 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 15: PROPOSTA 2 - BIOURBANISMO ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta Estratégica 2</div>
        <div class="slide-title">Linha "Guimarães Biourbanismo · Eco-Living"</div>
        <div class="slide-sub">Condomínios horizontais planejados, sustentabilidade e vilas residenciais sustentáveis</div>
      </div>
      <div class="slide-badge" style="background:rgba(16,185,129,0.2); border-color:#10B981; color:#34D399;">SUSTENTABILIDADE &amp; ESCALA</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#34D399;">Visão Geral do Modelo</div>
        <div class="card-text" style="font-size:15px; margin-bottom:20px;">
          Desenvolvimento de condomínios fechados ou vilas compactas com conceito biofílico: fiação subterrânea, praças com pomar nativo, energia solar compartilhada e clube esportivo privativo.
        </div>
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#34D399; font-weight:700;">VGV por Empreendimento:</span> R$ 25M a R$ 80M
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#34D399; font-weight:700;">Margem Bruta Projetada:</span> 30% a 38%
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#34D399; font-weight:700;">Ciclo de Vendas e Obra:</span> 24 a 36 meses
          </div>
        </div>
      </div>

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FFFFFF;">Diferenciais Competitivos</div>
        <ul style="color:#CBD5E1; font-size:15px; line-height:1.75; margin-left:22px;">
          <li><strong>Certificação Ambiental (EDGE / LEED):</strong> Redução comprovada de 20%+ no consumo de energia e água, viabilizando financiamento imobiliário verde com juros subsidiados.</li>
          <li><strong>Lotes com Projeto Aprovado:</strong> Venda casada de terreno + casa construída pela própria Guimarães, garantindo padronização arquitetônica e margem dobrada.</li>
          <li><strong>Apelo ao Bem-Estar e Família:</strong> Atrai famílias que buscam segurança, ar puro, home office estruturado e contato direto com a natureza.</li>
        </ul>
      </div>
    </div>

    <div class="slide-footer">
      <div>LINHA GUIMARÃES BIOURBANISMO · DESENVOLVIMENTO URBANO</div>
      <div>SLIDE 15 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 16: PROPOSTA 3 - SMART BUILD ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta Estratégica 3</div>
        <div class="slide-title">Linha "Guimarães Smart Build · Modular"</div>
        <div class="slide-sub">Construção industrializada, off-site, montagem em até 90 dias e desperdício zero</div>
      </div>
      <div class="slide-badge" style="background:rgba(245,158,11,0.2); border-color:#F59E0B; color:#FBBF24;">VELOCIDADE &amp; INDUSTRIALIZAÇÃO</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FBBF24;">Visão Geral do Modelo</div>
        <div class="card-text" style="font-size:15px; margin-bottom:20px;">
          Casas em Steel Frame ou Wood Frame e módulos volumétricos pré-fabricados em fábrica própria ou parceira homologada. A obra é montada no terreno em tempo recorde sem intempéries.
        </div>
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#FBBF24; font-weight:700;">Prazo de Entrega:</span> 60 a 120 dias
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#FBBF24; font-weight:700;">Margem Bruta Projetada:</span> 18% a 24%
          </div>
          <div style="background:rgba(255,255,255,0.03); padding:12px 16px; border-radius:10px;">
            <span style="color:#FBBF24; font-weight:700;">Giro de Capital Anual:</span> 3x a 4x mais rápido
          </div>
        </div>
      </div>

      <div class="card" style="padding:36px;">
        <div class="card-title" style="color:#FFFFFF;">Diferenciais Competitivos</div>
        <ul style="color:#CBD5E1; font-size:15px; line-height:1.75; margin-left:22px;">
          <li><strong>Previsibilidade Orçamentária Absoluta:</strong> Desvio de custo inferior a 2%, eliminando as tradicionais surpresas financeiras da alvenaria convencional.</li>
          <li><strong>Isolamento Térmico e Acústico Superior:</strong> Paredes em multicamadas com lã de rocha e placas cimentícias que superam as normas da NBR 15575.</li>
          <li><strong>Expansão para Pousadas e Airbnb:</strong> Atendimento imediato a investidores que buscam chalés de alto padrão na serra ou litoral com retorno rápido.</li>
        </ul>
      </div>
    </div>

    <div class="slide-footer">
      <div>LINHA GUIMARÃES SMART BUILD · CONSTRUÇÃO OFF-SITE</div>
      <div>SLIDE 16 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 17: MATRIZ COMPARATIVA DOS MODELOS ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Estratégia de Portfólio</div>
        <div class="slide-title">Matriz Comparativa das 3 Propostas de Negócio</div>
        <div class="slide-sub">Avaliação de trade-offs, alocação de capital e roadmap de implementação</div>
      </div>
      <div class="slide-badge">MATRIZ EXECUTIVA</div>
    </div>

    <table class="comp-table">
      <thead>
        <tr>
          <th>Dimensão Estratégica</th>
          <th style="color:#E5C77A;">1. Guimarães Signature</th>
          <th style="color:#34D399;">2. Guimarães Biourbanismo</th>
          <th style="color:#FBBF24;">3. Guimarães Smart Build</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Proposta de Valor</strong></td>
          <td>Exclusividade, luxo sob medida e arquitetura autoral</td>
          <td>Loteamentos fechados com foco em natureza e eco-living</td>
          <td>Casas inteligentes e modulares com entrega em até 90 dias</td>
        </tr>
        <tr>
          <td><strong>Público-Alvo</strong></td>
          <td>Empresários, investidores e famílias de alta renda</td>
          <td>Famílias que buscam qualidade de vida e segurança</td>
          <td>Jovens casais, investidores de renda (locação/Airbnb) e chácaras</td>
        </tr>
        <tr>
          <td><strong>Ticket Médio</strong></td>
          <td>R$ 2,5M a R$ 8,0M+ por residência</td>
          <td>R$ 600k a R$ 1,5M (casa + lote)</td>
          <td>R$ 350k a R$ 850k por módulo completo</td>
        </tr>
        <tr>
          <td><strong>Margem Bruta</strong></td>
          <td>22% a 28%</td>
          <td>30% a 38%</td>
          <td>18% a 24%</td>
        </tr>
        <tr>
          <td><strong>Tempo de Execução</strong></td>
          <td>14 a 22 meses</td>
          <td>24 a 36 meses</td>
          <td>60 a 120 dias</td>
        </tr>
        <tr>
          <td><strong>Intensidade de Capital</strong></td>
          <td>Média (financiado pelo cliente por medição)</td>
          <td>Alta (aquisição de gleba e infraestrutura)</td>
          <td>Média/Baixa (fluxo rápido e pré-venda fabril)</td>
        </tr>
        <tr>
          <td><strong>Papel no Portfólio</strong></td>
          <td>Construtor de prestígio e autoridade de marca</td>
          <td>Gerador de grande volume de caixa e patrimônio</td>
          <td>Dinamizador de fluxo de caixa com giro ultrarrápido</td>
        </tr>
      </tbody>
    </table>

    <div class="slide-footer">
      <div>AVALIAÇÃO DE PORTFÓLIO ESTRATÉGICO</div>
      <div>SLIDE 17 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 18: FECHAMENTO & PRÓXIMOS PASSOS ==================== -->
  <div class="slide bg-dark">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div style="display:flex; align-items:center; gap:16px;">
        <img src="{img_mono_oficial}" style="width:48px; height:48px; border-radius:10px;" />
        <span style="font-family:'Plus Jakarta Sans', sans-serif; font-weight:800; font-size:20px; letter-spacing:2px; color:#FFFFFF;">GUIMARÃES CONSTRUTORA</span>
      </div>
      <div class="slide-badge" style="background:#10B981; border-color:#10B981; color:#FFFFFF;">PRÓXIMOS PASSOS DEFINIDOS</div>
    </div>

    <div class="hero-container" style="max-width:1150px;">
      <div class="hero-tag">Governança &amp; Implementação</div>
      <h1 class="hero-title">Roteiro de Implementação<br><span>Marca &amp; Operação 2026/2027</span></h1>
      
      <div class="grid-3" style="width:100%; margin-top:10px; margin-bottom:30px;">
        <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); padding:24px; border-radius:16px;">
          <div style="color:#FF7A45; font-size:18px; font-weight:800; margin-bottom:8px;">Fase 1: Identidade</div>
          <div style="color:#CBD5E1; font-size:14.5px; line-height:1.6;">Validação da evolução da marca com o conselho, atualização dos manuais técnicos e aplicação do novo letreiro nos canteiros ativos.</div>
        </div>
        <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); padding:24px; border-radius:16px;">
          <div style="color:#38BDF8; font-size:18px; font-weight:800; margin-bottom:8px;">Fase 2: Ecossistema ERP</div>
          <div style="color:#CBD5E1; font-size:14.5px; line-height:1.6;">Customização das telas do ERP `srguimaraes` com a nova identidade visual e ativação do Diário de Obra e Curva S online.</div>
        </div>
        <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); padding:24px; border-radius:16px;">
          <div style="color:#34D399; font-size:18px; font-weight:800; margin-bottom:8px;">Fase 3: Piloto Comercial</div>
          <div style="color:#CBD5E1; font-size:14.5px; line-height:1.6;">Lançamento do primeiro empreendimento sob a submarca selecionada (Signature ou Biourbanismo) com catálogo e simulador integrados.</div>
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.1); padding:18px 30px; border-radius:14px; width:100%; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="font-size:15px; font-weight:700; color:#FFFFFF;">Repositório Oficial Migrado:</div>
          <div style="font-size:13.5px; color:#94A3B8; font-family:'JetBrains Mono', monospace;">https://github.com/rodrigokytto/srguimaraes.git (Branch: main)</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:13px; color:#64748B;">Documentação elaborada para:</div>
          <div style="font-size:15px; font-weight:700; color:#E0531A;">Rodrigo Ribeiro Gonçalves · Guimarães Construtora</div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA · TODOS OS DIREITOS RESERVADOS</div>
      <div>SLIDE 18 / 18</div>
    </div>
  </div>

</body>
</html>
"""

html_path = "/home/ubuntu/srguimaraes/docs/identidade-visual/paper_executivo.html"
pdf_path = "/home/ubuntu/srguimaraes/docs/identidade-visual/PAPER_EXECUTIVO_GUIMARAES_CONSTRUTORA.pdf"

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print("HTML gerado com sucesso! Iniciando Playwright para renderizar PDF 16:9...")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(f"file://{html_path}", wait_until="networkidle")
    page.pdf(
        path=pdf_path,
        width="1920px",
        height="1080px",
        print_background=True,
        margin={"top": "0px", "right": "0px", "bottom": "0px", "left": "0px"}
    )
    browser.close()

print(f"Paper Executivo em PDF gerado com sucesso em: {pdf_path}")
