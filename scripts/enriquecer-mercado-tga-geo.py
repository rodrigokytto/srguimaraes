#!/usr/bin/env python3
"""
Script de Higienização e Enriquecimento Geoespacial do Mercado de Tangará da Serra (MT).
- Normaliza nomes de bairros eliminando sufixos e variações ortográficas.
- Extrai bairros a partir de títulos e URLs para anúncios sem bairro categorizado.
- Enriquece com coordenadas de referência (lat, lng, zona) baseadas em geografia-tga.ts.
- Calcula preco_m2 e flags de qualidade de dados.
"""

import json
import os
import re
from datetime import datetime

PATH_MERCADO = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/anuncios-mercado-tga.json"
PATH_CONCORRENTES = "/home/ubuntu/workspace/Imob_facil/apps/site-imobiliaria/src/plataforma/casas-concorrentes-tga.json"

# Coordenadas e zonas canônicas dos bairros de Tangará da Serra
COORDENADAS_BAIRROS = {
    "Centro": {"lat": -14.619706, "lng": -57.487543, "zona": "Central"},
    "Jardim Tanaka": {"lat": -14.611104, "lng": -57.490422, "zona": "Norte"},
    "Parque do Bosque": {"lat": -14.61452, "lng": -57.48512, "zona": "Central"},
    "Jardim Itália": {"lat": -14.61895, "lng": -57.47864, "zona": "Leste"},
    "Jardim Tarumã": {"lat": -14.601298, "lng": -57.498642, "zona": "Norte"},
    "Vila Alta": {"lat": -14.62841, "lng": -57.48123, "zona": "Sul"},
    "Vila Alta III": {"lat": -14.6312, "lng": -57.4795, "zona": "Sul"},
    "Reserva do Parque": {"lat": -14.6118, "lng": -57.4765, "zona": "Leste"},
    "Jardim Europa": {"lat": -14.606884, "lng": -57.475023, "zona": "Norte"},
    "Jardim Buritis": {"lat": -14.60487, "lng": -57.514096, "zona": "Oeste"},
    "Jardim Buritis II": {"lat": -14.6065, "lng": -57.5182, "zona": "Oeste"},
    "Jardim Acapulco": {"lat": -14.6223, "lng": -57.5125, "zona": "Oeste"},
    "Jardim Morada do Sol": {"lat": -14.619329, "lng": -57.517492, "zona": "Oeste"},
    "Parque das Mansões": {"lat": -14.61127, "lng": -57.495462, "zona": "Norte"},
    "Jardim Horizonte": {"lat": -14.603196, "lng": -57.485649, "zona": "Norte"},
    "Jardim Dona Júlia": {"lat": -14.606716, "lng": -57.50506, "zona": "Norte"},
    "Jardim Santa Lúcia": {"lat": -14.618155, "lng": -57.502779, "zona": "Oeste"},
    "Parque Tangará": {"lat": -14.624056, "lng": -57.507734, "zona": "Oeste"},
    "Jardim Shangri-lá": {"lat": -14.632321, "lng": -57.482226, "zona": "Sul"},
    "Jardim Rio Preto": {"lat": -14.631689, "lng": -57.49157, "zona": "Sul"},
    "Jardim dos Ipês": {"lat": -14.640225, "lng": -57.471654, "zona": "Sul"},
    "Jardim Cidade Alta": {"lat": -14.634157, "lng": -57.500717, "zona": "Sul"},
    "Jardim Esmeralda": {"lat": -14.641159, "lng": -57.521331, "zona": "Sul"},
    "Parque Figueira": {"lat": -14.646376, "lng": -57.512331, "zona": "Sul"},
    "Jardim São Paulo": {"lat": -14.592151, "lng": -57.483909, "zona": "Norte"},
    "Jardim Goiás": {"lat": -14.624591, "lng": -57.475803, "zona": "Leste"},
    "Jardim Floriza": {"lat": -14.614969, "lng": -57.475358, "zona": "Leste"},
    "Jardim Aeroporto": {"lat": -14.65563, "lng": -57.445938, "zona": "Expansão"},
    "Barcelona": {"lat": -14.625, "lng": -57.489, "zona": "Central"},
    "Tangará II": {"lat": -14.618, "lng": -57.505, "zona": "Oeste"},
    "Condomínio Manacá": {"lat": -14.6085, "lng": -57.4720, "zona": "Norte"},
    "Realize": {"lat": -14.6350, "lng": -57.4680, "zona": "Leste"},
    "Parque da Mata": {"lat": -14.6090, "lng": -57.4810, "zona": "Norte"},
    "Altos da Boa Vista": {"lat": -14.6260, "lng": -57.5190, "zona": "Oeste"},
    "Jardim Acácia": {"lat": -14.6175, "lng": -57.5040, "zona": "Oeste"},
    "Jardim Califórnia": {"lat": -14.6290, "lng": -57.4770, "zona": "Sul"},
    "Morada do Parque": {"lat": -14.6130, "lng": -57.4830, "zona": "Central"},
    "Monte Líbano": {"lat": -14.6210, "lng": -57.4930, "zona": "Central"}
}

