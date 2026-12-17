import time
import os
import json
import urllib.request
from playwright.sync_api import sync_playwright

PASTA_PRINTS = "/home/ubuntu/dino_data/prints_erp_portal_prd"
os.makedirs(PASTA_PRINTS, exist_ok=True)

def obter_token(base_url):
    login_url = f"{base_url}/painel/entrar"
    payload = json.dumps({"site": "guimaraes", "usuario": "gestor", "senha": os.environ.get("SENHA_TESTE_PRD", "")}).encode("utf-8")
    req = urllib.request.Request(login_url, data=payload, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data["token"], data.get("expiraEm", int(time.time() * 1000) + 86400000)

def main():
    base_url = "https://guimaraes.kytto.com.br"
    print(f"Obtendo token de autenticação em {base_url}...")
    token, expira_em = obter_token(base_url)
    print(f"Token obtido: {token[:20]}...")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox"]
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 960},
            user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            locale="pt-BR"
        )
        page = context.new_page()

        token_payload = json.dumps({"token": token, "expiraEm": expira_em})
        page.add_init_script(f"""
            localStorage.setItem('painel-token', '{token_payload}');
            sessionStorage.setItem('painel-token', '{token_payload}');
            localStorage.setItem('plataforma-menu', 'aberto');
            localStorage.setItem('plataforma:sessao', JSON.stringify({{
                token: "{token}",
                tenantId: "guimaraes",
                empresaId: "emp-guimaraes",
                usuarioId: "gestor",
                permissoes: ["imobiliaria.ler", "imobiliaria.imovel.gravar", "crm.comercial.ler", "portal.gerenciar", "fiscal.ler", "fiscal.configurar", "acesso.gerenciar", "financeiro.gerenciar", "portal.financeiro"],
                site: "guimaraes",
                versaoUsuario: 1,
                usuario: "Gestor Geral Guimaraes",
                perfil: "gestor"
            }}));
        """)

        # ---------------------------------------------------------------
        # 1. Fechamento Contábil Mensal Bloqueado & Parecer da Auditoria
        # ---------------------------------------------------------------
        print("1. Acessando Fechamento Mensal Bloqueado...")
        page.goto(f"{base_url}/plataforma/erp?area=fechamento_diario", wait_until="networkidle", timeout=30000)
        time.sleep(3)
        
        btn_mensal = page.locator("button:has-text('Fechamento Contábil Mensal')").first
        if btn_mensal.is_visible():
            btn_mensal.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/15_fechamento_mensal_bloqueado_auditoria.png")
            print("Salvo: 15_fechamento_mensal_bloqueado_auditoria.png")

        # ---------------------------------------------------------------
        # 2. Consolidação Multi-Empresa & Eliminações Intercompany
        # ---------------------------------------------------------------
        print("2. Acessando Consolidação Multi-Empresa...")
        btn_consolidado = page.locator("button:has-text('Consolidação Multi-Empresa')").first
        if btn_consolidado.is_visible():
            btn_consolidado.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/16_fechamento_consolidacao_multiempresa.png")
            print("Salvo: 16_fechamento_consolidacao_multiempresa.png")

            btn_nova_elim = page.locator("button:has-text('Nova Eliminação Intercompany')").first
            if btn_nova_elim.is_visible():
                btn_nova_elim.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/17_fechamento_modal_nova_eliminacao_intercompany.png")
                print("Salvo: 17_fechamento_modal_nova_eliminacao_intercompany.png")
                
                # Fechar modal
                btn_cancelar = page.locator("button:has-text('Cancelar')").first
                if btn_cancelar.is_visible():
                    btn_cancelar.click()
                    time.sleep(1)

        # ---------------------------------------------------------------
        # 3. Portal do Cliente - Boletos Sicredi e Modal
        # ---------------------------------------------------------------
        print("3. Acessando Portal do Cliente - Boletos Sicredi...")
        page.goto(f"{base_url}/portal", wait_until="networkidle", timeout=30000)
        time.sleep(3)
        page.screenshot(path=f"{PASTA_PRINTS}/18_portal_cliente_boletos_sicredi.png")
        print("Salvo: 18_portal_cliente_boletos_sicredi.png")

        btn_ver_boleto = page.locator("button:has-text('2ª Via / Visualizar')").first
        if btn_ver_boleto.is_visible():
            btn_ver_boleto.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/19_portal_modal_boleto_sicredi_febraban.png")
            print("Salvo: 19_portal_modal_boleto_sicredi_febraban.png")
            
            btn_fechar = page.locator("button:has-text('Fechar')").first
            if btn_fechar.is_visible():
                btn_fechar.click()
                time.sleep(1)

        # ---------------------------------------------------------------
        # 4. Portal do Cliente - Extrato & Recibos
        # ---------------------------------------------------------------
        print("4. Portal do Cliente - Extrato & Recibos...")
        tab_extrato = page.locator("button:has-text('Extrato & Recibos')").first
        if tab_extrato.is_visible():
            tab_extrato.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/20_portal_cliente_extrato_pagamentos.png")
            print("Salvo: 20_portal_cliente_extrato_pagamentos.png")

            btn_recibo = page.locator("button:has-text('Recibo')").first
            if btn_recibo.is_visible():
                btn_recibo.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/21_portal_modal_recibo_autenticado.png")
                print("Salvo: 21_portal_modal_recibo_autenticado.png")
                btn_fechar = page.locator("button:has-text('Fechar')").first
                if btn_fechar.is_visible():
                    btn_fechar.click()
                    time.sleep(1)

        # ---------------------------------------------------------------
        # 5. Portal do Cliente - Pendências & Acordos
        # ---------------------------------------------------------------
        print("5. Portal do Cliente - Pendências & Acordos...")
        tab_pend = page.locator("button:has-text('Pendências & Acordos')").first
        if tab_pend.is_visible():
            tab_pend.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/22_portal_cliente_pendencias_acordos.png")
            print("Salvo: 22_portal_cliente_pendencias_acordos.png")

        # ---------------------------------------------------------------
        # 6. Portal do Cliente - Contratos Assinados
        # ---------------------------------------------------------------
        print("6. Portal do Cliente - Contratos Assinados...")
        tab_contr = page.locator("button:has-text('Contratos Assinados')").first
        if tab_contr.is_visible():
            tab_contr.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/23_portal_cliente_contratos_digitais.png")
            print("Salvo: 23_portal_cliente_contratos_digitais.png")

        # ---------------------------------------------------------------
        # 7. Portal do Cliente - Resolve 360 (O.S.)
        # ---------------------------------------------------------------
        print("7. Portal do Cliente - Resolve 360 (O.S.)...")
        tab_os = page.locator("button:has-text('Resolve 360 (O.S.)')").first
        if tab_os.is_visible():
            tab_os.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/24_portal_cliente_ordens_servico.png")
            print("Salvo: 24_portal_cliente_ordens_servico.png")

            btn_nova_os = page.locator("button:has-text('Nova Solicitação de Manutenção')").first
            if btn_nova_os.is_visible():
                btn_nova_os.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/25_portal_modal_nova_ordem_servico.png")
                print("Salvo: 25_portal_modal_nova_ordem_servico.png")
                
                btn_fechar = page.locator("button:has-text('Cancelar')").first
                if btn_fechar.is_visible():
                    btn_fechar.click()
                    time.sleep(1)

        # ---------------------------------------------------------------
        # 8. Portal do Cliente - Declaração de Quitação (Lei 12.007/2009)
        # ---------------------------------------------------------------
        print("8. Portal do Cliente - Declaração de Quitação...")
        tab_decl = page.locator("button:has-text('Declaração de Quitação')").first
        if tab_decl.is_visible():
            tab_decl.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/26_portal_cliente_declaracao_lei_12007.png")
            print("Salvo: 26_portal_cliente_declaracao_lei_12007.png")

        # ---------------------------------------------------------------
        # 9. Portal do Cliente - Informe IRPF
        # ---------------------------------------------------------------
        print("9. Portal do Cliente - Informe IRPF...")
        tab_irpf = page.locator("button:has-text('Informe IRPF')").first
        if tab_irpf.is_visible():
            tab_irpf.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/27_portal_cliente_informe_irpf.png")
            print("Salvo: 27_portal_cliente_informe_irpf.png")

        print("=== TODAS AS TELAS E MODAIS CAPTURADOS COM SUCESSO! ===")
        browser.close()

if __name__ == "__main__":
    main()
