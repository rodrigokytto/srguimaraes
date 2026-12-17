import time
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/usr/bin/chromium",
        headless=True,
        args=["--no-sandbox", "--disable-setuid-sandbox"]
    )
    page = browser.new_page()

    erros = []
    page.on("pageerror", lambda err: erros.append(f"PAGEERROR: {err}"))
    page.on("console", lambda msg: print(f"CONSOLE: [{msg.type}] {msg.text}"))

    print("Navegando para https://guimaraes.kytto.com.br/loja-resolve...")
    page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="commit", timeout=15000)
    page.wait_for_load_state("domcontentloaded")
    time.sleep(3)

    print("Clicando no botão Agendar...")
    btn = page.locator("button:has-text('Agendar'), button:has-text('Contratar')").first
    if btn.count() > 0:
        btn.click()
        time.sleep(2)

    page.screenshot(path="/home/ubuntu/upload/diagnostico_print.png")

    print("\n--- ERROS CAPTURADOS ---")
    for err in erros:
        print(err)

    browser.close()
