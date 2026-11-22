import subprocess
import json
import time
import sys
import re

run_id = sys.argv[1] if len(sys.argv) > 1 else "44539859038"
print(f"Monitorando workflow de deploy {run_id} no GitHub Actions...")

start_time = time.time()
while True:
    cmd = f"gh run view {run_id} --json status,conclusion,jobs > /tmp/run_status.json"
    ret = subprocess.run(cmd, shell=True, cwd="/home/ubuntu/repos/Imob_facil")
    if ret.returncode == 0:
        try:
            with open("/tmp/run_status.json", "rb") as f:
                raw = f.read().decode("utf-8", errors="ignore")
            clean = re.sub(r"\x1b\[[0-9;]*[a-zA-Z]", "", raw)
            data = json.loads(clean)

            status = data.get("status")
            conclusion = data.get("conclusion")
            jobs = data.get("jobs", [])

            info = []
            for j in jobs:
                j_name = j.get("name")
                j_status = j.get("status")
                j_conc = j.get("conclusion") or ""
                current_step = ""
                for s in j.get("steps", []):
                    if s.get("status") == "in_progress":
                        current_step = s.get("name")
                        break
                info.append(f"{j_name}: {j_status}/{j_conc} [{current_step}]")

            elapsed = int(time.time() - start_time)
            print(f"[{elapsed}s] {status} | {' | '.join(info)}", flush=True)

            if status == "completed":
                print(f"\n=======================================================", flush=True)
                print(f"Workflow {run_id} finalizado com status: {conclusion}!", flush=True)
                print(f"=======================================================", flush=True)
                if conclusion != "success":
                    sys.exit(1)
                sys.exit(0)
        except Exception as e:
            print(f"Erro ao processar JSON: {e}", flush=True)
    time.sleep(20)
