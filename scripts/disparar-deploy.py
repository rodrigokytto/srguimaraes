import subprocess
import time
import json
import sys

# A autenticação no GCP é feita pelo próprio workflow (Workload Identity; chave só como segredo do repositório).
# Nunca passe chave ou token como input do workflow: o valor fica no payload do evento e no log da execução.
print("Disparando deploy-guimaraes-auto.yml...")
cmd = [
    "gh", "workflow", "run", "deploy-guimaraes-auto.yml",
    "-f", "confirmar_deploy_prd=SIM",
    "-f", "modo_rapido=SIM",
]
res = subprocess.run(cmd, capture_output=True, text=True)
print("STDOUT:", res.stdout)
print("STDERR:", res.stderr)

time.sleep(5)

# Obter a run mais recente
out = subprocess.check_output([
    "gh", "run", "list",
    "--workflow=deploy-guimaraes-auto.yml",
    "--limit", "3",
    "--json", "databaseId,status,conclusion,headSha,createdAt"
], text=True)

runs = json.loads(out)
for r in runs:
    print(f"Run ID: {r['databaseId']}, Status: {r['status']}, Conclusion: {r['conclusion']}, SHA: {r['headSha'][:8]}")
