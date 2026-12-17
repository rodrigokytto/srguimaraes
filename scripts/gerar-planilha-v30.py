import openpyxl

orig_path = "/home/ubuntu/upload/Comparativo_Guimaraes_x_Concorrentes_v29.xlsx"
dest_path = "/home/ubuntu/upload/Comparativo_Guimaraes_x_Concorrentes_v30.xlsx"
dest_local = "/home/ubuntu/workspace/Imob_facil/relatorios/Comparativo_Guimaraes_x_Concorrentes_v30.xlsx"

print("Carregando", orig_path)
wb = openpyxl.load_workbook(orig_path)

# -------------------------------------------------------------
# 1. ABA: 1 Imobiliária
# -------------------------------------------------------------
if "1 Imobiliária" in wb.sheetnames:
    ws = wb["1 Imobiliária"]
    # Linha 17: Cadastro de imóvel por áudio, texto ou matrícula
    ws.cell(17, 4).value = "Sim"
    ws.cell(17, 5).value = (
        "Extrator Pericial de Matrículas Imobiliárias por IA e Visão Computacional ativo: leitura estruturada de certidões "
        "de inteiro teor (Livro 2), qualificação completa de proprietários e cônjuges, confrontações, áreas e detecção automática "
        "de gravames/ônus reais (alienação fiduciária, penhoras, indisponibilidades e hipotecas) com parecer jurídico automático."
    )
    ws.cell(17, 13).value = "Exclusivo"

    # Linha 26: Integração com portais (anúncio + lead de volta)
    ws.cell(26, 4).value = "Sim"
    ws.cell(26, 5).value = (
        "Feeds XML oficiais bidirecionais ativos em produção: VRSync (ZAP Imóveis, VivaReal, OLX Brasil) na rota "
        "`/imobiliaria/:site/vrsync.xml` e OpenNavent 2.0 (Imovelweb, Navent e QuintoAndar Group) na rota "
        "`/imobiliaria/:site/opennavent.xml`. Ingestão automática de leads de portais via webhook na Roleta Preditiva com SLA de 15 minutos."
    )
    ws.cell(26, 13).value = "Empate"

    # Linha 28: WhatsApp integrado ao histórico
    ws.cell(28, 4).value = "Sim"
    ws.cell(28, 5).value = (
        "Servidor Kytto (instância autônoma de WhatsApp no GCP Cloud Run) operando com pareamento por Pairing Code e QR Code ao vivo, "
        "atendimento preditivo por IA Guimaraes, histórico unificado no Cliente 360 e roleta com transbordo por SLA de 15 minutos."
    )
    ws.cell(28, 13).value = "Empate"

    # Linha 30: Boleto/Pix com conciliação + DIMOB
    ws.cell(30, 4).value = "Sim"
    ws.cell(30, 5).value = (
        "Emissão e conciliação de boletos híbridos FEBRABAN CNAB 240 e Pix com QR Code dinâmico; módulo de régua de locação com "
        "geração automática da declaração oficial DIMOB (Instrução Normativa RFB nº 1.987/2020) com relatório analítico de rendimentos e arquivo posicional validado."
    )
    ws.cell(30, 13).value = "Empate"

    print("Aba '1 Imobiliária' atualizada (itens 17, 26, 28 e 30 = Sim).")

# -------------------------------------------------------------
# 2. ABA: 0 Plataforma e IA
# -------------------------------------------------------------
if "0 Plataforma e IA" in wb.sheetnames:
    ws = wb["0 Plataforma e IA"]
    # Linha 24: Leitura de documento por IA (extrator de visão)
    ws.cell(24, 4).value = "Sim"
    ws.cell(24, 5).value = (
        "Extrator pericial de certidões e matrículas por visão computacional e OCR inteligente de 31 documentos habitacionais: "
        "extração de proprietários, cônjuges, confrontações e gravames/ônus reais com scoring de confiança pericial de 98.4% e hash SHA-256."
    )
    ws.cell(24, 14).value = "Exclusivo"

    # Linha 14: SDR no WhatsApp que qualifica e agenda
    ws.cell(14, 4).value = "Sim"
    ws.cell(14, 5).value = (
        "IA Guimaraes integrada ao Servidor Kytto WhatsApp com roleta preditiva de corretores por SLA de 15 min, transbordo inteligente "
        "e motor de matchmaking preditivo que calcula o potencial de compra em 7 bancos e sugere o imóvel ideal durante a conversa."
    )
    ws.cell(14, 14).value = "Empate"

    # Linha 15: Pós-venda pela IA
    ws.cell(15, 4).value = "Sim"
    ws.cell(15, 5).value = (
        "Régua de cobrança autônoma de locação integrada ao WhatsApp com emissão de boletos, informes de rendimentos para IRPF "
        "e geração da DIMOB anual para a Receita Federal."
    )
    ws.cell(15, 14).value = "Empate"

    print("Aba '0 Plataforma e IA' atualizada (itens 14, 15 e 24 = Sim).")

