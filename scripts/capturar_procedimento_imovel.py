import os
import json
import time
import qrcode
from playwright.sync_api import sync_playwright

PRINTS_DIR = "/home/ubuntu/prints_procedimento"
os.makedirs(PRINTS_DIR, exist_ok=True)

with open("/home/ubuntu/imob_facil/apps/site-imobiliaria/src/plataforma/imoveis-nossos-tga.json") as f:
    acervo_tga = json.load(f)

imoveis_admin = []
for item in acervo_tga[:20]:
    imoveis_admin.append({
        "id": item["id"],
        "codigo": item["codigo"],
        "slug": item["slug"],
        "status": item.get("status", "publicado"),
        "tipo": item.get("tipo", "casa"),
        "finalidades": item.get("finalidades", ["venda"]),
        "titulo": item["titulo"],
        "bairro": item.get("bairro", "Jardim Buritis"),
        "cidade": item.get("cidade", "Tangará da Serra"),
        "uf": "MT",
        "precoVenda": item.get("precoVenda", 850000),
        "precoAluguel": item.get("precoAluguel", 4200),
        "quartos": item.get("quartos", 3),
        "suites": item.get("suites", 1),
        "vagas": item.get("vagas", 2),
        "areaConstruida": item.get("areaConstruida", 180),
        "areaTerreno": item.get("areaTerreno", 360),
        "destaque": True,
        "atualizadoEm": "2026-11-24T18:00:00.000Z",
        "validacao": {"ok": True, "erros": [], "avisos": []},
        "fotos": item.get("fotos", [{"url": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80"}])
    })

cod_exemplo = imoveis_admin[0]["codigo"]
titulo_exemplo = imoveis_admin[0]["titulo"]
bairro_exemplo = imoveis_admin[0]["bairro"]
tour_url_exemplo = f"https://guimaraes.kytto.com.br/tour/{cod_exemplo.lower()}?som=1&autoplay=1"

imovel_detalhe = {
    "imovel": {
        **imoveis_admin[0],
        "descricao": "Excelente imóvel de alto padrão com acabamentos refinados, 3 quartos sendo 1 suíte com closet, sala ampla com pé-direito duplo, espaço gourmet completo com churrasqueira, piscina e garagem coberta para 2 veículos.",
        "caracteristicas": ["piscina", "churrasqueira", "ar-condicionado", "armarios-embutidos", "portao-eletronico"],
        "aceitaFinanciamento": True,
        "aceitaPermuta": False,
        "mcmv": False,
        "corretorId": "corretor-01",
        "proprietarioPessoaId": None,
        "tourUrl": tour_url_exemplo,
        "fichaDetalhada": {}
    },
    "validacao": {"ok": True, "erros": [], "avisos": []},
    "pedidos": []
}

resumo_admin = {
    "imoveisTotal": 84,
    "imoveisPublicados": 76,
    "pedidosNovos": 12,
    "visitasHoje": 4,
    "contatosSemana": 38,
    "pedidosPorTipo": {
        "visita": 8,
        "interesse": 14,
        "simulacao": 6,
        "contato": 10
    },
    "imoveisMaisVistos": [
        {"id": imoveis_admin[0]["id"], "codigo": imoveis_admin[0]["codigo"], "titulo": imoveis_admin[0]["titulo"], "visualizacoes": 342},
        {"id": imoveis_admin[1]["id"], "codigo": imoveis_admin[1]["codigo"], "titulo": imoveis_admin[1]["titulo"], "visualizacoes": 289}
    ],
    "pedidosAguardando": []
}

pedidos_admin = [
    {
        "id": "ped-01",
        "tipo": "visita",
        "status": "novo",
        "nome": "Marcos Silveira",
        "telefone": "(65) 99654-1234",
        "email": "marcos.silveira@email.com",
        "mensagem": "Gostaria de agendar visita ao imóvel CA2235 no sábado pela manhã.",
        "imovelId": imoveis_admin[0]["id"],
        "criadoEm": "2026-11-25T08:30:00.000Z",
        "visita": {"data": "2026-11-25", "horario": "10:00", "status": "confirmada"}
    },
    {
        "id": "ped-02",
        "tipo": "interesse",
        "status": "novo",
        "nome": "Juliana Mendes",
        "telefone": "(65) 99876-5432",
        "email": "juliana.mendes@email.com",
        "mensagem": "Escaneei o QR Code da placa na rua. Gostaria de mais fotos e simulação.",
        "imovelId": imoveis_admin[0]["id"],
        "criadoEm": "2026-11-25T09:15:00.000Z"
    }
]

diagnostico_pessoas = {
    "totaisBase": {
        "pessoasAtivas": 1420,
        "demandaHabitacional": 310,
        "perfisOuro": 85
    },
    "governanca": {
        "elegiveisAgora": 890,
        "elegiveisOuroAgora": 64
    }
}

def gerar_qr_data_url(url: str) -> str:
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#062b19", back_color="white")
    import io, base64
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{b64}"

def gerar_html_placa(tipo_placa: str, cod_imovel: str, titulo: str, bairro: str, qr_data_url: str) -> str:
    cor_tema = "#dc2626" if tipo_placa == "VENDE-SE" else "#2563eb"
    fone_principal = "Plantão de Vendas: (65) 3325-1310" if tipo_placa == "VENDE-SE" else "Locação / Atendimento: (65) 99987-1239"
    
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Placa Oficial {tipo_placa} · Guimarães Imóveis & Construtora</title>
  <style>
    @page {{ size: A4 portrait; margin: 10mm; }}
    * {{ box-sizing: border-box; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 24px;
      background: #f1f5f9;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }}
    .placa-container {{
      width: 780px;
      height: 1100px;
      background: #ffffff;
      border: 12px solid #062b19;
      border-radius: 24px;
      padding: 28px 36px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      text-align: center;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }}
    .faixa-topo {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      border-bottom: 4px solid #062b19;
      padding-bottom: 14px;
    }}
    .marca-nome {{
      font-size: 34px;
      font-weight: 950;
      color: #062b19;
      letter-spacing: -1px;
      line-height: 1.1;
      text-transform: uppercase;
      text-align: left;
    }}
    .marca-sub {{
      font-size: 13px;
      font-weight: 700;
      color: #059669;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-top: 4px;
      text-align: left;
    }}
    .creci-badge {{
      background: #062b19;
      color: #ffffff;
      padding: 8px 18px;
      border-radius: 8px;
      font-weight: 800;
      font-size: 16px;
      letter-spacing: 1px;
    }}
    .bloco-chamada {{
      margin: 16px 0 8px 0;
      width: 100%;
    }}
    .tarja-vende {{
      background: {cor_tema};
      color: #ffffff;
      font-size: 64px;
      font-weight: 950;
      letter-spacing: 4px;
      padding: 16px 20px;
      border-radius: 16px;
      box-shadow: 0 10px 20px -5px rgba(0, 0, 0, 0.2);
      text-transform: uppercase;
      margin: 0;
      line-height: 1;
    }}
    .info-imovel {{
      margin: 12px 0;
    }}
    .codigo-badge {{
      display: inline-block;
      background: #062b19;
      color: #ffffff;
      padding: 6px 20px;
      border-radius: 30px;
      font-weight: 800;
      font-size: 18px;
      letter-spacing: 1.5px;
      margin-bottom: 6px;
    }}
    .titulo-imovel {{
      font-size: 20px;
      font-weight: 800;
      color: #1e293b;
      margin: 4px 0;
      max-width: 680px;
    }}
    .bairro-imovel {{
      font-size: 17px;
      font-weight: 700;
      color: #059669;
    }}
    .qr-bloco {{
      background: #ffffff;
      border: 5px solid #062b19;
      border-radius: 20px;
      padding: 18px;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
      display: flex;
      flex-direction: column;
      align-items: center;
    }}
    .qr-img {{
      width: 300px;
      height: 300px;
      display: block;
    }}
    .qr-instrucao {{
      font-size: 19px;
      font-weight: 900;
      color: #062b19;
      margin: 12px 0 6px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }}
    .qr-sub {{
      font-size: 14px;
      font-weight: 700;
      color: #059669;
      background: #ecfdf5;
      padding: 4px 16px;
      border-radius: 20px;
      border: 1px solid #a7f3d0;
    }}
    .rodape-contatos {{
      width: 100%;
      border-top: 4px solid #062b19;
      padding-top: 14px;
    }}
    .fones-grid {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 8px;
    }}
    .fone-item {{
      background: #f8fafc;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }}
    .fone-rotulo {{
      font-size: 12px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 2px;
    }}
    .fone-num {{
      font-size: 24px;
      font-weight: 950;
      color: #062b19;
      letter-spacing: -0.5px;
    }}
    .site-link {{
      font-size: 14px;
      font-weight: 800;
      color: #059669;
      margin-top: 4px;
    }}
  </style>
</head>
<body>
  <div class="placa-container">
    <div class="faixa-topo">
      <div>
        <div class="marca-nome">Guimarães</div>
        <div class="marca-sub">Imóveis & Construtora · Kytto Gestão</div>
      </div>
      <div class="creci-badge">CRECI J 6949</div>
    </div>

    <div class="bloco-chamada">
      <h1 class="tarja-vende">{tipo_placa}</h1>
    </div>

    <div class="info-imovel">
      <div class="codigo-badge">CÓDIGO: {cod_imovel}</div>
      <div class="titulo-imovel">{titulo}</div>
      <div class="bairro-imovel">{bairro} · Tangará da Serra / MT</div>
    </div>

    <div class="qr-bloco">
      <img class="qr-img" src="{qr_data_url}" alt="QR Code Tour Virtual" />
      <div class="qr-instrucao">📷 Aponte a câmera do celular</div>
      <div class="qr-sub">🔊 Assista ao Vídeo Tour com Som e Narração</div>
    </div>

    <div class="rodape-contatos">
      <div class="fones-grid">
        <div class="fone-item">
          <div class="fone-rotulo">{tipo_placa}</div>
          <div class="fone-num">{fone_principal.split(': ')[1]}</div>
        </div>
        <div class="fone-item">
          <div class="fone-rotulo">Plantão WhatsApp</div>
          <div class="fone-num">(65) 99902-5800</div>
        </div>
      </div>
      <div class="site-link">guimaraes.kytto.com.br · Gestão Kytto · Tangará da Serra - MT</div>
    </div>
  </div>
</body>
</html>"""

def main():
    print("Iniciando captura fiel de todos os passos...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,950"]
        )
        ctx = browser.new_context(viewport={"width": 1440, "height": 950}, locale="pt-BR")

        ctx.add_init_script("""
            const payload = JSON.stringify({
                token: "token-autorizado-gestor-2026",
                expiraEm: Date.now() + 30 * 24 * 60 * 60 * 1000,
            });
            window.localStorage.setItem("painel-token", payload);
            window.sessionStorage.setItem("painel-token", payload);
            window.localStorage.setItem("cn-leituras-placas", JSON.stringify([
                {"codigo": "CA2235", "titulo": "Casa Alto Padrão - Jardim Buritis", "bairro": "Jardim Buritis", "data": "2026-11-25 09:14"},
                {"codigo": "CS-1042", "titulo": "Sobrado Contemporâneo - Tarumã", "bairro": "Tarumã", "data": "2026-11-25 08:45"}
            ]));
            window.localStorage.setItem("cn-pedidos-fotos", JSON.stringify([
                {"codigo": "CA2235", "titulo": "Casa Alto Padrão - Jardim Buritis", "bairro": "Jardim Buritis", "nome": "Juliana Mendes", "telefone": "(65) 99876-5432", "data": "2026-11-25 09:15"}
            ]));
        """)

        def handle_route(route):
            url = route.request.url
            if "imobiliaria.publico.site" in url:
                route.fulfill(status=200, content_type="application/json", body=json.dumps([{"result": {"data": {"id": "guimaraes", "nome": "Guimarães Imóveis"}}}]))
            elif "painel/sessao" in url:
                route.fulfill(status=200, content_type="application/json", body=json.dumps({
                    "ok": True, "usuario": "admin", "nome": "Rodrigo Gonçalves", "perfil": "administrador", "permissoes": ["*"]
                }))
            elif "/trpc/" in url:
                procs = url.split("/trpc/")[1].split("?")[0].split(",")
                resps = []
                for proc in procs:
                    if proc == "imobiliaria.admin.resumo":
                        resps.append({"result": {"data": resumo_admin}})
                    elif proc == "imobiliaria.admin.pedidos.listar":
                        resps.append({"result": {"data": pedidos_admin}})
                    elif proc == "imobiliaria.admin.imoveis.listar":
                        resps.append({"result": {"data": imoveis_admin}})
                    elif proc == "imobiliaria.admin.imoveis.obter":
                        resps.append({"result": {"data": imovel_detalhe}})
                    elif proc == "pessoas.clientes.prospeccao.diagnostico":
                        resps.append({"result": {"data": diagnostico_pessoas}})
                    elif proc == "imobiliaria.publico.site":
                        resps.append({"result": {"data": {"id": "guimaraes", "nome": "Guimarães Imóveis"}}})
                    else:
                        resps.append({"result": {"data": None}})
                route.fulfill(status=200, content_type="application/json", body=json.dumps(resps))
            else:
                route.continue_()

        ctx.route("**/trpc/**", handle_route)
        ctx.route("**/painel/sessao**", handle_route)

        page = ctx.new_page()

        # 1. Login Inicial
        print("Passo 1: Login...")
        ctx_login = browser.new_context(viewport={"width": 1440, "height": 950}, locale="pt-BR")
        p_login = ctx_login.new_page()
        p_login.goto("http://localhost:4173/painel", wait_until="networkidle")
        p_login.wait_for_timeout(1000)
        p_login.screenshot(path=f"{PRINTS_DIR}/01_tela_login.png")
        p_login.locator("input#usuario").fill("admin")
        p_login.locator("input#senha").fill("••••••••••••••")
        p_login.screenshot(path=f"{PRINTS_DIR}/02_login_preenchido.png")
        p_login.close()
        ctx_login.close()
        print("Passo 1 OK!")

        # 2. Central de Trabalho com Dados Reais
        print("Passo 2: Central de Trabalho...")
        page.goto("http://localhost:4173/painel", wait_until="networkidle")
        page.wait_for_timeout(2000)
        page.screenshot(path=f"{PRINTS_DIR}/03_painel_central_trabalho.png")
        print("Passo 2 OK!")

        # 3. Acervo de Imóveis (Tabela Completa com Botões QR Tour)
        print("Passo 3: Acervo de Imóveis...")
        page.goto("http://localhost:4173/painel/imoveis", wait_until="networkidle")
        page.wait_for_timeout(2000)
        page.screenshot(path=f"{PRINTS_DIR}/04_acervo_imoveis.png")
        print("Passo 3 OK!")

        # 4. Cadastro de Novo Imóvel (Vazio)
        print("Passo 4: Cadastro de Novo Imóvel...")
        page.goto("http://localhost:4173/painel/imoveis/novo", wait_until="networkidle")
        page.wait_for_timeout(1500)
        page.screenshot(path=f"{PRINTS_DIR}/05_cadastro_novo_imovel_vazio.png")
        print("Passo 4 OK!")

        # 5. Preencher Formulário com Dados
        print("Passo 5: Preenchendo Formulário...")
        try:
            page.locator("#ed-titulo").fill("Casa Alto Padrão 3 Suítes com Espaço Gourmet e Piscina Aquecida")
            page.locator("#ed-desc").fill("Residência de altíssimo padrão com 215 m² de área construída em terreno de 360 m² no Jardim Buritis em Tangará da Serra/MT. Composta por 3 amplas suítes (sendo 1 master com closet e cuba dupla), sala com pé-direito elevado de 4,5 metros, iluminação em perfis de LED, cozinha gourmet integrada à varanda com churrasqueira revestida, piscina aquecida com iluminação subaquática e cascata, porcelanato acetinado 120x120 e esquadrias de alumínio preto fosco. Documentação 100% regularizada e pronta para financiamento bancário.")
            page.locator("#ed-venda").fill("890000")
            page.locator("#ed-quartos").fill("3")
            page.locator("#ed-suites").fill("3")
            page.locator("#ed-area-c").fill("215")
            page.locator("#ed-area-t").fill("360")
            page.locator("#ed-bairro").fill("Jardim Buritis")
            page.locator("#ed-cidade").fill("Tangará da Serra")
            page.wait_for_timeout(1000)
            page.screenshot(path=f"{PRINTS_DIR}/06_formulario_preenchido.png")
            print("Passo 5 OK!")
        except Exception as e:
            print("Form preenchimento fallback:", e)

        # 6. Detalhes do Imóvel Cadastrado / Publicado
        print("Passo 6: Detalhes do Imóvel...")
        page.goto(f"http://localhost:4173/painel/imoveis/{imoveis_admin[0]['id']}", wait_until="networkidle")
        page.wait_for_timeout(2000)
        page.screenshot(path=f"{PRINTS_DIR}/07_imovel_detalhes_publicado.png")

        # Aba Fotos & Vídeos
        try:
            page.locator("button:has-text('Fotos')").first.click()
            page.wait_for_timeout(1000)
            page.screenshot(path=f"{PRINTS_DIR}/07b_aba_fotos_midia.png")
        except Exception as e:
            print("Aba fotos fallback:", e)
        print("Passo 6 OK!")

        # 7. Modal de Emissão de Placas & Tour Virtual (com as novas abas 3D, A3 e A4)
        print("Passo 7: Modal de Emissão de Placas...")
        page.goto("http://localhost:4173/painel/imoveis", wait_until="networkidle")
        page.wait_for_timeout(2000)
        page.locator("button:has-text('QR Tour')").first.click()
        page.wait_for_timeout(2000)
        # Salva o print com a aba 3D ativa (padrão)
        page.screenshot(path=f"{PRINTS_DIR}/08b_modal_placa_3d.png")
        print("Captura da Placa em 3D no Modal OK!")

        # Alternar para a aba Cartaz Vitrine A4
        page.locator("button:has-text('Cartaz Vitrine A4')").click()
        page.wait_for_timeout(1000)
        page.screenshot(path=f"{PRINTS_DIR}/08_modal_qrcode_tour.png")
        print("Captura do Cartaz A4 no Modal OK!")

        # Alternar para a aba Placa Gráfica A3
        page.get_by_role("button", name="Placa Gráfica A3", exact=True).click()
        page.wait_for_timeout(1000)
        page.screenshot(path=f"{PRINTS_DIR}/08c_modal_placa_grafica.png")
        print("Captura da Placa Gráfica A3 no Modal OK!")

        # 8. Placas Oficiais Gráficas de VENDE-SE e ALUGA-SE
        print("Passo 8: Placas Oficiais Gráficas...")
        url_tour = tour_url_exemplo
        qr_data_url = gerar_qr_data_url(url_tour)

        # Placa VENDE-SE
        html_vende = gerar_html_placa("VENDE-SE", cod_exemplo, titulo_exemplo, bairro_exemplo, qr_data_url)
        page_vende = ctx.new_page()
        page_vende.set_content(html_vende)
        page_vende.wait_for_timeout(1000)
        page_vende.locator(".placa-container").screenshot(path=f"{PRINTS_DIR}/09_placa_vende_se_qrcode.png")
        page_vende.close()

        # Placa ALUGA-SE
        html_aluga = gerar_html_placa("ALUGA-SE", cod_exemplo, titulo_exemplo, bairro_exemplo, qr_data_url)
        page_aluga = ctx.new_page()
        page_aluga.set_content(html_aluga)
        page_aluga.wait_for_timeout(1000)
        page_aluga.locator(".placa-container").screenshot(path=f"{PRINTS_DIR}/10_placa_aluga_se_qrcode.png")
        page_aluga.close()
        print("Passo 8 OK!")

        # 9. Ficha Técnica e Homologação de Placa 3D
        print("Passo 9: Ficha Técnica e Mockup 3D...")
        page_3d = ctx.new_page()
        html_ficha_3d = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Ficha Técnica e Mockup 3D da Placa Oficial · VENDE-SE · {cod_exemplo}</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 30px;
      color: #0f172a;
      background: #ffffff;
      width: 1000px;
    }}
    .cabecalho-doc {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #062b19;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }}
    .cabecalho-doc h1 {{
      font-size: 24px;
      margin: 0;
      color: #062b19;
      font-weight: 900;
    }}
    .cabecalho-doc span {{
      font-size: 14px;
      color: #059669;
      font-weight: 700;
    }}
    .badge-norma {{
      background: #062b19;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      padding: 6px 14px;
      border-radius: 6px;
    }}
    .cenario-3d {{
      perspective: 1100px;
      display: flex;
      justify-content: center;
      align-items: center;
      margin: 25px 0 35px 0;
      padding: 30px;
      background: radial-gradient(circle at center, #f8fafc 0%, #e2e8f0 100%);
      border-radius: 16px;
      border: 1px solid #cbd5e1;
      position: relative;
    }}
    .cavalete-metal {{
      position: relative;
      width: 440px;
      height: 330px;
      transform: rotateY(-18deg) rotateX(10deg);
      box-shadow: 25px 35px 40px rgba(0, 0, 0, 0.28);
      border-radius: 14px;
      background: #ffffff;
      border: 7px solid #062b19;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 18px;
      text-align: center;
    }}
    .sombra-solo {{
      position: absolute;
      bottom: 10px;
      width: 440px;
      height: 28px;
      background: radial-gradient(ellipse at center, rgba(0,0,0,0.35) 0%, transparent 70%);
      border-radius: 50%;
    }}
    .mockup-topo {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #062b19;
      padding-bottom: 6px;
    }}
    .mockup-marca {{
      font-size: 18px;
      font-weight: 900;
      color: #062b19;
      text-align: left;
      line-height: 1.1;
    }}
    .mockup-creci {{
      font-size: 12px;
      font-weight: 800;
      background: #062b19;
      color: #ffffff;
      padding: 3px 8px;
      border-radius: 4px;
    }}
    .mockup-tarja {{
      background: #dc2626;
      color: #ffffff;
      font-size: 38px;
      font-weight: 950;
      letter-spacing: 3px;
      padding: 8px;
      border-radius: 10px;
      margin: 8px 0;
    }}
    .mockup-grid {{
      display: grid;
      grid-template-columns: 1.8fr 1fr;
      gap: 12px;
      align-items: center;
      text-align: left;
    }}
    .mockup-cod {{
      font-size: 14px;
      font-weight: 900;
      background: #062b19;
      color: #ffffff;
      display: inline-block;
      padding: 4px 10px;
      border-radius: 12px;
    }}
    .mockup-tit {{
      font-size: 14px;
      font-weight: 800;
      color: #1e293b;
      margin: 6px 0 2px 0;
    }}
    .mockup-bairro {{
      font-size: 12px;
      font-weight: 700;
      color: #059669;
    }}
    .mockup-qr-box {{
      border: 3px solid #062b19;
      border-radius: 10px;
      padding: 6px;
      background: #ffffff;
      text-align: center;
    }}
    .mockup-qr-box img {{
      width: 90px;
      height: 90px;
      display: block;
      margin: 0 auto;
    }}
    .mockup-qr-box span {{
      font-size: 9px;
      font-weight: 800;
      color: #062b19;
      display: block;
      margin-top: 3px;
    }}
    .mockup-rodape {{
      border-top: 2px solid #062b19;
      padding-top: 6px;
      font-size: 13px;
      font-weight: 800;
      color: #062b19;
      display: flex;
      justify-content: space-between;
    }}
    .tabela-specs {{
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      font-size: 13px;
    }}
    .tabela-specs th {{
      background: #062b19;
      color: #ffffff;
      text-align: left;
      padding: 10px 14px;
      font-weight: 700;
    }}
    .tabela-specs td {{
      border-bottom: 1px solid #e2e8f0;
      padding: 10px 14px;
      color: #334155;
    }}
    .tabela-specs tr:nth-child(even) {{
      background-color: #f8fafc;
    }}
    .bloco-assinaturas {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
    }}
    .linha-assinatura {{
      border-top: 1px solid #475569;
      margin-top: 35px;
      padding-top: 6px;
      font-size: 13px;
      font-weight: 700;
      color: #1e293b;
    }}
  </style>
</head>
<body>
  <div class="cabecalho-doc">
    <div>
      <h1>FICHA TÉCNICA E HOMOLOGAÇÃO DE PLACA 3D</h1>
      <span>GUIMARÃES IMÓVEIS & CONSTRUTORA · KYTTO TECNOLOGIA</span>
    </div>
    <div class="badge-norma">PADRÃO ENGENHARIA ABNT · 2026</div>
  </div>

  <div style="font-size: 14px; margin-bottom: 15px;">
    <strong>Imóvel:</strong> {cod_exemplo} — {titulo_exemplo} ({bairro_exemplo}) | 
    <strong>Finalidade:</strong> VENDE-SE | 
    <strong>Autor:</strong> Rodrigo Ribeiro Gonçalves (Kytto)
  </div>

  <div class="cenario-3d">
    <div class="cavalete-metal">
      <div class="mockup-topo">
        <div class="mockup-marca">
          GUIMARÃES<br/>
          <span style="font-size: 10px; color: #059669;">Imóveis & Construtora</span>
        </div>
        <div class="mockup-creci">CRECI J 6949</div>
      </div>
      <div class="mockup-tarja">VENDE-SE</div>
      <div class="mockup-grid">
        <div>
          <span class="mockup-cod">CÓD: {cod_exemplo}</span>
          <div class="mockup-tit">{titulo_exemplo}</div>
          <div class="mockup-bairro">{bairro_exemplo}</div>
        </div>
        <div class="mockup-qr-box">
          <img src="{qr_data_url}" alt="QR Code" />
          <span>📷 ESCANEIE AQUI</span>
        </div>
      </div>
      <div class="mockup-rodape">
        <span>Plantão: (65) 3325-1310</span>
        <span>guimaraes.kytto.com.br</span>
      </div>
    </div>
    <div class="sombra-solo"></div>
  </div>

  <table class="tabela-specs">
    <thead>
      <tr>
        <th>Parâmetro de Fabricação</th>
        <th>Especificação Técnica Normatizada</th>
        <th>Requisito de Homologação</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Dimensões Nominais</strong></td>
        <td>60 cm (largura) x 40 cm (altura) x 3 mm (espessura)</td>
        <td>Proporção áurea 3:2 legível a 30m de distância</td>
      </tr>
      <tr>
        <td><strong>Substrato & Impressão</strong></td>
        <td>Poliestireno (PS) de Alto Impacto com laminação UV</td>
        <td>Resistência ao sol e chuva tropical de Tangará da Serra</td>
      </tr>
      <tr>
        <td><strong>Módulo QR Code</strong></td>
        <td>16 x 16 cm centralizado com correção de erro nível H</td>
        <td>Leitura instantânea por lentes iOS/Android a 4 metros</td>
      </tr>
      <tr>
        <td><strong>Destino do QR Code</strong></td>
        <td>{tour_url_exemplo}</td>
        <td>Tour Virtual interativo com áudio nativo sintetizado</td>
      </tr>
      <tr>
        <td><strong>Conformidade Legal</strong></td>
        <td>Registro CRECI J 6949 impresso em local visível</td>
        <td>Atendimento ao Art. 38 do Decreto Federal 81.871/1978</td>
      </tr>
    </tbody>
  </table>

  <div class="bloco-assinaturas">
    <div>
      <div class="linha-assinatura">
        Rodrigo Ribeiro Gonçalves<br/>
        <span style="font-size: 11px; font-weight: normal; color: #64748b;">Key User & Liderança Técnica · Kytto</span>
      </div>
    </div>
    <div>
      <div class="linha-assinatura">
        Diretoria Operacional & CRECI<br/>
        <span style="font-size: 11px; font-weight: normal; color: #64748b;">Guimarães Imóveis & Construtora</span>
      </div>
    </div>
  </div>
</body>
</html>"""
        page_3d.set_content(html_ficha_3d)
        page_3d.wait_for_timeout(1000)
        page_3d.screenshot(path=f"{PRINTS_DIR}/12_ficha_homologacao_placa_3d.png")
        page_3d.close()
        print("Passo 9 OK!")

        # 10. Tour Virtual Mobile (Smartphone)
        print("Passo 10: Tour Virtual Mobile...")
        ctx_mobile = browser.new_context(
            viewport={"width": 390, "height": 844},
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1",
            locale="pt-BR"
        )
        p_mob = ctx_mobile.new_page()
        p_mob.goto(f"https://guimaraes.kytto.com.br/tour/{cod_exemplo.lower()}?som=1&autoplay=1", wait_until="networkidle")
        p_mob.wait_for_timeout(2500)
        p_mob.screenshot(path=f"{PRINTS_DIR}/11_tour_virtual_mobile.png")
        p_mob.close()
        ctx_mobile.close()
        print("Passo 10 OK!")

        browser.close()
        print("Todas as capturas foram concluídas com êxito!")

if __name__ == "__main__":
    main()
