import json
import urllib.request
import urllib.parse

req = urllib.request.Request(
    "http://localhost:3108/painel/entrar",
    data=json.dumps({"site": "guimaraes", "usuario": "admin", "senha": "Senha-equipe-ficticia-E2E"}).encode(),
    headers={"Content-Type": "application/json"}
)
res = urllib.request.urlopen(req)
sessao = json.loads(res.read())
token = sessao["token"]

input_json = json.dumps({"pagina": 1, "limite": 10})
url = f"http://localhost:3108/trpc/pessoas.clientes.pesquisar?input={urllib.parse.quote(input_json)}"
req2 = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
res2 = urllib.request.urlopen(req2)
data2 = json.loads(res2.read())
itens = data2.get("result", {}).get("data", {}).get("itens", [])
print(f"Total itens: {len(itens)}")
for c in itens:
    cid = c.get("id")
    cnome = c.get("nome")
    print(f"- ID: {cid} | Nome: {cnome}")
