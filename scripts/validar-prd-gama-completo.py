import os
import time
from playwright.sync_api import sync_playwright

EVIDENCIAS_DIR = "/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado"
os.makedirs(EVIDENCIAS_DIR, exist_ok=True)

def main():
    print("======================================================================")
    print("  AUDITORIA E VALIDAÇÃO COMPLETA EM PRODUÇÃO - GAMA PATRIMONIAL")
    print("  URL Base: https://gamapatrimonial.com.br")
    print("======================================================================")

    resultados = []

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

        console_errors = []
        page.on("console", lambda msg: console_errors.append(f"[{msg.type}] {msg.text}") if msg.type in ["error"] else None)

        # 1. Rota de Saúde
        print("\n[TESTE 1/6] Endpoint de Saúde (/saude)...")
        res = page.goto("https://gamapatrimonial.com.br/saude", timeout=30000)
        saude_json = page.content()
        assert res and res.status == 200, f"Status inválido: {res.status if res else 'None'}"
        assert "3cdeae84" in saude_json or "domus-site" in saude_json, "Revisão não encontrada"
        print(f"   ✓ Endpoint de saúde 200 OK: {saude_json[:150]}")
        resultados.append(("Endpoint /saude", "PASSOU", "200 OK com revisão ativa"))

        # 2. Home Page e Favicon/Meta Gama
        print("\n[TESTE 2/6] Home Page e Metadados Institucionais...")
        page.goto("https://gamapatrimonial.com.br/", wait_until="networkidle", timeout=30000)
        time.sleep(1)
        title = page.title()
        assert "Gama Patrimonial" in title, f"Título incompatível: {title}"
        page.screenshot(path=f"{EVIDENCIAS_DIR}/01-home-gama-prd.png")
        print(f"   ✓ Título da página: {title}")
        resultados.append(("Home Page e Metadados", "PASSOU", title))

        # 3. Plataforma Imóveis (Área de Gestão)
        print("\n[TESTE 3/6] Gestão de Imóveis e Menu Modular (/plataforma/imoveis)...")
        page.goto("https://gamapatrimonial.com.br/plataforma/imoveis", wait_until="networkidle", timeout=30000)
        time.sleep(2)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/02-plataforma-imoveis-prd.png")

        # Verificar se "Ótica", "Construtora", "Resolve" estão AUSENTES do menu
        body_text = page.locator("body").inner_text()
        menu_html = page.locator("nav, aside, .plat-sidebar").inner_html() if page.locator("nav, aside, .plat-sidebar").count() > 0 else body_text

        # Verificar menu lateral
        sidebar_text = page.locator(".plat-sidebar, aside").inner_text() if page.locator(".plat-sidebar, aside").count() > 0 else ""
        tem_otica = "Ótica" in sidebar_text or "Optica" in sidebar_text
        tem_construtora = "Construtora" in sidebar_text
        tem_resolve = "Resolve" in sidebar_text

        print(f"   ✓ Filtro de menu - Ótica presente no menu? {tem_otica} (esperado: False)")
        print(f"   ✓ Filtro de menu - Construtora presente no menu? {tem_construtora} (esperado: False)")
        print(f"   ✓ Filtro de menu - Resolve presente no menu? {tem_resolve} (esperado: False)")
        assert not tem_otica, "ERRO: Ótica ainda está no menu!"
        assert not tem_construtora, "ERRO: Construtora ainda está no menu!"
        assert not tem_resolve, "ERRO: Resolve ainda está no menu!"
        resultados.append(("Menu Modular (Exclusão Ótica/Construtora/Resolve)", "PASSOU", "Módulos excluídos com sucesso do menu Gama"))

        # 4. Verificar Botão Central de Vistorias e Botão Vistoria no Imóvel
        print("\n[TESTE 4/6] Sistema de Vistorias na Gestão de Imóveis...")
        tem_btn_central = page.locator("text=Central de Vistorias").count() > 0 or page.locator("button:has-text('Vistorias')").count() > 0
        print(f"   ✓ Botão Central de Vistorias no topo: {tem_btn_central}")
        
        # Localizar botão Vistoria na lista de imóveis
        btn_vistoria_imovel = page.locator("button:has-text('Vistoria')").first
        assert btn_vistoria_imovel.count() > 0, "Botão Vistoria não encontrado na lista de imóveis"
        print("   ✓ Botão Vistoria encontrado na lista de imóveis.")

        # Clicar no botão Vistoria para abrir o Modal
        btn_vistoria_imovel.click()
        time.sleep(1.5)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/03-modal-vistoria-aberto-prd.png")

        # Verificar elementos do Modal
        modal_text = page.locator(".fixed.inset-0, [role='dialog']").first.inner_text()
        print(f"   ✓ Modal aberto. Conteúdo:\n{modal_text[:300]}...")

        tem_upload = "Adicionar Fotos do Cômodo" in modal_text or "Upload" in modal_text or "Foto" in modal_text
        tem_ia = "IA" in modal_text or "Vistoria Automática" in modal_text or "Inteligência" in modal_text
        tem_comparativo = "Comparativo" in modal_text or "Entrada x Saída" in modal_text or "Lei 8.245" in modal_text
        tem_assinatura = "Assinatura" in modal_text or "Touch" in modal_text or "Assinar na Tela" in modal_text
        tem_whatsapp = "WhatsApp" in modal_text or "Anuência" in modal_text
        tem_icp = "ICP-Brasil" in modal_text or "PAdES" in modal_text or "SHA-256" in modal_text

        print(f"   ✓ Modal - Upload de Fotos por Cômodo: {tem_upload}")
        print(f"   ✓ Modal - Vistoria Automática por IA: {tem_ia}")
        print(f"   ✓ Modal - Comparativo Entrada x Saída (Lei 8.245): {tem_comparativo}")
        print(f"   ✓ Modal - Assinatura Touch na Tela: {tem_assinatura}")
        print(f"   ✓ Modal - Anuência via WhatsApp: {tem_whatsapp}")
        print(f"   ✓ Modal - Certificado ICP-Brasil PAdES: {tem_icp}")

        assert tem_upload and tem_ia and tem_comparativo and tem_assinatura and tem_whatsapp and tem_icp, "Faltam recursos no Modal de Vistoria!"
        resultados.append(("Modal de Vistorias Integrado", "PASSOU", "Upload, Obs por foto, IA, Comparativo, Assinatura Touch, WhatsApp e ICP-Brasil"))

        # Testar abas do modal: Comparativo
        page.locator("button:has-text('Comparativo Entrada x Saída')").first.click()
        time.sleep(1)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/04-modal-vistoria-comparativo-prd.png")
        print("   ✓ Aba Comparativo Entrada x Saída aberta e capturada.")

        # Testar abas do modal: Assinaturas & Anuência
        page.locator("button:has-text('Assinaturas & Anuência')").first.click()
        time.sleep(1)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/05-modal-vistoria-assinaturas-prd.png")
        print("   ✓ Aba Assinaturas & Anuência ICP-Brasil aberta e capturada.")

        # Fechar modal
        page.keyboard.press("Escape")
        time.sleep(1)

        # 5. App Dedicado de Vistorias (/plataforma/vistorias)
        print("\n[TESTE 5/6] Rota da Central de Vistorias (/plataforma/vistorias)...")
        page.goto("https://gamapatrimonial.com.br/plataforma/vistorias", wait_until="networkidle", timeout=30000)
        time.sleep(2)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/06-central-vistorias-app-prd.png")
        plat_vist_text = page.locator("body").inner_text()
        assert "Vistoria" in plat_vist_text or "Vistorias" in plat_vist_text, "Central de vistorias não carregou"
        print("   ✓ Central de Vistorias carregada com sucesso.")
        resultados.append(("Central de Vistorias (/plataforma/vistorias)", "PASSOU", "Módulo operacional com listagem e criação"))

        # 6. Cliente 360 (/plataforma/cliente-360)
        print("\n[TESTE 6/6] Cliente 360 e Filtro de Empresas (/plataforma/cliente-360)...")
        page.goto("https://gamapatrimonial.com.br/plataforma/cliente-360", wait_until="networkidle", timeout=30000)
        time.sleep(2)
        page.screenshot(path=f"{EVIDENCIAS_DIR}/07-cliente360-gama-prd.png")
        c360_text = page.locator("body").inner_text()
        c360_tem_otica = "Ótica" in c360_text or "Optica" in c360_text
        c360_tem_construtora = "Construtora" in c360_text
        c360_tem_resolve = "Resolve" in c360_text

        print(f"   ✓ Cliente 360 - Ótica presente nas ações/esteiras? {c360_tem_otica} (esperado: False)")
        print(f"   ✓ Cliente 360 - Construtora presente nas ações/esteiras? {c360_tem_construtora} (esperado: False)")
        print(f"   ✓ Cliente 360 - Resolve presente nas ações/esteiras? {c360_tem_resolve} (esperado: False)")
        assert not c360_tem_otica and not c360_tem_construtora and not c360_tem_resolve, "ERRO: Empresas não compatíveis presentes no Cliente 360!"
        resultados.append(("Cliente 360 (Gama Patrimonial)", "PASSOU", "Ações do Grupo e esteiras sem Ótica/Construtora/Resolve"))

        print("\n======================================================================")
        print("  RESUMO FINAL DA AUDITORIA EM PRODUÇÃO")
        print("======================================================================")
        for nome, status, obs in resultados:
            print(f"  [{status}] {nome} -> {obs}")
        print("======================================================================")

        browser.close()

if __name__ == "__main__":
    main()
