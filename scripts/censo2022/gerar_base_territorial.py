#!/usr/bin/env python3
"""Gera a base territorial do Censo 2022 (IBGE) usada no perfil do entorno.

Baixa os agregados oficiais do FTP do IBGE e grava três arquivos JSON em
packages/mod-imobiliaria/dados/censo2022/:

  municipios-<UF>.json  indicadores por município (todos os municípios da UF)
  bairros-<UF>.json     indicadores por bairro oficial do IBGE (com faixa de renda dos setores)
  setores-<UF>.json     indicadores e polígono simplificado de cada setor (todos da UF, ou só de uma
                        região imediata com --rgi <código>), em formato compacto: cabeçalho de campos,
                        uma linha por setor e polígonos em polyline codificada (precisão 1e-5)
  fontes.json           URL, data e SHA-256 de cada arquivo baixado

Só usa a biblioteca padrão. Cor ou raça fica de fora de propósito: o perfil do
entorno não deve servir de base para tratamento diferente por raça.

Uso:
  python3 -I scripts/censo2022/gerar_base_territorial.py --uf 51 --rgi 510002 --cache /tmp/ibge
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import math
import sqlite3
import struct
import sys
import urllib.request
import zipfile
from pathlib import Path

FTP = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022"
AGR = f"{FTP}/Agregados_por_Setores_Censitarios"
RENDA = f"{FTP}/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel"
ENTORNO = f"{FTP}/Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios"

# Tema -> nível -> URL do zip com o CSV oficial.
ARQUIVOS: dict[str, dict[str, str]] = {
    "renda": {
        "setor": f"{RENDA}/Agregados_por_setores_renda_responsavel_BR_20260508_csv.zip",
        "bairro": f"{RENDA}/Agregados_por_bairros_renda_responsavel_BR_20260508_csv.zip",
        "municipio": f"{RENDA}/Agregados_por_municipios_renda_responsavel_BR_20260508_csv.zip",
    },
    "basico": {
        "setor": f"{AGR}/Agregados_por_Setor_csv/Agregados_por_setores_basico_BR_20260520.zip",
        "bairro": f"{AGR}/Agregados_por_Bairro_csv/Agregados_por_bairros_basico_BR_20260520.zip",
        "municipio": f"{AGR}/Agregados_por_Municipio_csv/Agregados_por_municipios_basico_BR_20260520.zip",
    },
    "domicilio1": {
        "setor": f"{AGR}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio1_BR_20261021.zip",
        "bairro": f"{AGR}/Agregados_por_Bairro_csv/Agregados_por_bairros_caracteristicas_domicilio1_BR_20261021.zip",
        "municipio": f"{AGR}/Agregados_por_Municipio_csv/Agregados_por_municipios_caracteristicas_domicilio1_BR_20261021.zip",
    },
    "domicilio2": {
        "setor": f"{AGR}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio2_BR_20250417.zip",
        "bairro": f"{AGR}/Agregados_por_Bairro_csv/Agregados_por_bairros_caracteristicas_domicilio2_BR_20250417.zip",
        "municipio": f"{AGR}/Agregados_por_Municipio_csv/Agregados_por_municipios_caracteristicas_domicilio2_BR_20250417.zip",
    },
    "demografia": {
        "setor": f"{AGR}/Agregados_por_Setor_csv/Agregados_por_setores_demografia_BR.zip",
        "bairro": f"{AGR}/Agregados_por_Bairro_csv/Agregados_por_bairros_demografia_BR.zip",
        "municipio": f"{AGR}/Agregados_por_Municipio_csv/Agregados_por_municipios_demografia_BR.zip",
    },
    "entorno": {
        "setor": f"{ENTORNO}/Agregados_por_Setor_csv/Agregados_por_setores_entorno_domic%c3%adlios_BR.zip",
        "bairro": f"{ENTORNO}/Agregados_por_Bairro_csv/Agregados_por_bairros_entorno_domic%c3%adlios_BR.zip",
        "municipio": f"{ENTORNO}/Agregados_por_Municipio_csv/Agregados_por_municipios_entorno_domic%c3%adlios_BR.zip",
    },
}
MALHA = f"{AGR}/malha_com_atributos/setores/gpkg/UF/{{sigla}}/{{sigla}}_setores_CD2022.gpkg"
SIGLAS = {"51": "MT", "50": "MS", "52": "GO", "53": "DF", "11": "RO", "35": "SP"}
CHAVE = {"setor": "CD_SETOR", "bairro": "CD_BAIRRO", "municipio": "CD_MUN"}


def baixar(url: str, cache: Path, fontes: dict) -> Path:
    destino = cache / url.rsplit("/", 1)[-1].replace("%c3%ad", "i")
    if not destino.exists():
        print(f"baixando {url}", file=sys.stderr)
        with urllib.request.urlopen(url, timeout=600) as r, open(destino, "wb") as f:
            while bloco := r.read(1 << 20):
                f.write(bloco)
    sha = hashlib.sha256(destino.read_bytes()).hexdigest()
    fontes[url] = {"arquivo": destino.name, "sha256": sha, "bytes": destino.stat().st_size}
    return destino


def numero(valor: str | None) -> float | None:
    """'.', 'X' (sigilo) e vazio viram None; vírgula decimal vira ponto."""
    if valor is None:
        return None
    v = valor.strip()
    if v in ("", ".", "X", "-", ".."):
        return None
    try:
        return float(v.replace(",", "."))
    except ValueError:
        return None


def ler_csv(zip_path: Path, nivel: str, prefixo: str) -> dict[str, dict[str, str]]:
    """Lê o CSV do zip, só as linhas cujo código começa com o código da UF."""
    with zipfile.ZipFile(zip_path) as z:
        nome = next(n for n in z.namelist() if n.lower().endswith(".csv"))
        bruto = z.read(nome)
    try:
        texto = bruto.decode("utf-8")
    except UnicodeDecodeError:
        texto = bruto.decode("latin-1")
    leitor = csv.DictReader(io.StringIO(texto), delimiter=";")
    chave = CHAVE[nivel]
    saida: dict[str, dict[str, str]] = {}
    for linha in leitor:
        linha = {k.strip().upper(): v for k, v in linha.items() if k}
        # Alguns arquivos de setor (domicílio 1 e 2) chamam a coluna de "setor" em vez de "CD_SETOR".
        codigo = (linha.get(chave) or linha.get(chave.removeprefix("CD_")) or "").strip()
        if codigo.startswith(prefixo):
            saida[codigo] = linha
    return saida


def soma(linha: dict[str, str] | None, *variaveis: str) -> float | None:
    if not linha:
        return None
    valores = [numero(linha.get(v)) for v in variaveis]
    if all(v is None for v in valores):
        return None
    return sum(v for v in valores if v is not None)


def inteiro(v: float | None) -> int | None:
    return None if v is None else int(round(v))


def indicadores(codigo: str, temas: dict[str, dict[str, dict[str, str]]]) -> dict:
    r, b, d1, d2, dm, en = (temas[t].get(codigo) for t in ("renda", "basico", "domicilio1", "domicilio2", "demografia", "entorno"))
    rm, rmed = (numero(r.get("V06004")), numero(r.get("V06006"))) if r else (None, None)
    base_entorno = numero(en.get("V05000")) if en else None
    return {
        "pessoas": inteiro(soma(b, "V0001")),
        "domicilios": inteiro(soma(b, "V0002")),
        "domiciliosOcupados": inteiro(soma(b, "V0007")),
        "mediaMoradores": numero(b.get("V0005")) if b else None,
        "domiciliosVagos": inteiro(soma(b, "V0009")),
        "domiciliosUsoOcasional": inteiro(soma(b, "V0008")),
        "responsaveis": inteiro(soma(r, "V06001")),
        "rendaMedia": None if rm is None else round(rm, 2),
        "rendaMediana": None if rmed is None else round(rmed, 2),
        "baseDomicilios": inteiro(soma(d1, "V00001")),
        "especie": {
            "casa": inteiro(soma(d1, "V00047")),
            "condominio": inteiro(soma(d1, "V00048")),
            "apartamento": inteiro(soma(d1, "V00049")),
        },
        "moradores": {"um": inteiro(soma(d1, "V00017")), "dois": inteiro(soma(d1, "V00018"))},
        "banheiros": {
            "um": inteiro(soma(d2, "V00232")),
            "dois": inteiro(soma(d2, "V00233")),
            "tres": inteiro(soma(d2, "V00234")),
            "quatroOuMais": inteiro(soma(d2, "V00235")),
            "nenhum": inteiro(soma(d2, "V00238")),
        },
        "saneamento": {
            "aguaRede": inteiro(soma(d2, "V00111")),
            "esgotoRede": inteiro(soma(d2, "V00309")),
            "lixoColetado": inteiro(soma(d2, "V00397", "V00398")),
        },
        "idade": {
            "base": inteiro(soma(dm, "V01006")),
            "ate14": inteiro(soma(dm, "V01031", "V01032", "V01033")),
            "de15a29": inteiro(soma(dm, "V01034", "V01035", "V01036")),
            "de30a59": inteiro(soma(dm, "V01037", "V01038", "V01039")),
            "de60mais": inteiro(soma(dm, "V01040", "V01041")),
        },
        "entorno": None
        if not base_entorno
        else {
            "base": inteiro(base_entorno),
            "pavimentada": inteiro(soma(en, "V05006")),
            "bueiro": inteiro(soma(en, "V05009")),
            "iluminacao": inteiro(soma(en, "V05012")),
            "pontoOnibus": inteiro(soma(en, "V05015")),
            "calcada": inteiro(soma(en, "V05021")),
            "arborizada": inteiro(soma(en, "V05031", "V05032", "V05033")),
        },
    }


# Ordem fixa dos indicadores achatados nas linhas de setor ("a.b" = campo b dentro de a).
CAMPOS_INDICADORES = [
    "pessoas", "domicilios", "domiciliosOcupados", "mediaMoradores", "domiciliosVagos",
    "domiciliosUsoOcasional", "responsaveis", "rendaMedia", "rendaMediana", "baseDomicilios",
    "especie.casa", "especie.condominio", "especie.apartamento", "moradores.um", "moradores.dois",
    "banheiros.um", "banheiros.dois", "banheiros.tres", "banheiros.quatroOuMais", "banheiros.nenhum",
    "saneamento.aguaRede", "saneamento.esgotoRede", "saneamento.lixoColetado",
    "idade.base", "idade.ate14", "idade.de15a29", "idade.de30a59", "idade.de60mais",
    "entorno.base", "entorno.pavimentada", "entorno.bueiro", "entorno.iluminacao",
    "entorno.pontoOnibus", "entorno.calcada", "entorno.arborizada",
]


def achatar(ind: dict) -> list:
    saida = []
    for campo in CAMPOS_INDICADORES:
        v = ind
        for parte in campo.split("."):
            v = v.get(parte) if isinstance(v, dict) else None
        saida.append(v)
    return saida


def polyline(pontos: list[list[float]]) -> str:
    """Codificação polyline (algoritmo do Google), precisão 1e-5, pares [lng, lat] na ordem dada."""
    saida, ant = [], [0, 0]
    for p in pontos:
        for i in (0, 1):
            v = int(round(p[i] * 1e5))
            d, ant[i] = v - ant[i], v
            d = ~(d << 1) if d < 0 else d << 1
            while d >= 0x20:
                saida.append(chr((0x20 | (d & 0x1F)) + 63))
                d >>= 5
            saida.append(chr(d + 63))
    return "".join(saida)


# --- Geometria: GeoPackage (cabeçalho GP + WKB) sem dependências -------------


def ler_wkb(dados: bytes, pos: int = 0):
    ordem = "<" if dados[pos] == 1 else ">"
    tipo = struct.unpack_from(ordem + "I", dados, pos + 1)[0] % 1000
    pos += 5
    if tipo == 3:  # Polygon
        (n_aneis,) = struct.unpack_from(ordem + "I", dados, pos)
        pos += 4
        aneis = []
        for _ in range(n_aneis):
            (n,) = struct.unpack_from(ordem + "I", dados, pos)
            pos += 4
            pontos = struct.unpack_from(ordem + "d" * (2 * n), dados, pos)
            pos += 16 * n
            aneis.append([(pontos[i], pontos[i + 1]) for i in range(0, 2 * n, 2)])
        return [aneis], pos
    if tipo == 6:  # MultiPolygon
        (n_pol,) = struct.unpack_from(ordem + "I", dados, pos)
        pos += 4
        poligonos = []
        for _ in range(n_pol):
            p, pos = ler_wkb(dados, pos)
            poligonos.extend(p)
        return poligonos, pos
    raise ValueError(f"geometria WKB não suportada: {tipo}")


def ler_gpkg(blob: bytes):
    if blob[:2] != b"GP":
        raise ValueError("blob GeoPackage inválido")
    flags = blob[3]
    tamanhos = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}
    inicio = 8 + tamanhos[(flags >> 1) & 0b111]
    return ler_wkb(blob, inicio)[0]


def douglas_peucker(pontos: list[tuple[float, float]], tolerancia: float) -> list[tuple[float, float]]:
    if len(pontos) < 5:
        return pontos
    if pontos[0] == pontos[-1]:
        # Anel fechado: a base teria comprimento zero. Divide no ponto mais distante do início.
        x0, y0 = pontos[0]
        k = max(range(len(pontos)), key=lambda i: (pontos[i][0] - x0) ** 2 + (pontos[i][1] - y0) ** 2)
        if 0 < k < len(pontos) - 1:
            a = douglas_peucker_aberto(pontos[: k + 1], tolerancia)
            b = douglas_peucker_aberto(pontos[k:], tolerancia)
            anel = a + b[1:]
            return anel if len(anel) >= 4 else pontos
    return douglas_peucker_aberto(pontos, tolerancia)


def douglas_peucker_aberto(pontos: list[tuple[float, float]], tolerancia: float) -> list[tuple[float, float]]:
    if len(pontos) < 3:
        return pontos
    manter = [False] * len(pontos)
    manter[0] = manter[-1] = True
    pilha = [(0, len(pontos) - 1)]
    while pilha:
        a, b = pilha.pop()
        (x1, y1), (x2, y2) = pontos[a], pontos[b]
        dx, dy = x2 - x1, y2 - y1
        comp = math.hypot(dx, dy) or 1e-12
        maior, indice = 0.0, -1
        for i in range(a + 1, b):
            x, y = pontos[i]
            dist = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / comp
            if dist > maior:
                maior, indice = dist, i
        if maior > tolerancia and indice > 0:
            manter[indice] = True
            pilha += [(a, indice), (indice, b)]
    return [p for p, m in zip(pontos, manter) if m]


def simplificar(poligonos, tolerancia: float):
    saida = []
    for aneis in poligonos:
        novos = []
        for anel in aneis:
            s = douglas_peucker(anel, tolerancia)
            novos.append([[round(x, 5), round(y, 5)] for x, y in s])
        saida.append(novos)
    return saida


def caixa(poligonos):
    xs = [p[0] for pol in poligonos for anel in pol for p in anel]
    ys = [p[1] for pol in poligonos for anel in pol for p in anel]
    return [round(min(xs), 5), round(min(ys), 5), round(max(xs), 5), round(max(ys), 5)]


# --- Montagem --------------------------------------------------------------


def mediana(valores: list[float]) -> float:
    v = sorted(valores)
    m = len(v) // 2
    return v[m] if len(v) % 2 else (v[m - 1] + v[m]) / 2


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--uf", default="51", help="código IBGE da UF (51 = MT)")
    ap.add_argument("--rgi", default="todas", help="região imediata com polígonos de setor ('todas' = a UF inteira)")
    ap.add_argument("--cache", type=Path, required=True, help="pasta para os downloads (fora do repositório)")
    ap.add_argument("--saida", type=Path, default=Path("packages/mod-imobiliaria/dados/censo2022"))
    ap.add_argument("--tolerancia", type=float, default=0.00004, help="simplificação urbana em graus (~4 m)")
    ap.add_argument("--tolerancia-rural", type=float, default=0.0009, help="simplificação rural em graus (~100 m)")
    a = ap.parse_args()
    a.cache.mkdir(parents=True, exist_ok=True)
    a.saida.mkdir(parents=True, exist_ok=True)
    sigla = SIGLAS.get(a.uf) or sys.exit(f"UF {a.uf} sem sigla configurada")
    fontes: dict[str, dict] = {}

    por_nivel: dict[str, dict[str, dict[str, dict[str, str]]]] = {"setor": {}, "bairro": {}, "municipio": {}}
    for tema, niveis in ARQUIVOS.items():
        for nivel, url in niveis.items():
            por_nivel[nivel][tema] = ler_csv(baixar(url, a.cache, fontes), nivel, a.uf)
            if not por_nivel[nivel][tema]:
                sys.exit(f"{tema}/{nivel}: nenhuma linha da UF {a.uf} — confira o nome da coluna de código em {url}")

    malha_url = MALHA.format(sigla=sigla)
    con = sqlite3.connect(baixar(malha_url, a.cache, fontes))
    tabela = con.execute("select table_name from gpkg_contents where data_type='features'").fetchone()[0]
    setores_malha = con.execute(
        f'select CD_SETOR, SITUACAO, CD_MUN, NM_MUN, CD_BAIRRO, NM_BAIRRO, CD_RGI, NM_RGI, AREA_KM2, geom from "{tabela}"'
    ).fetchall()

    # Municípios: nome vem do CSV básico.
    municipios = []
    for cod, linha in sorted(por_nivel["municipio"]["basico"].items()):
        municipios.append({"codigo": cod, "nome": linha.get("NM_MUN"), "uf": sigla, **indicadores(cod, por_nivel["municipio"])})

    # Faixa de renda dos setores de cada bairro (mediana de cada setor).
    medianas_por_bairro: dict[str, list[float]] = {}
    for cd_setor, _sit, _mun, _nm, cd_bairro, *_ in setores_malha:
        r = por_nivel["setor"]["renda"].get(cd_setor)
        v = numero(r.get("V06006")) if r else None
        if cd_bairro and cd_bairro != "." and v is not None:
            medianas_por_bairro.setdefault(cd_bairro, []).append(v)

    bairros = []
    for cod, linha in sorted(por_nivel["bairro"]["basico"].items()):
        faixa = medianas_por_bairro.get(cod, [])
        bairros.append(
            {
                "codigo": cod,
                "nome": linha.get("NM_BAIRRO"),
                "municipio": linha.get("CD_MUN"),
                "nomeMunicipio": linha.get("NM_MUN"),
                "uf": sigla,
                **indicadores(cod, por_nivel["bairro"]),
                "setoresComRenda": len(faixa),
                "faixaMedianaSetores": [min(faixa), round(mediana(faixa), 2), max(faixa)] if faixa else None,
            }
        )

    linhas = []
    for cd_setor, situacao, cd_mun, _nm_mun, cd_bairro, _nm_bairro, cd_rgi, _nm_rgi, area, geom in setores_malha:
        if a.rgi != "todas" and cd_rgi != a.rgi:
            continue
        tolerancia = a.tolerancia if situacao == "Urbana" else a.tolerancia_rural
        poligonos = simplificar(ler_gpkg(geom), tolerancia)
        linhas.append(
            [
                cd_setor,
                situacao,
                cd_mun,
                None if cd_bairro in (None, ".") else cd_bairro,
                round(area, 4) if area else None,
                *achatar(indicadores(cd_setor, por_nivel["setor"])),
                caixa(poligonos),
                [[polyline(anel) for anel in pol] for pol in poligonos],
            ]
        )
    linhas.sort(key=lambda linha: linha[0])
    setores = {
        "campos": ["codigo", "situacao", "municipio", "bairro", "areaKm2", *CAMPOS_INDICADORES, "caixa", "poligonos"],
        "setores": linhas,
    }

    hoje = dt.date.today().isoformat()
    meta = {
        "fonte": "IBGE — Censo Demográfico 2022, Agregados por Setores Censitários (resultados do universo)",
        "geradoEm": hoje,
        "uf": sigla,
        "setores": "todos da UF" if a.rgi == "todas" else f"região imediata {a.rgi}",
        "toleranciaSimplificacaoGraus": {"urbana": a.tolerancia, "rural": a.tolerancia_rural},
        "observacao": "Indicadores agregados do território; não são dados de nenhuma pessoa. Cor ou raça excluída de propósito.",
        "arquivos": fontes,
    }

    def gravar(nome: str, conteudo) -> None:
        caminho = a.saida / nome
        caminho.write_text(json.dumps(conteudo, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"{caminho}: {caminho.stat().st_size // 1024} KB", file=sys.stderr)

    gravar(f"municipios-{sigla.lower()}.json", municipios)
    gravar(f"bairros-{sigla.lower()}.json", bairros)
    gravar(f"setores-{sigla.lower()}.json" if a.rgi == "todas" else f"setores-rgi-{a.rgi}.json", setores)
    gravar("fontes.json", meta)
    print(f"{len(municipios)} municípios, {len(bairros)} bairros, {len(linhas)} setores", file=sys.stderr)


if __name__ == "__main__":
    main()
