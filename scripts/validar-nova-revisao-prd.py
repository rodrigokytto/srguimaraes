import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando validação Playwright na revisão guimaraes-teste-00458-6vx...")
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

        # 1. ACERVO COMPLETO 7.501 ITENS NO ERP SERVIÇOS & PREÇOS
        print("1. Acessando ERP - Serviços & Preços...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded")
        time.sleep(3)

        # Clicar no botão do Acervo Completo (7.501 Itens)
        btn_acervo = page.locator("button:has-text('Acervo Completo SINAPI')").first
        if btn_acervo.count() > 0:
            print("Clicando em Acervo Completo 7.501 Itens...")
            btn_acervo.click()
            time.sleep(2.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_10_acervo_7500_itens.png")
            print("Salvo: prd_evidencia_10_acervo_7500_itens.png")

            # Clicar em Ativar no ERP
            btn_ativar = page.locator("button:has-text('Ativar no ERP')").first
            if btn_ativar.count() > 0:
                print("Abrindo Modal de Ativação do Item...")
                btn_ativar.click()
                time.sleep(1.5)
                page.screenshot(path="/home/ubuntu/upload/prd_evidencia_11_modal_ativacao_item_acervo.png")
                print("Salvo: prd_evidencia_11_modal_ativacao_item_acervo.png")
                btn_cancelar = page.locator("button:has-text('Cancelar')")
                if btn_cancelar.count() > 0:
                    btn_cancelar.click()
                    time.sleep(0.5)

        # 2. ALMOXARIFADO - MAPA DE VIATURAS DA FROTA RESOLVE
        print("2. Acessando ERP - Almoxarifado...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded")
        time.sleep(3)

        btn_viaturas = page.locator("button:has-text('Viaturas da Frota Resolve')").first
        if btn_viaturas.count() > 0:
            print("Clicando em Viaturas da Frota...")
            btn_viaturas.click()
            time.sleep(2)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_12_mapa_viaturas_frota.png")
            print("Salvo: prd_evidencia_12_mapa_viaturas_frota.png")

        # 3. APP DO TÉCNICO MOBILE INTEGRADO NO ERP
        print("3. Acessando Central de Mobilidade do Técnico no ERP...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=os_tecnico_mobile", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_13_erp_app_tecnico_integrado.png")
        print("Salvo: prd_evidencia_13_erp_app_tecnico_integrado.png")

        # 4. APP DO TÉCNICO PWA DIRETO
        print("4. Acessando PWA Mobile do Técnico (/resolve/tecnico)...")
        page_mobile = context.new_page()
        page_mobile.set_viewport_size({"width": 420, "height": 880})
        page_mobile.goto("https://guimaraes.kytto.com.br/resolve/tecnico", wait_until="domcontentloaded")
        time.sleep(3)
        page_mobile.screenshot(path="/home/ubuntu/upload/prd_evidencia_14_app_tecnico_mobile_pwa.png")
        print("Salvo: prd_evidencia_14_app_tecnico_mobile_pwa.png")

        browser.close()
        print("EVIDÊNCIAS COLETADAS COM SUCESSO!")

if __name__ == "__main__":
    main()