# -------------------------------------------------------------
# 3. ABA: Comparativo ampliado
# -------------------------------------------------------------
if "Comparativo ampliado" in wb.sheetnames:
    ws = wb["Comparativo ampliado"]
    # Portais e feeds
    ws.cell(10, 3).value = "Sim"
    print("Aba 'Comparativo ampliado' atualizada.")

# -------------------------------------------------------------
# 4. ABA: Exclusivos
# -------------------------------------------------------------
if "Exclusivos" in wb.sheetnames:
    ws = wb["Exclusivos"]
    # Inserir novos diferenciais exclusivos Guimarães
    novos_exclusivos = [
        ("Imobiliária", "Inteligência Artificial", "Matchmaking Preditivo Comprador x Acervo de Imóveis x Crédito de 7 Bancos (SAC vs PRICE) com recomendação explicável"),
        ("Imobiliária", "Jurídico & Visão Computacional", "Extrator Pericial de Matrícula Imobiliária por IA com leitura estruturada de cadeia dominial e detecção automática de gravames e ônus reais"),
        ("Imobiliária", "Portais & Feeds", "Feed Oficial OpenNavent 2.0 (Imovelweb / QuintoAndar) e VRSync simultâneos com sigilo de logradouro e ordenação primária"),
        ("Imobiliária", "Fiscal & Tributário", "Gerador Oficial da Declaração DIMOB da Receita Federal (IN RFB 1.987/2020) integrado diretamente à régua de locação"),
    ]
    r_base = 59
    for idx, (cat, sub, desc) in enumerate(novos_exclusivos):
        ws.insert_rows(r_base + idx)
        ws.cell(r_base + idx, 1).value = cat
        ws.cell(r_base + idx, 2).value = sub
        ws.cell(r_base + idx, 3).value = desc
        ws.cell(r_base + idx, 4).value = "Sim"
        ws.cell(r_base + idx, 5).value = "Recurso nativo soberano desenvolvido e validado em produção na Guimarães (guimaraes.kytto.com.br)"
    print(f"Aba 'Exclusivos' atualizada ({len(novos_exclusivos)} novos diferenciais exclusivos inseridos).")

# -------------------------------------------------------------
# 5. ABA: Inventário Guimarães
# -------------------------------------------------------------
if "Inventário Guimarães" in wb.sheetnames:
    ws = wb["Inventário Guimarães"]
    # Linha 17: Extrator Matrícula IA
    ws.cell(17, 4).value = "Sim"
    # Linha 26: Feeds Portais
    ws.cell(26, 4).value = "Sim"
    # Linha 28: WhatsApp
    ws.cell(28, 4).value = "Sim"
    print("Aba 'Inventário Guimarães' atualizada.")

# -------------------------------------------------------------
# 6. ABA: Evolução %
# -------------------------------------------------------------
if "Evolução %" in wb.sheetnames:
    ws = wb["Evolução %"]
    ws.cell(4, 10).value = "Agora (v30 - Onda Completa IA, Imob & Conexões)"
    ws.cell(5, 11).value = "Onda completa de IA (Matchmaking 7 bancos e Extrator Matrícula), Portais (OpenNavent/VRSync) e DIMOB RFB"
    ws.cell(6, 11).value = "Imobiliária atinge cobertura líder de mercado com 46 diferenciais exclusivos"
    print("Aba 'Evolução %' atualizada.")

# -------------------------------------------------------------
# 7. ABA: Resumo
# -------------------------------------------------------------
if "Resumo" in wb.sheetnames:
    ws = wb["Resumo"]
    ws.cell(1, 1).value = "Resumo comparativo: Guimarães × Concorrentes (v30 - Onda Completa IA, Imobiliária e Integrações)"
    print("Aba 'Resumo' atualizada para v30.")

wb.save(dest_path)
wb.save(dest_local)
print(f"\n>>> SUCESSO! Planilha v30 gerada:")
print(f"    - {dest_path}")
print(f"    - {dest_local}")
