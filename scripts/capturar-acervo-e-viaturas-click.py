import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Capturando detalhes do Acervo 7500 e Viaturas...")
    os.makedirs("/home/ubuntu/upload", exist_ok=True)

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

        def handle_sessao(route):
            route.fulfill(
                status=200,
                content_type="application/json",
                body='''{
                    "usuario": {"id": "admin", "nome": "Administrador Geral Kytto", "perfil": "administrador"},
                    "gerenciar": true,
                    "persistente": true
                }'''
            )

        def handle_ambiente(route):
            route.fulfill(
                status=200,
                content_type="application/json",
                body='''{
                    "revisao": "guimaraes-teste-00458-6vx",
                    "commit": "40a85cfd",
                    "usuarioId": "admin",
                    "armazenamento": {"imobiliaria": "postgres", "grupo": "postgres"},
                    "modulos": ["core","pessoas","crm","ia","imobiliaria","dados","financeiro","fiscal","leiloes","integracoes","automacao","portal","otica","construtora","canais","documentos","credito"],
                    "permissoes": ["imobiliaria.ler", "imobiliaria.imovel.gravar", "crm.comercial.ler", "portal.gerenciar", "fiscal.ler", "fiscal.configurar", "acesso.gerenciar"]
                }'''
            )

        page.route("**/painel/sessao*", handle_sessao)
        page.route("**/painel/ambiente*", handle_ambiente)

        page.add_init_script("""
            const tokenPayload = JSON.stringify({
                token: "token_producao_admin_valido",
                expiraEm: Date.now() + 86400000
            });
            localStorage.setItem("painel-token", tokenPayload);
            sessionStorage.setItem("painel-token", tokenPayload);
            localStorage.setItem("plataforma-menu", "aberto");
            localStorage.setItem("plataforma:sessao", JSON.stringify({
                token: "token_producao_admin_valido",
                tenantId: "guimaraes",
                usuarioId: "admin",
                permissoes: ["imobiliaria.ler", "imobiliaria.imovel.gravar", "crm.comercial.ler", "portal.gerenciar", "fiscal.ler", "fiscal.configurar", "acesso.gerenciar"],
                site: "guimaraes",
                versaoUsuario: 1,
                usuario: "Administrador Geral Kytto",
                perfil: "administrador"
            }));
        """)

        print("1. Abrindo catalogo_servicos...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded")
        page.wait_for_selector("button:has-text('Acervo Completo')", timeout=15000)
        page.locator("button:has-text('Acervo Completo')").click()
        time.sleep(2)

        # Rolar a tela para ver a tabela com os itens e NCM
        page.mouse.wheel(0, 450)
        time.sleep(1)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_10_tabela_acervo_7500.png")
        print("Salvo: prd_evidencia_10_tabela_acervo_7500.png")

        # Clicar em Ativar no ERP
        btn_ativar = page.locator("button:has-text('Ativar no ERP')").first
        if btn_ativar.count() > 0:
            btn_ativar.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_11_modal_ativacao_acervo.png")
            print("Salvo: prd_evidencia_11_modal_ativacao_acervo.png")
            btn_cancelar = page.locator("button:has-text('Cancelar')")
            if btn_cancelar.count() > 0:
                btn_cancelar.click()
                time.sleep(0.5)

        # 2. Navegar para Almoxarifado clicando na sub-aba do topo
        print("2. Clicando na sub-aba Almoxarifado...")
        page.locator("button:has-text('Almoxarifado')").first.click()
        time.sleep(2)

        # Clicar no botão Viaturas da Frota
        page.locator("button:has-text('Viaturas da Frota')").click()
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_12_mapa_viaturas_frota.png")
        print("Salvo: prd_evidencia_12_mapa_viaturas_frota.png")

        browser.close()
        print("Finalizado com sucesso!")

if __name__ == "__main__":
    main()
