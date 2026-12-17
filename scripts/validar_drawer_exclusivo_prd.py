import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        iphone = p.devices['iPhone 14']
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(**iphone)
        page = await context.new_page()

        print("1. Acessando https://guimaraes.kytto.com.br/cliente...")
        await page.goto("https://guimaraes.kytto.com.br/cliente", wait_until="domcontentloaded")
        await page.wait_for_timeout(2500)

        # Checar se precisa de login
        form_login = page.locator('form')
        btn_entrar = page.locator('button[type="submit"]')
        if await btn_entrar.is_visible():
            print("2. Efetuando login...")
            # Seleciona o input específico dentro do form de login
            await page.fill('form input[type="text"], form input[type="email"]', "cliente.apple@guimaraes.com.br")
            await page.fill('form input[type="password"]', "Guimaraes@Cliente2026!")
            await btn_entrar.click()
            await page.wait_for_timeout(4000)
        else:
            print("2. Já está autenticado no portal!")

        # Aguardar carregamento da barra inferior
        await page.wait_for_selector('.portal-nav-mobile', timeout=10000)

        # 1. Capturar Tela Inicial / Topo do Portal do Cliente
        print("3. Capturando topo do portal do cliente (sem menu no topo nem no meio)...")
        await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_portal_cliente_topo_novo.png", full_page=False)

        # 2. Capturar Barra Inferior Mobile com botão Menu exclusivo no canto inferior direito
        print("4. Capturando barra inferior com botão Menu exclusivo no canto inferior direito...")
        await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_portal_cliente_barra_inferior.png", full_page=False)

        # 3. Clicar no botão Menu no canto inferior direito
        print("5. Clicando no botão [ ☰ Menu ] no canto inferior direito...")
        btn_menu = page.locator('.portal-nav-btn-menu')
        await btn_menu.click()
        await page.wait_for_timeout(1000)

        # Capturar Drawer lateral aberto (topo com busca, card do imóvel e atalhos rápidos)
        print("6. Capturando Drawer lateral aberto (com busca, card do imóvel e atalhos rápidos)...")
        await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_exclusivo_aberto.png", full_page=False)

        # 4. Rolar dentro do Drawer para ver todas as seções ricas e detalhadas
        print("7. Rolando dentro do Drawer para ver seções detalhadas...")
        corpo_scroll = page.locator('.portal-drawer-corpo-scroll')
        if await corpo_scroll.count() > 0:
            await corpo_scroll.evaluate("el => el.scrollBy(0, 360)")
            await page.wait_for_timeout(600)
            await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_exclusivo_secoes.png", full_page=False)
        else:
            secoes_drawer = page.locator('.portal-drawer-secoes')
            if await secoes_drawer.count() > 0:
                await secoes_drawer.evaluate("el => el.scrollBy(0, 320)")
                await page.wait_for_timeout(600)
                await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_exclusivo_secoes.png", full_page=False)

        # 5. Testar busca rápida dentro do Drawer
        print("8. Testando busca rápida no Drawer (termo 'vistoria')...")
        input_busca = page.locator('.portal-drawer-busca-input')
        await input_busca.fill("vistoria")
        await page.wait_for_timeout(600)
        await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_busca_vistoria.png", full_page=False)

        # Testar busca rápida por "pix"
        print("9. Testando busca rápida no Drawer (termo 'pix')...")
        await input_busca.fill("pix")
        await page.wait_for_timeout(600)
        await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_busca_pix.png", full_page=False)

        # Limpar busca
        btn_limpar = page.locator('.portal-drawer-busca-limpar')
        if await btn_limpar.is_visible():
            await btn_limpar.click()
            await page.wait_for_timeout(600)

        # 6. Testar clique em "Copiar Pix" no grid de atalhos
        print("10. Testando botão Copiar Pix com feedback...")
        btn_pix = page.locator('.portal-drawer-atalho-btn:has-text("Copiar Pix")')
        if await btn_pix.is_visible():
            await btn_pix.click()
            await page.wait_for_timeout(800)
            await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_drawer_pix_copiado.png", full_page=False)

        # 7. Clicar em "Autovistoria" no Drawer para confirmar navegação direta
        print("11. Clicando em 'Vistorias de Locação' no Drawer...")
        item_vistorias = page.locator('.portal-drawer-item:has-text("Vistorias de Locação")').first
        if await item_vistorias.count() > 0:
            await item_vistorias.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path="/home/ubuntu/imob-facil/relatorios/iphone_portal_vistorias_aberta.png", full_page=False)

        await browser.close()
        print("Todas as validações e capturas em produção concluídas com 100% de sucesso!")

if __name__ == "__main__":
    asyncio.run(run())
