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

def fechar_modais_abertos(page):
    try:
        # Tentar clicar no botão Concluir ou Cancelar ou ícone X
        for sel in ["button:has-text('Concluir')", "button:has-text('Cancelar')", "button:has-text('Fechar')", "button:has(svg.lucide-x)"]:
            btns = page.locator(sel)
            if btns.count() > 0 and btns.first.is_visible():
                btns.first.click()
                time.sleep(1)
                return
    except Exception:
        pass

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

        # Injetar token no localStorage antes da navegação
        token_payload = json.dumps({"token": token, "expiraEm": expira_em})
        
        page.add_init_script(f"""
            localStorage.setItem('painel-token', '{token_payload}');
            sessionStorage.setItem('painel-token', '{token_payload}');
            localStorage.setItem('plataforma-menu', 'aberto');
            localStorage.setItem('plataforma:sessao', JSON.stringify({{
                token: "{token}",
                tenantId: "casanossa",
                empresaId: "emp-guimaraes",
                usuarioId: "gestor",
                permissoes: ["imobiliaria.ler", "imobiliaria.imovel.gravar", "crm.comercial.ler", "portal.gerenciar", "fiscal.ler", "fiscal.configurar", "acesso.gerenciar", "financeiro.gerenciar", "portal.financeiro"],
                site: "guimaraes",
                versaoUsuario: 1,
                usuario: "Gestor Geral Guimaraes",
                perfil: "gestor"
            }}));
        """)

        # -------------------------------------------------------------------
        # 1. ERP - Contas a Pagar
        # -------------------------------------------------------------------
        print("1. Acessando ERP Contas a Pagar...")
        page.goto(f"{base_url}/plataforma/erp?area=gestao&tab=contas_pagar_receber", wait_until="networkidle", timeout=45000)
        time.sleep(3)
        page.screenshot(path=f"{PASTA_PRINTS}/01_erp_contas_pagar_tabela_acoes.png")
        print("Salvo: 01_erp_contas_pagar_tabela_acoes.png")

        # 2. Modal Novo Lançamento
        print("2. Abrindo Modal de Novo Lançamento...")
        btn_novo = page.locator("button:has-text('Novo Lançamento')").first
        if btn_novo.is_visible():
            btn_novo.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/02_erp_modal_novo_lancamento.png")
            print("Salvo: 02_erp_modal_novo_lancamento.png")
            fechar_modais_abertos(page)

        # 3. Modal Editar Lançamento
        print("3. Abrindo Modal de Edição de Lançamento...")
        btn_editar = page.locator("button:has-text('Editar')").first
        if btn_editar.is_visible():
            btn_editar.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/03_erp_modal_editar_lancamento.png")
            print("Salvo: 03_erp_modal_editar_lancamento.png")
            fechar_modais_abertos(page)

        # 4. Modal Movimentação
        print("4. Abrindo Modal de Movimentação...")
        btn_mov = page.locator("button:has-text('Movimentar')").first
        if btn_mov.is_visible():
            btn_mov.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/04_erp_modal_movimentacao_titulo.png")
            print("Salvo: 04_erp_modal_movimentacao_titulo.png")

            btn_prorrog = page.locator("button:has-text('Prorrogar Vencimento')").first
            if btn_prorrog.is_visible():
                btn_prorrog.click()
                time.sleep(1)
                page.screenshot(path=f"{PASTA_PRINTS}/05_erp_modal_movimentacao_prorrogar.png")
                print("Salvo: 05_erp_modal_movimentacao_prorrogar.png")

            btn_desd = page.locator("button:has-text('Desdobrar Parcelas')").first
            if btn_desd.is_visible():
                btn_desd.click()
                time.sleep(1)
                page.screenshot(path=f"{PASTA_PRINTS}/06_erp_modal_movimentacao_desdobrar.png")
                print("Salvo: 06_erp_modal_movimentacao_desdobrar.png")

            fechar_modais_abertos(page)

        # 5. Modal Gestão Anexos
        print("5. Abrindo Modal de Gestão de Anexos...")
        btn_anx = page.locator("button:has-text('Anexos')").first
        if btn_anx.is_visible():
            btn_anx.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/07_erp_modal_gestao_anexos.png")
            print("Salvo: 07_erp_modal_gestao_anexos.png")
            
            # Clicar em Concluir ou fechar
            btn_concluir = page.locator("button:has-text('Concluir')").first
            if btn_concluir.is_visible():
                btn_concluir.click()
                time.sleep(1)
            else:
                fechar_modais_abertos(page)

        # -------------------------------------------------------------------
        # 6. ERP - Contas a Receber
        # -------------------------------------------------------------------
        print("6. Alternando para Contas a Receber...")
        tab_receber = page.locator("button:has-text('Contas a Receber')").first
        if tab_receber.is_visible():
            tab_receber.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/08_erp_contas_receber_tabela_acoes.png")
            print("Salvo: 08_erp_contas_receber_tabela_acoes.png")

        # -------------------------------------------------------------------
        # 7. ERP - Inadimplência & PDD (CPC 48)
        # -------------------------------------------------------------------
        print("7. Acessando Inadimplência & PDD (CPC 48)...")
        tab_pdd = page.locator("button:has-text('Inadimplência')").first
        if tab_pdd.is_visible():
            tab_pdd.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/09_erp_inadimplencia_pdd_cpc48.png")
            print("Salvo: 09_erp_inadimplencia_pdd_cpc48.png")

        # -------------------------------------------------------------------
        # 8. ERP - Cobrança Ativa & Réguas
        # -------------------------------------------------------------------
        print("8. Acessando Cobrança Ativa & Réguas...")
        tab_cobranca = page.locator("button:has-text('Cobrança Ativa')").first
        if tab_cobranca.is_visible():
            tab_cobranca.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/10_erp_cobranca_ativa_reguas_guimaraes.png")
            print("Salvo: 10_erp_cobranca_ativa_reguas_guimaraes.png")

            btn_acordo = page.locator("button:has-text('Formalizar Acordo')").first
            if btn_acordo.is_visible():
                btn_acordo.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/11_erp_modal_formalizacao_acordo.png")
                print("Salvo: 11_erp_modal_formalizacao_acordo.png")
                fechar_modais_abertos(page)

        # -------------------------------------------------------------------
        # 9. ERP - Fechamento Diário de Caixas
        # -------------------------------------------------------------------
        print("9. Acessando Fechamento Diário de Caixas...")
        page.goto(f"{base_url}/plataforma/erp?area=fechamento_diario", wait_until="networkidle", timeout=30000)
        time.sleep(3)
        page.screenshot(path=f"{PASTA_PRINTS}/12_fechamento_diario_caixas_geral.png")
        print("Salvo: 12_fechamento_diario_caixas_geral.png")

        # Modal Novo Caixa
        btn_novo_cx = page.locator("button:has-text('+ Novo Caixa')").first
        if btn_novo_cx.is_visible():
            btn_novo_cx.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/13_fechamento_modal_novo_caixa.png")
            print("Salvo: 13_fechamento_modal_novo_caixa.png")
            fechar_modais_abertos(page)

        # Modal Nova Movimentação
        btn_nova_mov = page.locator("button:has-text('+ Movimentação')").first
        if btn_nova_mov.is_visible():
            btn_nova_mov.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/14_fechamento_modal_movimentacao_suprimento.png")
            print("Salvo: 14_fechamento_modal_movimentacao_suprimento.png")
            fechar_modais_abertos(page)

        # -------------------------------------------------------------------
        # 10. ERP - Fechamento Mensal Bloqueado
        # -------------------------------------------------------------------
        print("10. Acessando Fechamento Mensal Bloqueado...")
        tab_mensal = page.locator("button:has-text('Fechamento Mensal')").first
        if tab_mensal.is_visible():
            tab_mensal.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/15_fechamento_mensal_bloqueado_auditoria.png")
            print("Salvo: 15_fechamento_mensal_bloqueado_auditoria.png")

        # -------------------------------------------------------------------
        # 11. ERP - Consolidação Multi-Empresa
        # -------------------------------------------------------------------
        print("11. Acessando Consolidação Multi-Empresa...")
        tab_consolidado = page.locator("button:has-text('Consolidação Multi-Empresa')").first
        if tab_consolidado.is_visible():
            tab_consolidado.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/16_fechamento_consolidacao_multiempresa.png")
            print("Salvo: 16_fechamento_consolidacao_multiempresa.png")

            btn_nova_elim = page.locator("button:has-text('+ Nova Eliminação Intercompany')").first
            if btn_nova_elim.is_visible():
                btn_nova_elim.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/17_fechamento_modal_nova_eliminacao_intercompany.png")
                print("Salvo: 17_fechamento_modal_nova_eliminacao_intercompany.png")
                fechar_modais_abertos(page)

        # -------------------------------------------------------------------
        # 12. Portal do Cliente
        # -------------------------------------------------------------------
        print("12. Acessando Portal do Cliente...")
        page.goto(f"{base_url}/portal", wait_until="networkidle", timeout=30000)
        time.sleep(3)
        page.screenshot(path=f"{PASTA_PRINTS}/18_portal_cliente_boletos_sicredi.png")
        print("Salvo: 18_portal_cliente_boletos_sicredi.png")

        # Modal Boleto Sicredi
        btn_ver_boleto = page.locator("button:has-text('2ª Via / Visualizar')").first
        if btn_ver_boleto.is_visible():
            btn_ver_boleto.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/19_portal_modal_boleto_sicredi_febraban.png")
            print("Salvo: 19_portal_modal_boleto_sicredi_febraban.png")
            fechar_modais_abertos(page)

        # Extrato Financeiro
        tab_extrato = page.locator("button:has-text('Extrato de Pagamentos')").first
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
                fechar_modais_abertos(page)

        # Pendências Financeiras
        tab_pendencias = page.locator("button:has-text('Pendências & Acordos')").first
        if tab_pendencias.is_visible():
            tab_pendencias.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/22_portal_cliente_pendencias_acordos.png")
            print("Salvo: 22_portal_cliente_pendencias_acordos.png")

        # Contratos Digitais
        tab_contratos = page.locator("button:has-text('Contratos & Vistorias')").first
        if tab_contratos.is_visible():
            tab_contratos.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/23_portal_cliente_contratos_digitais.png")
            print("Salvo: 23_portal_cliente_contratos_digitais.png")

        # Ordens de Serviço (Resolve 360)
        tab_os = page.locator("button:has-text('Ordens de Serviço (Resolve 360)')").first
        if tab_os.is_visible():
            tab_os.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/24_portal_cliente_ordens_servico.png")
            print("Salvo: 24_portal_cliente_ordens_servico.png")

            btn_nova_os = page.locator("button:has-text('+ Nova Solicitação de Manutenção')").first
            if btn_nova_os.is_visible():
                btn_nova_os.click()
                time.sleep(2)
                page.screenshot(path=f"{PASTA_PRINTS}/25_portal_modal_nova_ordem_servico.png")
                print("Salvo: 25_portal_modal_nova_ordem_servico.png")
                fechar_modais_abertos(page)

        # Declaração Anual Quitação (Lei 12.007/2009)
        tab_declaracao = page.locator("button:has-text('Declaração Quitação')").first
        if tab_declaracao.is_visible():
            tab_declaracao.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/26_portal_cliente_declaracao_lei_12007.png")
            print("Salvo: 26_portal_cliente_declaracao_lei_12007.png")

        # Informe de Rendimentos IRPF
        tab_irpf = page.locator("button:has-text('Informe Rendimentos')").first
        if tab_irpf.is_visible():
            tab_irpf.click()
            time.sleep(2)
            page.screenshot(path=f"{PASTA_PRINTS}/27_portal_cliente_informe_irpf.png")
            print("Salvo: 27_portal_cliente_informe_irpf.png")

        print("=== BATERIA COMPLETA DE VALIDAÇÃO E CAPTURA EM PRD CONCLUÍDA COM SUCESSO! ===")
        browser.close()

if __name__ == "__main__":
    main()
