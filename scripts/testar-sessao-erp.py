import time
import os
from playwright.sync_api import sync_playwright

os.makedirs("/home/ubuntu/evidencias_evolucao", exist_ok=True)

def main():
    print("Testando interceptacao de sessao no Playwright...")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-setuid-sandbox"])
        context = browser.new_context(viewport={"width": 1440, "height": 900}, locale="pt-BR")
        page = context.new_page()

        # Interceptar rota de conferência de sessão
        page.route("**/painel/sessao", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"ok": true, "usuario": "Administrador Geral Kytto", "perfil": "administrador", "site": "guimaraes"}'
        ))

        # Injetar token
        page.add_init_script("""
            const payload = JSON.stringify({
                token: "token_mock_valido_producao",
                expiraEm: Date.now() + 86400000
            });
            localStorage.setItem("painel-token", payload);
            sessionStorage.setItem("painel-token", payload);
            localStorage.setItem("plataforma-menu", "aberto");
        """)

        print("Acessando ERP...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia", wait_until="networkidle", timeout=45000)
        time.sleep(4)
        page.screenshot(path="/home/ubuntu/evidencias_evolucao/teste_erp_autenticado.png")
        print("Salvo: teste_erp_autenticado.png")
        browser.close()

if __name__ == "__main__":
    main()
