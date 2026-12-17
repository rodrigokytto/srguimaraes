import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=2
        )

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

        print("Abrindo Fila WhatsApp Construtora e abrindo conversa do Rodrigo...")
        await page.goto("http://127.0.0.1:4174/plataforma/whatsapp-fila?empresa=construtora", wait_until="networkidle", timeout=30000)
        await asyncio.sleep(2)

        # Clica no botão "Ver conversa completa"
        btn_ver = page.locator(".wa-btn-ver-completa").first
        if await btn_ver.count() > 0:
            await btn_ver.click()
            await asyncio.sleep(2)

            # Digita uma mensagem no textarea
            textarea = page.locator(".wa-composer textarea")
            if await textarea.count() > 0:
                await textarea.fill("Olá Rodrigo! Conforme alinhamos em nosso roteiro de visitas da Construtora Guimarães em Tangará da Serra, o projeto executivo de 174m² com financiamento na Caixa Econômica Federal já está aprovado pela engenharia.")
                await asyncio.sleep(1)

                # Clica em enviar
                btn_enviar = page.locator(".wa-composer button").first
                await btn_enviar.click()
                await asyncio.sleep(2)

            await page.screenshot(path="/home/ubuntu/upload/14_whatsapp_chat_contingencia_waha.png", full_page=False)
            print("✓ Salvo com sucesso: 14_whatsapp_chat_contingencia_waha.png")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
