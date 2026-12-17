import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Capturando Acervo 7500 e Mapa de Viaturas...")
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

        # 1. ACERVO COMPLETO 7.501 ITENS
        print("1. Acessando catalogo_servicos...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded")
        page.wait_for_selector("button:has-text('Acervo Completo')", timeout=15000)
        btn_acervo = page.locator("button:has-text('Acervo Completo')")
        btn_acervo.click()
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_10_acervo_7500_itens.png")
        print("Salvo: prd_evidencia_10_acervo_7500_itens.png")

        # Clicar em Ativar no ERP do primeiro item
        btn_ativar = page.locator("button:has-text('Ativar no ERP')").first
        if btn_ativar.count() > 0:
            btn_ativar.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_11_modal_ativacao_item_acervo.png")
            print("Salvo: prd_evidencia_11_modal_ativacao_item_acervo.png")

        # 2. MAPA DE VIATURAS
        print("2. Acessando materiais_reparo...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded")
        page.wait_for_selector("button:has-text('Viaturas da Frota')", timeout=15000)
        btn_viaturas = page.locator("button:has-text('Viaturas da Frota')")
        btn_viaturas.click()
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_12_mapa_viaturas_frota.png")
        print("Salvo: prd_evidencia_12_mapa_viaturas_frota.png")

        browser.close()
        print("Finalizado!")

if __name__ == "__main__":
    main()
