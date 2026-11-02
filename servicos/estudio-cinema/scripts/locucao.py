"""Gera a locução pt-BR frase a frase e devolve o áudio único + as legendas sincronizadas.

Uso: python3 locucao.py roteiro.json saida.wav
O roteiro traz "falas": [{"texto": ..., "inicio": segundos}]. Cada fala começa no tempo pedido (ou logo
após a anterior, se ainda estiver falando). O motor de voz é configurável:
- piper (local, rascunho): voz pt_BR-faber-medium. ATENÇÃO: derivada da voz base "lessac", cuja licença
  restringe uso comercial — usar só para prévia.
- google (produção): Google Cloud Text-to-Speech (Chirp 3 HD pt-BR), pela conta de serviço do GCP.
"""
import json, os, subprocess, sys, tempfile, wave

rot = json.load(open(sys.argv[1]))
saida = sys.argv[2]
motor = rot.get("voz", {}).get("motor", "piper")
modelo = rot.get("voz", {}).get("modelo", "")
tmp = tempfile.mkdtemp()
pedacos, legendas, cursor = [], [], 0.0


def duracao(arq):
    with wave.open(arq) as w:
        return w.getnframes() / w.getframerate()


for i, f in enumerate(rot["falas"]):
    arq = os.path.join(tmp, f"f{i}.wav")
    if motor == "piper":
        subprocess.run([sys.executable, "-m", "piper", "-m", modelo, "-f", arq, "--length-scale",
                        str(rot.get("voz", {}).get("ritmo", 0.95))], input=f["texto"].encode(), check=True,
                       capture_output=True)
    else:
        raise SystemExit("Motor de voz de produção: configure Google TTS (Chirp 3 HD pt-BR) no servidor.")
    d = duracao(arq)
    ini = max(f.get("inicio", cursor), cursor + 0.15)
    pedacos.append((ini, arq))
    legendas.append({"de": round(ini, 2), "ate": round(ini + d, 2), "texto": f["texto"]})
    cursor = ini + d

# monta a faixa única no tempo certo (48 kHz)
filtros, entradas = [], []
for i, (ini, arq) in enumerate(pedacos):
    entradas += ["-i", arq]
    filtros.append(f"[{i}:a]aresample=48000,adelay={int(ini * 1000)}|{int(ini * 1000)}[a{i}]")
mix = "".join(f"[a{i}]" for i in range(len(pedacos)))
filtros.append(f"{mix}amix=inputs={len(pedacos)}:normalize=0,highpass=f=80,acompressor=threshold=0.1:ratio=3,"
               f"loudnorm=I=-16:TP=-1.5[o]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entradas, "-filter_complex", ";".join(filtros), "-map", "[o]",
                "-ac", "1", "-ar", "48000", saida], check=True)
json.dump(legendas, open(saida.replace(".wav", ".legendas.json"), "w"), ensure_ascii=False, indent=1)
print("LOCUCAO", saida, round(cursor, 2), "s", len(legendas), "falas")
