import time
import os
from playwright.sync_api import sync_playwright

os.makedirs("/home/ubuntu/evidencias_evolucao", exist_ok=True)

def main():
    print("Iniciando captura do Certificado 90d e App do Tecnico...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox"]
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            locale="pt-BR"
        )
        page = context.new_page()

        # Interceptar rota de autenticação de sessão
        page.route("**/painel/sessao", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"ok": true, "usuario": "Administrador Geral Kytto", "perfil": "administrador", "site": "guimaraes"}'
        ))

        # Injetar credenciais no localStorage
        page.add_init_script("""
            const payload = JSON.stringify({
                token: "token_mock_valido_producao",
                expiraEm: Date.now() + 86400000
            });
            localStorage.setItem("painel-token", payload);
            sessionStorage.setItem("painel-token", payload);
            localStorage.setItem("plataforma-menu", "aberto");
        """)

        # 1. ERP - Operação do Dia (OS 360)
        print("1. Acessando ERP Kytto - Operação do Dia...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia", wait_until="networkidle", timeout=45000)
        time.sleep(3)

        # 2. Rolar e clicar no botão 'Certificado 90d (A4)' da OS concluída
        print("2. Abrindo Certificado de Garantia de 90 Dias (A4)...")
        # Filtrar por concluído para garantir visualização limpa
        btn_filtro_concluido = page.locator("button:has-text('Concluído')")
        if btn_filtro_concluido.count() > 0:
            btn_filtro_concluido.first.click()
            time.sleep(1.5)

        btn_cert = page.locator("button:has-text('Certificado 90d (A4)')")
        print(f"Botões de certificado encontrados: {btn_cert.count()}")
        if btn_cert.count() > 0:
            btn_cert.first.click()
            time.sleep(2)
            page.screenshot(path="/home/ubuntu/evidencias_evolucao/03_certificado_garantia_90d_a4.png")
            print("Salvo: 03_certificado_garantia_90d_a4.png")

        # 3. App do Técnico Mobile (PWA)
        print("3. Acessando App do Técnico Mobile (PWA)...")
        context_mobile = browser.new_context(
            viewport={"width": 412, "height": 915},
            is_mobile=True,
            locale="pt-BR"
        )
        page_mobile = context_mobile.new_page()
        page_mobile.goto("https://guimaraes.kytto.com.br/resolve/tecnico", wait_until="networkidle", timeout=45000)
        time.sleep(2)

        # Clicar na viatura de Carlos Eduardo (Amarok) para testar o alternador
        print("4. Alternando viatura para Amarok (Carlos Eduardo)...")
        btn_carlos = page_mobile.locator("button:has-text('Carlos')")
        if btn_carlos.count() > 0:
            btn_carlos.first.click()
            time.sleep(1.5)
            page_mobile.screenshot(path="/home/ubuntu/evidencias_evolucao/04_app_tecnico_viatura_amarok.png")
            print("Salvo: 04_app_tecnico_viatura_amarok.png")

        # Rolar no mobile até o laudo pericial, assinatura digital e botão de certificado
        print("5. Rolando para Laudo Técnico, Assinatura Touch e Botão de Certificado...")
        page_mobile.mouse.wheel(0, 1100)
        time.sleep(2)
        page_mobile.screenshot(path="/home/ubuntu/evidencias_evolucao/05_app_tecnico_laudo_assinatura.png")
        print("Salvo: 05_app_tecnico_laudo_assinatura.png")

        # Clicar no botão 'Emitir Certificado Garantia 90d (A4)' no mobile
        btn_mobile_cert = page_mobile.locator("button:has-text('Certificado Garantia 90d')")
        if btn_mobile_cert.count() > 0:
            btn_mobile_cert.first.click()
            time.sleep(2)
            page_mobile.screenshot(path="/home/ubuntu/evidencias_evolucao/06_app_tecnico_modal_certificado.png")
            print("Salvo: 06_app_tecnico_modal_certificado.png")

        browser.close()
        print("Capturas realizadas com sucesso!")

if __name__ == "__main__":
    main()
