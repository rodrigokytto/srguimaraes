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

img_comp = get_b64("comparativo-propostas-logos.png")
img_logo_trad = get_b64("logo-guimaraes-tradicional.png")
img_logo_mod = get_b64("logo-guimaraes-horizontal.png")
img_logo_mod_light = get_b64("logo-guimaraes-horizontal-light.png")
img_paleta = get_b64("paleta-cores-guimaraes.png")
img_placa_trad = get_b64("guimaraes_placa_tradicional.png")
img_placa_mod = get_b64("guimaraes_placa_obra.png")
img_papel_trad = get_b64("guimaraes_papelaria_tradicional.png")
img_papel_mod = get_b64("guimaraes_papelaria.png")
img_epi = get_b64("guimaraes_epi_capacete.png")
img_villa = get_b64("guimaraes_arquitetura_villa.png")
img_brand_board = get_b64("guimaraes_brand_board.png")
img_mono_trad = get_b64("monograma-g-tradicional.png")
img_mono_mod = get_b64("monograma-g-construtora.png")

html_content = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Paper Executivo — Guimarães Construtora & Engenharia</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&family=Montserrat:wght@600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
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
  .slide-header.light {{
    border-bottom: 1px solid #E2E8F0;
  }}
  .slide-tag {{
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 3px;
    color: #C5A059;
    text-transform: uppercase;
    margin-bottom: 8px;
  }}
  .slide-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 40px;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: -0.5px;
  }}
  .slide-title.light {{
    color: #0F2036;
  }}
  .slide-sub {{
    font-size: 18px;
    color: #94A3B8;
    margin-top: 6px;
  }}
  .slide-sub.light {{
    color: #64748B;
  }}
  .slide-badge {{
    background: rgba(197, 160, 89, 0.15);
    border: 1px solid #C5A059;
    color: #E5C77A;
    padding: 8px 18px;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 1px;
  }}
  .slide-footer {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid rgba(255,255,255,0.1);
    padding-top: 20px;
    font-size: 14px;
    color: #64748B;
    font-family: 'JetBrains Mono', monospace;
  }}
  .slide-footer.light {{
    border-top: 1px solid #E2E8F0;
    color: #94A3B8;
  }}
  
  /* Cards e Grids */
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
    gap: 40px;
    flex: 1;
    align-items: stretch;
  }}
  .card {{
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    padding: 36px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .card.light {{
    background: #FFFFFF;
    border: 1px solid #E2E8F0;
    box-shadow: 0 10px 25px rgba(0,0,0,0.04);
  }}
  .card.highlight {{
    border: 1px solid #C5A059;
    background: rgba(197, 160, 89, 0.04);
  }}
  .card-img {{
    width: 100%;
    border-radius: 12px;
    object-fit: contain;
    margin-bottom: 20px;
  }}
  .card-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 24px;
    font-weight: 700;
    margin-bottom: 12px;
    color: #FFFFFF;
  }}
  .card-title.light {{
    color: #0F2036;
  }}
  .card-text {{
    font-size: 16px;
    color: #94A3B8;
    line-height: 1.6;
  }}
  .card-text.light {{
    color: #475569;
  }}

  /* Capa Grande */
  .hero-container {{
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 100%;
    max-width: 1300px;
  }}
  .hero-tag {{
    display: inline-block;
    color: #C5A059;
    font-family: 'JetBrains Mono', monospace;
    font-size: 16px;
    letter-spacing: 5px;
    font-weight: 700;
    margin-bottom: 24px;
    text-transform: uppercase;
  }}
  .hero-title {{
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 76px;
    font-weight: 800;
    line-height: 1.1;
    color: #FFFFFF;
    margin-bottom: 24px;
    letter-spacing: -1px;
  }}
  .hero-title span {{
    color: #C5A059;
  }}
  .hero-desc {{
    font-size: 24px;
    color: #94A3B8;
    line-height: 1.6;
    max-width: 900px;
    margin-bottom: 40px;
  }}
  .hero-meta {{
    display: flex;
    gap: 40px;
    padding-top: 30px;
    border-top: 1px solid rgba(255,255,255,0.12);
  }}
  .meta-item h4 {{
    font-size: 14px;
    color: #64748B;
    text-transform: uppercase;
    letter-spacing: 2px;
    margin-bottom: 6px;
  }}
  .meta-item p {{
    font-size: 18px;
    font-weight: 600;
    color: #E2E8F0;
  }}
