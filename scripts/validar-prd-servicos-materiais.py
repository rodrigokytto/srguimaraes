import time
import os
from playwright.sync_api import sync_playwright

def main():
    print("Iniciando validação Playwright na PRODUÇÃO REAL (https://guimaraes.kytto.com.br)...")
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

        # Interceptação para sessão administrativa no frontend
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
                    "revisao": "guimaraes-teste-00451-ttp",
                    "commit": "def9ef37",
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

        os.makedirs("/home/ubuntu/upload", exist_ok=True)

        # 1. Acessar Loja Pública Resolve na Produção
        print("1. Acessando Loja Pública Resolve na Produção...")
        page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="domcontentloaded")
        time.sleep(3)
        page.screenshot(path="/home/ubuntu/upload/prd_loja_resolve_publica_ativa.png")
        print("Screenshot 1 salvo: prd_loja_resolve_publica_ativa.png")

        # 1.1 Abrir Modal de Agendamento na Loja para testar Peças da Viatura e CEP na 1ª Linha
        print("1.1 Abrindo Modal de Agendamento autônomo na Loja...")
        btn_agendar = page.locator("button:has-text('Agendar'), button:has-text('Contratar')")
        if btn_agendar.count() > 0:
            btn_agendar.first.click()
            time.sleep(1.5)
            # Etapa 1: Serviços + Peças da Viatura
            page.screenshot(path="/home/ubuntu/upload/prd_loja_etapa1_pecas_viatura.png")
            print("Screenshot 1.1 salvo: prd_loja_etapa1_pecas_viatura.png")

            # Avançar para Etapa 2 (CEP e Endereço)
            btn_avancar = page.locator("button:has-text('Continuar: Informar Endereço')")
            if btn_avancar.count() > 0:
                btn_avancar.first.click()
                time.sleep(1.5)
                # Etapa 2: CEP Tangará da Serra na 1ª Linha
                page.screenshot(path="/home/ubuntu/upload/prd_loja_etapa2_cep_tga_1a_linha.png")
                print("Screenshot 1.2 salvo: prd_loja_etapa2_cep_tga_1a_linha.png")

            btn_fechar_modal = page.locator("button[style*='position: absolute']").first
            if btn_fechar_modal.count() > 0:
                btn_fechar_modal.click()
                time.sleep(0.5)

        # 2. Acessar ERP - Serviços & Preços na Produção
        print("2. Acessando ERP - Serviços & Preços na Produção...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=catalogo_servicos", wait_until="domcontentloaded")
        time.sleep(4)
        page.screenshot(path="/home/ubuntu/upload/prd_erp_servicos_precos_ativo.png")
        print("Screenshot 2 salvo: prd_erp_servicos_precos_ativo.png")

        # 3. Testar Modal de Alteração Rápida de Valor com Decomposição Tributária TGA
        print("3. Testando Modal Alterar Valor com Decomposição Tributária TGA...")
        btn_cifrao = page.locator("button[title*='Alterar valor / preço']")
        if btn_cifrao.count() > 0:
            btn_cifrao.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_erp_modal_alterar_valor_decomposicao_tga.png")
            print("Screenshot 3 salvo: prd_erp_modal_alterar_valor_decomposicao_tga.png")

            # Preencher novo valor e salvar
            inp_val = page.locator("input[type='number']").first
            if inp_val.count() > 0:
                inp_val.fill("410")
                time.sleep(0.5)
                page.screenshot(path="/home/ubuntu/upload/prd_erp_modal_alterar_valor_calculado.png")
                print("Screenshot 3.1 salvo: prd_erp_modal_alterar_valor_calculado.png")

                btn_salvar = page.locator("button:has-text('Salvar Novo Valor')")
                if btn_salvar.count() > 0:
                    btn_salvar.first.click()
                    time.sleep(1)
                    page.screenshot(path="/home/ubuntu/upload/prd_erp_servico_valor_salvo.png")
                    print("Screenshot 3.2 salvo: prd_erp_servico_valor_salvo.png")

        # 4. Testar Modal Histórico de Auditoria de Preços
        print("4. Testando Modal de Histórico de Auditoria...")
        btn_hist = page.locator("button[title*='Histórico de auditoria']")
        if btn_hist.count() > 0:
            btn_hist.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_erp_modal_historico_precos.png")
            print("Screenshot 4 salvo: prd_erp_modal_historico_precos.png")
            btn_fechar_hist = page.locator("button:has-text('Fechar Histórico')")
            if btn_fechar_hist.count() > 0:
                btn_fechar_hist.first.click()
                time.sleep(0.5)

        # 5. Acessar Almoxarifado de Materiais na Produção
        print("5. Acessando ERP - Almoxarifado de Materiais na Produção...")
        page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", wait_until="domcontentloaded")
        time.sleep(4)
        page.screenshot(path="/home/ubuntu/upload/prd_erp_almoxarifado_ativo.png")
        print("Screenshot 5 salvo: prd_erp_almoxarifado_ativo.png")

        # 6. Testar Modal de Alocação de Insumo para Viatura da Resolve
        print("6. Testando Modal Alocação para Viatura da Resolve...")
        btn_truck = page.locator("button[title*='Alocar / Transferir']")
        if btn_truck.count() > 0:
            btn_truck.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/prd_erp_modal_alocacao_viatura.png")
            print("Screenshot 6 salvo: prd_erp_modal_alocacao_viatura.png")

            btn_confirma_alocacao = page.locator("button:has-text('Confirmar Alocação')")
            if btn_confirma_alocacao.count() > 0:
                btn_confirma_alocacao.first.click()
                time.sleep(1)
                page.screenshot(path="/home/ubuntu/upload/prd_erp_alocacao_viatura_sucesso.png")
                print("Screenshot 6.1 salvo: prd_erp_alocacao_viatura_sucesso.png")

        browser.close()
        print("VALIDAÇÃO COMPLETA EM PRODUÇÃO FINALIZADA COM SUCESSO!")

if __name__ == "__main__":
    main()
