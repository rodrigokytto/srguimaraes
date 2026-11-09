"""Ensaio com clamd real em contêiner, usando apenas bytes fictícios."""
import hashlib
import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080"


def verificar(dados):
    pedido = urllib.request.Request(
        BASE + "/verificar", data=dados, headers={"Content-Type": "application/octet-stream"}
    )
    with urllib.request.urlopen(pedido, timeout=29) as resposta:
        retorno = json.load(resposta)
    assert retorno["motor"] == "clamav" and retorno["sha256"] == hashlib.sha256(dados).hexdigest()
    return retorno


with urllib.request.urlopen(BASE + "/saude", timeout=3) as resposta:
    saude = json.load(resposta)
assert saude["ok"] and saude["versao"] == "1.4.6"
limpo = verificar(b"Documento inteiramente ficticio de homologacao.")
assert limpo["situacao"] == "limpo"
eicar = b"X5O!P%@AP[4\\PZX54(P^)7CC)7}" + b"$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
infectado = verificar(eicar)
assert infectado["situacao"] == "infectado" and "EICAR" in infectado["assinatura"].upper()
limite = 8 * 1024 * 1024
assert verificar(b"A" * limite)["situacao"] == "limpo"
pedido = urllib.request.Request(
    BASE + "/verificar", data=b"A" * (limite + 1), headers={"Content-Type": "application/octet-stream"}
)
try:
    with urllib.request.urlopen(pedido, timeout=8):
        raise AssertionError("Corpo acima do limite foi aceito.")
except urllib.error.HTTPError as erro:
    assert erro.code == 413 and json.load(erro) == {"ok": False}
with urllib.request.urlopen(BASE + "/saude", timeout=3) as resposta:
    assert json.load(resposta)["ok"]
print(json.dumps({"ok": True, "saude": saude, "limpo": True, "eicarDetectado": True, "limiteValido": True, "excessoHttp": 413, "saudeAposRecusa": True}))
