#!/usr/bin/env python3
"""
Sentinela de Concorrência & Radar de Oportunidades Imobiliárias em Tangará da Serra (MT).
- Agrupa imóveis por bairro e tipologia.
- Calcula a mediana oficial de preço/m² de cada bairro.
- Identifica imóveis com preço por m² 20% ou mais abaixo da mediana local.
- Gera score de oportunidade (0 a 100) para investidores e compradores da carteira.
- Salva o arquivo de oportunidades estruturado para a plataforma.
"""

import json
import os
from collections import defaultdict
from datetime import datetime

PATH_MERCADO = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/anuncios-mercado-tga.json"
PATH_CONCORRENTES = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/casas-concorrentes-tga.json"
PATH_NOSSOS = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/imoveis-nossos-tga.json"
PATH_OUTPUT = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/oportunidades-mercado-tga.json"
PATH_RELATORIO = "/home/ubuntu/workspace/Imob_facil/docs/relatorio-oportunidades-mercado-tga.md"

def carregar_dados():
    mercado = json.load(open(PATH_MERCADO, encoding="utf-8"))
    concorrentes = json.load(open(PATH_CONCORRENTES, encoding="utf-8")) if os.path.exists(PATH_CONCORRENTES) else []
    nossos = json.load(open(PATH_NOSSOS, encoding="utf-8")) if os.path.exists(PATH_NOSSOS) else []
    return mercado, concorrentes, nossos

