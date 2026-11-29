import os
import time
import json
from playwright.sync_api import sync_playwright

DESTINO = "/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas"
os.makedirs(DESTINO, exist_ok=True)

def main():
    print("Iniciando captura de telas de Conectores & APIs BACEN...")
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1600,1050"]
        )
        context = browser.new_context(
            viewport={"width": 1600, "height": 1050},
            device_scale_factor=1.2,
            locale="pt-BR"
        )
        page = context.new_page()

        # Injeta token de autenticação corporativa
        token_payload = json.dumps({"token": "teste-consorcios-equipe", "expiraEm": int(time.time() * 1000) + 86400000})
        page.add_init_script(f"""
            localStorage.setItem("painel-token", '{token_payload}');
            sessionStorage.setItem("painel-token", '{token_payload}');
        """)

        # 1. Carregar aba Conectores & APIs BACEN
        print("[1/4] Acessando /plataforma/consorcios?tab=integracoes...")
        page.goto("http://localhost:4173/plataforma/consorcios?tab=integracoes", wait_until="networkidle", timeout=30000)
        time.sleep(2)

        # Recolher menu lateral se estiver aberto
        btn_recolher = page.locator("button:has-text('Recolher menu lateral')")
        if btn_recolher.count() > 0 and btn_recolher.is_visible():
            btn_recolher.click()
            time.sleep(0.5)

        caminho_1 = os.path.join(DESTINO, "05-conectores-apis-bacen-grid.png")
        page.screenshot(path=caminho_1)
        print(f"   ✓ Captura salva: {caminho_1}")

        # 2. Testar Ping e abrir modal de Telemetria
        print("[2/4] Disparando teste de ping da administradora...")
        btn_ping = page.locator("button:has-text('Testar Ping')").first
        if btn_ping.count() > 0:
            btn_ping.click()
            time.sleep(1)
            caminho_2 = os.path.join(DESTINO, "06-teste-conexao-telemetria-modal.png")
            page.screenshot(path=caminho_2)
            print(f"   ✓ Captura salva: {caminho_2}")

            # Fechar modal de telemetria
            btn_concluir = page.locator("button:has-text('Concluir & Fechar')")
            if btn_concluir.count() > 0:
                btn_concluir.click()
                time.sleep(0.5)

        # 3. Abrir Modal de Auditoria JSON de Log
        print("[3/4] Abrindo auditoria de payload JSON...")
        btn_ver_json = page.locator("button:has-text('Ver JSON')").first
        if btn_ver_json.count() > 0:
            btn_ver_json.click()
            time.sleep(1)
            caminho_3 = os.path.join(DESTINO, "07-log-auditoria-json-modal.png")
            page.screenshot(path=caminho_3)
            print(f"   ✓ Captura salva: {caminho_3}")

            # Fechar modal de log
            page.keyboard.press("Escape")
            time.sleep(0.5)

        # 4. Vitrine Pública com 26 Administradoras
        print("[4/4] Acessando vitrine pública /consorcios...")
        page.goto("http://localhost:4173/consorcios", wait_until="networkidle", timeout=30000)
        time.sleep(2)
        aba_adm = page.locator("button:has-text('26 Administradoras BACEN')")
        if aba_adm.count() > 0:
            aba_adm.click()
            time.sleep(1)
        caminho_4 = os.path.join(DESTINO, "08-vitrine-publica-26-administradoras.png")
        page.screenshot(path=caminho_4)
        print(f"   ✓ Captura salva: {caminho_4}")

        browser.close()
        print("Todas as capturas foram concluídas com sucesso!")

if __name__ == "__main__":
    main()
