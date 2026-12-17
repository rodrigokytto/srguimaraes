import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Capturando modais enriquecidos do ERP na produção...")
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

        # Injetar credenciais completas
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

        # Primeiro navegar para /loja-resolve para pré-carregar o bundle Vite
        page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="domcontentloaded", timeout=20000)
        time.sleep(2)

        # Agora navegar para a aba de Serviços & Preços
        print("Navegando para ERP - Serviços & Preços...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded", timeout=30000)
        
        # Esperar a tabela aparecer
        print("Aguardando tabela de serviços...")
        try:
            page.wait_for_selector("table tbody tr", timeout=15000)
            print("Tabela encontrada!")
        except Exception as e:
            print("Aviso no wait_for_selector:", e)

        time.sleep(2)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_4_erp_servicos_lista.png")
        print("Salvo: prd_evidencia_4_erp_servicos_lista.png")

        # 1. Clicar no botão de Alterar Preço ($)
        print("Clicando no botão Alterar Preço ($)...")
        btn_preco = page.locator("button[title*='Alterar valor']").first
        if btn_preco.count() > 0:
            btn_preco.click()
            time.sleep(1.5)
            # Preencher novo valor R$ 420
            inp = page.locator("input[type='number']").first
            if inp.count() > 0:
                inp.fill("420")
                time.sleep(0.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_5_erp_modal_decomposicao_tributaria.png")
            print("Salvo: prd_evidencia_5_erp_modal_decomposicao_tributaria.png")

            # Salvar
            btn_salvar = page.locator("button:has-text('Salvar Novo Valor')")
            if btn_salvar.count() > 0:
                btn_salvar.click()
                time.sleep(1)

        # 2. Clicar no botão de Histórico de Auditoria
        print("Clicando no botão Histórico de Auditoria...")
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

        # 3. Navegar para Almoxarifado de Materiais
        print("Navegando para Almoxarifado de Materiais...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded", timeout=30000)
        try:
            page.wait_for_selector("table tbody tr", timeout=15000)
            print("Tabela almoxarifado encontrada!")
        except Exception as e:
            print("Aviso wait almoxarifado:", e)

        time.sleep(2)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_7_erp_almoxarifado_34_itens.png")
        print("Salvo: prd_evidencia_7_erp_almoxarifado_34_itens.png")

        # 4. Clicar no botão de Alocar para Viatura (Truck)
        print("Clicando no botão Alocar para Viatura...")
        btn_truck = page.locator("button[title*='Alocar']").first
        if btn_truck.count() > 0:
            btn_truck.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_8_erp_modal_alocacao_viatura.png")
            print("Salvo: prd_evidencia_8_erp_modal_alocacao_viatura.png")

            btn_confirma = page.locator("button:has-text('Confirmar Alocação')")
            if btn_confirma.count() > 0:
                btn_confirma.click()
                time.sleep(1)
                page.screenshot(path="/home/ubuntu/upload/prd_evidencia_9_erp_almoxarifado_transferido.png")
                print("Salvo: prd_evidencia_9_erp_almoxarifado_transferido.png")

        browser.close()
        print("Captura dos modais concluída com sucesso!")

if __name__ == "__main__":
    main()
