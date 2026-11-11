"""Gera a locução pt-BR frase a frase e devolve o áudio único + as legendas sincronizadas.

Uso: python3 locucao.py roteiro.json saida.wav
O roteiro traz "falas": [{"texto": ..., "inicio": segundos}]. Cada fala começa no tempo pedido (ou logo
após a anterior, se ainda estiver falando). O motor de voz é configurável:
- kokoro (local, padrão): Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT), vozes pt-BR pf_dora, pm_alex e
  pm_santa. Roda em CPU mais rápido que o tempo real e pode ser usada comercialmente.
- piper (local, rascunho): voz pt_BR-faber-medium. ATENÇÃO: derivada da voz base "lessac", cuja licença
  restringe uso comercial — usar só para prévia.
- google (produção): Google Cloud Text-to-Speech (Chirp 3 HD pt-BR), pela conta de serviço do GCP.
"""
import json, os, subprocess, sys, tempfile, wave

rot = json.load(open(sys.argv[1]))
saida = sys.argv[2]
motor = rot.get("voz", {}).get("motor", "kokoro")
modelo = rot.get("voz", {}).get("modelo", "")
tmp = tempfile.mkdtemp()
pedacos, legendas, cursor = [], [], 0.0


def duracao(arq):
    with wave.open(arq) as w:
        return w.getnframes() / w.getframerate()


def alinhar_palavras(arq, texto, ini, dur):
    """Alinha início e fim de cada palavra via WhisperX (quando disponível) ou ponderação fonética por sílabas."""
    tokens = [p for p in texto.strip().split() if p]
    if not tokens:
        return []
    try:
        import whisperx  # type: ignore

        dispositivo = "cuda" if os.environ.get("ESTUDIO_GPU") == "1" else "cpu"
        if "_wx_align" not in globals():
            globals()["_wx_align"] = whisperx.load_align_model(language_code="pt", device=dispositivo)
        modelo_a, meta = globals()["_wx_align"]
        audio_wx = whisperx.load_audio(arq)
        seg = [{"text": texto, "start": 0.0, "end": dur}]
        alinhado = whisperx.align(seg, modelo_a, meta, audio_wx, dispositivo, return_char_alignments=False)
        palavras_wx = alinhado.get("word_segments") or []
        if palavras_wx:
            return [
                {
                    "palavra": w.get("word", ""),
                    "de": round(ini + float(w.get("start", 0.0)), 3),
                    "ate": round(ini + float(w.get("end", dur)), 3),
                }
                for w in palavras_wx
                if w.get("word")
            ]
    except Exception:
        pass
    pesos = [max(len(p.strip(".,!?;:—-")), 1) for p in tokens]
    soma = sum(pesos)
    t_atual = ini
    saida_palavras = []
    for p, peso in zip(tokens, pesos):
        dt = dur * (peso / soma)
        saida_palavras.append({"palavra": p, "de": round(t_atual, 3), "ate": round(t_atual + dt, 3)})
        t_atual += dt
    return saida_palavras


def tempo_ass(seg):
    h = int(seg // 3600)
    m = int((seg % 3600) // 60)
    s = int(seg % 60)
    cs = int(round((seg - int(seg)) * 100))
    if cs >= 100:
        s += 1
        cs = 0
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def salvar_ass(caminho_ass, lista_legendas):
    """Exporta legendas SubStation Alpha (.ass) com tags \\kf centesimais palavra por palavra."""
    cabecalho = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Karaoke,Montserrat,52,&H0000D4FF,&H00FFFFFF,&H001E160F,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,60,60,680,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    linhas = [cabecalho.strip()]
    for item in lista_legendas:
        ini = tempo_ass(item["de"])
        fim = tempo_ass(item["ate"])
        partes_k = []
        for p in item.get("palavras", []):
            cs = max(1, int(round((p["ate"] - p["de"]) * 100)))
            partes_k.append(f"{{\\kf{cs}}}{p['palavra']}")
        texto_k = " ".join(partes_k) if partes_k else item["texto"]
        linhas.append(f"Dialogue: 0,{ini},{fim},Karaoke,,0,0,0,,{texto_k}")
    with open(caminho_ass, "w", encoding="utf-8") as f_ass:
        f_ass.write("\n".join(linhas) + "\n")


for i, f in enumerate(rot["falas"]):
    arq = os.path.join(tmp, f"f{i}.wav")
    if motor == "kokoro":
        import soundfile as sf
        from kokoro_onnx import Kokoro

        if "kokoro" not in globals():
            pasta = rot["voz"].get("pasta", os.path.dirname(modelo) if modelo else ".")
            globals()["kokoro"] = Kokoro(os.path.join(pasta, "kokoro-v1.0.onnx"), os.path.join(pasta, "voices-v1.0.bin"))
        audio, sr = kokoro.create(f["texto"], voice=rot["voz"].get("voz", "pf_dora"),
                                  speed=rot["voz"].get("velocidade", 1.0), lang="pt-br")
        sf.write(arq, audio, sr, subtype="PCM_16")
    elif motor == "piper":
        subprocess.run([sys.executable, "-m", "piper", "-m", modelo, "-f", arq, "--length-scale",
                        str(rot.get("voz", {}).get("ritmo", 0.95))], input=f["texto"].encode(), check=True,
                       capture_output=True)
    else:
        raise SystemExit("Motor de voz de produção: configure Google TTS (Chirp 3 HD pt-BR) no servidor.")
    d = duracao(arq)
    ini = max(f.get("inicio", cursor), cursor + 0.15)
    pedacos.append((ini, arq))
    palavras = alinhar_palavras(arq, f["texto"], ini, d)
    legendas.append({"de": round(ini, 2), "ate": round(ini + d, 2), "texto": f["texto"], "palavras": palavras})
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
salvar_ass(saida.replace(".wav", ".legendas.ass"), legendas)
print("LOCUCAO", saida, round(cursor, 2), "s", len(legendas), "falas")
