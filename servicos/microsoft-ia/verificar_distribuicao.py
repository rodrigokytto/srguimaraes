"""Gate de distribuição: o inventário precisa estar aprovado e corresponder aos artefatos Linux."""
import hashlib
import importlib.metadata
import json
import re
import sys
from pathlib import Path

def arquivo_de_aviso(caminho):
    """Distingue avisos legais de módulos/dados cujo caminho também contém 'license'."""
    p = Path(str(caminho))
    if p.suffix.lower() in {".py", ".pyc", ".pyo", ".json", ".gz"}:
        return False
    return bool(re.search(r"\.dist-info/licenses/", str(caminho), re.I) or re.search(r"licen[cs]e|copying|copyright|notice", p.name, re.I))

def verificar(auditoria, lock, distribuicoes, complementos=None):
    if not auditoria.get("aprovacaoFinal") or auditoria.get("bloqueiosConfirmados"):
        raise ValueError("Distribuição bloqueada: auditoria final pendente ou licenças sem autorização.")
    if hashlib.sha256(lock).hexdigest() != auditoria.get("lockSHA256"):
        raise ValueError("Lock diferente do inventário aprovado.")
    nome = lambda n: re.sub(r"[-_.]+", "-", n).lower()
    esperadas = {nome(d["pacote"]):d for d in auditoria["distribuicoes"]}
    presentes = {nome(d.metadata["Name"]):d for d in distribuicoes}
    complementos = Path(complementos) if complementos is not None else Path(__file__).parent / "avisos-complementares"
    if set(presentes) != set(esperadas):
        raise ValueError("Distribuições ausentes ou não auditadas no ambiente.")
    for n, d in presentes.items():
        esperado = esperadas[n]
        if d.version != esperado["versao"]:
            raise ValueError("Versão diferente do inventário aprovado.")
        arquivos = {str(p):p for p in d.files or []}
        avisos = {str(p) for p in d.files or [] if arquivo_de_aviso(p) and p.locate().is_file()}
        if avisos != {a["arquivo"] for a in esperado["avisos"]}:
            raise ValueError(f"Avisos de licença alterados ou não auditados em {n} {d.version}.")
        if not avisos:
            adicionais = [a for a in auditoria.get("avisosComplementares", []) if nome(a["pacote"]) == n and a["versao"] == d.version]
            if not adicionais:
                raise ValueError("Pacote sem aviso local ou complemento verificado.")
            for a in adicionais:
                arquivo = a["arquivoLocal"]
                if Path(arquivo).name != arquivo:
                    raise ValueError("Caminho de aviso complementar inválido.")
                f = complementos / arquivo
                if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest() != a["sha256"]:
                    raise ValueError("Aviso complementar ausente ou alterado.")
        for a in esperado["avisos"]:
            f = arquivos[a["arquivo"]].locate()
            if hashlib.sha256(f.read_bytes()).hexdigest() != a["sha256"]:
                raise ValueError("Conteúdo de licença diferente do inventário aprovado.")
    return {"ok":True,"distribuicoes":len(presentes),"lockSHA256":auditoria["lockSHA256"]}

if __name__ == "__main__":
    try:
        inventario, lock = map(Path, sys.argv[1:])
        print(json.dumps(verificar(json.loads(inventario.read_text()), lock.read_bytes(), importlib.metadata.distributions())))
    except Exception as e:
        # Mensagens próprias não incluem valores de configuração nem conteúdo documental.
        print(str(e) if isinstance(e, ValueError) else "Não foi possível verificar os artefatos.", file=sys.stderr)
        sys.exit(2)
