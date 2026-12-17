import json
import urllib.request
import urllib.error

BASE_URL = "https://guimaraes.kytto.com.br"

testes = [
    {
        "nome": "Healthcheck e Revisão (/saude)",
        "metodo": "GET",
        "url": f"{BASE_URL}/saude",
        "esperado": [200],
        "descricao": "Verificar se a nova revisão e o commit bcdf3361 estão ativos em PRD"
    },
    {
        "nome": "WhatsApp Conversas - Proteção LGPD (Correção 0005)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/gestao-portal/atendimento/whatsapp/conversas",
        "esperado": [401],
        "descricao": "Nenhuma conversa de cliente pode ser exposta sem autenticação"
    },
    {
        "nome": "Declaração de Quitação Anual - Proteção LGPD (Correção 0004)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/cliente/declaracao-quitacao-anual",
        "esperado": [401],
        "descricao": "Dados fiscais e declaração não podem ser acessados sem sessão do cliente"
    },
    {
        "nome": "Ordens de Serviço do Cliente - Proteção LGPD (Correção 0004)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/cliente/ordens-servico",
        "esperado": [401],
        "descricao": "Ordens de serviço prediais não podem ser acessadas sem sessão do cliente"
    },
    {
        "nome": "Catálogo de Imóveis do Roteiro - Proteção LGPD",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/crm/visitas-roteiro/imoveis-catalogo",
        "esperado": [401],
        "descricao": "Catálogo do CRM e endereços privados não podem ser expostos sem login da equipe"
    },
    {
        "nome": "Validação de Comprovante IA - Rejeição sem login / vazio",
        "metodo": "POST",
        "url": f"{BASE_URL}/api/erp/resolve/conciliacao/validar-comprovante-ia",
        "body": b"{}",
        "headers": {"Content-Type": "application/json"},
        "esperado": [401, 400],
        "descricao": "Não pode aceitar comprovante vazio ou aprovar sem login"
    },
    {
        "nome": "Catálogo Público Resolve Guimarães",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/publico/resolve/catalogo?site=guimaraes",
        "esperado": [200],
        "descricao": "Loja pública deve responder com catálogo de serviços"
    },
    {
        "nome": "Status Conector WhatsApp Resolve ERP",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/resolve/whatsapp/status",
        "esperado": [200],
        "descricao": "Status operacional do canal WhatsApp"
    },
    {
        "nome": "Quadro do Dia Torre de Despacho Resolve",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/resolve/quadro-dia",
        "esperado": [401],
        "descricao": "Torre de despacho e telemetria de viaturas protegida por sessão da equipe"
    },
    {
        "nome": "Ordens de Despacho Operacional Resolve",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/resolve/os",
        "esperado": [401],
        "descricao": "Listagem operacional de OS protegida por sessão da equipe"
    },
    {
        "nome": "Estoque e Almoxarifado Resolve",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/resolve/estoque/itens",
        "esperado": [401],
        "descricao": "Itens de almoxarifado protegidos por sessão da equipe"
    },
    {
        "nome": "Rede de Parceiros e Técnicos Resolve",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/resolve/parceiros",
        "esperado": [401],
        "descricao": "Base de prestadores e credenciados protegida por sessão da equipe"
    },
    {
        "nome": "Razão e Lançamentos ERP (/api/admin/razao/lancamentos)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/admin/razao/lancamentos",
        "esperado": [401],
        "descricao": "Razão contábil e lançamentos protegidos por login"
    },
    {
        "nome": "Razão Conciliação 3 Bases ERP",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/erp/financeiro/razao-conciliacao-3bases",
        "esperado": [401],
        "descricao": "Conciliação 3 bases e tesouraria protegida por login"
    },
    {
        "nome": "Vistorias Locação (/api/locacao/vistorias)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/locacao/vistorias",
        "esperado": [401],
        "descricao": "Laudos e vistorias protegidos por login"
    },
    {
        "nome": "Roleta de Leads CRM (/api/crm/roleta-leads)",
        "metodo": "GET",
        "url": f"{BASE_URL}/api/crm/roleta-leads",
        "esperado": [401],
        "descricao": "Distribuição de leads protegida por login"
    }
]

resultados = []
print(f"{'#':<3} | {'TESTE':<46} | {'STATUS':<7} | {'RESULTADO':<10} | {'RESPOSTA':<40}")
print("-" * 115)

for i, t in enumerate(testes, 1):
    req = urllib.request.Request(
        t["url"],
        data=t.get("body"),
        headers=t.get("headers", {}),
        method=t["metodo"]
    )
    status = None
    body_res = ""
    try:
        with urllib.request.urlopen(req) as response:
            status = response.status
            body_res = response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        status = e.code
        body_res = e.read().decode("utf-8", errors="replace")
    except Exception as e:
        status = 0
        body_res = str(e)
    
    passou = status in t["esperado"]
    res_str = "PASSOU" if passou else "FALHOU"
    curto_body = body_res.replace("\n", " ").strip()[:38]
    print(f"{i:<3} | {t['nome']:<46} | {status:<7} | {res_str:<10} | {curto_body:<40}")
    
    resultados.append({
        "item": i,
        "nome": t["nome"],
        "url": t["url"],
        "metodo": t["metodo"],
        "status_obtido": status,
        "status_esperado": t["esperado"],
        "passou": passou,
        "detalhes": body_res[:200]
    })

with open("relatorio_validacao_prd.json", "w", encoding="utf-8") as f:
    json.dump(resultados, f, indent=2, ensure_ascii=False)

print("\nRelatório completo salvo em relatorio_validacao_prd.json")
