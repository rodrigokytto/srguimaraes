#!/usr/bin/env python3
"""
Consolidação do Catálogo Completo de Materiais e Insumos da Construção Civil
Guimarães Construtora & Engenharia — Tangará da Serra / Mato Grosso & Brasil

Unifica a base nacional (18.780 itens) com a base regional MT (7.675 itens),
incorporando os campos da Reforma Tributária (RTC Receita Federal - LC 214/2025):
- CBS (0,9% teste 2026 / 8,8% plena)
- IBS Estadual MT (0,075% teste / 13,275% plena)
- IBS Municipal Tangará da Serra (0,025% teste / 4,425% plena)
- Total IBS (0,1% teste / 17,7% plena)
- Classificação Tributária cClassTrib oficial RFB
- Crédito de Construção Civil apropriável (Art. 295 LC 214/2025)
- Split Payment Fisco/Fornecedor
"""

import json
import os
import csv

BASE_BR = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-brasil.json"
BASE_MT = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json"
OUT_COMPLETO_JSON = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-completo.json"
OUT_COMPLETO_CSV = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-completo.csv"
OUT_MOD_CONSTRUTORA_JSON = "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-brasil.json"
OUT_PUBLIC_BR_JSON = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-brasil.json"
OUT_PUBLIC_MT_JSON = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json"
OUT_MOD_CONSTRUTORA_MT_JSON = "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-mt.json"

def determinar_cclass_trib(ncm, tipo):
    """Determina a classificação tributária cClassTrib (Portaria Cotec 342/2026 / RTC)"""
    if tipo == "servico":
        return "02.01.01" # Serviços de Construção Civil / Engenharia
    
    ncm_limpo = str(ncm or "").replace(".", "").strip()
    if ncm_limpo.startswith("2523") or ncm_limpo.startswith("3824"):
        return "01.01.10" # Cimento e Argamassas
    elif ncm_limpo.startswith("7214") or ncm_limpo.startswith("7308"):
        return "01.01.20" # Aço e Estruturas Metálicas
    elif ncm_limpo.startswith("3917") or ncm_limpo.startswith("6910"):
        return "01.01.30" # Tubos, Conexões e Louças
    elif ncm_limpo.startswith("8544") or ncm_limpo.startswith("8536"):
        return "01.01.40" # Elétrica e Cabos
    elif ncm_limpo.startswith("6907"):
        return "01.01.50" # Pisos Cerâmicos e Porcelanatos
    elif ncm_limpo.startswith("3209") or ncm_limpo.startswith("3214"):
        return "01.01.60" # Tintas e Revestimentos
    elif ncm_limpo.startswith("6807") or ncm_limpo.startswith("2714"):
        return "01.01.70" # Impermeabilizantes e Asfaltos
    elif ncm_limpo.startswith("2505") or ncm_limpo.startswith("2517"):
        return "01.01.80" # Areia, Brita e Agregados
    elif ncm_limpo.startswith("4407") or ncm_limpo.startswith("4418"):
        return "01.01.90" # Madeiras e Esquadrias
    return "01.01.01" # Mercadoria Geral Construção Civil

def enriquecer_item(item, origem_preferida="BR"):
    """Adiciona campos de Reforma Tributária oficiais ao insumo"""
    tipo = item.get("tipo", "material")
    ncm = item.get("ncm", "0000.00.00")
    cclass = determinar_cclass_trib(ncm, tipo)
    
    # Preço em centavos
    preco = item.get("precoReferenciaCentavos") or item.get("precoNaoDesoneradoCentavos") or 1000
    
    # Alíquotas RTC Oficiais
    # Teste 2026
    cbs_teste = 0.9
    ibs_est_teste = 0.075
    ibs_mun_teste = 0.025
    ibs_total_teste = 0.1
    
    # Plena 2033
    cbs_plena = 8.8
    ibs_est_plena = 13.275
    ibs_mun_plena = 4.425
    ibs_total_plena = 17.7
    
    item["aliquotaCbsTeste2026"] = cbs_teste
    item["aliquotaIbsEstadualTeste2026"] = ibs_est_teste
    item["aliquotaIbsMunicipalTeste2026"] = ibs_mun_teste
    item["aliquotaTotalIbsTeste2026"] = ibs_total_teste
    
    item["aliquotaCbsPlena2033"] = cbs_plena
    item["aliquotaIbsEstadualPlena2033"] = ibs_est_plena
    item["aliquotaIbsMunicipalPlena2033"] = ibs_mun_plena
    item["aliquotaTotalIbsPlena2033"] = ibs_total_plena
    
    item["cClassTrib"] = cclass
    item["creditoIbsCbsApropriavel"] = True # Art. 295 LC 214/2025 para insumos de obras
    item["percentualCreditoApropriavel"] = 100.0
    item["reformaTributariaRegime"] = "Regime Regular RTC (LC 214/2025 & Portaria Cotec 342/2026)"
    item["repositorioOficialRfb"] = "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular"
    
    if "aliquotaIcmsMt" not in item:
        item["aliquotaIcmsMt"] = 17.0
    if "fethabAplicavel" not in item:
        ncm_limpo = str(ncm or "").replace(".", "")
        item["fethabAplicavel"] = ncm_limpo.startswith("2505") or ncm_limpo.startswith("2517") or ncm_limpo.startswith("4407")
    
    if "ufReferencia" not in item:
        item["ufReferencia"] = "MT" if origem_preferida == "MT" else "BR"

    return item