</style>
</head>
<body>

  <!-- ==================== SLIDE 1: CAPA EXECUTIVA ==================== -->
  <div class="slide bg-dark">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div style="font-family:'Montserrat', sans-serif; font-size:24px; font-weight:800; color:#FF6B35; letter-spacing:1px;">kytto</div>
      <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#C5A059; letter-spacing:3px;">CONFIDENCIAL · PROJETO SRGUIMARÃES</div>
    </div>
    
    <div class="hero-container">
      <div class="hero-tag">Tecnologia · Engenharia Civil · Mato Grosso</div>
      <h1 class="hero-title">Guimarães <span>Construtora</span></h1>
      <p class="hero-desc">Paper Executivo de Identidade Visual, Propostas Estratégicas de Posicionamento e Integração com o Cockpit de Engenharia Digital.</p>
      
      <div class="hero-meta">
        <div class="meta-item">
          <h4>Versão Oficial</h4>
          <p>1.0 — Homologação</p>
        </div>
        <div class="meta-item">
          <h4>Data</h4>
          <p>12 de Dezembro de 2026</p>
        </div>
        <div class="meta-item">
          <h4>Escopo</h4>
          <p>Identidade Tradicional vs. Moderna · 3 Propostas de Negócio · Mockups</p>
        </div>
        <div class="meta-item">
          <h4>Repositório</h4>
          <p>rodrigokytto/srguimaraes</p>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA</div>
      <div>SLIDE 01 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 2: O QUE A PLATAFORMA ENTREGA ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Pilares de Entrega</div>
        <div class="slide-title">Do Canteiro de Obras ao Painel Digital</div>
        <div class="slide-sub">A sinergia entre rigor técnico de engenharia civil e infraestrutura digital pericial</div>
      </div>
      <div class="slide-badge">ECOSSISTEMA SRGUIMARÃES</div>
    </div>

    <div class="grid-2" style="grid-template-columns: repeat(4, 1fr); gap: 24px;">
      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:16px;">🏗️</div>
          <div class="card-title" style="font-size:20px;">Gestão de Obras</div>
          <div class="card-text" style="font-size:14px;">Boletim Diário de Obra (BDO) fotográfico georreferenciado, clima, equipe, ocorrências e assinatura eletrônica pericial.</div>
        </div>
        <div style="color:#C5A059; font-weight:700; font-size:13px; margin-top:20px;">✓ NBR 5739 &amp; 15575</div>
      </div>

      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:16px;">📊</div>
          <div class="card-title" style="font-size:20px;">Curva S &amp; EVM</div>
          <div class="card-text" style="font-size:14px;">Valor Planejado (VP), Valor Agregado (VA) e Custo Real (CR) com IDC, IDP e EAC calculados sem dados inventados.</div>
        </div>
        <div style="color:#C5A059; font-weight:700; font-size:13px; margin-top:20px;">✓ Caminho Crítico CPM</div>
      </div>

      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:16px;">💰</div>
          <div class="card-title" style="font-size:20px;">Orçamento SINAPI</div>
          <div class="card-text" style="font-size:14px;">Catálogo oficial SINAPI/SICRO atualizado por UF, fórmula BDI oficial do TCU (Acórdão 2622) e cotação de insumos.</div>
        </div>
        <div style="color:#C5A059; font-weight:700; font-size:13px; margin-top:20px;">✓ BDI Parametrizado</div>
      </div>

      <div class="card">
        <div>
          <div style="font-size:36px; margin-bottom:16px;">📱</div>
          <div class="card-title" style="font-size:20px;">Vendas &amp; Clientes</div>
          <div class="card-text" style="font-size:14px;">Simulador de financiamento SAC e Price, correção automática pelo INCC e portal do proprietário em tempo real.</div>
        </div>
        <div style="color:#C5A059; font-weight:700; font-size:13px; margin-top:20px;">✓ Vendas na Planta</div>
      </div>
    </div>

    <div class="slide-footer">
      <div>TECNOLOGIA APLICADA À CONSTRUÇÃO CIVIL</div>
      <div>SLIDE 02 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 3: CAPA DA IDENTIDADE VISUAL ==================== -->
  <div class="slide bg-dark">
    <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#C5A059; letter-spacing:3px;">SEÇÃO 01 · IDENTIDADE VISUAL</div>
    
    <div class="hero-container" style="max-width:1100px;">
      <div class="hero-tag">Manual de Marca &amp; Posicionamento</div>
      <h1 class="hero-title">Duas Propostas de Marca:<br><span>Tradicional</span> vs. <span>Moderna</span></h1>
      <p class="hero-desc">Para atender à evolução da construtora, apresentamos uma rota pautada na solidez clássica da engenharia tradicional e uma rota arrojada contemporânea de alta precisão.</p>
    </div>

    <div class="slide-footer">
      <div>DIRETRIZES DE DESIGN &amp; BRANDING</div>
      <div>SLIDE 03 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 4: PROPOSTA A - TRADICIONAL ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta A · Linha Clássica</div>
        <div class="slide-title">Logotipo Oficial Tradicional / Sólido</div>
        <div class="slide-sub">Inspirado na solidez histórica, brasão de engenharia e prestígio patrimonial conservador</div>
      </div>
      <div class="slide-badge" style="background:#0B1B3D; border-color:#C5A059; color:#C5A059;">ROTA SÓLIDA</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div>
        <img src="{img_logo_trad}" style="width:100%; border-radius:16px; box-shadow: 0 15px 35px rgba(0,0,0,0.5); margin-bottom:30px;" />
        <div style="display:flex; gap:20px; align-items:center;">
          <img src="{img_mono_trad}" style="width:120px; height:120px; border-radius:12px; box-shadow: 0 10px 20px rgba(0,0,0,0.4);" />
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Monograma Heráldico "G"</div>
            <div style="font-size:14px; color:#94A3B8; margin-top:4px;">Moldura octogonal chanfrada de fundação lapidada com a letra G em proporção romana lapidar solene.</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:40px;">
        <div class="card-title" style="color:#C5A059;">Atributos da Linha Tradicional</div>
        <ul style="color:#CBD5E1; font-size:17px; line-height:1.8; margin-left:24px; margin-bottom:24px;">
          <li><strong>Arquétipo:</strong> O Soberano / Tradição Familiar de Alta Confiança.</li>
          <li><strong>Paleta de Cores:</strong> Azul Oxford Real (<code>#0B1B3D</code>), Ouro Nobre Imperial (<code>#C5A059</code>), Grafite Chumbo (<code>#333A42</code>) e Pérola.</li>
          <li><strong>Tipografia Oficial:</strong> <em>Cinzel / Georgia</em> (Romana lapidar com serifas monumentais) e <em>Montserrat</em> para textos.</li>
          <li><strong>Sensação Transmitida:</strong> Perenidade, tradição, solidez patrimonial de gerações e segurança jurídica.</li>
          <li><strong>Público-Alvo:</strong> Obras sob encomenda para famílias consolidadas, sedes corporativas tradicionais e obras de grande porte.</li>
        </ul>
        <div style="background:rgba(197,160,89,0.1); border-left:4px solid #C5A059; padding:12px 18px; font-size:14px; color:#E5C77A;">
          Ideal para posicionamento de alto prestígio conservador, onde o valor da marca está ancorado em solidez inabalável.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>PROPOSTA A · IDENTIDADE CLÁSSICA</div>
      <div>SLIDE 04 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 5: PROPOSTA B - MODERNA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Proposta B · Linha Contemporânea</div>
        <div class="slide-title">Logotipo Moderno &amp; Arrojado</div>
        <div class="slide-sub">Monograma ortogonal isométrico: pilares estruturais, vigas em balanço e esquadro de 45°</div>
      </div>
      <div class="slide-badge" style="background:#B85828; border-color:#B85828; color:#FFFFFF;">ROTA HIGH-TECH</div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div>
        <img src="{img_logo_mod}" style="width:100%; border-radius:16px; box-shadow: 0 15px 35px rgba(0,0,0,0.5); margin-bottom:30px;" />
        <div style="display:flex; gap:20px; align-items:center;">
          <img src="{img_mono_mod}" style="width:120px; height:120px; border-radius:12px; box-shadow: 0 10px 20px rgba(0,0,0,0.4);" />
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Monograma Isométrico "G"</div>
            <div style="font-size:14px; color:#94A3B8; margin-top:4px;">Pilares mestres, vigas em balanço contemporâneo e chanfros de 45° que evocam o esquadro de precisão milimétrica.</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:40px; border-color:#0F2036;">
        <div class="card-title" style="color:#C5A059;">Atributos da Linha Moderna</div>
        <ul style="color:#CBD5E1; font-size:17px; line-height:1.8; margin-left:24px; margin-bottom:24px;">
          <li><strong>Arquétipo:</strong> O Criador / Vanguarda da Engenharia Inteligente.</li>
          <li><strong>Paleta de Cores:</strong> Azul Noturno Imperial (<code>#0F2036</code>), Terracota Mineral (<code>#B85828</code>) e Dourado Champagne (<code>#C5A059</code>).</li>
          <li><strong>Tipografia Oficial:</strong> <em>Plus Jakarta Sans</em> (geométrica contemporânea com kerning aberto) e <em>Inter</em> para leitura.</li>
          <li><strong>Sensação Transmitida:</strong> Vanguarda, transparência executiva, precisão milimétrica, tecnologia e sustentabilidade.</li>
          <li><strong>Público-Alvo:</strong> Condomínios contemporâneos fechados, jovens investidores, edificações de alto padrão e projetos biofílicos.</li>
        </ul>
        <div style="background:rgba(184,88,40,0.15); border-left:4px solid #B85828; padding:12px 18px; font-size:14px; color:#FDBA74;">
          Ideal para conectar a construtora à nova geração de compradores, aplicativos móveis e arquitetura contemporânea.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>PROPOSTA B · IDENTIDADE CONTEMPORÂNEA</div>
      <div>SLIDE 05 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 6: QUADRO COMPARATIVO LADO A LADO ==================== -->
  <div class="slide bg-dark" style="padding: 40px 100px;">
    <div class="slide-header" style="margin-bottom:20px;">
      <div>
        <div class="slide-tag">Confronto Visual Direto</div>
        <div class="slide-title">Comparativo das Duas Rotas Visuais</div>
        <div class="slide-sub">Análise lado a lado de símbolo, lettering, cartela cromática, arquétipo e pontos de contato</div>
      </div>
      <div class="slide-badge">ANÁLISE DE DECISÃO</div>
    </div>

    <div style="display:flex; justify-content:center; align-items:center; flex:1;">
      <img src="{img_comp}" style="width:100%; max-height:800px; object-fit:contain; border-radius:16px; box-shadow: 0 20px 45px rgba(0,0,0,0.6);" />
    </div>

    <div class="slide-footer">
      <div>QUADRO COMPARATIVO HOMOLOGADO</div>
      <div>SLIDE 06 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 7: PALETA CROMÁTICA COMPLETA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Manual da Marca (1)</div>
        <div class="slide-title">Paleta Cromática Oficial</div>
        <div class="slide-sub">Especificações exatas com códigos HEX, RGB, CMYK, Pantone e conformidade WCAG de acessibilidade</div>
      </div>
      <div class="slide-badge">SISTEMA CROMÁTICO</div>
    </div>

    <div style="display:flex; justify-content:center; align-items:center; flex:1;">
      <img src="{img_paleta}" style="width:100%; max-height:760px; object-fit:contain; border-radius:16px; box-shadow: 0 20px 40px rgba(0,0,0,0.5);" />
    </div>

    <div class="slide-footer">
      <div>CÓDIGOS HEX / RGB / CMYK / PANTONE</div>
      <div>SLIDE 07 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 8: TIPOGRAFIA E REGRAS DE USO ==================== -->
  <div class="slide bg-navy">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Manual da Marca (2)</div>
        <div class="slide-title">Sistema Tipográfico &amp; Regras de Aplicação</div>
        <div class="slide-sub">Famílias tipográficas oficiais para títulos, textos de contratos, dados tabulares e regras de respiro</div>
      </div>
      <div class="slide-badge">PADRONIZAÇÃO TÉCNICA</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div style="color:#C5A059; font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:700; margin-bottom:12px;">DISPLAY &amp; TÍTULOS</div>
        <div class="card-title" style="font-size:32px; font-family:'Plus Jakarta Sans', sans-serif;">Plus Jakarta Sans</div>
        <div style="font-size:18px; color:#E2E8F0; margin-bottom:16px; font-weight:600;">Pesos: Bold 700 / ExtraBold 800</div>
        <div class="card-text" style="font-size:15px;">
          Tipografia geométrica moderna e imponente para capas de contratos, placas de canteiro, títulos de telas e propostas comerciais de alto padrão.
        </div>
        <div style="margin-top:20px; font-family:'Plus Jakarta Sans', sans-serif; font-size:24px; font-weight:800; color:#FFFFFF;">
          GUIMARÃES CONSTRUTORA
        </div>
      </div>

      <div class="card">
        <div style="color:#C5A059; font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:700; margin-bottom:12px;">TEXTO &amp; LAUDOS</div>
        <div class="card-title" style="font-size:32px; font-family:'Inter', sans-serif;">Inter</div>
        <div style="font-size:18px; color:#E2E8F0; margin-bottom:16px; font-weight:600;">Pesos: Regular 400 / SemiBold 600</div>
        <div class="card-text" style="font-size:15px;">
          Desenhada para legibilidade máxima em documentos impressos e digitais. Utilizada em memoriais descritivos, relatórios de medição e cláusulas contratuais.
        </div>
        <div style="margin-top:20px; font-family:'Inter', sans-serif; font-size:16px; color:#CBD5E1; line-height:1.5;">
          A construtora assegura a entrega rigorosa conforme memoriais e normas técnicas da ABNT.
        </div>
      </div>

      <div class="card">
        <div style="color:#C5A059; font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:700; margin-bottom:12px;">DADOS &amp; SINAPI</div>
        <div class="card-title" style="font-size:32px; font-family:'JetBrains Mono', monospace;">JetBrains Mono</div>
        <div style="font-size:18px; color:#E2E8F0; margin-bottom:16px; font-weight:600;">Pesos: Regular 400 / Bold 700</div>
        <div class="card-text" style="font-size:15px;">
          Monoespaçada para números tabulares alinhados em orçamentos, fórmulas BDI do TCU, Curva S, códigos de insumos SINAPI e datas de cronograma CPM.
        </div>
        <div style="margin-top:20px; font-family:'JetBrains Mono', monospace; font-size:15px; color:#C5A059;">
          SINAPI 98504: R$ 1.842,50/m²<br>BDI: 25,00% · IDC: 1,04
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:24px; padding:20px 30px; flex-direction:row; justify-content:space-between; align-items:center;">
      <div style="font-size:15px; color:#E2E8F0;"><strong>Área de Respiro:</strong> Mínimo de 1,5X ao redor do símbolo.</div>
      <div style="font-size:15px; color:#E2E8F0;"><strong>Redução Mínima:</strong> 35 mm (impresso) e 32 px (digital).</div>
      <div style="font-size:15px; color:#EF4444;"><strong>Proibição:</strong> Não distorcer proporções, não alterar paleta e não aplicar sombras duras.</div>
    </div>

    <div class="slide-footer">
      <div>ESCALA TIPOGRÁFICA &amp; NORMAS VISUAIS</div>
      <div>SLIDE 08 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 9: PLACAS DE OBRA ==================== -->
  <div class="slide bg-dark">
    <div class="slide-header">
      <div>
        <div class="slide-tag">Canteiro de Obras &amp; Fachadas</div>
        <div class="slide-title">Placa Oficial de Obra: Tradicional vs. Moderna</div>
        <div class="slide-sub">Simulação real da sinalização externa em chapa de alumínio composto conforme normas CREA/CAU</div>
      </div>
      <div class="slide-badge">APLICAÇÃO DE CAMPO</div>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:24px;">
        <img src="{img_placa_trad}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#C5A059;">Placa Linha Tradicional</div>
        <div class="card-text" style="font-size:14px;">Chapa moldurada em Azul Oxford com lettering clássico em ouro nobre, brasão heráldico e selo de responsabilidade técnica CREA/CAU.</div>
      </div>

      <div class="card" style="padding:24px; border-color:#0F2036;">
        <img src="{img_placa_mod}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#38BDF8;">Placa Linha Moderna</div>
        <div class="card-text" style="font-size:14px;">Chapa contemporânea em Azul Noturno e Champagne com QR Code dinâmico que direciona clientes e fiscais ao Diário de Obra e Curva S.</div>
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
        <div class="card-title" style="font-size:22px; color:#C5A059;">Papelaria Tradicional</div>
        <div class="card-text" style="font-size:14px;">Pasta em couro legítimo azul marinho, papel linho com marca d'água heráldica, cartões com hot stamping dourado e caneta clássica.</div>
      </div>

      <div class="card" style="padding:24px; border-color:#0F2036;">
        <img src="{img_papel_mod}" class="card-img" style="height:440px; object-fit:cover;" />
        <div class="card-title" style="font-size:22px; color:#38BDF8;">Papelaria Moderna</div>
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
        <div class="card-title" style="color:#C5A059; font-size:28px;">Padronização de Campo</div>
        <div style="display:flex; flex-direction:column; gap:20px; margin-top:20px;">
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Capacete Oficial de Engenharia</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Capacete Classe A/B branco brilhante com suspensão tipo catraca e o monograma oficial Guimarães estampado na fronte em alta resolução.</div>
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Colete Refletivo de Fiscalização</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Colete azul noturno com faixas fluorescentes retrorrefletivas padrão 3M, bolsos para trena laser, caderneta de campo e crachá funcional.</div>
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
      <div style="display:flex; justify-content:center;">
        <img src="{img_villa}" style="width:100%; height:580px; border-radius:24px; object-fit:cover; box-shadow:0 20px 45px rgba(0,0,0,0.6);" />
      </div>

      <div class="card" style="padding:40px;">
        <div class="card-title" style="color:#C5A059; font-size:28px;">Excelência em Concreto &amp; Vidro</div>
        <div style="display:flex; flex-direction:column; gap:20px; margin-top:20px;">
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Vãos Livres com Vigas Protendidas</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Engenharia arrojada permitindo grandes áreas sociais integradas, sem pilares centrais obstrutivos.</div>
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Concreto Aparente &amp; Pedras Naturais</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Harmonia entre o concreto usinado de alta densidade (fck ≥ 35 MPa), madeira cumaru tratada e fechamentos em lâminas de vidro piso-teto.</div>
          </div>
          <div>
            <div style="font-size:18px; font-weight:700; color:#FFFFFF;">Eficiência Bioclimática &amp; Biofilia</div>
            <div style="font-size:15px; color:#94A3B8; margin-top:4px;">Ventilação cruzada natural, isolamento térmico na cobertura e paisagismo integrado ao ambiente de convivência.</div>
          </div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>ARQUITETURA ASSINADA GUIMARÃES CONSTRUTORA</div>
      <div>SLIDE 12 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 13: CAPA DAS 3 PROPOSTAS ==================== -->
  <div class="slide bg-dark">
    <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#C5A059; letter-spacing:3px;">SEÇÃO 02 · MODELOS DE NEGÓCIO</div>
    
    <div class="hero-container" style="max-width:1100px;">
      <div class="hero-tag">Estratégia de Expansão Comercial</div>
      <h1 class="hero-title">As Três Propostas de Negócio da <span>Guimarães</span></h1>
      <p class="hero-desc">Três linhas estratégicas concebidas para maximizar margem, escala e tempo de retorno sobre o capital, totalmente suportadas pelos módulos do software SR Guimarães.</p>
    </div>

    <div class="slide-footer">
      <div>ROTAS ESTRATÉGICAS DE MERCADO</div>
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
      <div class="slide-badge" style="background:rgba(197,160,89,0.2); border-color:#C5A059; color:#E5C77A;">TICKET: R$ 1,8M - R$ 6,5M</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="card-title" style="color:#C5A059;">Posicionamento</div>
        <div class="card-text">
          • <strong>Público:</strong> Famílias Classes A+/A, empresários e produtores rurais.<br><br>
          • <strong>Tipologia:</strong> Mansões de 350m² a 1.500m² em condomínios fechados e sedes corporativas.<br><br>
          • <strong>Diferencial:</strong> Exclusividade absoluta, acabamentos nobres, automação e arquitetura autoral.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#C5A059;">Engenharia Pericial</div>
        <div class="card-text">
          • Concreto armado e protendido fck ≥ 35 MPa com laudos NBR 5739.<br><br>
          • Isolamento acústico e térmico certificado conforme NBR 15575.<br><br>
          • Portal do Proprietário com Boletim Diário de Obra (BDO) fotográfico em tempo real.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#C5A059;">Modelo Financeiro</div>
        <div class="card-text">
          • <strong>Contrato:</strong> Administração a Preço de Custo (taxa de 18% a 22%) ou Empreitada com BDI (25%).<br><br>
          • <strong>Margem Líquida:</strong> 16% a 22%.<br><br>
          • <strong>Ciclo de Obra:</strong> 12 a 24 meses por projeto.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>PROPOSTA 1 · ASSINATURA DE ALTO PADRÃO</div>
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
      <div class="slide-badge" style="background:rgba(16,185,129,0.2); border-color:#10B981; color:#34D399;">TICKET: R$ 480k - R$ 1,1M</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="card-title" style="color:#34D399;">Posicionamento</div>
        <div class="card-text">
          • <strong>Público:</strong> Famílias em expansão, profissionais liberais e investidores de aluguel.<br><br>
          • <strong>Tipologia:</strong> Vilas fechadas de 20 a 60 casas (120m² a 220m²) e sobrados contemporâneos.<br><br>
          • <strong>Diferencial:</strong> Parques lineares, segurança perimetral, fiação semi-enterrada e praças verdes.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#34D399;">Sustentabilidade</div>
        <div class="card-text">
          • Microgeração solar fotovoltaica integrada em cada telhado.<br><br>
          • Cisternas subterrâneas de água de chuva para irrigação de áreas comuns.<br><br>
          • Pavimentação permeável intertravada e blocos cerâmicos de alto conforto térmico.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#34D399;">Modelo Financeiro</div>
        <div class="card-text">
          • <strong>Contrato:</strong> Incorporação Imobiliária com vendas na planta.<br><br>
          • <strong>Simulador:</strong> Financiamento SAC e Price com correção oficial pelo INCC.<br><br>
          • <strong>Margem Líquida:</strong> 24% a 32% (escala repetitiva).
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>PROPOSTA 2 · COMUNIDADES PLANEJADAS &amp; ESCALA</div>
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
      <div class="slide-badge" style="background:rgba(245,158,11,0.2); border-color:#F59E0B; color:#FBBF24;">TICKET: R$ 320k - R$ 780k</div>
    </div>

    <div class="grid-3">
      <div class="card">
        <div class="card-title" style="color:#FBBF24;">Posicionamento</div>
        <div class="card-text">
          • <strong>Público:</strong> Clientes com urgência de mudança, franquias, centros comerciais de bairro e rentistas.<br><br>
          • <strong>Tipologia:</strong> Módulos residenciais e comerciais turnkey de montagem rápida.<br><br>
          • <strong>Diferencial:</strong> Obra entregue em 60 a 90 dias com orçamento fixo sem surpresas de custo.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#FBBF24;">Método Industrial</div>
        <div class="card-text">
          • Light Steel Framing (LSF) de perfis galvanizados Z275 e painéis pré-moldados.<br><br>
          • Isolamento termoacústico superior com lãs minerais e barreiras hidrófugas.<br><br>
          • Caminho Crítico (CPM) com folga zero e cotação de fretes KyttoIA.
        </div>
      </div>

      <div class="card">
        <div class="card-title" style="color:#FBBF24;">Modelo Financeiro</div>
        <div class="card-text">
          • <strong>Contrato:</strong> Empreitada com Prazo Blindado e bônus de antecipação.<br><br>
          • <strong>Margem Líquida:</strong> 18% a 25%.<br><br>
          • <strong>Giro de Capital:</strong> Até 3x mais rápido que a alvenaria convencional.
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>PROPOSTA 3 · CONSTRUÇÃO OFF-SITE &amp; SPEED</div>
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

    <div class="card" style="padding:0; overflow:hidden;">
      <table style="width:100%; border-collapse:collapse; text-align:left; font-size:16px;">
        <thead>
          <tr style="background:#0F2036; border-bottom:2px solid #C5A059; color:#FFFFFF;">
            <th style="padding:20px 24px;">Critério de Comparação</th>
            <th style="padding:20px 24px; color:#C5A059;">Proposta 1: Signature</th>
            <th style="padding:20px 24px; color:#34D399;">Proposta 2: Biourbanismo</th>
            <th style="padding:20px 24px; color:#FBBF24;">Proposta 3: Smart Build</th>
          </tr>
        </thead>
        <tbody style="color:#E2E8F0;">
          <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
            <td style="padding:18px 24px; font-weight:700;">Público-Alvo</td>
            <td style="padding:18px 24px;">Classes A+/A, Produtores, Obras Únicas</td>
            <td style="padding:18px 24px;">Famílias Classes A/B, Investidores</td>
            <td style="padding:18px 24px;">Clientes Ágeis, Franquias, Rentistas</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(255,255,255,0.02);">
            <td style="padding:18px 24px; font-weight:700;">Tempo Médio de Obra</td>
            <td style="padding:18px 24px;">12 a 24 meses</td>
            <td style="padding:18px 24px;">18 a 30 meses (fases)</td>
            <td style="padding:18px 24px; font-weight:700; color:#FBBF24;">2 a 4 meses (recorde)</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
            <td style="padding:18px 24px; font-weight:700;">Ticket Médio</td>
            <td style="padding:18px 24px; font-weight:700; color:#C5A059;">R$ 1.800.000 a R$ 6.500.000</td>
            <td style="padding:18px 24px;">R$ 480.000 a R$ 1.100.000</td>
            <td style="padding:18px 24px;">R$ 320.000 a R$ 780.000</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(255,255,255,0.02);">
            <td style="padding:18px 24px; font-weight:700;">Margem Bruta Estimada</td>
            <td style="padding:18px 24px;">22% a 28%</td>
            <td style="padding:18px 24px; font-weight:700; color:#34D399;">32% a 40%</td>
            <td style="padding:18px 24px;">20% a 26%</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.08);">
            <td style="padding:18px 24px; font-weight:700;">Necessidade de Capital</td>
            <td style="padding:18px 24px;">Baixa a Média (sob encomenda)</td>
            <td style="padding:18px 24px;">Alta (terreno + infraestrutura)</td>
            <td style="padding:18px 24px;">Média (parceria fornecedores)</td>
          </tr>
          <tr>
            <td style="padding:18px 24px; font-weight:700;">Módulos no SR Guimarães</td>
            <td style="padding:18px 24px;">BDO Fotográfico, Curva S, Laudos NBR</td>
            <td style="padding:18px 24px;">Simulador SAC/Price, INCC, Recebíveis</td>
            <td style="padding:18px 24px;">Caminho Crítico CPM, SINAPI, QR Almoxarifado</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="slide-footer">
      <div>ROADMAP: ONDA 1 (SIGNATURE) → ONDA 2 (BIOURBANISMO &amp; SMART BUILD)</div>
      <div>SLIDE 17 / 18</div>
    </div>
  </div>

  <!-- ==================== SLIDE 18: FECHAMENTO & PRÓXIMOS PASSOS ==================== -->
  <div class="slide bg-dark">
    <div style="font-family:'JetBrains Mono', monospace; font-size:14px; color:#C5A059; letter-spacing:3px;">CONCLUSÃO &amp; ATIVAÇÃO</div>
    
    <div class="hero-container" style="max-width:1200px;">
      <div class="hero-tag">Ecossistema Construtora Homologado</div>
      <h1 class="hero-title" style="font-size:64px;">Pronto para <span>Decisão</span> e <span>Implantação</span></h1>
      <p class="hero-desc">Todos os arquivos vetoriais, mockups em alta definição, especificações cromáticas e códigos estão salvos no repositório oficial da construtora.</p>
      
      <div class="grid-3" style="margin-top:20px;">
        <div class="card" style="padding:28px;">
          <div style="color:#C5A059; font-weight:700; margin-bottom:8px;">1. Decisão de Marca</div>
          <div style="font-size:15px; color:#CBD5E1;">Definição da rota visual: <strong>Proposta A (Tradicional Sólida)</strong> ou <strong>Proposta B (Moderna &amp; Arrojada)</strong>.</div>
        </div>
        <div class="card" style="padding:28px;">
          <div style="color:#C5A059; font-weight:700; margin-bottom:8px;">2. Aplicação no Software</div>
          <div style="font-size:15px; color:#CBD5E1;">Configuração da logo e paleta aprovada nas telas do módulo <code>packages/mod-construtora</code>.</div>
        </div>
        <div class="card" style="padding:28px;">
          <div style="color:#C5A059; font-weight:700; margin-bottom:8px;">3. Canteiro e Vendas</div>
          <div style="font-size:15px; color:#CBD5E1;">Produção das placas de canteiro com QR Code e ativação dos simuladores de venda na planta.</div>
        </div>
      </div>
    </div>

    <div class="slide-footer">
      <div>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA · REPOSITÓRIO GITHUB: rodrigokytto/srguimaraes</div>
      <div>SLIDE 18 / 18</div>
    </div>
  </div>

</body>
</html>
"""

html_path = "/home/ubuntu/srguimaraes/docs/identidade-visual/PAPER_EXECUTIVO_GUIMARAES_CONSTRUTORA.html"
pdf_path = "/home/ubuntu/srguimaraes/docs/identidade-visual/PAPER_EXECUTIVO_GUIMARAES_CONSTRUTORA.pdf"

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print("HTML paper generated at:", html_path)

# Renderizar com Playwright Chromium em PDF paisagem 1920x1080
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(f"file://{html_path}", wait_until="networkidle")
    page.wait_for_timeout(2000)
    page.pdf(
        path=pdf_path,
        width="1920px",
        height="1080px",
        print_background=True,
        prefer_css_page_size=True,
        margin={"top": "0px", "right": "0px", "bottom": "0px", "left": "0px"}
    )
    browser.close()

print("PDF paper generated successfully at:", pdf_path)
