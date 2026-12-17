"""Entrada opcional para a coleta gerenciada da plataforma, sem regravar o acervo em Git.

A coleta diária principal permanece no Cloud Workflows. Este cliente só solicita uma
fonte já cadastrada; habilitação, limites, bloqueios e idempotência continuam no servidor.
Por padrão apenas confere o plano. --executar exige credencial fornecida pelo operador.
"""
import argparse
import json
import os
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class FalhaColeta(Exception):
    pass


class SemRedirecionamento(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def conferir_base(base):
    u = urlsplit(base)
    permitido = u.hostname in {
        "nossaguimaraes.kytto.com.br",
        "guimaraes-teste-nedqnqyahq-uc.a.run.app",
    } or bool(re.fullmatch(r"[a-z0-9-]+---guimaraes-teste-nedqnqyahq-uc\.a\.run\.app", u.hostname or ""))
    if (u.scheme != "https" or not permitido or u.username is not None or u.password is not None
            or u.port is not None or u.path not in ("", "/") or u.query or u.fragment):
        raise FalhaColeta("Use somente o endereço HTTPS autorizado da plataforma.")
    return base.rstrip("/")


def requisitar_json(url, token, metodo):
    req = Request(url, data=b"{}" if metodo == "POST" else None, method=metodo,
                  headers={"x-agendador-token": token, "Accept": "application/json",
                           "Content-Type": "application/json"})
    try:
        with build_opener(SemRedirecionamento()).open(req, timeout=900) as resp:
            bruto = resp.read(65537)
            if len(bruto) > 65536:
                raise FalhaColeta("Resposta excede o limite do contrato.")
            return json.loads(bruto)
    except HTTPError as e:
        # O corpo e os cabeçalhos podem conter contexto interno; nunca são impressos.
        raise FalhaColeta(f"Servidor respondeu HTTP {e.code}; confira a Central de Integrações.") from None
    except (URLError, TimeoutError, ValueError):
        raise FalhaColeta("Não foi possível concluir a leitura do servidor.") from None


def rodar(base, fonte, token, executar=False, requisitar=requisitar_json):
    base = conferir_base(base)
    if not re.fullmatch(r"[a-z][a-z0-9_-]{0,79}", fonte):
        raise FalhaColeta("Informe o identificador de uma fonte cadastrada.")
    if not executar:
        return {"modo": "validacao_sem_coleta", "fonte": fonte,
                "credencialConfigurada": bool(token), "gravacoesLocais": 0}
    if not token:
        raise FalhaColeta("Credencial do agendador não configurada; nenhuma coleta solicitada.")
    lista = requisitar(base + "/mercado/fontes", token, "GET")
    if not isinstance(lista, dict) or not isinstance(lista.get("fontes"), list):
        raise FalhaColeta("Lista de fontes fora do contrato.")
    if fonte not in lista["fontes"]:
        raise FalhaColeta("Fonte não consta no catálogo autorizado do servidor.")
    r = requisitar(base + "/mercado/coletar/" + fonte, token, "POST")
    if not isinstance(r, dict) or r.get("fonte") != fonte or r.get("estado") not in {
        "concluida", "executando", "sem_execucao"
    }:
        raise FalhaColeta("Estado da coleta exige conferência na Central de Integrações.")
    recebidos = r.get("recebidos")
    if type(recebidos) is not int or recebidos < 0:
        raise FalhaColeta("Contagem da coleta fora do contrato.")
    return {"modo": "solicitacao_gerenciada", "fonte": fonte,
            "estadoInformadoPeloServidor": r["estado"], "ultimoTotalRecebido": recebidos,
            "execucaoNovaNaoInferida": True, "gravacoesLocais": 0}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--fonte", required=True)
    p.add_argument("--executar", action="store_true")
    args = p.parse_args()
    try:
        resultado = rodar(os.environ.get("MERCADO_PLATAFORMA_URL", "https://nossaguimaraes.kytto.com.br"),
                          args.fonte, os.environ.get("MERCADO_AGENDADOR_TOKEN", ""), args.executar)
        print(json.dumps(resultado, ensure_ascii=False))
        return 0
    except FalhaColeta as e:
        print(str(e), file=sys.stderr)
        return 1
    except ValueError:
        print("Configuração ou resposta fora do contrato.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
