import os
from playwright.sync_api import sync_playwright

output_dir = "/home/ubuntu/srguimaraes/docs/identidade-visual/assets"
os.makedirs(output_dir, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()

    # 1. Homepage Pública
    print("Capturando Homepage...")
    page.goto("http://localhost:4173/", wait_until="networkidle")
    page.wait_for_timeout(2000)
    page.screenshot(path=f"{output_dir}/screenshot-site-guimaraes.png", full_page=False)

    # 2. Plataforma Hoje (Dashboard)
    print("Capturando Plataforma Hoje...")
    page.goto("http://localhost:4173/plataforma/hoje", wait_until="networkidle")
    page.wait_for_timeout(2000)
    page.screenshot(path=f"{output_dir}/screenshot-plataforma-dashboard-guimaraes.png", full_page=False)

    # 3. Plataforma Menu Geral
    print("Capturando Plataforma Geral...")
    page.goto("http://localhost:4173/plataforma", wait_until="networkidle")
    page.wait_for_timeout(2000)
    page.screenshot(path=f"{output_dir}/screenshot-plataforma-guimaraes.png", full_page=False)

    # 4. Plataforma Construtora Grupo
    print("Capturando Construtora Grupo...")
    try:
        page.goto("http://localhost:4173/plataforma/construtora", wait_until="networkidle")
        page.wait_for_timeout(2000)
        page.screenshot(path=f"{output_dir}/screenshot-construtora-guimaraes.png", full_page=False)
    except Exception as e:
        print(f"Erro em construtora: {e}")

    browser.close()
    print("Screenshots capturados com sucesso!")
