import os
import time
from playwright.sync_api import sync_playwright

os.makedirs("/home/ubuntu/upload", exist_ok=True)

def main():
    print("Iniciando captura de telas de validação e APIs...")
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

        # Interceptação de sessão de admin para acessar a plataforma
        page.route("**/painel/sessao", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"usuario":{"id":"admin","nome":"Administrador Geral Kytto","perfil":"administrador"},"gerenciar":true,"persistente":true}'
        ))
        page.route("**/painel/ambiente", lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"revisao":"casanova-teste-00433-6bb","commit":"acef8619","usuarioId":"admin","armazenamento":{"imobiliaria":"postgres","grupo":"postgres"},"modulos":["core","pessoas","crm","ia","imobiliaria","dados","financeiro","fiscal","leiloes","integracoes","automacao","portal","otica","construtora","canais","documentos","credito"],"permissoes":["*"],"agendamentoSolicitado":false}'
        ))

        # Injetar credenciais
        page.add_init_script("""
            const tokenPayload = JSON.stringify({
                token: "token_producao_admin_valido",
                expiraEm: Date.now() + 86400000
            });
            localStorage.setItem("painel-token", tokenPayload);
            sessionStorage.setItem("painel-token", tokenPayload);
            localStorage.setItem("plataforma-menu", "aberto");
        """)

        print("Acessando tela Consulta CPF 360 na porta 4173...")
        page.goto("http://localhost:4173/plataforma/consulta-cpf", wait_until="networkidle", timeout=30000)
        time.sleep(2)

        # Clicar no atalho de Rodrigo Ribeiro Gonçalves
        print("Preenchendo Rodrigo Ribeiro Gonçalves...")
        btn_rodrigo = page.locator("button:has-text('117.879.987-54')")
        if btn_rodrigo.count() > 0:
            btn_rodrigo.first.click()
            time.sleep(2)

        # Captura 1: Aba Cadastral com Filiação Real
        print("Capturando Aba Cadastral...")
        page.screenshot(path="/home/ubuntu/upload/78_aba_cadastral_filiacao_e_dados_reais.png", full_page=False)

        # Clicar na aba Fontes Públicas / Diligência
        print("Navegando para Aba Fontes Públicas & Cartórios...")
        aba_publico = page.locator("button:has-text('Fontes Governamentais')")
        if aba_publico.count() > 0:
            aba_publico.first.click()
            time.sleep(1.5)
            page.screenshot(path="/home/ubuntu/upload/79_aba_diligencia_e_apis_integradas.png", full_page=False)

        # Clicar na aba Histórico / Barramento EDA
        print("Navegando para Aba Histórico & Barramento EDA...")
        aba_historico = page.locator("button:has-text('Histórico & Eventos')")
        if aba_historico.count() > 0:
            aba_historico.first.click()
            time.sleep(1.5)

            # Clicar em Disparar Evento Interno se existir
            btn_disparar = page.locator("button:has-text('Disparar Evento Interno')")
            if btn_disparar.count() > 0:
                btn_disparar.first.click()
                time.sleep(2)

            page.screenshot(path="/home/ubuntu/upload/80_barramento_eda_disparo_garantido.png", full_page=False)

        browser.close()
        print("Capturas concluídas com sucesso!")

if __name__ == "__main__":
    main()
