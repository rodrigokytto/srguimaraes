import os
import time
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando login no painel de produção...")
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox", "--disable-setuid-sandbox"])
        context = browser.new_context(viewport={"width": 1440, "height": 900}, locale="pt-BR")
        page = context.new_page()

        print("1. Abrindo https://casanova.kytto.com.br/painel...")
        page.goto("https://casanova.kytto.com.br/painel", wait_until="domcontentloaded")
        time.sleep(2)

        print("2. Preenchendo credenciais...")
        # Localizar inputs de usuário e senha
        inputs = page.locator("input")
        if inputs.count() >= 2:
            user = os.environ.get("IMOB_USUARIO_PAINEL", "admin")
            senha = os.environ.get("IMOB_SENHA_PAINEL", "")
            inputs.nth(0).fill(user)
            inputs.nth(1).fill(senha)
            time.sleep(0.5)
            page.locator("button:has-text('Entrar')").first.click()
            print("Botão Entrar clicado, aguardando resposta...")
            time.sleep(3)

        print("URL após login:", page.url)
        page.screenshot(path="/home/ubuntu/upload/prd_pos_login.png")

        print("3. Navegando para o ERP Almoxarifado...")
        page.goto("https://casanova.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_almoxarifado_completo.png")
        print("Screenshot Almoxarifado Completo salvo!")

        print("4. Clicando em '+ Novo Material'...")
        btn_novo = page.locator("button:has-text('Novo Material')")
        if btn_novo.count() > 0:
            btn_novo.first.click()
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_modal_inclusao_material.png")
            print("Screenshot Modal Inclusão salvo!")

            # Cancelar
            btn_canc = page.locator("button:has-text('Cancelar')")
            if btn_canc.count() > 0:
                btn_canc.first.click()
                time.sleep(0.5)

        print("5. Testando filtro de Categoria 'Hidráulica'...")
        btn_hidr = page.locator("button:has-text('Hidráulica')")
        if btn_hidr.count() > 0:
            btn_hidr.first.click()
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_tabela_hidraulica.png")
            print("Screenshot Tabela Hidráulica salvo!")

        print("6. Navegando para Ordens de Serviço (OS 360)...")
        page.goto("https://casanova.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=ordens_servico", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_os_workspace.png")

        btn_ficha = page.locator("button:has-text('Ficha 360')")
        if btn_ficha.count() > 0:
            btn_ficha.first.click()
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_ficha360_aberta.png")
            print("Screenshot Ficha 360 salvo!")

        browser.close()
        print("Capturas concluídas com sucesso!")

if __name__ == "__main__":
    main()
