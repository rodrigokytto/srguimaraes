#!/usr/bin/env python3
"""Empacota fontes selecionadas do workspace e verifica cada entrada pelo SHA-256."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / "entregas"
PASTAS = {"apps", "packages", "docs", "specs", "scripts", "e2e", "infra", "servicos", "vendor", ".github", ".specify", "reports", "research_notes", "prototipo"}
EXCLUIDAS = {"node_modules", ".git", ".turbo", "dist", "build", "coverage", "test-results", "playwright-report", "output", "entregas", "__pycache__", ".cache", "dados", "data", "backups", "secrets"}
EXTENSOES = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".yaml", ".yml", ".sql", ".md", ".html", ".css", ".sh", ".py", ".toml", ".txt", ".csv", ".tsv", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff", ".woff2", ".tf", ".conf"}
TEXTO = EXTENSOES - {".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff", ".woff2"}
SEGREDOS = re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bAIza[0-9A-Za-z_-]{35}\b")


def permitido(nome):
    p = Path(nome)
    partes = p.parts
    amostra_publica = nome in {
        "packages/mod-imobiliaria/dados/guimaraes-acervo.json", "packages/mod-imobiliaria/dados/guimaraes-fotos.txt",
        "packages/mod-leiloes/dados/amostra-caixa-MT.csv", "packages/mod-leiloes/dados/amostra-caixa-detalhe-leilao.html",
        "packages/mod-leiloes/dados/amostra-caixa-detalhe-venda.html", "packages/mod-leiloes/dados/amostra-juros-bcb-bancos.json",
        "packages/mod-leiloes/dados/amostra-uniao-imovel.json", "packages/mod-leiloes/dados/amostra-uniao-lista.json",
        "packages/mod-leiloes/dados/municipios-ibge.json", "packages/mod-leiloes/dados/populacao-ibge.json",
    }
    if p.is_absolute() or ".." in partes or any(x in EXCLUIDAS and not (x == "dados" and amostra_publica) for x in partes):
        return False
    if any(x.lower().startswith(".env") for x in partes):
        return False
    if any(re.search(r"credential|credencial|service.account|token\.json|secret\.json|\.pem$|\.key$|\.p12$|\.tfstate", x, re.I) for x in partes):
        return False
    if len(partes) > 1 and partes[0] not in PASTAS:
        return False
    if len(partes) == 1 and nome in {".mcp.json", ".gitleaksignore"}:
        return False
    return p.suffix.lower() in EXTENSOES or p.name in {"Dockerfile", ".gitignore", ".dockerignore", ".gcloudignore"}


def main():
    nomes = subprocess.check_output(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=RAIZ).decode().split("\0")
    arquivos = {}
    omitidos = []
    for nome in sorted(set(nomes) - {""}):
        caminho = RAIZ / nome
        if not permitido(nome) or not caminho.is_file() or caminho.is_symlink():
            omitidos.append(nome)
            continue
        conteudo = caminho.read_bytes()
        if caminho.suffix.lower() in TEXTO and SEGREDOS.search(conteudo):
            raise RuntimeError(f"Possível credencial: pacote interrompido em {nome}")
        arquivos[nome] = conteudo
    # Configuração do Spec Kit pode estar ignorada pelo Git; não contém credenciais.
    arquivos[".specify/feature.json"] = json.dumps({"feature_directory": "specs/016-eventos-fechamento-entrega"}, indent=2).encode()
    manifesto = {"formato": 1, "origem": "workspace atual, incluindo alterações não commitadas", "arquivos": {
        nome: {"bytes": len(dados), "sha256": hashlib.sha256(dados).hexdigest()} for nome, dados in arquivos.items()
    }, "omitidos": omitidos}
    arquivos["MANIFESTO.json"] = json.dumps(manifesto, ensure_ascii=False, indent=2).encode()
    DESTINO.mkdir(exist_ok=True)
    destino = DESTINO / "imob-facil-entrega-fase-016.zip"
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as pacote:
        for nome, conteudo in arquivos.items():
            info = zipfile.ZipInfo(nome, (2026, 10, 23, 0, 0, 0))
            info.external_attr = ((0o100755 if nome.endswith((".sh", ".py")) else 0o100644) << 16)
            info.compress_type = zipfile.ZIP_DEFLATED
            pacote.writestr(info, conteudo)
    with zipfile.ZipFile(destino) as pacote:
        assert pacote.testzip() is None, "CRC inválido"
        assert set(pacote.namelist()) == set(arquivos), "Conteúdo inesperado"
        for nome, item in manifesto["arquivos"].items():
            assert permitido(nome), nome
            assert hashlib.sha256(pacote.read(nome)).hexdigest() == item["sha256"], nome
        for obrigatorio in ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "docs/ENTREGA-E-PENDENCIAS.md",
                            "packages/mod-imobiliaria/migrations/0005_eventos_pedido.sql", "packages/mod-crm/migrations/0003_fechamento.sql"]:
            assert obrigatorio in pacote.namelist(), f"Arquivo obrigatório ausente: {obrigatorio}"
    digest = hashlib.sha256(destino.read_bytes()).hexdigest()
    destino.with_suffix(".zip.sha256").write_text(f"{digest}  {destino.name}\n")
    print(json.dumps({"pacote": str(destino.relative_to(RAIZ)), "arquivos": len(arquivos), "bytes": destino.stat().st_size, "sha256": digest, "verificado": True}, ensure_ascii=False))


if __name__ == "__main__":
    main()
