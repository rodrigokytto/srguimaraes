import asyncio
import os
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"]
        )
        context = await browser.new_context(viewport={"width": 1400, "height": 900})
        page = await context.new_page()

        print("Navegando para http://127.0.0.1:4173/loja-resolve...")
        await page.goto("http://127.0.0.1:4173/loja-resolve", wait_until="domcontentloaded")
        await page.wait_for_timeout(3000)

        # Clica no botão de agendar de um dos serviços em destaque
        print("Abrindo modal de agendamento...")
        # Procura botões com texto 'Agendar' ou 'Agendar Agora'
        botoes_agendar = await page.query_selector_all("button:has-text('Agendar')")
        print(f"Encontrados {len(botoes_agendar)} botões de agendamento.")
        if botoes_agendar:
            await botoes_agendar[0].click()
        else:
            # Fallback: clica no primeiro botão do simulador ou sacola
            btn = await page.query_selector("button:has-text('Solicitar Agora')")
            if btn:
                await btn.click()

        await page.wait_for_timeout(1000)

        # Deve estar no Passo 1. Clica em "Continuar: Informar Endereço →"
        print("Avançando para Etapa 2: Localização do Atendimento...")
        btn_passo2 = page.locator("button:has-text('Continuar: Informar Endereço')")
        await btn_passo2.wait_for(state="visible", timeout=5000)
        await btn_passo2.click()

        await page.wait_for_timeout(1000)

        # Captura screenshot da Etapa 2 com a 1ª Linha sendo o CEP
        os.makedirs("/home/ubuntu/upload", exist_ok=True)
        screenshot_etapa2 = "/home/ubuntu/upload/etapa2_cep_primeira_linha.png"
        await page.screenshot(path=screenshot_etapa2)
        print(f"Screenshot Etapa 2 salva em: {screenshot_etapa2}")

        # Verifica opções do select de CEPs
        select_cep = page.locator("select >> option")
        count_ceps = await select_cep.count()
        print(f"Total de opções no seletor de CEPs de Tangará da Serra: {count_ceps}")

        # Testa seleção de um CEP específico (ex: 78300-130 - Jardim Europa)
        print("Testando seleção do CEP 78300-130 (Jardim Europa)...")
        # Encontra o select de CEP que tem a opção 78300-130
        select_elem = page.locator("select:has(option[value='78300-130'])")
        await select_elem.select_option("78300-130")
        await page.wait_for_timeout(500)

        screenshot_cep_selecionado = "/home/ubuntu/upload/etapa2_cep_jardim_europa.png"
        await page.screenshot(path=screenshot_cep_selecionado)
        print(f"Screenshot com Jardim Europa selecionado salva em: {screenshot_cep_selecionado}")

        # Preenche endereço selecionando o campo de rua dentro da Etapa 2
        input_endereco = page.locator("div:has-text('Rua / Avenida e Número') > input")
        await input_endereco.fill("Rua Paris, 150")

        # Clica em "Continuar: Escolher Horário →"
        btn_passo3 = page.locator("button:has-text('Continuar: Escolher Horário')")
        await btn_passo3.click()
        await page.wait_for_timeout(800)

        # Clica em "Continuar: Identificação & Pagamento →"
        btn_passo4 = page.locator("button:has-text('Continuar: Identificação')")
        await btn_passo4.click()
        await page.wait_for_timeout(800)

        # Preenche nome e telefone
        input_nome = page.locator("div:has-text('Seu Nome Completo') > input")
        await input_nome.fill("Rodrigo Silva (Tangará)")
        input_tel = page.locator("div:has-text('WhatsApp (com DDD)') > input")
        await input_tel.fill("(65) 99888-7766")

        # Clica em "Confirmar Agendamento Autônomo"
        btn_confirmar = page.locator("button:has-text('Confirmar Agendamento Autônomo')")
        await btn_confirmar.click()
        await page.wait_for_timeout(1500)

        screenshot_etapa5 = "/home/ubuntu/upload/etapa5_conclusao_com_cep.png"
        await page.screenshot(path=screenshot_etapa5)
        print(f"Screenshot da confirmação final com CEP salva em: {screenshot_etapa5}")

        await browser.close()
        print("Teste concluído com sucesso!")

if __name__ == "__main__":
    asyncio.run(main())
