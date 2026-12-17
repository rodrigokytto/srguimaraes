import asyncio
import os
from playwright.async_api import async_playwright

PAGES = [
    ("01_saude_prd.png", "https://guimaraes.kytto.com.br/saude"),
    ("02_portal_home_prd.png", "https://guimaraes.kytto.com.br/"),
    ("03_roteiro_visitas_prd.png", "https://guimaraes.kytto.com.br/plataforma/roteiro-visitas"),
    ("04_whatsapp_fila_construtora_prd.png", "https://guimaraes.kytto.com.br/plataforma/whatsapp-fila?empresa=construtora"),
    ("05_whatsapp_fila_guimaraes_prd.png", "https://guimaraes.kytto.com.br/plataforma/whatsapp-fila?empresa=guimaraes"),
    ("06_whatsapp_fila_resolve_prd.png", "https://guimaraes.kytto.com.br/plataforma/whatsapp-fila?empresa=resolve"),
    ("07_consulta_cpf_prd.png", "https://guimaraes.kytto.com.br/plataforma/consulta-cpf"),
]

OUT_DIR = "/home/ubuntu/upload/evidencias_prd"
os.makedirs(OUT_DIR, exist_ok=True)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=1.5
        )
        page = await context.new_page()

        for filename, url in PAGES:
            print(f"Navegando para {url}...")
            try:
                await page.goto(url, wait_until="networkidle", timeout=30000)
                await asyncio.sleep(2) # permitir renderizacao completa de componentes react
                out_path = os.path.join(OUT_DIR, filename)
                await page.screenshot(path=out_path, full_page=False)
                print(f"Salvo: {out_path}")
            except Exception as e:
                print(f"Erro ao capturar {url}: {e}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
