import os
import time
import requests
import json
import csv
from bs4 import BeautifulSoup
import re
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ANCHOR_API_KEY = os.environ.get("ANCHOR_API_KEY")
HEADERS = {
    "anchor-api-key": ANCHOR_API_KEY,
    "Content-Type": "application/json"
}

SOURCES = [
    {"nome": "VivaReal", "url": "https://www.vivareal.com.br/venda/mato-grosso/tangara-da-serra/?pagina={}"},
    {"nome": "ZAP Imoveis", "url": "https://www.zapimoveis.com.br/venda/imoveis/mt+tangara-da-serra/?pagina={}"}
]

all_listings = []
seen_ids = set()

def classificar_tipo(nome):
    nome_l = nome.lower()
    if "lote" in nome_l or "terreno" in name_l:
        return "Lote/Terreno"
    elif "casa" in nome_l or "sobrado" in nome_l:
        return "Casa"
    elif "apartamento" in nome_l or "flat" in nome_l or "kitnet" in nome_l:
        return "Apartamento"
    elif "comercial" in nome_l or "galpão" in nome_l or "sala/conjunto" in nome_l or "loja" in nome_l or "ponto" in nome_l:
        return "Comercial"
    elif "fazenda" in nome_l or "sítio" in nome_l or "chácara" in nome_l or "rural" in nome_l:
        return "Rural/Fazenda"
    return "Outro"

for source in SOURCES:
    print(f"\nIniciando raspagem em {source['nome']}...")
    for page in range(1, 10):
        print(f"  Página {page}...")
        payload = {"url": source['url'].format(page)}
        
        try:
            resp = requests.post("https://api.anchorbrowser.io/v1/tools/fetch/webpage", json=payload, headers=HEADERS, timeout=120)
            if resp.status_code != 200:
                print(f"    Erro {resp.status_code}")
                break
                
            soup = BeautifulSoup(resp.text, "html.parser")
            scripts = soup.find_all("script", type="application/ld+json")
            
            page_listings = []
            for s in scripts:
                if not s.string: continue
                try:
                    data = json.loads(s.string)
                except:
                    continue
                    
                if isinstance(data, dict):
                    data = [data]
                    
                for d in data:
                    if d.get("@type") == "ItemList":
                        items = d.get("itemListElement", [])
                        for item in items:
                            prod = item.get("item", {})
                            if prod.get("@type") in ("Product", "Place", "SingleFamilyResidence", "Apartment", "House"):
                                page_listings.append(prod)
                                
            if not page_listings:
                print("    Sem anúncios (ou fim da paginação).")
                break
                
            new_listings = 0
            for prod in page_listings:
                # ZAP e VivaReal compartilham o mesmo banco às vezes, mas as URLs mudam. Vamos tentar normalizar o ID.
                # Se não houver ID explícito, pegamos do URL
                url_str = prod.get("url", "")
                match_id = re.search(r'id-(\d+)/', url_str)
                listing_id = match_id.group(1) if match_id else prod.get("@id", url_str)
                
                if not listing_id or listing_id in seen_ids:
                    continue
                    
                seen_ids.add(listing_id)
                new_listings += 1
                
                preco = None
                offers = prod.get("offers")
                if isinstance(offers, dict):
                    preco = offers.get("price")
                elif isinstance(offers, list) and len(offers) > 0:
                    preco = offers[0].get("price")
                    
                address = prod.get("address", {})
                bairro = address.get("streetAddress", "")
                
                name_l = prod.get("name", "")
                tipo = classificar_tipo(name_l)
                
                area = None
                floorSize = prod.get("floorSize")
                if isinstance(floorSize, dict):
                    area = floorSize.get("value")
                    
                quartos = prod.get("numberOfRooms")
                if isinstance(quartos, dict):
                    quartos = quartos.get("value")
                    
                all_listings.append({
                    "anuncio_id": listing_id,
                    "fonte": source["nome"],
                    "tipo": tipo,
                    "bairro_published": bairro,
                    "preco_pedido_brl": preco,
                    "area_util_m2": area,
                    "quartos": quartos,
                    "nome_original": name_l,
                    "url": url_str
                })
                
            if new_listings == 0:
                print("    Todos já vistos. Fim desta fonte.")
                break
                
        except Exception as e:
            print(f"    Erro: {e}")
            break

print(f"\nTotal único final: {len(all_listings)}")

import pathlib
csv_path = "ofertas-tangara-consolidado.csv"
df = pd.DataFrame(all_listings)
df.to_csv(csv_path, index=False)
print(f"Base salva em {csv_path}")

# Gerar Dashboards
plt.style.use('seaborn-v0_8-whitegrid')

# 1. Quantidade por Tipo
fig, ax = plt.subplots(figsize=(8, 5))
tipo_counts = df['tipo'].value_counts()
tipo_counts.plot(kind='bar', color='#15788b', ax=ax)
ax.set_title("Estoque de Imóveis à Venda por Tipo (Tangará da Serra)")
ax.set_ylabel("Quantidade")
plt.xticks(rotation=45, ha='right')
plt.tight_layout()
fig.savefig("estoque_por_tipo.png", dpi=150)
plt.close(fig)

# 2. Preço Médio por Tipo (excluindo Rural que distorce com dezenas de milhões)
df_urbano = df[df['tipo'] != 'Rural/Fazenda'].dropna(subset=['preco_pedido_brl'])
if not df_urbano.empty:
    fig, ax = plt.subplots(figsize=(8, 5))
    preco_medio = df_urbano.groupby('tipo')['preco_pedido_brl'].mean().sort_values(ascending=False)
    preco_medio.plot(kind='bar', color='#e07a5f', ax=ax)
    ax.set_title("Preço Médio Pedido por Tipo (Tangará da Serra)")
    ax.set_ylabel("Preço (R$)")
    ax.yaxis.set_major_formatter(matplotlib.ticker.StrMethodFormatter('{x:,.0f}'))
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    fig.savefig("preco_medio_tipo.png", dpi=150)
    plt.close(fig)

# 3. Distribuição de Áreas (Casas)
df_casas = df[(df['tipo'] == 'Casa') & (df['area_util_m2'].notna())]
if not df_casas.empty:
    fig, ax = plt.subplots(figsize=(8, 5))
    ax.hist(df_casas['area_util_m2'], bins=15, color='#3d405b', edgecolor='white')
    ax.set_title("Distribuição de Área Útil (Casas) em m²")
    ax.set_xlabel("Metros Quadrados (m²)")
    ax.set_ylabel("Frequência")
    plt.tight_layout()
    fig.savefig("distribuicao_area_casas.png", dpi=150)
    plt.close(fig)

print("Gráficos de análise gerados com sucesso.")

novas_ofertas = []
for row in all_listings:
    novo = {
        "codigo": f"MERC-{row['anuncio_id']}",
        "publicadoEm": time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        "urlOrigem": row['url'],
        "dados": {
            "tipo": row['tipo'].lower() if row['tipo'] != 'Rural/Fazenda' else 'fazenda',
            "finalidades": ["venda"],
            "titulo": row['nome_original'],
            "bairro": row['bairro_published'],
            "precoVenda": row['preco_pedido_brl'],
        }
    }
    novas_ofertas.append(novo)
mercado_path = pathlib.Path('packages/mod-imobiliaria/dados/ofertas-mercado.json')
mercado_path.parent.mkdir(parents=True, exist_ok=True)
with open(mercado_path, "w", encoding="utf-8") as f:
    json.dump({"coletadoEm": time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), "total": len(novas_ofertas), "imoveis": novas_ofertas}, f, indent=1)
