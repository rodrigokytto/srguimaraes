import os
import time
from playwright.sync_api import sync_playwright

output_dir = "/home/ubuntu/srguimaraes/docs/identidade-visual/assets"
os.makedirs(output_dir, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()

    # Prepara localStorage antes de carregar
    token_json = '{"token":"demo_guimaraes_token","expiraEm":' + str(int((time.time() + 86400) * 1000)) + '}'
    
    page.goto("http://localhost:4173/plataforma", wait_until="commit")
    page.evaluate(f'''() => {{
        localStorage.setItem("painel-token", '{token_json}');
        sessionStorage.setItem("painel-token", '{token_json}');
    }}''')

    # Navega para a Plataforma Hoje
    print("Carregando /plataforma/hoje...")
    page.goto("http://localhost:4173/plataforma/hoje", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.screenshot(path=f"{output_dir}/screenshot-plataforma-dashboard-guimaraes.png", full_page=False)

    # Navega para Imóveis
    print("Carregando /plataforma/imoveis...")
    page.goto("http://localhost:4173/plataforma/imoveis", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.screenshot(path=f"{output_dir}/screenshot-plataforma-imoveis-guimaraes.png", full_page=False)

    # Navega para Construtora
    print("Carregando /plataforma/construtora...")
    page.goto("http://localhost:4173/plataforma/construtora", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.screenshot(path=f"{output_dir}/screenshot-plataforma-construtora-guimaraes.png", full_page=False)

    browser.close()
    print("Capturas da plataforma concluídas com sucesso!")