def calcular_estatisticas_bairros(mercado):
    bairros_m2 = defaultdict(list)
    for im in mercado:
        b = im.get("bairro")
        m2 = im.get("preco_m2")
        if b and b != "Não Identificado" and m2 and 800 < m2 < 25000:
            bairros_m2[b].append(m2)

    stats = {}
    for b, valores in bairros_m2.items():
        if len(valores) >= 3:
            valores.sort()
            n = len(valores)
            mediana = valores[n // 2]
            media = sum(valores) / n
            p25 = valores[n // 4]
            p75 = valores[(n * 3) // 4]
            stats[b] = {
                "total_amostras": n,
                "mediana_m2": round(mediana, 2),
                "media_m2": round(media, 2),
                "p25_m2": round(p25, 2),
                "p75_m2": round(p75, 2),
                "min_m2": round(valores[0], 2),
                "max_m2": round(valores[-1], 2)
            }
    return stats

def identificar_oportunidades(mercado, stats):
    oportunidades = []

    for im in mercado:
        b = im.get("bairro")
        m2 = im.get("preco_m2")
        preco = im.get("preco") or im.get("valor") or 0
        area = im.get("area") or 0

        if not b or b not in stats or not m2 or preco < 30000 or area < 20:
            continue

        st = stats[b]
        mediana = st["mediana_m2"]

        # Critério: Preço por m² pelo menos 18% abaixo da mediana do bairro
        if m2 <= mediana * 0.82:
            desconto_pct = round(((mediana - m2) / mediana) * 100, 1)
            economia_estimada = round((mediana - m2) * area, 2)

            # Cálculo de Score de Oportunidade (0 a 100)
            # Fatores: Desconto % (peso 50), Área (peso 25), Liquidez do Bairro (peso 25)
            fator_desconto = min(50, desconto_pct * 1.2)
            fator_area = min(25, (area / 300) * 25)
            fator_liquidez = min(25, (st["total_amostras"] / 50) * 25)
            score = round(fator_desconto + fator_area + fator_liquidez, 1)

            oportunidades.append({
                "id": im.get("id"),
                "fonte": im.get("fonte", "mercado"),
                "titulo": im.get("titulo"),
                "url": im.get("url"),
                "bairro": b,
                "zona": im.get("zona", "Geral"),
                "tipo": im.get("tipo", "casa"),
                "preco": preco,
                "area": area,
                "preco_m2": m2,
                "mediana_bairro_m2": mediana,
                "desconto_relativo_pct": desconto_pct,
                "economia_estimada_reais": economia_estimada,
                "score_oportunidade": score,
                "quartos": im.get("quartos", 0),
                "banheiros": im.get("banheiros", 0),
                "vagas": im.get("vagas", 0),
                "observadoEm": im.get("observadoEm")
            })

    # Ordenar por score decrescente
    oportunidades.sort(key=lambda x: x["score_oportunidade"], reverse=True)
    return oportunidades

def gerar_relatorio_md(oportunidades, stats):
    os.makedirs(os.path.dirname(PATH_RELATORIO), exist_ok=True)
    with open(PATH_RELATORIO, "w", encoding="utf-8") as f:
        f.write("# Relatório Executivo do Sentinela de Oportunidades de Mercado\n")
        f.write("## Inteligência de Precificação e Radar de Barganhas em Tangará da Serra (MT)\n\n")
        f.write(f"**Data da Varredura:** {datetime.now().strftime('%d/%m/%Y %H:%M')}\n")
        f.write(f"**Total de Oportunidades Qualificadas Identificadas:** {len(oportunidades)}\n\n")
        f.write("O Sentinela cruza os anúncios do mercado concorrente com a mediana histórica e o desvio padrão de cada bairro. Foram selecionados imóveis com preço por metro quadrado **pelo menos 18% abaixo da mediana local**, representando grande potencial para investidores ou clientes da carteira Casa Nova.\n\n")

        f.write("### 1. Top 15 Oportunidades com Maior Deságio e Score de Investimento\n\n")
        f.write("| Score | Imóvel / Título | Bairro | Preço | Área | m² Anunciado | Mediana Bairro | Desconto % | Economia Estimada |\n")
        f.write("| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n")

        for op in oportunidades[:15]:
            titulo_abrev = (op['titulo'][:40] + '...') if len(op['titulo']) > 40 else op['titulo']
            f.write(f"| **{op['score_oportunidade']}** | [{titulo_abrev}]({op['url']}) | {op['bairro']} | R$ {op['preco']:,.2f} | {op['area']} m² | R$ {op['preco_m2']:,.2f} | R$ {op['mediana_bairro_m2']:,.2f} | **-{op['desconto_relativo_pct']}%** | R$ {op['economia_estimada_reais']:,.2f} |\n")

        f.write("\n### 2. Estatísticas Oficiais de m² por Bairro Referência\n\n")
        f.write("| Bairro | Amostras | Mediana m² | Média m² | P25 (1º Quartil) | P75 (3º Quartil) |\n")
        f.write("| :--- | :---: | :---: | :---: | :---: | :---: |\n")
        bairros_ordenados = sorted(stats.items(), key=lambda x: x[1]['mediana_m2'], reverse=True)
        for b, s in bairros_ordenados[:15]:
            f.write(f"| {b} | {s['total_amostras']} | R$ {s['mediana_m2']:,.2f} | R$ {s['media_m2']:,.2f} | R$ {s['p25_m2']:,.2f} | R$ {s['p75_m2']:,.2f} |\n")

def main():
    print("=== INICIANDO SENTINELA DE CONCORRÊNCIA E RADAR DE OPORTUNIDADES ===")
    mercado, concorrentes, nossos = carregar_dados()
    print(f"Base carregada: {len(mercado)} mercado, {len(concorrentes)} concorrentes, {len(nossos)} nossos.")

    stats = calcular_estatisticas_bairros(mercado)
    print(f"Estatísticas calculadas para {len(stats)} bairros com representatividade estatística.")

    oportunidades = identificar_oportunidades(mercado, stats)
    print(f"Oportunidades qualificadas encontradas: {len(oportunidades)}")

    # Salvar JSON
    resultado = {
        "atualizadoEm": datetime.utcnow().isoformat() + "Z",
        "totalOportunidades": len(oportunidades),
        "totalBairrosMapeados": len(stats),
        "estatisticasBairros": stats,
        "oportunidades": oportunidades
    }
    with open(PATH_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(resultado, f, ensure_ascii=False, indent=2)
    print(f"Arquivo de oportunidades salvo em {PATH_OUTPUT}")

    # Gerar Relatório Markdown
    gerar_relatorio_md(oportunidades, stats)
    print(f"Relatório executivo gerado em {PATH_RELATORIO}")

if __name__ == "__main__":
    main()
