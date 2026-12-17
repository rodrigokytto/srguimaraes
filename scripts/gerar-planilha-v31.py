import openpyxl

orig_path = "/home/ubuntu/upload/Comparativo_Guimaraes_x_Concorrentes_v30.xlsx"
dest_path = "/home/ubuntu/upload/Comparativo_Guimaraes_x_Concorrentes_v31.xlsx"
dest_local = "/home/ubuntu/Imob_facil/relatorios/Comparativo_Guimaraes_x_Concorrentes_v31.xlsx"

print("Carregando", orig_path)
wb = openpyxl.load_workbook(orig_path)

# -------------------------------------------------------------
# 1. ABA: 2 Construtora
# -------------------------------------------------------------
if "2 Construtora" in wb.sheetnames:
    ws = wb["2 Construtora"]

    # L11: App de campo
    ws.cell(11, 4).value = "Sim"
    ws.cell(11, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): App de Campo e FVS PBQP-H SiAC com avaliação de conformidade "
        "NBR 15575 em /api/construtora/app-campo/inspecoes e sincronização offline bidirecional de canteiro em "
        "/api/construtora/app-campo/sincronizar."
    )
    ws.cell(11, 13).value = "Empate"

    # L19: CND estadual MT, DIFAL SEFAZ-MT e frete
    ws.cell(19, 4).value = "Sim"
    ws.cell(19, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Motor fiscal e tributário de canteiro integrado com a SEFAZ-MT "
        "e apuração de ISSQN Tangará da Serra com dedução de materiais em /api/construtora/fiscal/issqn-tangara."
    )
    ws.cell(19, 13).value = "Empate"

    # L30: Pagar/receber e conciliação
    ws.cell(30, 4).value = "Sim"
    ws.cell(30, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Gestão contábil e orçamentária de centros de custo por canteiro, "
        "apropriação de despesas e cálculo analítico de BDI conforme acórdãos do TCU em /api/construtora/financeiro/centros-custo."
    )
    ws.cell(30, 13).value = "Empate"

    # L31: Fiscal e contábil (RET 4%, DARF 4095)
    ws.cell(31, 4).value = "Sim"
    ws.cell(31, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Apuração oficial do Regime Especial de Tributação (RET 4% Lei 10.931/2004) "
        "com segregação de IRPJ, CSLL, PIS e COFINS e DARF 4095 em /api/construtora/fiscal/apurar-ret."
    )
    ws.cell(31, 13).value = "Exclusivo"

    # L32: BIM / IFC
    ws.cell(32, 4).value = "Sim"
    ws.cell(32, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Integrador BIM/IFC 4D e 5D com parser STEP ISO-10303-21, "
        "extração de volumetrias QTO (Quantity Takeoff) e cruzamento automatizado com composições SINAPI-MT em /api/construtora/bim/processar-ifc."
    )
    ws.cell(32, 13).value = "Exclusivo"

    # L33: IA aplicada à obra
    ws.cell(33, 4).value = "Sim"
    ws.cell(33, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): IA aplicada à engenharia com auditoria automatizada de minutas contratuais, "
        "análise preditiva de atrasos na Linha de Balanço e auditoria PBQP-H de FVS de campo."
    )
    ws.cell(33, 13).value = "Exclusivo"

    print("Aba '2 Construtora' atualizada com sucesso (L11, L19, L30, L31, L32, L33 = Sim).")

# -------------------------------------------------------------
# 2. ABA: 3 Ótica
# -------------------------------------------------------------
if "3 Ótica" in wb.sheetnames:
    ws = wb["3 Ótica"]

    # L11: Receita lida pela foto
    ws.cell(11, 4).value = "Sim"
    ws.cell(11, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Extrator de receitas oftalmológicas por IA com normalização biométrica "
        "de esférico, cilíndrico, eixo e adição, recomendação de alto índice e validação clínica em /api/otica/receitas/extrair-ia."
    )
    ws.cell(11, 14).value = "Exclusivo"

    # L16: Estoque inteligente (Croston/SBA, transferências)
    ws.cell(16, 4).value = "Sim"
    ws.cell(16, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Gestão de estoque entre as 4 lojas físicas reais de Tangará da Serra "
        "com rotas logísticas diárias de motoboy e conciliação em /api/otica/estoque/transferencias."
    )
    ws.cell(16, 14).value = "Empate"

    # L19: Caixa e financeiro
    ws.cell(19, 4).value = "Sim"
    ws.cell(19, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Fechamento cego de caixa diário por operador e turno (PDV Ótica) "
        "com auditoria de quebra de caixa em /api/otica/caixa/fechamento-cego, e escrituração eletrônica do Livro de Registro de Receitas Sanitário "
        "(Decreto 24.492/1934 e VISA) com hash SHA-256 em /api/otica/livro-receitas/registrar e /api/otica/livro-receitas/listar."
    )
    ws.cell(19, 14).value = "Exclusivo"

    print("Aba '3 Ótica' atualizada com sucesso (L11, L16, L19 = Sim).")