# Regras de normalização de nomes de bairros
MAPA_NORMALIZACAO = {
    "taruma": "Jardim Tarumã",
    "tarumã": "Jardim Tarumã",
    "jardim tarumã": "Jardim Tarumã",
    "jardim taruma": "Jardim Tarumã",
    "altos do taruma": "Jardim Tarumã",
    "alto dos tarumã": "Jardim Tarumã",
    "buritis": "Jardim Buritis",
    "jardim buritis": "Jardim Buritis",
    "buritis ii": "Jardim Buritis II",
    "jardim buritis ii": "Jardim Buritis II",
    "buritis 2": "Jardim Buritis II",
    "centro": "Centro",
    "parque do bosque": "Parque do Bosque",
    "pq do bosque": "Parque do Bosque",
    "pq. do bosque": "Parque do Bosque",
    "europa": "Jardim Europa",
    "jardim europa": "Jardim Europa",
    "reserva do parque": "Reserva do Parque",
    "manaca": "Condomínio Manacá",
    "manacá": "Condomínio Manacá",
    "cond manaca": "Condomínio Manacá",
    "cond manacá": "Condomínio Manacá",
    "condomínio manacá": "Condomínio Manacá",
    "condominio manaca": "Condomínio Manacá",
    "jardim italia": "Jardim Itália",
    "jardim itália": "Jardim Itália",
    "italia": "Jardim Itália",
    "itália": "Jardim Itália",
    "morada do sol": "Jardim Morada do Sol",
    "jardim morada do sol": "Jardim Morada do Sol",
    "floriza": "Jardim Floriza",
    "jardim floriza": "Jardim Floriza",
    "jardim dos ipes": "Jardim dos Ipês",
    "jardim dos ipês": "Jardim dos Ipês",
    "jardim dos ypês": "Jardim dos Ipês",
    "jardim dos ypes": "Jardim dos Ipês",
    "ipes": "Jardim dos Ipês",
    "ipês": "Jardim dos Ipês",
    "tanaka": "Jardim Tanaka",
    "jardim tanaka": "Jardim Tanaka",
    "realize": "Realize",
    "loteamento realize": "Realize",
    "parque da mata": "Parque da Mata",
    "pq da mata": "Parque da Mata",
    "pq. da mata": "Parque da Mata",
    "alto da boa vista": "Altos da Boa Vista",
    "altos da boa vista": "Altos da Boa Vista",
    "alto da boavista": "Altos da Boa Vista",
    "vila alta": "Vila Alta",
    "vila alta iii": "Vila Alta III",
    "vila alta 3": "Vila Alta III",
    "rio preto": "Jardim Rio Preto",
    "jardim rio preto": "Jardim Rio Preto",
    "acacia": "Jardim Acácia",
    "acácia": "Jardim Acácia",
    "jardim acacia": "Jardim Acácia",
    "jardim acácia": "Jardim Acácia",
    "acapulco": "Jardim Acapulco",
    "jardim acapulco": "Jardim Acapulco",
    "acapulcro": "Jardim Acapulco",
    "santa lucia": "Jardim Santa Lúcia",
    "santa lúcia": "Jardim Santa Lúcia",
    "jardim santa lucia": "Jardim Santa Lúcia",
    "jardim santa lúcia": "Jardim Santa Lúcia",
    "shangri-la": "Jardim Shangri-lá",
    "shangri-lá": "Jardim Shangri-lá",
    "cidade alta": "Jardim Cidade Alta",
    "jardim cidade alta": "Jardim Cidade Alta",
    "esmeralda": "Jardim Esmeralda",
    "jardim esmeralda": "Jardim Esmeralda",
    "figueira": "Parque Figueira",
    "parque figueira": "Parque Figueira",
    "sao paulo": "Jardim São Paulo",
    "são paulo": "Jardim São Paulo",
    "jardim sao paulo": "Jardim São Paulo",
    "jardim são paulo": "Jardim São Paulo",
    "goias": "Jardim Goiás",
    "goiás": "Jardim Goiás",
    "jardim goias": "Jardim Goiás",
    "jardim goiás": "Jardim Goiás",
    "barcelona": "Barcelona",
    "jardim barcelona": "Barcelona",
    "parque das mansões": "Parque das Mansões",
    "parque das mansoes": "Parque das Mansões",
    "aeroporto": "Jardim Aeroporto",
    "jardim aeroporto": "Jardim Aeroporto",
    "california": "Jardim Califórnia",
    "califórnia": "Jardim Califórnia",
    "jardim california": "Jardim Califórnia",
    "jardim califórnia": "Jardim Califórnia"
}

