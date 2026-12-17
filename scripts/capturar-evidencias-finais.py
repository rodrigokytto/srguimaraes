import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=2
        )

        # Injetar script de inicialização para definir token de operador antes do carregamento da página
        token_payload = '{"token":"operador-demo-guimaraes-2026","expiraEm":9999999999999}'
        await context.add_init_script(f"""
            try {{
                localStorage.setItem('painel-token', '{token_payload}');
                sessionStorage.setItem('painel-token', '{token_payload}');
                localStorage.setItem('site_selecionado', 'guimaraes');
                localStorage.setItem('wa_fila_empresa', 'construtora');
            }} catch(e) {{}}
        """)

        page = await context.new_page()

        print("1. Capturando Roteiro de Visitas com botão WhatsApp Construtora...")
        try:
            await page.goto("http://127.0.0.1:4174/plataforma/roteiro-visitas", wait_until="networkidle", timeout=30000)
            await asyncio.sleep(3)
            await page.screenshot(path="/home/ubuntu/upload/12_roteiro_visitas_com_whatsapp_construtora.png", full_page=False)
            print("✓ Salvo: 12_roteiro_visitas_com_whatsapp_construtora.png")
        except Exception as e:
            print(f"Erro ao capturar roteiro: {e}")

        print("2. Capturando Fila WhatsApp Construtora Oficial...")
        try:
            await page.goto("http://127.0.0.1:4174/plataforma/whatsapp-fila?empresa=construtora", wait_until="networkidle", timeout=30000)
            await asyncio.sleep(3)
            await page.screenshot(path="/home/ubuntu/upload/13_whatsapp_fila_construtora_oficial.png", full_page=False)
            print("✓ Salvo: 13_whatsapp_fila_construtora_oficial.png")
        except Exception as e:
            print(f"Erro ao capturar whatsapp: {e}")

        print("3. Abrindo conversa e capturando chat com contingência...")
        try:
            primeiro_card = page.locator(".wa-trex-card").first
            if await primeiro_card.count() > 0:
                await primeiro_card.click()
                await asyncio.sleep(2)
                await page.screenshot(path="/home/ubuntu/upload/14_whatsapp_chat_contingencia_waha.png", full_page=False)
                print("✓ Salvo: 14_whatsapp_chat_contingencia_waha.png")
        except Exception as e:
            print(f"Erro ao capturar chat: {e}")

        await browser.close()
        print("Capturas autenticadas finalizadas!")

if __name__ == "__main__":
    asyncio.run(main())