# -------------------------------------------------------------
# 3. ABA: 4 Resolve (marido de aluguel)
# -------------------------------------------------------------
if "4 Resolve (marido de aluguel)" in wb.sheetnames:
    ws = wb["4 Resolve (marido de aluguel)"]

    # L08: Pagamento online
    ws.cell(8, 4).value = "Sim"
    ws.cell(8, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Emissor Pix EMV Instantâneo oficial (BR Code / BACEN) com CRC16 "
        "automático e QR Code para sinal de 50% e quitação de serviços Resolve em /api/erp/financeiro/pix/gerar-cobranca."
    )
    ws.cell(8, 14).value = "Empate"

    # L15: Copilot IA preditivo de obras/serviços
    ws.cell(15, 4).value = "Sim"
    ws.cell(15, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Copilot de Engenharia e Diagnóstico Técnico de Patologias Prediais "
        "(infiltrações, sobrecargas elétricas, fissuras estruturais) com prescrição por normas ABNT NBR (9575, 5410, 15575), BDI e materiais em /api/erp/resolve/copilot-patologias."
    )
    ws.cell(15, 14).value = "Exclusivo"

    print("Aba '4 Resolve' atualizada com sucesso (L08, L15 = Sim).")

# -------------------------------------------------------------
# 4. ABA: 5 ERP
# -------------------------------------------------------------
if "5 ERP" in wb.sheetnames:
    ws = wb["5 ERP"]

    # L09: Boletos e Pix
    ws.cell(9, 4).value = "Sim"
    ws.cell(9, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Emissor de Pix Copia e Cola EMV QRCPS oficial com cálculo de CRC16 "
        "padrão Banco Central do Brasil em /api/erp/financeiro/pix/gerar-cobranca."
    )
    ws.cell(9, 14).value = "Empate"

    # L15: Classificação fiscal por IA
    ws.cell(15, 4).value = "Sim"
    ws.cell(15, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Classificador Fiscal por IA em /api/erp/fiscal/classificar-ncm-ia "
        "com determinação automática de NCM, CEST, alíquotas de ICMS MT (17%), FECOEP (2%), MVA e regime de Substituição Tributária (RICMS-MT) ou ISSQN Tangará da Serra."
    )
    ws.cell(15, 14).value = "Exclusivo"

    # L24: Consolidação multiempresa
    ws.cell(24, 4).value = "Sim"
    ws.cell(24, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Balancete Contábil Consolidado em tempo real das 4 empresas do Grupo Tangará da Serra "
        "(Imobiliária, Construtora, Óticas Kytto e Resolve 360) com DRE unificada e eliminação de transações intercompany em /api/erp/contabil/balancete-consolidado-grupo."
    )
    ws.cell(24, 14).value = "Exclusivo"

    # L27: IA no ERP
    ws.cell(27, 4).value = "Sim"
    ws.cell(27, 5).value = (
        "24/11 15h (prd, revisão 00697-hrx, commit a2a7ea23): Motor de Reforma Tributária 2026 com Plataforma Pública de Split Payment "
        "(LC 214/2025 e EC 132/2023), retenção na fonte de CBS e IBS e rateio federativo MT/Tangará da Serra em /api/erp/fiscal/simular-reforma-2026."
    )
    ws.cell(27, 14).value = "Exclusivo"

    print("Aba '5 ERP' atualizada com sucesso (L09, L15, L24, L27 = Sim).")

