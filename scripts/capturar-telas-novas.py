import asyncio
import os
from playwright.async_api import async_playwright

PAGES = [
    ("01_roteiro_visitas_novo.png", "http://localhost:4173/plataforma/roteiro-visitas"),
    ("02_whatsapp_fila_construtora_nova.png", "http://localhost:4173/plataforma/whatsapp-fila?empresa=construtora"),
    ("03_whatsapp_fila_guimaraes_nova.png", "http://localhost:4173/plataforma/whatsapp-fila?empresa=guimaraes"),
    ("04_whatsapp_fila_resolve_nova.png", "http://localhost:4173/plataforma/whatsapp-fila?empresa=resolve"),
    ("05_consulta_cpf_nova.png", "http://localhost:4173/plataforma/consulta-cpf"),
]

OUT_DIR = "/home/ubuntu/upload/evidencias_novas"
os.makedirs(OUT_DIR, exist_ok=True)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=1.5
        )
        page = await context.new_page()

        # Injetar token de autenticação pré-carregado
        await page.goto("http://localhost:4173/")
        await page.evaluate("""() => {
            sessionStorage.setItem("painel-token", "token-preview-autenticado-2026");
            localStorage.setItem("painel-token", "token-preview-autenticado-2026");
            localStorage.setItem("plataforma-menu", "aberto");
        }""")

        for filename, url in PAGES:
            print(f"Capturando {url}...")
            try:
                await page.goto(url, wait_until="networkidle", timeout=15000)
                await asyncio.sleep(2)
                out_path = os.path.join(OUT_DIR, filename)
                await page.screenshot(path=out_path, full_page=False)
                print(f"Salvo: {out_path}")
            except Exception as e:
                print(f"Erro em {url}: {e}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
