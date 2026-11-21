import os
import json
import sys
import time
import datetime
from google.oauth2 import service_account
from google.auth.transport.requests import Request

raw_key = os.environ.get("GCP_SA_KEY")
if not raw_key:
    print("ERRO: GCP_SA_KEY nao encontrada no ambiente", file=sys.stderr)
    sys.exit(1)

try:
    sa = json.loads(raw_key)
except Exception as e:
    print(f"ERRO ao parsear GCP_SA_KEY JSON: {e}", file=sys.stderr)
    sys.exit(1)

print(f"Gerando token para: {sa.get('client_email')} (projeto: {sa.get('project_id')})")
pk = sa.get("private_key", "")
print(f"DEBUG: system time UTC: {datetime.datetime.now(datetime.timezone.utc)}")
print(f"DEBUG: private_key_id = {sa.get('private_key_id')}")
print(f"DEBUG: pk length = {len(pk)}, newlines = {pk.count(chr(10))}, contains \\r = {'\\r' in pk}")
if "\\n" in pk:
    print("AVISO: Detectado \\\\n literal no private_key, normalizando...")
    pk = pk.replace("\\n", "\n")
if "\r" in pk:
    pk = pk.replace("\r", "")
sa["private_key"] = pk

creds = service_account.Credentials.from_service_account_info(
    sa,
    scopes=["https://www.googleapis.com/auth/cloud-platform"]
)

try:
    creds.refresh(Request())
except Exception as e:
    print(f"ERRO ao solicitar token OAuth2 do Google: {e}", file=sys.stderr)
    sys.exit(1)

token = creds.token
if not token:
    print("ERRO: Token gerado esta vazio", file=sys.stderr)
    sys.exit(1)

print(f"Token OAuth2 obtido com sucesso! Prefixo: {token[:15]}...")

github_output = os.environ.get("GITHUB_OUTPUT")
if github_output:
    with open(github_output, "a") as f:
        f.write(f"access_token={token}\n")
        f.write(f"project_id={sa.get('project_id')}\n")
