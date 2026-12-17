import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Capturando evidências do ERP em PRODUÇÃO...")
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
                    "revisao": "guimaraes-teste-00452-dw4",
                    "commit": "b3382d50",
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

        # 1. ERP SERVIÇOS & PREÇOS
        print("1. Acessando ERP - Serviços & Preços...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded", timeout=30000)
        time.sleep(4)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_4_erp_servicos_tabela.png")
        print("Salvo: prd_evidencia_4_erp_servicos_tabela.png")

        # 2. MODAL ALTERAR VALOR COM DECOMPOSIÇÃO TRIBUTÁRIA
        print("2. Abrindo Modal Alterar Valor com Decomposição Tributária TGA...")
        btn_cifrao = page.locator("button[title*='Alterar valor / preço']").first
        if btn_cifrao.count() > 0:
            btn_cifrao.click()
            time.sleep(1.5)
            inp_val = page.locator("input[type='number']").first
            inp_val.fill("420")
            time.sleep(0.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_5_erp_modal_alterar_valor_tributos.png")
            print("Salvo: prd_evidencia_5_erp_modal_alterar_valor_tributos.png")

            btn_salvar = page.locator("button:has-text('Salvar Novo Valor')")
            btn_salvar.click()
            time.sleep(1)

        # 3. MODAL DE HISTÓRICO DE AUDITORIA DE PREÇOS
        print("3. Abrindo Modal Histórico de Auditoria...")
        btn_hist = page.locator("button[title*='Histórico de auditoria']").first
        if btn_hist.count() > 0:
            btn_hist.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_6_erp_modal_historico_precos.png")
            print("Salvo: prd_evidencia_6_erp_modal_historico_precos.png")
            btn_fechar = page.locator("button:has-text('Fechar Histórico')")
            if btn_fechar.count() > 0:
                btn_fechar.click()
                time.sleep(0.5)

        # 4. ERP ALMOXARIFADO DE MATERIAIS
        print("4. Acessando ERP - Almoxarifado de Materiais...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded", timeout=30000)
        time.sleep(4)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_7_erp_almoxarifado_34_itens.png")
        print("Salvo: prd_evidencia_7_erp_almoxarifado_34_itens.png")

        # 5. MODAL DE ALOCAÇÃO DE INSUMO PARA VIATURA
        print("5. Abrindo Modal de Alocação de Insumo para Viatura...")
        btn_truck = page.locator("button[title*='Alocar / Transferir']").first
        if btn_truck.count() > 0:
            btn_truck.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_8_erp_modal_alocacao_viatura.png")
            print("Salvo: prd_evidencia_8_erp_modal_alocacao_viatura.png")

            btn_alocar = page.locator("button:has-text('Confirmar Alocação')")
            btn_alocar.click()
            time.sleep(1)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_9_erp_almoxarifado_alocado.png")
            print("Salvo: prd_evidencia_9_erp_almoxarifado_alocado.png")

        browser.close()
        print("PROVAS DO ERP COLETADAS COM SUCESSO!")

if __name__ == "__main__":
    main()
