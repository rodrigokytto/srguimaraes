import subprocess
import time
import sys
import re

job_id = "137089845620"
start = time.time()
print(f"Acompanhando job {job_id} em tempo real...", flush=True)

while True:
    res = subprocess.run(["gh", "run", "view", "--job", job_id], capture_output=True, text=True)
    clean = re.sub(r"\x1b\[[0-9;]*[a-zA-Z]", "", res.stdout)
    lines = clean.splitlines()
    steps = [l.strip() for l in lines if ("✓" in l or "*" in l or "X" in l) and not l.strip().startswith("* main") and not l.strip().startswith("* build")]
    elapsed = int(time.time() - start)
    
    # Exibe os passos que estão rodando ou acabaram de rodar
    active = [s for s in steps if s.startswith("*")]
    print(f"[{elapsed}s] Ativos: {', '.join(active)}", flush=True)

    if any("✓ Deploy no Cloud Run (Producao)" in s for s in steps):
        print("\n=======================================================", flush=True)
        print("DEPLOY NO CLOUD RUN CONCLUÍDO COM SUCESSO!", flush=True)
        print("=======================================================", flush=True)
        sys.exit(0)
    
    if any(s.startswith("X") for s in steps):
        print("\n=======================================================", flush=True)
        print("FALHA DETECTADA:", flush=True)
        print("\n".join(steps), flush=True)
        print("=======================================================", flush=True)
        sys.exit(1)
        
    time.sleep(15)
