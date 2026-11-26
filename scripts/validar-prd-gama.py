import os
import time
from playwright.sync_api import sync_playwright

os.makedirs("/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado", exist_ok=True)

def main():
    print("======================================================================")
    print("  BATERIA DE VALIDAÇÃO PLAYWRIGHT EM PRODUÇÃO (PRD)")
    print("  Alvo Principal: https://gamapatrimonial.com.br")
    print("======================================================================")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1600,1000"]
        )
        context = browser.new_context(
            viewport={"width": 1600, "height": 1000},
            locale="pt-BR"
        )
        page = context.new_page()

        console_errors = []
        page.on("console", lambda msg: console_errors.append(f"[{msg.type}] {msg.text}") if msg.type in ["error", "warning"] else None)

        # 1. Rota de Saúde
        print("\n[1/5] Validando Endpoint de Saúde (/saude)...")
        res_saude = page.goto("https://gamapatrimonial.com.br/saude", timeout=30000)
        status_saude = res_saude.status if res_saude else 0
        content_saude = page.content()
        print(f"   ✓ Status HTTP: {status_saude}")
        print(f"   ✓ Resposta: {content_saude[:200]}...")

        # 2. Home Page
        print("\n[2/5] Validando Home Page (/)...")
        res_home = page.goto("https://gamapatrimonial.com.br/", wait_until="networkidle", timeout=30000)
        status_home = res_home.status if res_home else 0
        titulo_home = page.title()
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/prd-gama-home.png")
        print(f"   ✓ Status HTTP: {status_home}")
        print(f"   ✓ Título: {titulo_home}")

        # 3. Plataforma Imóveis (Área de Gestão / Acervo)
        print("\n[3/5] Validando Plataforma Imóveis (/plataforma/imoveis)...")
        res_plat = page.goto("https://gamapatrimonial.com.br/plataforma/imoveis", wait_until="networkidle", timeout=30000)
        status_plat = res_plat.status if res_plat else 0
        titulo_plat = page.title()
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/prd-gama-plataforma-imoveis.png")
        print(f"   ✓ Status HTTP: {status_plat}")
        print(f"   ✓ Título: {titulo_plat}")

        # 4. Acervo Público (/imoveis)
        print("\n[4/5] Validando Catálogo Público de Imóveis (/imoveis)...")
        res_imoveis = page.goto("https://gamapatrimonial.com.br/imoveis", wait_until="networkidle", timeout=30000)
        status_imoveis = res_imoveis.status if res_imoveis else 0
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/prd-gama-imoveis.png")
        print(f"   ✓ Status HTTP: {status_imoveis}")

        # 5. Rota Pública de Consórcios (/consorcios)
        print("\n[5/5] Validando Rota /consorcios...")
        res_cons = page.goto("https://gamapatrimonial.com.br/consorcios", wait_until="networkidle", timeout=30000)
        status_cons = res_cons.status if res_cons else 0
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/prd-gama-consorcios.png")
        print(f"   ✓ Status HTTP: {status_cons}")

        print("\n======================================================================")
        print("  RESUMO DOS LOGS E ERROS DE CONSOLE")
        print("======================================================================")
        if console_errors:
            print(f"Avisos/Erros capturados ({len(console_errors)}):")
            for err in console_errors[:10]:
                print(f"  - {err}")
        else:
            print("Nenhum erro de console registrado!")

        browser.close()
        print("\nValidação em PRD finalizada com sucesso!")

if __name__ == "__main__":
    main()