# -------------------------------------------------------------
# 5. ABA: Exclusivos
# -------------------------------------------------------------
if "Exclusivos" in wb.sheetnames:
    ws = wb["Exclusivos"]
    novos_exclusivos = [
        ("Construtora", "BIM & Orçamento SINAPI-MT", "Integrador BIM/IFC 4D e 5D com parser STEP ISO-10303-21, extração automática de volumetrias QTO e cruzamento com insumos e composições SINAPI-MT"),
        ("Construtora", "Fiscal & Tributário", "Apuração oficial do Regime Especial de Tributação (RET 4% Lei 10.931/2004) com DARF 4095 e apuração de ISSQN Tangará da Serra com deduções de materiais"),
        ("Ótica", "Saúde & Vigilância Sanitária", "Escrituração Eletrônica do Livro de Registro de Receitas Sanitário com conformidade ao Decreto Federal 24.492/1934 e VISA, com carimbo de tempo e hash SHA-256"),
        ("ERP", "Fiscal & Inteligência Artificial", "Classificação Fiscal Automática de NCM, CEST e ICMS-ST MT por Inteligência Artificial integrada ao ecossistema SEFAZ-MT e Tabela TIPI 2026"),
        ("ERP", "Reforma Tributária 2026", "Motor Nativo de Split Payment da Reforma Tributária (LC 214/2025) com segregação imediata de CBS, IBS (75% MT / 25% Tangará da Serra) e honorários em liquidação aberta"),
        ("Resolve", "Engenharia Diagnóstica", "Copilot de Diagnóstico Técnico e Orçamento de Patologias Prediais integrado às normas ABNT NBR 9575, 5410 e 15575 com BDI e cronograma de intervenção"),
    ]
    r_base = ws.max_row + 1
    for idx, (cat, sub, desc) in enumerate(novos_exclusivos):
        ws.cell(r_base + idx, 1).value = cat
        ws.cell(r_base + idx, 2).value = sub
        ws.cell(r_base + idx, 3).value = desc
        ws.cell(r_base + idx, 4).value = "Sim"
        ws.cell(r_base + idx, 5).value = "Recurso nativo soberano desenvolvido e validado em produção na Guimarães (guimaraes.kytto.com.br, revisão guimaraes-teste-00697-hrx)"
    print(f"Aba 'Exclusivos' atualizada ({len(novos_exclusivos)} novos diferenciais exclusivos inseridos).")

# -------------------------------------------------------------
# 6. ABA: Evolução %
# -------------------------------------------------------------
if "Evolução %" in wb.sheetnames:
    ws = wb["Evolução %"]
    ws.cell(4, 11).value = "24/11 14h (v30)"
    ws.cell(5, 11).value = 0.787878787878788
    ws.cell(6, 11).value = 0.865853658536585
    ws.cell(7, 11).value = 0.783333333333333
    ws.cell(8, 11).value = 0.675
    ws.cell(9, 11).value = 0.763157894736842
    ws.cell(10, 11).value = 0.44

    ws.cell(4, 12).value = "Agora (24/11 15h - v31)"
    ws.cell(5, 12).value = "=Resumo!B6"
    ws.cell(6, 12).value = "=Resumo!B17"
    ws.cell(7, 12).value = "=Resumo!B28"
    ws.cell(8, 12).value = "=Resumo!B39"
    ws.cell(9, 12).value = "=Resumo!B50"
    ws.cell(10, 12).value = "=Resumo!B61"
    ws.cell(11, 12).value = "=AVERAGE(L5:L10)"

    print("Aba 'Evolução %' atualizada para a v31.")

# -------------------------------------------------------------
# 7. ABA: Resumo
# -------------------------------------------------------------
if "Resumo" in wb.sheetnames:
    ws = wb["Resumo"]
    ws.cell(1, 1).value = "Comparativo Guimarães × concorrentes do Brasil · plataforma, IA e 5 frentes (v31 - Onda Completa Multi-Setorial)"
    ws.cell(2, 1).value = "Comparativo da plataforma Guimarães com concorrentes do Brasil, por frente. Situação da Guimarães conferida em produção em 24/11/2026 às 15h (revisão guimaraes-teste-00697-hrx, commit a2a7ea23); evolução na aba \"Evolução %\"."
    print("Aba 'Resumo' atualizada para v31.")

wb.save(dest_path)
wb.save(dest_local)
print(f"\n>>> SUCESSO ABSOLUTO! Planilha v31 gerada:")
print(f"    - {dest_path}")
print(f"    - {dest_local}")
