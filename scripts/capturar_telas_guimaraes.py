import os
import time
from playwright.sync_api import sync_playwright

dest_dir = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'
os.makedirs(dest_dir, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    
    # 1. Site Home
    try:
        page.goto('http://localhost:5173/', wait_until='networkidle', timeout=15000)
    except Exception as e:
        page.goto('http://localhost:5173/')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-site-guimaraes.png')
    print("Screenshot site salvo em screenshot-site-guimaraes.png")
    
    # 2. Plataforma
    try:
        page.goto('http://localhost:5173/plataforma', wait_until='networkidle', timeout=15000)
    except Exception as e:
        page.goto('http://localhost:5173/plataforma')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-plataforma-guimaraes.png')
    print("Screenshot plataforma salvo em screenshot-plataforma-guimaraes.png")
    
    browser.close()
print("Capturas concluídas!")
