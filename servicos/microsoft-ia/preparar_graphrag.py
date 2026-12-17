"""Derivação MIT reproduzível: somente versão, contrato NLTK e aviso de alteração.

Preserva bytes de todos os módulos Microsoft. Não remove dependências nem falsifica
versões instaladas. O novo contrato precisa passar por pip check e testes reais.
"""
import base64
import csv
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import urllib.request
import zipfile

def derivar(original, receita):
    if hashlib.sha256(original).hexdigest() != receita["sha256Origem"]:
        raise ValueError("Distribuição original diverge do hash oficial fixado.")
    antigo = f"graphrag-{receita['versaoOriginal']}.dist-info/"
    novo = f"graphrag-{receita['versaoDerivada']}.dist-info/"
    arquivos, origens = {}, set()
    with zipfile.ZipFile(io.BytesIO(original)) as z:
        if len(z.infolist()) > 2000 or sum(i.file_size for i in z.infolist()) > 20000000:
            raise ValueError("Distribuição excedida.")
        for i in z.infolist():
            p = PurePosixPath(i.filename)
            if p.is_absolute() or ".." in p.parts or i.filename in origens:
                raise ValueError("Caminho inválido na distribuição.")
            origens.add(i.filename)
            if i.is_dir(): continue
            if i.filename.endswith(("RECORD.jws", "RECORD.p7s")):
                raise ValueError("Distribuição assinada exige outro procedimento.")
            if i.filename == antigo+"RECORD": continue
            nome = novo+i.filename[len(antigo):] if i.filename.startswith(antigo) else i.filename
            arquivos[nome] = z.read(i.filename)
    meta = novo+"METADATA"
    for antes, depois in [(f"Version: {receita['versaoOriginal']}\n", f"Version: {receita['versaoDerivada']}\n"), (f"Requires-Dist: {receita['nltkOriginal']}\n", f"Requires-Dist: {receita['nltkCorrigido']}\n")]:
        if arquivos[meta].count(antes.encode()) != 1:
            raise ValueError("Contrato upstream diferente do revisado.")
        arquivos[meta] = arquivos[meta].replace(antes.encode(), depois.encode())
    wheel = novo+"WHEEL"
    if b"Tag: py3-none-any" not in arquivos[wheel]:
        raise ValueError("Somente distribuição Python pura foi auditada.")
    linhas = arquivos[wheel].decode().splitlines()
    arquivos[wheel] = ("\n".join("Generator: nossaguimaraes-correcao-metadata-1" if l.startswith("Generator:") else l for l in linhas)+"\n").encode()
    arquivos[novo+"NOTICE-NOSSA_GUIMARAES"] = (f"Derivação da distribuição MIT Microsoft GraphRAG {receita['versaoOriginal']}.\nVersão: {receita['versaoDerivada']}.\nOrigem: {receita['origem']}\nSHA256 original: {receita['sha256Origem']}\nAlteração de dependência: {receita['nltkOriginal']} -> {receita['nltkCorrigido']}.\n{receita['motivo']}\nTodos os módulos Python e avisos upstream foram preservados sem alterações.\n").encode()
    registro = io.StringIO(); escritor = csv.writer(registro, lineterminator="\n")
    for nome, b in sorted(arquivos.items()):
        escritor.writerow([nome, "sha256="+base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().rstrip("="), len(b)])
    escritor.writerow([novo+"RECORD", "", ""])
    arquivos[novo+"RECORD"] = registro.getvalue().encode()
    resultado = io.BytesIO()
    with zipfile.ZipFile(resultado, "w", compression=zipfile.ZIP_STORED) as z:
        for nome, b in sorted(arquivos.items()):
            info = zipfile.ZipInfo(nome, date_time=(2026,10,23,0,0,0)); info.external_attr = 0o100644 << 16
            z.writestr(info,b)
    b = resultado.getvalue()
    if receita.get("sha256Derivada") and hashlib.sha256(b).hexdigest() != receita["sha256Derivada"]:
        raise ValueError("Derivação não corresponde ao hash revisado.")
    return b

if __name__ == "__main__":
    raiz = Path(__file__).parent
    receita = json.loads((raiz/"correcoes/graphrag.json").read_text())
    if not receita["origem"].startswith("https://files.pythonhosted.org/"):
        raise ValueError("Origem não autorizada.")
    with urllib.request.urlopen(receita["origem"], timeout=40) as r: original = r.read(5000001)
    if len(original)>5000000: raise ValueError("Distribuição excedida.")
    b = derivar(original, receita)
    destino = raiz/"vendor"/f"graphrag-{receita['versaoDerivada']}-py3-none-any.whl"
    destino.parent.mkdir(exist_ok=True)
    (destino.parent/f"graphrag-{receita['versaoOriginal']}-py3-none-any.whl").write_bytes(original)
    destino.write_bytes(b)
    print(json.dumps({"arquivo":destino.name,"sha256":hashlib.sha256(b).hexdigest(),"modulosMicrosoftAlterados":False}))
