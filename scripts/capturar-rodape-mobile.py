import time
from playwright.sync_api import sync_playwright

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-setuid-sandbox"])
        context = browser.new_context(viewport={"width": 412, "height": 915}, is_mobile=True, locale="pt-BR")
        page = context.new_page()
        page.goto("https://guimaraes.kytto.com.br/resolve/tecnico", wait_until="networkidle", timeout=45000)
        time.sleep(2)
        # Rolar até o final
        page.mouse.wheel(0, 1600)
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/evidencias_evolucao/07_app_tecnico_conclusao_garantia.png")
        print("Salvo: 07_app_tecnico_conclusao_garantia.png")
        browser.close()

if __name__ == "__main__":
    main()
