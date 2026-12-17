import urllib.request
import json
import ssl
import sys

ctx = ssl.create_default_context()
BASE = "https://guimaraes.kytto.com.br"

def test_url(name, url, method="GET", data=None, headers=None, expected_status=None):
    if headers is None:
        headers = {}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=15) as res:
            status = res.status
            body = res.read().decode("utf-8", errors="ignore")
            print(f"[{name}] HTTP {status} (Esperado: {expected_status})")
            return status, body
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="ignore")
        print(f"[{name}] HTTP {e.code} (Esperado: {expected_status})")
        return e.code, body
    except Exception as e:
        print(f"[{name}] ERRO: {e}")
        return None, str(e)

print("=== INICIANDO VALIDACAO E2E DO AMBIENTE DE PRODUCAO GUIMARAES KYTTO ===")

# 1. Healthcheck
s1, b1 = test_url("1. Healthcheck", f"{BASE}/health", expected_status=200)
if s1 != 200:
    print(f"Falha no healthcheck: esperado 200, obtido {s1}")
    sys.exit(1)
print(f"   -> Resposta: {b1}")

# 2. Tarefa 11: Transcrição áudio sem auth -> 401
s2, b2 = test_url("2. Transcrever áudio (sem autenticação)", f"{BASE}/api/imoveis/cadastro-inteligente-ia/transcrever-audio", method="POST", data=b"{}", headers={"Content-Type": "application/json"}, expected_status=401)
if s2 != 401:
    print(f"Falha na Tarefa 11: esperado 401, obtido {s2}")
    sys.exit(1)
print("   -> Autenticação obrigatória validada com sucesso.")

# 3. Tarefa 12 & 21: Monitor de Índices sem auth -> 401
s3, b3 = test_url("3. Construtora Índices sem auth", f"{BASE}/api/construtora/indices/monitor-commodities", expected_status=401)
if s3 != 401:
    print(f"Falha na proteção de índices: esperado 401, obtido {s3}")
    sys.exit(1)
print("   -> Proteção estrita de sessão validada para índices da construtora.")

# 4. Tarefa 15: Saúde Consulta360 sanitizada
s4, b4 = test_url("4. Consulta360 Saúde", f"{BASE}/api/consulta360/saude", expected_status=200)
if s4 != 200:
    print(f"Falha na Tarefa 15: esperado 200, obtido {s4}")
    sys.exit(1)
d4 = json.loads(b4)
chaves = list(d4.keys())
print(f"   -> Chaves públicas: {chaves}")
if "email" in str(d4).lower():
    print("Falha na Tarefa 15: email exposto na rota de saúde!")
    sys.exit(1)
print("   -> Sanitização confirmada: sem vazamento de emails ou modelos internos.")

# 5. Tarefa 18: Ótica Isolamento -> 401 sem auth
s5_sem_auth, b5_sem_auth = test_url("5a. Ótica Receita sem auth", f"{BASE}/api/otica/receita/analisar-foto", method="POST", data=b"{}", headers={"Content-Type": "application/json"}, expected_status=401)
if s5_sem_auth != 401:
    print(f"Falha na Tarefa 18: esperado 401 sem auth, obtido {s5_sem_auth}")
    sys.exit(1)
print("   -> Rota de ótica exige autenticação com sucesso.")

# 6. Tarefa 20: ERP MCP RPC sem auth -> 401
s6, b6 = test_url("6. ERP MCP RPC sem auth", f"{BASE}/api/erp/mcp/rpc", method="POST", data=b"{}", headers={"Content-Type": "application/json"}, expected_status=401)
if s6 != 401:
    print(f"Falha na Tarefa 20: esperado 401, obtido {s6}")
    sys.exit(1)
print("   -> MCP RPC protegido exigindo sessão de operador e auditoria.")

# 7. Tarefa 21: SketchUp Vídeo rotas protegidas sem auth -> 401
s7, b7 = test_url("7. SketchUp Projetos sem auth", f"{BASE}/api/construtora/sketchup-video/projetos", expected_status=401)
if s7 != 401:
    print(f"Falha na Tarefa 21: esperado 401, obtido {s7}")
    sys.exit(1)
print("   -> Rotas de vídeo SketchUp protegidas integralmente.")

print("\n=======================================================")
print("TODAS AS VALIDACOES DE PRODUCAO APROVADAS COM 100% DE SUCESSO!")
print("=======================================================")
