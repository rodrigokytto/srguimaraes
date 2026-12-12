import os
import time
from playwright.sync_api import sync_playwright

dest_dir = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'
os.makedirs(dest_dir, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = context.new_page()
    
    # 1. Definir localStorage com token para simular sessão logada
    page.goto('http://localhost:5173/')
    time.sleep(1)
    page.evaluate('''() => {
        const payload = JSON.stringify({ token: "demo-token-guimaraes", expiraEm: Date.now() + 100000000 });
        localStorage.setItem("painel-token", payload);
        sessionStorage.setItem("painel-token", payload);
    }''')
    
    # 2. Navegar para /plataforma
    try:
        page.goto('http://localhost:5173/plataforma', wait_until='networkidle', timeout=15000)
    except:
        page.goto('http://localhost:5173/plataforma')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-plataforma-dashboard-guimaraes.png')
    print("Screenshot plataforma dashboard salvo!")
    
    # 3. Navegar para /plataforma/obras ou construtora
    try:
        page.goto('http://localhost:5173/plataforma/obras', wait_until='networkidle', timeout=15000)
    except:
        page.goto('http://localhost:5173/plataforma/obras')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-plataforma-obras-guimaraes.png')
    print("Screenshot plataforma obras salvo!")
    
    browser.close()
print("Capturas autenticadas finalizadas!")