# Dicionário de termos para extração de título e URL
TERMOS_EXTRACAO = [
    ("Condomínio Manacá", ["cond-manaca", "condominio-manaca", "cond manaca", "cond manacá", "condomínio manacá", "manaca", "manacá"]),
    ("Jardim Itália", ["jardim-italia", "jardim italia", "jd italia", "jd. italia", "jd itália", "jd. itália"]),
    ("Jardim Tarumã", ["jardim-taruma", "jardim taruma", "jardim tarumã", "jd taruma", "jd. taruma", "altos do taruma"]),
    ("Parque do Bosque", ["parque-do-bosque", "parque do bosque", "pq do bosque", "pq. do bosque"]),
    ("Jardim Buritis II", ["jardim-buritis-ii", "jardim buritis ii", "buritis ii", "buritis 2"]),
    ("Jardim Buritis", ["jardim-buritis", "jardim buritis", "jd buritis", "buritis"]),
    ("Jardim Europa", ["jardim-europa", "jardim europa", "jd europa", "jd. europa"]),
    ("Reserva do Parque", ["reserva-do-parque", "reserva do parque"]),
    ("Vila Alta III", ["vila-alta-iii", "vila alta 3", "vila alta iii"]),
    ("Vila Alta", ["vila-alta", "vila alta"]),
    ("Jardim Rio Preto", ["jardim-rio-preto", "jardim rio preto", "jd rio preto"]),
    ("Jardim Morada do Sol", ["morada-do-sol", "morada do sol"]),
    ("Jardim Floriza", ["jardim-floriza", "jardim floriza", "floriza"]),
    ("Jardim dos Ipês", ["jardim-dos-ipes", "jardim dos ipês", "jd dos ipes", "jardim ipes", "jardim dos ypês"]),
    ("Jardim Tanaka", ["jardim-tanaka", "jardim tanaka", "tanaka"]),
    ("Jardim Acapulco", ["jardim-acapulco", "jardim acapulco", "acapulco", "acapulcro"]),
    ("Parque da Mata", ["parque-da-mata", "parque da mata", "pq da mata"]),
    ("Altos da Boa Vista", ["alto-da-boa-vista", "altos-da-boa-vista", "alto da boa vista", "altos da boa vista", "alto da boavista"]),
    ("Jardim Santa Lúcia", ["santa-lucia", "santa lúcia", "santa lucia"]),
    ("Parque Tangará", ["parque-tangara", "parque tangará", "tangara ii", "tangará ii", "tangara 2"]),
    ("Jardim Shangri-lá", ["shangri-la", "shangri-lá", "shangrila"]),
    ("Jardim Cidade Alta", ["cidade-alta", "cidade alta"]),
    ("Jardim Esmeralda", ["jardim-esmeralda", "jardim esmeralda", "esmeralda"]),
    ("Parque Figueira", ["parque-figueira", "parque figueira", "figueira"]),
    ("Jardim São Paulo", ["jardim-sao-paulo", "jardim são paulo", "sao paulo", "são paulo"]),
    ("Jardim Goiás", ["jardim-goias", "jardim goiás", "goias", "goiás"]),
    ("Realize", ["realize", "loteamento realize"]),
    ("Jardim Aeroporto", ["jardim-aeroporto", "aeroporto"]),
    ("Barcelona", ["barcelona"]),
    ("Centro", ["-centro-", "/centro-", "no-centro", "centro", "bairro centro"])
]

