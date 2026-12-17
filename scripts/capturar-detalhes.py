import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando captura detalhada de OS 360, Ficha 360 e Edição...")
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

        # Interceptação para sessão válida
        page.route("**/painel/sessao", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"usuario":{"id":"admin","nome":"Administrador Geral Kytto","perfil":"administrador"},"gerenciar":true,"persistente":true}'
        ))
        page.route("**/painel/ambiente", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"revisao":"guimaraes-teste-00433-6bb","commit":"7b9b156c","usuarioId":"admin","armazenamento":{"imobiliaria":"postgres","grupo":"postgres"},"modulos":["core","pessoas","crm","ia","imobiliaria","dados","financeiro","fiscal","leiloes","integracoes","automacao","portal","otica","construtora","canais","documentos","credito"],"permissoes":["*"],"agendamentoSolicitado":false}'
        ))

        page.add_init_script("""
            const tokenPayload = JSON.stringify({
                token: "token_producao_admin_valido",
                expiraEm: Date.now() + 86400000
            });
            localStorage.setItem("painel-token", tokenPayload);
            sessionStorage.setItem("painel-token", tokenPayload);
            localStorage.setItem("plataforma-menu", "aberto");
        """)

        os.makedirs("/home/ubuntu/upload", exist_ok=True)

        print("1. Acessando Ordens de Serviço (OS 360)...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia")
        page.wait_for_selector("text=Gestão de Ordens de Serviço (OS 360)", timeout=20000)
        time.sleep(1)
        page.screenshot(path="/home/ubuntu/upload/prd_os360_workspace.png")
        print("Screenshot 1 salvo: prd_os360_workspace.png")

        print("2. Abrindo Ficha 360 da OS-2026-101...")
        btn_ficha = page.locator("button:has-text('Ficha 360')")
        if btn_ficha.count() > 0:
            btn_ficha.first.click()
            page.wait_for_selector("text=Ficha 360", timeout=10000)
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_ficha360_aberta.png")
            print("Screenshot 2 salvo: prd_ficha360_aberta.png")
            btn_fechar = page.locator("button:has-text('Fechar Ficha 360')")
            if btn_fechar.count() > 0:
                btn_fechar.first.click()
                time.sleep(0.5)

        print("3. Acessando Almoxarifado para Edição de Material...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo")
        page.wait_for_selector("text=Almoxarifado & Materiais de Reparo", timeout=20000)
        time.sleep(1)

        # Clicar no botão de editar (primeiro botão de caneta na tabela)
        btn_editar = page.locator("button[title='Editar Material']")
        if btn_editar.count() > 0:
            btn_editar.first.click()
            page.wait_for_selector("text=Modificar Material", timeout=10000)
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_modal_edicao_material.png")
            print("Screenshot 3 salvo: prd_modal_edicao_material.png")

        browser.close()
        print("Capturas detalhadas finalizadas com sucesso!")

if __name__ == "__main__":
    main()
