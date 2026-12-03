"""Impressão digital do CONTEÚDO de um APK, sem a assinatura.

Soma SHA-256 de cada arquivo do pacote (nome + bytes), fora META-INF/ e o carimbo do certificado. Um APK de
teste e o de release do mesmo código devem dar o mesmo valor: só a assinatura muda (item O6 da validação).

  python3 scripts/conteudo-apk.py app.apk            -> imprime o SHA-256 do conteúdo
  python3 scripts/conteudo-apk.py teste.apk release.apk  -> compara e sai com erro se o conteúdo for diferente
"""
import hashlib
import sys
import zipfile


def conteudo(caminho: str) -> tuple[str, dict[str, str]]:
    itens: dict[str, str] = {}
    with zipfile.ZipFile(caminho) as z:
        for info in z.infolist():
            nome = info.filename
            if nome.startswith("META-INF/") or nome == "stamp-cert-sha256" or nome.endswith("/"):
                continue
            itens[nome] = hashlib.sha256(z.read(nome)).hexdigest()
    total = hashlib.sha256("".join(f"{n}\0{h}\n" for n, h in sorted(itens.items())).encode()).hexdigest()
    return total, itens


def main() -> int:
    if len(sys.argv) == 2:
        print(conteudo(sys.argv[1])[0])
        return 0
    if len(sys.argv) == 3:
        (ta, ia), (tb, ib) = conteudo(sys.argv[1]), conteudo(sys.argv[2])
        if ta == tb:
            print(f"IGUAIS: mesmo conteúdo ({ta}); só a assinatura difere.")
            return 0
        print("DIFERENTES:")
        for nome in sorted(set(ia) | set(ib)):
            if ia.get(nome) != ib.get(nome):
                print(f"  {nome}: {ia.get(nome, 'ausente')[:12]} x {ib.get(nome, 'ausente')[:12]}")
        return 1
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main())
