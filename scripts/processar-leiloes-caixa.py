#!/usr/bin/env python3
"""
Processador e Indexador de Leilões e Imóveis Retomados da Caixa Econômica Federal em Mato Grosso.
- Faz parse do CSV oficial da Caixa (ISO-8859-1).
- Extrai áreas privativas, totais e de terreno, quartos e vagas.
- Classifica por modalidade (Venda Direta Online, Leilão SFI, Venda Online).
- Destaca oportunidades em Tangará da Serra e principais polos de MT.
- Gera 'apps/site-imobiliaria/src/plataforma/leiloes-caixa-mt.json'.
- Gera relatório executivo 'docs/relatorio-leiloes-caixa-mt.md'.
"""

import csv
import json
import os
import re
from datetime import datetime

PATH_CSV = "/home/ubuntu/workspace/Imob_facil/packages/mod-leiloes/dados/amostra-caixa-MT.csv"
PATH_OUTPUT_JSON = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/leiloes-caixa-mt.json"
PATH_RELATORIO = "/home/ubuntu/workspace/Imob_facil/docs/relatorio-leiloes-caixa-mt.md"

def limpar_numero(s):
    if not s:
        return 0.0
    s = s.strip().replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0

def extrair_detalhes_descricao(desc):
    area_priv = 0.0
    area_total = 0.0
    area_terreno = 0.0
    quartos = 0
    vagas = 0

    m_priv = re.search(r'([\d\.]+)\s+de\s+[aá]rea\s+privativa', desc, re.I)
    if m_priv:
        area_priv = float(m_priv.group(1))

    m_tot = re.search(r'([\d\.]+)\s+de\s+[aá]rea\s+total', desc, re.I)
    if m_tot:
        area_total = float(m_tot.group(1))

    m_terr = re.search(r'([\d\.]+)\s+de\s+[aá]rea\s+do\s+terreno', desc, re.I)
    if m_terr:
        area_terreno = float(m_terr.group(1))

    m_qto = re.search(r'(\d+)\s+qto\(s\)', desc, re.I)
    if m_qto:
        quartos = int(m_qto.group(1))

    m_vaga = re.search(r'(\d+)\s+vaga\(s\)', desc, re.I)
    if m_vaga:
        vagas = int(m_vaga.group(1))

    tipo = "outro"
    desc_l = desc.lower()
    if desc_l.startswith("casa") or "sobrado" in desc_l:
        tipo = "casa"
    elif desc_l.startswith("apartamento") or "apto" in desc_l:
        tipo = "apartamento"
    elif desc_l.startswith("terreno") or "lote" in desc_l:
        tipo = "terreno"
    elif "galp" in desc_l or "barrac" in desc_l:
        tipo = "comercial"

    area_relevante = area_priv if area_priv > 0 else (area_total if area_total > 0 else area_terreno)

    return {
        "tipo": tipo,
        "area_privativa": area_priv,
        "area_total": area_total,
        "area_terreno": area_terreno,
        "area_relevante": area_relevante,
        "quartos": quartos,
        "vagas": vagas
    }

def processar_csv():
    imoveis = []
    erros = 0
    data_geracao = "20/10/2026"

    with open(PATH_CSV, "r", encoding="latin1") as f:
        linhas = f.readlines()

    for idx, l in enumerate(linhas):
        if "Data de gera" in l:
            m = re.search(r'Data de gera[^:]*:\s*;\s*([\d/]+)', l)
            if m:
                data_geracao = m.group(1)
            continue
        if "do im" in l.lower() or "desconto" in l.lower() or not l.strip():
            continue

        cols = [c.strip() for c in l.split(";")]
        if len(cols) < 12:
            erros += 1
            continue

        cod = cols[0]
        uf = cols[1]
        cidade = cols[2].title()
        bairro = cols[3].title()
        endereco = cols[4]
        preco = limpar_numero(cols[5])
        avaliacao = limpar_numero(cols[6])
        try:
            desconto_pct = float(cols[7]) if cols[7] else 0.0
        except ValueError:
            desconto_pct = 0.0

        financiamento = cols[8].lower().startswith("sim")
        descricao = cols[9]
        modalidade = cols[10]
        link = cols[11]

        if not cod or preco <= 0:
            continue

        detalhes = extrair_detalhes_descricao(descricao)

        preco_m2 = round(preco / detalhes["area_relevante"], 2) if detalhes["area_relevante"] > 0 else 0.0
        avaliacao_m2 = round(avaliacao / detalhes["area_relevante"], 2) if detalhes["area_relevante"] > 0 and avaliacao > 0 else 0.0

        score = min(60, desconto_pct * 1.2) + (20 if financiamento else 5) + (20 if detalhes["tipo"] in ["casa", "apartamento"] else 10)

        imoveis.append({
            "codigo": cod,
            "uf": uf,
            "cidade": cidade,
            "bairro": bairro,
            "endereco": endereco,
            "tipo": detalhes["tipo"],
            "preco": preco,
            "avaliacao": avaliacao,
            "desconto_pct": round(desconto_pct, 2),
            "economia_reais": round(avaliacao - preco, 2) if avaliacao > preco else 0.0,
            "aceita_financiamento": financiamento,
            "area_privativa": detalhes["area_privativa"],
            "area_total": detalhes["area_total"],
            "area_terreno": detalhes["area_terreno"],
            "area_relevante": detalhes["area_relevante"],
            "preco_m2": preco_m2,
            "avaliacao_m2": avaliacao_m2,
            "quartos": detalhes["quartos"],
            "vagas": detalhes["vagas"],
            "modalidade": modalidade,
            "link": link,
            "score_leilao": round(score, 1),
            "descricao_completa": descricao
        })

    imoveis.sort(key=lambda x: x["desconto_pct"], reverse=True)
    return imoveis, data_geracao

