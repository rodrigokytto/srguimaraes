import asyncio
import json
import urllib.request
from playwright.async_api import async_playwright

async def run():
    # 1. Login na API
    req = urllib.request.Request(
        "http://localhost:3108/painel/entrar",
        data=json.dumps({"site": "guimaraes", "usuario": "admin", "senha": "Senha-equipe-ficticia-E2E"}).encode(),
        headers={"Content-Type": "application/json"}
    )
    res = urllib.request.urlopen(req)
    sessao = json.loads(res.read())
    token_json = json.dumps({"token": sessao["token"], "expiraEm": sessao["expiraEm"]})

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"]
        )
        context = await browser.new_context(
            viewport={"width": 1440, "height": 950},
            device_scale_factor=2
        )
        page = await context.new_page()

        # Injetar token
        await page.add_init_script(f"""
            sessionStorage.setItem("painel-token", {json.dumps(token_json)});
        """)

        print("1. Acessando Cliente 360...")
        await page.goto("http://localhost:5188/plataforma/cliente-360", wait_until="load")
        await page.wait_for_timeout(2000)

        # Print 1: Painel do Cliente 360
        await page.screenshot(path="/home/ubuntu/captacao_01_cliente360_painel.png")
        print("Salvo: captacao_01_cliente360_painel.png")

        # 2. Criar ou abrir cliente
        print("2. Cadastrando cliente para o fluxo de captação...")
        btn_novo = page.get_by_role("button", name="Cadastrar cliente / interessado")
        if await btn_novo.count() > 0:
            await btn_novo.click()
            await page.wait_for_timeout(1000)
            empresa_select = page.locator('select[name="empresa"]').first
            if await empresa_select.count() > 0:
                await empresa_select.select_option(label="Guimarães Imóveis")
            await page.get_by_label("Nome do cliente").fill("Dr. Roberto Albuquerque Mendes (Proprietário)")
            await page.get_by_role("button", name="Salvar cliente e abrir ficha 360").click()
            await page.wait_for_timeout(2000)

        # Print 2: Ficha e Oportunidades do Cliente
        await page.screenshot(path="/home/ubuntu/captacao_02_ficha_oportunidades.png")
        print("Salvo: captacao_02_ficha_oportunidades.png")

        # 3. Criar Nova Captação (Venda)
        print("3. Abrindo editor de nova captação...")
        btn_nova_demanda = page.get_by_role("button", name="Nova demanda ou captação")
        if await btn_nova_demanda.count() > 0:
            await btn_nova_demanda.click()
            await page.wait_for_timeout(1000)

        # Selecionar objetivo "vender"
        await page.get_by_role("combobox", name="Objetivo").select_option("vender")
        await page.wait_for_timeout(500)

        # Preencher dados disponíveis do cadastro 360
        btn_puxar = page.get_by_role("button", name="Preencher dados disponíveis do cadastro 360")
        if await btn_puxar.count() > 0:
            await btn_puxar.click()
            await page.wait_for_timeout(500)

        # Preencher campos essenciais
        await page.get_by_label("Referência do imóvel (código)").fill("CS-9840-TGA")
        await page.get_by_role("combobox", name="Tipo principal").select_option("casa")
        await page.get_by_label("Endereço privado do imóvel").fill("Rua das Rosas, nº 450, Residencial Monte Líbano")
        await page.get_by_label("Valor pretendido (R$)").fill("850000")
        await page.get_by_label("Área do terreno (m²)").fill("450")
        await page.get_by_label("Área construída (m²)").fill("235")
        await page.get_by_label("Chaves e acesso para visita").fill("Chaves no cofre da Guimarães Imóveis (Gaveta 4, tag #9840)")
        await page.get_by_label("Descrição completa do imóvel").fill("Excelente imóvel residencial de alto padrão em Tangará da Serra. 3 suítes, sala com pé direito duplo, espaço gourmet integrado, piscina aquecida com hidromassagem e iluminação em LED.")
        await page.get_by_label("Nome do proprietário").fill("Dr. Roberto Albuquerque Mendes")
        await page.get_by_label("Telefone do proprietário").fill("(65) 99988-1234")
        await page.get_by_label("Data da captação").fill("2026-11-27")
        await page.get_by_label("CPF informado").fill("012.345.678-90")
        await page.get_by_label("RG informado").fill("1.876.543-2 SSP/MT")
        await page.get_by_role("textbox", name="Estado civil", exact=True).fill("Casado(a)")
        await page.get_by_role("textbox", name="Profissão", exact=True).fill("Engenheiro Civil")
        await page.get_by_role("textbox", name="Captador responsável", exact=True).fill("Administrador Guimarães")
        await page.get_by_label("Endereço do proprietário").fill("Av. Brasil, nº 1200, Centro, Tangará da Serra - MT")
        await page.get_by_label("Bairro do proprietário").fill("Centro")

        # Forma de pagamento da venda
        chk_avista = page.get_by_role("checkbox", name="À vista", exact=True)
        if await chk_avista.count() > 0:
            await chk_avista.check()
        chk_financ = page.get_by_role("checkbox", name="Financiado", exact=True)
        if await chk_financ.count() > 0:
            await chk_financ.check()

        # Complementos
        details_compl = page.get_by_text("Complementos do modelo e conferência")
        if await details_compl.count() > 0:
            await details_compl.click()
            await page.wait_for_timeout(500)
            await page.get_by_role("combobox", name="Possui cônjuge ou companheiro?").select_option("nao")

        # Remuneração e autorização
        details_remun = page.get_by_text("Remuneração e autorização")
        if await details_remun.count() > 0:
            await details_remun.click()
            await page.wait_for_timeout(500)
            btn_modelo = page.get_by_role("button", name="Aplicar dados do modelo Guimarães para revisão")
            if await btn_modelo.count() > 0:
                await btn_modelo.click()
                await page.wait_for_timeout(500)
            
            chk_revisao = page.get_by_label("Conferi a intermediadora, as comissões e o texto da autorização para esta captação")
            if await chk_revisao.count() > 0:
                await chk_revisao.check()

        # Print 4: Editor Completo de Campos
        await page.screenshot(path="/home/ubuntu/captacao_04_editor_completo_campos.png")
        print("Salvo: captacao_04_editor_completo_campos.png")

        # Testar modo por etapas (Wizard)
        btn_etapas = page.get_by_role("button", name="Preencher ficha por etapas")
        if await btn_etapas.count() > 0:
            await btn_etapas.click()
            await page.wait_for_timeout(800)
            await page.screenshot(path="/home/ubuntu/captacao_03_editor_etapas_wizard.png")
            print("Salvo: captacao_03_editor_etapas_wizard.png")
            # Voltar para visualização inteira
            await page.get_by_role("button", name="Mostrar ficha inteira").click()
            await page.wait_for_timeout(500)

        # Salvar a ficha
        print("4. Salvando ficha revisada...")
        await page.get_by_role("button", name="Salvar ficha revisada").click()
        await page.wait_for_timeout(2500)

        # Localizar artigo da captação salva
        artigo_captacao = page.get_by_role("article").filter(has=page.get_by_text("Vender imóvel")).first

        # Abrir "Conferir / imprimir ficha completa"
        print("5. Abrindo modal de impressão da ficha...")
        btn_imprimir = artigo_captacao.get_by_role("button", name="Conferir / imprimir ficha completa")
        await btn_imprimir.click()
        await page.wait_for_timeout(1500)

        # Print 6: Ficha Essencial Impressão
        await page.screenshot(path="/home/ubuntu/captacao_06_impressao_ficha_essencial.png")
        print("Salvo: captacao_06_impressao_ficha_essencial.png")

        # Alternar para visão Completa
        btn_completa = page.get_by_role("dialog").get_by_role("button", name="Completa", exact=True)
        if await btn_completa.count() > 0:
            await btn_completa.click()
            await page.wait_for_timeout(1000)
            await page.screenshot(path="/home/ubuntu/captacao_07_impressao_ficha_completa.png")
            print("Salvo: captacao_07_impressao_ficha_completa.png")

        # Fechar modal de impressão
        btn_fechar_impr = page.get_by_role("dialog").get_by_role("button", name="Fechar ficha completa")
        if await btn_fechar_impr.count() > 0:
            await btn_fechar_impr.click()
            await page.wait_for_timeout(1000)

        # Gerar Minuta de Autorização
        print("6. Abrindo Minuta de Autorização Jurídica...")
        btn_gerar_minuta = artigo_captacao.get_by_role("button", name="Preparar autorização preenchida")
        if await btn_gerar_minuta.count() > 0 and await btn_gerar_minuta.is_enabled():
            await btn_gerar_minuta.click()
            await page.wait_for_timeout(1500)
            await page.screenshot(path="/home/ubuntu/captacao_05_minuta_autorizacao_juridica.png")
            print("Salvo: captacao_05_minuta_autorizacao_juridica.png")
            
            # Fechar minuta
            btn_fechar_minuta = page.get_by_role("dialog").get_by_role("button", name="Fechar minuta")
            if await btn_fechar_minuta.count() > 0:
                await btn_fechar_minuta.click()
                await page.wait_for_timeout(800)

        # Abrir Documentos desta Captação / Anexos
        print("7. Abrindo documentos da captação...")
        det_docs = artigo_captacao.get_by_text("Documentos desta captação")
        if await det_docs.count() > 0:
            await det_docs.click()
            await page.wait_for_timeout(1200)
            await page.screenshot(path="/home/ubuntu/captacao_08_documentos_anexos_captacao.png")
            print("Salvo: captacao_08_documentos_anexos_captacao.png")

        print("Fluxo completo de evidências executado com sucesso!")
        await browser.close()

asyncio.run(run())
