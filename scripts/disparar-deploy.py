import subprocess
import time
import json
import sys

with open("/tmp/gcp_sa_key_b64.txt", "r") as f:
    key_b64 = f.read().strip()

print("Disparando deploy-casanova-auto.yml com chave SA GCP override...")
cmd = [
    "gh", "workflow", "run", "deploy-casanova-auto.yml",
    "-f", "confirmar_deploy_prd=SIM",
    "-f", "modo_rapido=SIM",
    "-f", f"gcp_sa_key_override={key_b64}"
]
res = subprocess.run(cmd, capture_output=True, text=True)
print("STDOUT:", res.stdout)
print("STDERR:", res.stderr)

time.sleep(5)

# Obter a run mais recente
out = subprocess.check_output([
    "gh", "run", "list",
    "--workflow=deploy-casanova-auto.yml",
    "--limit", "3",
    "--json", "databaseId,status,conclusion,headSha,createdAt"
], text=True)

runs = json.loads(out)
for r in runs:
    print(f"Run ID: {r['databaseId']}, Status: {r['status']}, Conclusion: {r['conclusion']}, SHA: {r['headSha'][:8]}")