def executar_consolidacao():
    print("Iniciando consolidação de catálogo de materiais...")
    
    with open(BASE_BR, "r", encoding="utf-8") as f:
        br_itens = json.load(f)
    print(f"Lidos {len(br_itens)} itens de {BASE_BR}")
    
    with open(BASE_MT, "r", encoding="utf-8") as f:
        mt_itens = json.load(f)
    print(f"Lidos {len(mt_itens)} itens de {BASE_MT}")
    
    mapa_unificado = {}
    
    # Primeiro carrega BR
    for item in br_itens:
        chave = item.get("codigo") or item.get("id") or item.get("codigoCaixa")
        if chave:
            item_enriquecido = enriquecer_item(item, origem_preferida="BR")
            mapa_unificado[chave] = item_enriquecido
            
    # Depois mescla com MT (priorizando preços e regras de MT quando existirem para o mesmo código)
    for item in mt_itens:
        chave = item.get("codigo") or item.get("id") or item.get("codigoCaixa")
        if chave:
            if chave in mapa_unificado:
                # Atualiza com campos de MT específicos
                mapa_unificado[chave]["precoReferenciaCentavosMt"] = item.get("precoReferenciaCentavos")
                mapa_unificado[chave]["aliquotaIcmsMt"] = item.get("aliquotaIcmsMt", 17)
                mapa_unificado[chave]["fethabAplicavel"] = item.get("fethabAplicavel", False)
                if item.get("marcasHomologadas"):
                    # Unifica marcas
                    marcas = list(dict.fromkeys(mapa_unificado[chave].get("marcasHomologadas", []) + item.get("marcasHomologadas", [])))
                    mapa_unificado[chave]["marcasHomologadas"] = marcas
            else:
                item_enriquecido = enriquecer_item(item, origem_preferida="MT")
                mapa_unificado[chave] = item_enriquecido
                
    lista_consolidada = list(mapa_unificado.values())
    # Ordenar por categoria e descrição
    lista_consolidada.sort(key=lambda x: (x.get("categoria", ""), x.get("descricao", "")))
    
    total = len(lista_consolidada)
    print(f"Total unificado consolidado: {total} itens!")
    
    # Salvar nos destinos
    destinos_json = [
        OUT_COMPLETO_JSON,
        OUT_PUBLIC_BR_JSON,
        OUT_PUBLIC_MT_JSON,
        OUT_MOD_CONSTRUTORA_JSON,
        OUT_MOD_CONSTRUTORA_MT_JSON
    ]
    
    for dest in destinos_json:
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "w", encoding="utf-8") as f:
            json.dump(lista_consolidada, f, ensure_ascii=False, indent=2)
        print(f"Gravado: {dest} ({total} itens)")
        
    # Exportar CSV de carga completa
    colunas_csv = [
        "codigo", "tipo", "categoria", "descricao", "unidade", 
        "precoReferenciaReais", "ncm", "cest", "aliquotaIcmsMt", "sujeitoIcmsSt",
        "fethabAplicavel", "cClassTrib", "aliquotaCbsTeste2026", "aliquotaTotalIbsTeste2026",
        "creditoIbsCbsApropriavel", "marcaSugerida", "marcasHomologadas", "especificacaoTecnica"
    ]
    
    with open(OUT_COMPLETO_CSV, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, delimiter=";")
        writer.writerow(colunas_csv)
        for it in lista_consolidada:
            preco_reais = round((it.get("precoReferenciaCentavos", 0) / 100), 2)
            marcas_str = ", ".join(it.get("marcasHomologadas", []))
            writer.writerow([
                it.get("codigo", ""),
                it.get("tipo", "material"),
                it.get("categoria", ""),
                it.get("descricao", ""),
                it.get("unidade", ""),
                f"{preco_reais:.2f}".replace(".", ","),
                it.get("ncm", ""),
                it.get("cest", ""),
                it.get("aliquotaIcmsMt", 17),
                "SIM" if it.get("sujeitoIcmsSt") else "NÃO",
                "SIM" if it.get("fethabAplicavel") else "NÃO",
                it.get("cClassTrib", "01.01.01"),
                f"{it.get('aliquotaCbsTeste2026', 0.9):.2f}%",
                f"{it.get('aliquotaTotalIbsTeste2026', 0.1):.2f}%",
                "SIM (Art. 295)",
                it.get("marcaSugerida", ""),
                marcas_str,
                it.get("especificacaoTecnica", "")
            ])
    print(f"Gravado CSV completo: {OUT_COMPLETO_CSV}")

if __name__ == "__main__":
    executar_consolidacao()
