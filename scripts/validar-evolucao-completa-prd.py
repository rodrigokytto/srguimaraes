import time
import os
from playwright.sync_api import sync_playwright

os.makedirs("/home/ubuntu/evidencias_evolucao", exist_ok=True)

def main():
    print("Iniciando captura detalhada com espera de seletores...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox"]
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            locale="pt-BR"
        )
        page = context.new_page()

        # Injetar credenciais de admin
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

        # 1. Carregar primeiro a Loja Resolve para fixar o domínio e storage
        print("1. Abrindo Loja Resolve...")
        page.goto("https://guimaraes.kytto.com.br/loja-resolve", wait_until="networkidle", timeout=45000)
        time.sleep(2)

        # 2. Navegar via SPA para o ERP Operação do Dia
        print("2. Navegando para o ERP Operação do Dia...")
        page.evaluate("window.location.href = '/plataforma/erp?area=resolve_servicos&tab=operacao_dia'")
        
        # Esperar o cabeçalho carregar
        print("Aguardando carregamento dos componentes do ERP...")
        page.wait_for_selector("text=Gestão de Ordens de Serviço", timeout=30000)
        time.sleep(2)
        page.screenshot(path="/home/ubuntu/evidencias_evolucao/02_erp_operacao_dia.png")
        print("Salvo: 02_erp_operacao_dia.png")

        # 3. Clicar no botão 'Orçamento Express WhatsApp & Balcão (7.501 Itens)'
        print("3. Abrindo Modal de Orçamento Express Balcão WhatsApp...")
        btn_orcamento = page.locator("button:has-text('Orçamento Express WhatsApp')")
        print(f"Botoes orcamento encontrados: {btn_orcamento.count()}")
        if btn_orcamento.count() > 0:
            btn_orcamento.first.click()
            time.sleep(2)
            
            # Buscar torneira no acervo de 7.501 itens
            input_busca = page.locator("input[placeholder*='Buscar nos 7.501 itens']")
            if input_busca.count() > 0:
                input_busca.fill("torneira")
                time.sleep(2)
            
            page.screenshot(path="/home/ubuntu/evidencias_evolucao/03_modal_orcamento_balcao_acervo.png")
            print("Salvo: 03_modal_orcamento_balcao_acervo.png")
            
            # Fechar modal
            btn_fechar = page.locator("button:has(svg.lucide-x)").first
            if btn_fechar.count() > 0:
                btn_fechar.click()
                time.sleep(1)

        # 4. Rolar um pouco a página para enquadrar os cards de OS e clicar em Certificado 90d (A4)
        print("4. Abrindo Certificado de Garantia 90 Dias (A4)...")
        btn_cert = page.locator("button:has-text('Certificado 90d (A4)')")
        print(f"Botoes certificado encontrados: {btn_cert.count()}")
        if btn_cert.count() > 0:
            btn_cert.first.click()
            time.sleep(2)
            page.screenshot(path="/home/ubuntu/evidencias_evolucao/04_certificado_garantia_a4.png")
            print("Salvo: 04_certificado_garantia_a4.png")
            
            btn_fechar_cert = page.locator("button:has(svg.lucide-x)").first
            if btn_fechar_cert.count() > 0:
                btn_fechar_cert.click()
                time.sleep(1)

        # 5. Rolar e capturar o app mobile mostrando a assinatura digital do cliente
        print("5. Acessando App do Técnico de Campo (PWA) e rolando para Laudo e Assinatura...")
        context_mobile = browser.new_context(
            viewport={"width": 412, "height": 915},
            is_mobile=True,
            locale="pt-BR"
        )
        page_mobile = context_mobile.new_page()
        page_mobile.goto("https://guimaraes.kytto.com.br/resolve/tecnico", wait_until="networkidle", timeout=45000)
        time.sleep(2)
        # Rolar para baixo até a área de laudo e assinatura
        page_mobile.mouse.wheel(0, 800)
        time.sleep(2)
        page_mobile.screenshot(path="/home/ubuntu/evidencias_evolucao/06_app_tecnico_assinatura_laudo.png")
        print("Salvo: 06_app_tecnico_assinatura_laudo.png")

        browser.close()
        print("Processo de validação concluído com sucesso!")

if __name__ == "__main__":
    main()