def gerar_relatorio_leiloes(imoveis, data_geracao):
    os.makedirs(os.path.dirname(PATH_RELATORIO), exist_ok=True)
    
    tga = [i for i in imoveis if "tangará" in i["cidade"].lower() or "tangara" in i["cidade"].lower()]
    com_financiamento = [i for i in imoveis if i["aceita_financiamento"]]
    super_descontos = [i for i in imoveis if i["desconto_pct"] >= 40.0]

    with open(PATH_RELATORIO, "w", encoding="utf-8") as f:
        f.write("# Radar Executivo de Leilões e Retomados Caixa Econômica Federal (Mato Grosso)\n\n")
        f.write(f"**Data da Coleta/Base Oficial:** {data_geracao}\n")
        f.write(f"**Total de Imóveis Mapeados no Estado:** {len(imoveis)}\n")
        f.write(f"**Imóveis com Financiamento Caixa Aceito:** {len(com_financiamento)} ({round(len(com_financiamento)/len(imoveis)*100, 1)}%)\n")
        f.write(f"**Imóveis com Deságio Superior a 40%:** {len(super_descontos)}\n\n")

        if tga:
            f.write("## 1. Destaque Especial: Imóveis em Tangará da Serra (MT)\n\n")
            f.write("| Código | Bairro | Tipo | Preço Caixa | Avaliação Oficial | Desconto | Financiamento | Área | Link Oficial |\n")
            f.write("| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n")
            for t in tga:
                fin_txt = "Sim" if t["aceita_financiamento"] else "Não"
                f.write(f"| `{t['codigo']}` | {t['bairro']} | {t['tipo']} | R$ {t['preco']:,.2f} | R$ {t['avaliacao']:,.2f} | **-{t['desconto_pct']}%** | {fin_txt} | {t['area_relevante']} m² | [Acessar Caixa]({t['link']}) |\n")
            f.write("\n")

        f.write("## 2. Top 15 Maiores Descontos do Estado de Mato Grosso\n\n")
        f.write("| Score | Cidade | Bairro | Tipo | Preço Caixa | Avaliação Oficial | Desconto | Economia | Financiamento |\n")
        f.write("| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n")
        for im in imoveis[:15]:
            fin_txt = "Sim" if im["aceita_financiamento"] else "Não"
            f.write(f"| **{im['score_leilao']}** | {im['cidade']} | {im['bairro']} | {im['tipo']} | R$ {im['preco']:,.2f} | R$ {im['avaliacao']:,.2f} | **-{im['desconto_pct']}%** | R$ {im['economia_reais']:,.2f} | {fin_txt} |\n")

        f.write("\n## 3. Resumo por Modalidade de Aquisição\n\n")
        mod_cont = {}
        for im in imoveis:
            m = im["modalidade"]
            mod_cont[m] = mod_cont.get(m, 0) + 1
        for m, q in sorted(mod_cont.items(), key=lambda x: x[1], reverse=True):
            f.write(f"- **{m}:** {q} imóveis ({round(q/len(imoveis)*100, 1)}%)\n")

def main():
    print("=== PROCESSANDO RADAR DE LEILÕES CAIXA EM MATO GROSSO ===")
    imoveis, data_geracao = processar_csv()
    print(f"Total de imóveis parseados: {len(imoveis)} (Data base: {data_geracao})")

    resultado = {
        "atualizadoEm": datetime.utcnow().isoformat() + "Z",
        "dataBaseCaixa": data_geracao,
        "totalImoveis": len(imoveis),
        "totalTangaraDaSerra": len([i for i in imoveis if "tangara" in i["cidade"].lower() or "tangará" in i["cidade"].lower()]),
        "totalComFinanciamento": len([i for i in imoveis if i["aceita_financiamento"]]),
        "imoveis": imoveis
    }
    with open(PATH_OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(resultado, f, ensure_ascii=False, indent=2)
    print(f"JSON exportado com sucesso para {PATH_OUTPUT_JSON}")

    gerar_relatorio_leiloes(imoveis, data_geracao)
    print(f"Relatório executivo gerado em {PATH_RELATORIO}")

if __name__ == "__main__":
    main()
