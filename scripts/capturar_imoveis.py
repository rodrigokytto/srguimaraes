import os
import time
from playwright.sync_api import sync_playwright

dest_dir = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    
    # 1. /imoveis
    page.goto('http://localhost:5173/imoveis')
    time.sleep(2)
    page.screenshot(path=f'{dest_dir}/screenshot-catalogo-imoveis-guimaraes.png')
    print("Screenshot catalogo imoveis salvo!")
    
    browser.close()
