import os
import time
from playwright.sync_api import sync_playwright

dest_dir = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = context.new_page()
    
    # 1. /imoveis no dist-estatico
    page.goto('http://localhost:5174/imoveis')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-imoveis-estatico-guimaraes.png')
    print("Screenshot imoveis estatico salvo!")
    
    # 2. /plataforma no dist-estatico com token
    page.goto('http://localhost:5174/')
    page.evaluate('''() => {
        const payload = JSON.stringify({ token: "demo-token-guimaraes", expiraEm: Date.now() + 100000000 });
        localStorage.setItem("painel-token", payload);
        sessionStorage.setItem("painel-token", payload);
    }''')
    page.goto('http://localhost:5174/plataforma')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-plataforma-estatico-guimaraes.png')
    print("Screenshot plataforma estatico salvo!")
    
    browser.close()
print("Capturas 5174 concluídas!")