def limpar_bairro_existente(b):
    if not b:
        return None
    b_limpo = b.strip()
    # Remove prefixos
    b_limpo = re.sub(r"^(?:bairro|loteamento|condomínio|condominio)\s+", "", b_limpo, flags=re.IGNORECASE)
    # Remove sufixos como " - Realize", " - Edifício Tangará"
    b_limpo = re.split(r"\s+-\s+", b_limpo)[0]
    b_lower = b_limpo.lower().strip()
    if b_lower in ["não informado", "nao informado", "outros", "sem bairro", "a definir", "."]:
        return None
    return MAPA_NORMALIZACAO.get(b_lower, b_limpo.title())

def extrair_bairro_de_texto(titulo, url):
    texto = (str(titulo or "") + " " + str(url or "")).lower()
    for nome_bairro, termos in TERMOS_EXTRACAO:
        for termo in termos:
            padrao = r"(?:\b|_|-)" + re.escape(termo) + r"(?:\b|_|-)"
            if re.search(padrao, texto):
                return nome_bairro
    return None

def processar_dataset(caminho):
    print(f"\nProcessando {caminho}...")
    with open(caminho, "r", encoding="utf-8") as f:
        dados = json.load(f)

    total_inicial = len(dados)
    sem_bairro_antes = 0
    recuperados_extracao = 0
    normalizados = 0

    for item in dados:
        b_original = item.get("bairro")
        if not b_original or b_original.strip().lower() in ["não informado", "nao informado", "outros", "sem bairro", "a definir", "."]:
            sem_bairro_antes += 1
            # Tenta recuperar
            b_extraido = extrair_bairro_de_texto(item.get("titulo"), item.get("url"))
            if b_extraido:
                item["bairro"] = b_extraido
                item["bairroOrigem"] = "extraido_titulo_url"
                recuperados_extracao += 1
            else:
                item["bairro"] = "Não Identificado"
                item["bairroOrigem"] = "indisponivel"
        else:
            b_normal = limpar_bairro_existente(b_original)
            if b_normal and b_normal != b_original:
                normalizados += 1
                item["bairro"] = b_normal
                item["bairroOrigem"] = "normalizado"
            elif not b_normal:
                # Tenta extrair
                b_extraido = extrair_bairro_de_texto(item.get("titulo"), item.get("url"))
                if b_extraido:
                    item["bairro"] = b_extraido
                    item["bairroOrigem"] = "extraido_titulo_url"
                    recuperados_extracao += 1
                else:
                    item["bairro"] = "Não Identificado"
                    item["bairroOrigem"] = "indisponivel"

        # Atribuir coordenadas geoespaciais e zona
        b_final = item.get("bairro")
        if b_final in COORDENADAS_BAIRROS:
            geo = COORDENADAS_BAIRROS[b_final]
            item["coordenadas"] = {"lat": geo["lat"], "lng": geo["lng"]}
            item["zona"] = geo["zona"]
        elif "coordenadas" not in item:
            item["coordenadas"] = {"lat": -14.62, "lng": -57.49}
            item["zona"] = "Geral"

        # Calcular preco_m2
        preco = item.get("preco") or item.get("valor") or item.get("precoVenda")
        area = item.get("area") or item.get("areaConstruida") or item.get("areaTerreno")
        if preco and area and isinstance(preco, (int, float)) and isinstance(area, (int, float)):
            if preco > 5000 and 15 < area < 10000:
                item["preco_m2"] = round(preco / area, 2)

        item["enriquecidoEm"] = datetime.utcnow().isoformat() + "Z"

    # Salvar dataset enriquecido
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)

    print(f"Total registros: {total_inicial}")
    print(f" - Sem bairro inicialmente: {sem_bairro_antes}")
    print(f" - Bairros recuperados por extração de texto/URL: {recuperados_extracao}")
    print(f" - Bairros existentes normalizados: {normalizados}")
    print(f" - Bairros agora identificados: {total_inicial - (sem_bairro_antes - recuperados_extracao)} ({((total_inicial - (sem_bairro_antes - recuperados_extracao))/total_inicial)*100:.1f}%)")

def main():
    print("=== INICIANDO HIGIENIZAÇÃO E ENRIQUECIMENTO GEOESPACIAL ===")
    processar_dataset(PATH_MERCADO)
    if os.path.exists(PATH_CONCORRENTES):
        processar_dataset(PATH_CONCORRENTES)
    print("\n[SUCESSO] Enriquecimento geoespacial concluído com êxito!")

if __name__ == "__main__":
    main()
