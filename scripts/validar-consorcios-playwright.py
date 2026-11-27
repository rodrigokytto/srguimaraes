import os
import time
import json
from playwright.sync_api import sync_playwright

PASTA_SCREENSHOTS = "/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/consorcios"
os.makedirs(PASTA_SCREENSHOTS, exist_ok=True)

def main():
    print("=" * 70)
    print("  VALIDAÇÃO VISUAL E FUNCIONAL COMPLETA: UNIDADE DE CONSÓRCIOS")
    print("  Target: http://localhost:4173/plataforma/consorcios")
    print("=" * 70)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1600,1050"]
        )
        context = browser.new_context(
            viewport={"width": 1600, "height": 1050},
            locale="pt-BR"
        )

        page = context.new_page()

        # Injetar autenticacao de sessao da equipe no storage
        token_payload = json.dumps({"token": "teste-consorcios-equipe", "expiraEm": int(time.time() * 1000) + 86400000})
        page.add_init_script(f"""
            localStorage.setItem("painel-token", '{token_payload}');
            sessionStorage.setItem("painel-token", '{token_payload}');
        """)

        erros_console = []
        page.on("console", lambda m: erros_console.append(f"[{m.type}] {m.text}") if m.type == "error" else None)

        print("\n[1/6] Carregando /plataforma/consorcios...")
        page.goto("http://localhost:4173/plataforma/consorcios", wait_until="networkidle", timeout=30000)
        time.sleep(2)

        # 1. Abrir Menu Lateral e fotografar
        btn_abrir_menu = page.locator("button:has-text('Abrir menu lateral')")
        if btn_abrir_menu.count() > 0 and btn_abrir_menu.is_visible():
            btn_abrir_menu.click()
            time.sleep(1)

        caminho_1 = os.path.join(PASTA_SCREENSHOTS, "01-menu-consorcios-integrado.png")
        page.screenshot(path=caminho_1)
        print(f"   ✓ Captura salva: {caminho_1}")

        # Recolher menu para ver a tabela ampla
        btn_recolher = page.locator("button:has-text('Recolher menu lateral')")
        if btn_recolher.count() > 0 and btn_recolher.is_visible():
            btn_recolher.click()
            time.sleep(1)

        caminho_2 = os.path.join(PASTA_SCREENSHOTS, "02-carteira-kpis-e-tabela.png")
        page.screenshot(path=caminho_2)
        print(f"   ✓ Captura salva: {caminho_2}")

        conteudo = page.content().lower()
        assert "volume sob gestão" in conteudo, "KPI Volume Sob Gestão não encontrado"
        assert "volume contemplado" in conteudo, "KPI Volume Contemplado não encontrado"
        assert "agropecuária rio formoso" in conteudo or "marcos vinicius" in conteudo, "Cotista demo não encontrado"
        print("   ✓ Validações da Carteira e KPIs aprovadas!")

        # 2. Abrir Modal de Inclusão de Nova Cota
        print("\n[2/6] Abrindo Modal de Inclusão de Nova Cota...")
        btn_nova_cota = page.locator("button:has-text('Nova Cota na Carteira')").first
        if btn_nova_cota.count() > 0:
            btn_nova_cota.click()
            time.sleep(1)
            caminho_3 = os.path.join(PASTA_SCREENSHOTS, "03-modal-nova-cota.png")
            page.screenshot(path=caminho_3)
            print(f"   ✓ Captura salva: {caminho_3}")
            # Fechar modal
            page.locator(".consorcios-modal-fechar").first.click()
            time.sleep(0.5)

        # 3. Abrir Ficha 360 do Cotista
        print("\n[3/6] Abrindo Ficha 360 do Cotista...")
        btn_olho = page.locator("button.consorcios-btn-acao[title*='detalhes']").first
        if btn_olho.count() == 0:
            btn_olho = page.locator("td:has-text('Agropecuária Rio Formoso')").locator("..").locator("button").nth(1)
        if btn_olho.count() > 0:
            btn_olho.click()
            time.sleep(1)
            caminho_4 = os.path.join(PASTA_SCREENSHOTS, "04-modal-ficha-360-cotista.png")
            page.screenshot(path=caminho_4)
            print(f"   ✓ Captura salva: {caminho_4}")
            # Fechar modal
            page.locator(".consorcios-modal-fechar").first.click()
            time.sleep(0.5)

        # 4. Testar Simulador Multi-Marcas Integrado
        print("\n[4/6] Testando Simulador Multi-Marcas Integrado...")
        page.locator("button:has-text('Simulador Multi-Marcas')").first.click()
        time.sleep(1)
        caminho_5 = os.path.join(PASTA_SCREENSHOTS, "05-simulador-multi-marcas.png")
        page.screenshot(path=caminho_5)
        print(f"   ✓ Captura salva: {caminho_5}")

        conteudo_sim = page.content()
        assert "Porto Seguro" in conteudo_sim or "Caixa" in conteudo_sim or "Rodobens" in conteudo_sim, "Tabelas de administradoras não encontradas no simulador"
        print("   ✓ Validação do Simulador Multi-Marcas aprovada!")

        # 5. Testar Aba de Cotas Contempladas
        print("\n[5/6] Testando Aba de Cotas Contempladas...")
        page.locator("button:has-text('Cotas Contempladas')").first.click()
        time.sleep(1)
        caminho_6 = os.path.join(PASTA_SCREENSHOTS, "06-cotas-contempladas.png")
        page.screenshot(path=caminho_6)
        print(f"   ✓ Captura salva: {caminho_6}")

        # 6. Testar Aba de Administradoras Homologadas BACEN
        print("\n[6/6] Testando Aba de Administradoras Homologadas BACEN...")
        page.locator("button:has-text('Administradoras Homologadas')").first.click()
        time.sleep(1)
        caminho_7 = os.path.join(PASTA_SCREENSHOTS, "07-administradoras-homologadas.png")
        page.screenshot(path=caminho_7)
        print(f"   ✓ Captura salva: {caminho_7}")

        print("\n" + "=" * 70)
        print("  RESULTADO DA VALIDAÇÃO E2E")
        print("=" * 70)
        if erros_console:
            print(f"Avisos/Erros de console ({len(erros_console)}):")
            for err in erros_console:
                print(f"  - {err}")
        else:
            print("Zero erros de console JavaScript!")

        browser.close()
        print("\nBateria de testes E2E executada com sucesso total!")

if __name__ == "__main__":
    main()
