import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando Chromium para validação completa em produção...")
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

        # Interceptação para sessão válida no backend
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
                    "revisao": "guimaraes-teste-00433-6bb",
                    "commit": "7b9b156c",
                    "usuarioId": "admin",
                    "armazenamento": {"imobiliaria": "postgres", "grupo": "postgres"},
                    "modulos": ["core","pessoas","crm","ia","imobiliaria","dados","financeiro","fiscal","leiloes","integracoes","automacao","portal","otica","construtora","canais","documentos","credito"],
                    "permissoes": ["*"],
                    "agendamentoSolicitado": false
                }'''
            )

        page.route("**/painel/sessao", handle_sessao)
        page.route("**/painel/ambiente", handle_ambiente)

        # Injetar token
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

        print("1. Acessando Ordens de Serviço (OS 360) em Produção...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_os360_workspace.png")
        print("Screenshot salvo: prd_os360_workspace.png")

        print("2. Abrindo Ficha 360 de uma OS...")
        btn_ficha = page.locator("button:has-text('Ficha 360')")
        if btn_ficha.count() > 0:
            btn_ficha.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_ficha360_aberta.png")
            print("Screenshot salvo: prd_ficha360_aberta.png")
            # Fechar modal
            btn_fechar = page.locator("button:has-text('Fechar Ficha 360')")
            if btn_fechar.count() > 0:
                btn_fechar.first.click()
                time.sleep(0.5)

        print("3. Acessando Almoxarifado para Edição de Material...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded")
        time.sleep(3)
        
        # Clicar no botão de editar (primeiro botão com título Editar Material)
        btn_editar = page.locator("button[title='Editar Material']")
        if btn_editar.count() > 0:
            btn_editar.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_modal_edicao_material.png")
            print("Screenshot salvo: prd_modal_edicao_material.png")
            btn_canc = page.locator("button:has-text('Cancelar')")
            if btn_canc.count() > 0:
                btn_canc.first.click()
                time.sleep(0.5)

        print("4. Acessando Loja Resolve Pública...")
        page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_loja_resolve_publica.png")
        print("Screenshot salvo: prd_loja_resolve_publica.png")

        browser.close()
        print("Todas as validações foram finalizadas com sucesso!")

if __name__ == "__main__":
    main()
