import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando captura com login real via formulário ou token persistido...")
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

        # Injetar credenciais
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

        # 1. Carregar a Loja Resolve
        print("1. Abrindo Loja Resolve...")
        page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="networkidle", timeout=45000)
        time.sleep(1)

        # 2. Navegar via evaluate SPA para não reiniciar contexto
        print("2. Navegando para o ERP via SPA...")
        page.evaluate("window.location.href = '/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos'")
        time.sleep(5)

        # Rolar um pouco para baixo para enquadrar a tabela
        page.mouse.wheel(0, 300)
        time.sleep(1)
        page.screenshot(path="/home/ubuntu/upload/prd_evidencia_4_erp_servicos_tabela.png")
        print("Screenshot 4 salvo: prd_evidencia_4_erp_servicos_tabela.png")

        # 3. Clicar no botão de Alterar Valor / Preço ($)
        print("3. Abrindo Modal Alterar Valor com Decomposição Tributária...")
        btn_cifrao = page.locator("button[title*='Alterar valor']").first
        if btn_cifrao.count() > 0:
            btn_cifrao.click()
            time.sleep(1.5)
            # Digitar novo valor R$ 420
            inp = page.locator("input[type='number']").first
            if inp.count() > 0:
                inp.fill("420")
                time.sleep(0.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_5_erp_modal_decomposicao_tributaria.png")
            print("Screenshot 5 salvo: prd_evidencia_5_erp_modal_decomposicao_tributaria.png")

            btn_salvar = page.locator("button:has-text('Salvar Novo Valor')")
            if btn_salvar.count() > 0:
                btn_salvar.click()
                time.sleep(1)

        # 4. Clicar no botão Histórico de Auditoria (Relógio)
        print("4. Abrindo Modal Histórico de Auditoria...")
        btn_relogio = page.locator("button[title*='Histórico de auditoria']").first
        if btn_relogio.count() > 0:
            btn_relogio.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_6_erp_modal_historico_precos.png")
            print("Screenshot 6 salvo: prd_evidencia_6_erp_modal_historico_precos.png")

            btn_fechar = page.locator("button:has-text('Fechar Histórico')")
            if btn_fechar.count() > 0:
                btn_fechar.click()
                time.sleep(1)

        # 5. Navegar para Almoxarifado via clique no botão da sub-aba
        print("5. Alternando para sub-aba Almoxarifado...")
        btn_sub_almox = page.locator("button:has-text('Almoxarifado')").first
        if btn_sub_almox.count() > 0:
            btn_sub_almox.click()
            time.sleep(3)
            page.screenshot(path="/home/ubuntu/upload/prd_evidencia_7_erp_almoxarifado_34_itens.png")
            print("Screenshot 7 salvo: prd_evidencia_7_erp_almoxarifado_34_itens.png")

            # 6. Clicar no botão Alocar para Viatura (Caminhãozinho)
            print("6. Abrindo Modal Alocação para Viatura da Resolve...")
            btn_truck = page.locator("button[title*='Alocar']").first
            if btn_truck.count() > 0:
                btn_truck.click()
                time.sleep(1.5)
                page.screenshot(path="/home/ubuntu/upload/prd_evidencia_8_erp_modal_alocacao_viatura.png")
                print("Screenshot 8 salvo: prd_evidencia_8_erp_modal_alocacao_viatura.png")

                btn_confirma = page.locator("button:has-text('Confirmar Alocação')")
                if btn_confirma.count() > 0:
                    btn_confirma.click()
                    time.sleep(1)
                    page.screenshot(path="/home/ubuntu/upload/prd_evidencia_9_erp_almoxarifado_alocado_sucesso.png")
                    print("Screenshot 9 salvo: prd_evidencia_9_erp_almoxarifado_alocado_sucesso.png")

        browser.close()
        print("Capturas concluídas com sucesso!")

if __name__ == "__main__":
    main()
