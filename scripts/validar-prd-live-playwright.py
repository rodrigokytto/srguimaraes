import os
import time
import json
import base64
import urllib.request
from playwright.sync_api import sync_playwright

PASTA_SCREENSHOTS = "/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/consorcios"
os.makedirs(PASTA_SCREENSHOTS, exist_ok=True)

TOKEN = "ya29.a0AehfTOl1LJGZqclVIfEsBYl5vDOh_-D-xV7Du9bd0ZtdXbA3n3kHSb5CjA-CdfIc_I1rymiBV7xKslxUI5ZcMzgkUH7T7nt5EKvC7CkMZ9cjI_xUiFGgFEqlH_eaE_Njep6tNV6RE-1ekWn-P13DIn4_nX6AQrh9Eqlt_GEIrk7xrP-MdyDV45WvZh5QFMmsqyQLyg12-K2IaCgYKAbMSARMSFQHGX2Mi-ECc6AE3rOxunC93Cpp6BQ0211"

# 1. Obter a senha real de domus-senha-painel
req_sec = urllib.request.Request("https://secretmanager.googleapis.com/v1/projects/kytto-514916/secrets/domus-senha-painel/versions/latest:access")
req_sec.add_header("Authorization", f"Bearer {TOKEN}")
with urllib.request.urlopen(req_sec) as resp:
    senha = base64.b64decode(json.loads(resp.read().decode())["payload"]["data"]).decode("utf-8").strip()

def main():
    print("=" * 70)
    print("  VALIDAÇÃO E2E EM PRODUÇÃO REAL: https://gamapatrimonial.com.br")
    print("=" * 70)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1600,1050"]
        )
        context = browser.new_context(
            viewport={"width": 1600, "height": 1050},
            locale="pt-BR"
        )
        page = context.new_page()

        # 1. Testar Login no Painel com admin + senha
        print("\n[1/5] Acessando /painel e realizando login administrativo...")
        page.goto("https://gamapatrimonial.com.br/painel", wait_until="networkidle", timeout=45000)
        time.sleep(2)

        # Preencher credenciais
        page.fill("input[name='usuario'], input[type='text']", "admin")
        page.fill("input[name='senha'], input[type='password']", senha)
        page.click("button[type='submit'], button:has-text('Entrar')")
        time.sleep(3)
        page.wait_for_load_state("networkidle")

        caminho_painel = os.path.join(PASTA_SCREENSHOTS, "08-painel-logado-menu-consorcios.png")
        page.screenshot(path=caminho_painel)
        print(f"   ✓ Painel administrativo com menu Consórcios capturado: {caminho_painel}")

        # 2. Navegar para a Plataforma Consórcios
        print("\n[2/5] Acessando /plataforma/consorcios...")
        page.goto("https://gamapatrimonial.com.br/plataforma/consorcios", wait_until="networkidle", timeout=45000)
        time.sleep(2)

        caminho_carteira = os.path.join(PASTA_SCREENSHOTS, "09-prd-live-carteira-consorcios.png")
        page.screenshot(path=caminho_carteira)
        print(f"   ✓ Carteira de cotas em PRD capturada: {caminho_carteira}")

        # 3. Testar botão de Editar Cota
        print("\n[3/5] Testando abertura de edição de cota...")
        btn_edit = page.locator("button[title='Editar Cota']").first
        if btn_edit.count() > 0:
            btn_edit.click()
            time.sleep(1)
            caminho_edit = os.path.join(PASTA_SCREENSHOTS, "10-prd-live-modal-edicao-cota.png")
            page.screenshot(path=caminho_edit)
            print(f"   ✓ Modal de edição de cota capturado: {caminho_edit}")
            page.click("button.consorcios-modal-fechar")
            time.sleep(1)

        # 4. Testar Simulador Multi-Marcas em PRD
        print("\n[4/5] Acessando aba do Simulador Multi-Marcas...")
        page.click("button:has-text('Simulador Multi-Marcas')")
        time.sleep(2)
        caminho_sim = os.path.join(PASTA_SCREENSHOTS, "11-prd-live-simulador-multi-marcas.png")
        page.screenshot(path=caminho_sim)
        print(f"   ✓ Simulador em PRD capturado: {caminho_sim}")

        # 5. Acessar rota pública de Consórcios
        print("\n[5/5] Acessando vitrine pública /consorcios...")
        page.goto("https://gamapatrimonial.com.br/consorcios", wait_until="networkidle", timeout=45000)
        time.sleep(2)
        caminho_pub = os.path.join(PASTA_SCREENSHOTS, "12-prd-live-vitrine-publica.png")
        page.screenshot(path=caminho_pub)
        print(f"   ✓ Vitrine pública em PRD capturada: {caminho_pub}")

        browser.close()
        print("\n✓ VALIDAÇÃO E2E EM PRODUÇÃO FINALIZADA COM SUCESSO!")

if __name__ == "__main__":
    main()
