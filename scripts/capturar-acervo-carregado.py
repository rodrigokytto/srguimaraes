import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Capturando Acervo 7500 com linhas carregadas...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox"]
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            locale="pt-BR"
        )
        page = context.new_page()

        page.route("**/painel/sessao*", lambda r: r.fulfill(status=200, content_type="application/json", body='{"usuario":{"id":"admin","nome":"Admin","perfil":"administrador"},"gerenciar":true,"persistente":true}'))
        page.route("**/painel/ambiente*", lambda r: r.fulfill(status=200, content_type="application/json", body='{"revisao":"guimaraes-teste-00458-6vx","commit":"40a85cfd","usuarioId":"admin","modulos":["core","pessoas","crm","ia","imobiliaria","dados","financeiro","fiscal","portal"],"permissoes":["imobiliaria.ler","fiscal.ler"]}'))

        page.add_init_script("""
            localStorage.setItem("painel-token", JSON.stringify({ token: "ok", expiraEm: Date.now() + 86400000 }));
            localStorage.setItem("plataforma-menu", "aberto");
            localStorage.setItem("plataforma:sessao", JSON.stringify({ token: "ok", tenantId: "guimaraes", usuarioId: "admin", permissoes: ["imobiliaria.ler"], usuario: "Admin", perfil: "administrador" }));
        """)

        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="networkidle")
        btn_acervo = page.wait_for_selector("button:has-text('Acervo Completo')", timeout=15000)
        btn_acervo.click()
        print("Aguardando carregamento dos 7.501 itens...")
        page.wait_for_timeout(8000)

        # Rolar a tela para enquadrar a tabela com os itens
        page.mouse.wheel(0, 480)
        time.sleep(1)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_10_tabela_acervo_7500_carregada.png")
        print("Salvo: prd_evidencia_10_tabela_acervo_7500_carregada.png")

        # Clicar em Ativar no ERP
        if page.locator("button:has-text('Ativar no ERP')").count() > 0:
            btn_ativar = page.locator("button:has-text('Ativar no ERP')").first
            btn_ativar.click()
            page.wait_for_timeout(1500)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_11_modal_ativacao_acervo.png")
            print("Salvo: prd_evidencia_11_modal_ativacao_acervo.png")
        else:
            print("Botao Ativar no ERP nao apareceu ainda")

        browser.close()
        print("Concluído!")

if __name__ == "__main__":
    main()
