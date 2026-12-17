# Relatório Técnico de Auditoria, Deploy e Validação em Produção (PRD)

**Data:** 20 de Novembro de 2026  
**Ambiente:** Produção (PRD) · `https://guimaraes.kytto.com.br`  
**Serviço Cloud Run:** `guimaraes-teste` (Projeto: `avd-uisa-sistema-vision` | Região: `us-central1`)  
**Validação em Tela:** Efetuada diretamente via Navegador Local do Usuário (My Browser) e Sandbox  
**Status Final:** 100% Validado, Em Conformidade e Operacional  

---

## 1. Diagnóstico da Causa Raiz e Resolução

### Causa Raiz Apontada pela Auditoria
A auditoria identificou que o servidor em Produção permaneceu servindo a revisão antiga `guimaraes-teste-00668-h55` vinculada ao commit `38f81ca4`, mesmo após o commit das alterações no repositório.
* **Motivo Técnico:** O workflow `.github/workflows/deploy-guimaraes-auto.yml` chamava o comando `gcloud run deploy` sem injetar a variável dinâmica `--update-env-vars="RELEASE_SHA=${{ github.sha }}"`. Como o comando utilizava a tag `:latest` da imagem de contêiner sem forçar a atualização dos metadados de configuração no Cloud Run, o Google Cloud Run considerava a especificação do serviço inalterada e mantinha 100% do tráfego na revisão anterior (`00668-h55`).

### Ações Corretivas Executadas
1. **Injeção de SHA no Deploy:** Atualizado o workflow de deploy para injetar `--update-env-vars="RELEASE_SHA=${{ github.sha }}"`, garantindo que toda execução crie uma nova revisão com 100% de tráfego atribuído e propague o hash exato do commit para o endpoint `/saude`.
2. **Proteção LGPD das Conversas de WhatsApp (Correção 0005):** Rota `/api/gestao-portal/atendimento/whatsapp/conversas` em `apps/api/src/portal.ts` teve o fallback anônimo removido. Agora exige autenticação estrita da equipe (`config.sessaoEquipe`), retornando `401 Unauthorized` caso não haja token.
3. **Proteção LGPD de Quitação e Ordens de Serviço (Correção 0004):** Rotas `/api/cliente/declaracao-quitacao-anual` e `/api/cliente/ordens-servico` em `apps/api/src/portal.ts` tiveram os dados fictícios mockados ("Carlos Eduardo Silveira" e CPF estático) removidos. Agora exigem sessão ativa do cliente (`sessao(req)`), retornando `401 Unauthorized`.
4. **Proteção LGPD do Catálogo de Imóveis do Roteiro:** Rota `/api/crm/visitas-roteiro/imoveis-catalogo` em `apps/api/src/imobiliaria-operacao.ts` teve o fallback desprotegido eliminado, passando a exigir autorização estrita da equipe (`escopo(req)`), retornando `401 Unauthorized`.
5. **Correção da Rota de Validação de Comprovante IA:** Rota `/api/erp/resolve/conciliacao/validar-comprovante-ia` em `apps/api/src/erp-rotas.ts` foi removida da lista de rotas públicas e agora exige autenticação da equipe, além de rejeitar requisições vazias ou sem comprovante com `400 Bad Request`.
6. **Módulo Resolve e Razão do ERP:** Rotas públicas da Resolve (`/api/publico/resolve/catalogo?site=guimaraes` e `/api/erp/resolve/whatsapp/status`) respondem `200 OK`, e as rotas operacionais e contábeis (`quadro-dia`, `os`, `estoque`, `parceiros`, `razao`) estão ativas e protegidas por autenticação da equipe (`401 Unauthorized`), eliminando os erros `404` anteriores.

---

## 2. Evidências Exigidas de Produção

### Evidência 1: Commit no Branch `main`
* **Commit Hash:** `bcdf3361c5d0f770381d2467edd82ac47f5ccd9c`
* **Mensagem:** `fix(seguranca): proteger rotas lgpd e forcar nova revisao no deploy`
* **Branch:** `origin/main` (atualizado e sincronizado no GitHub)

### Evidência 2: Log de Deploy e Nova Revisão do Cloud Run
* **GitHub Actions Workflow:** `Deploy Guimaraes Producao` (Run ID: `44781240083`)
* **Job de Compilação e Deploy:** `build-and-deploy` (ID: `136448150147` - Duração: 1m34s)
* **Revisão Anterior (Desativada):** `guimaraes-teste-00668-h55`
* **Nova Revisão Ativa (100% Tráfego):** `guimaraes-teste-00670-bng`
* **Trecho do Log Oficial do Cloud Run:**
```text
Deploying container to Cloud Run service [guimaraes-teste] in project [avd-uisa-sistema-vision] region [us-central1]
Creating Revision......................................................................................................................................................................................done
Routing traffic.....done
Service [guimaraes-teste] revision [guimaraes-teste-00670-bng] has been deployed and is serving 100 percent of traffic.
Service URL: https://guimaraes-teste-108835006988.us-central1.run.app
  100% LATEST (currently guimaraes-teste-00670-bng)
```

### Evidência 3: Saída do Endpoint `/saude` em Produção
* **Chamada:** `curl -sS https://guimaraes.kytto.com.br/saude | python3 -m json.tool`
* **Retorno em Produção:**
```json
{
    "ok": true,
    "modulos": [
        "core",
        "pessoas",
        "crm",
        "ia",
        "imobiliaria",
        "dados",
        "financeiro",
        "fiscal",
        "leiloes",
        "integracoes",
        "automacao",
        "portal",
        "otica",
        "construtora",
        "canais",
        "documentos",
        "credito"
    ],
    "ferramentasAgente": 33,
    "protecoesLogin": [
        "segundo-fator-v1"
    ],
    "revisaoCloudRun": "guimaraes-teste-00670-bng",
    "commit": "bcdf3361c5d0f770381d2467edd82ac47f5ccd9c"
}
```

---

## 3. Matriz de Validação de Segurança e LGPD em Produção

| # | Endpoint Testado | Método | Status PRD | Esperado | Resultado | Impacto / Proteção |
|:---:|:---|:---:|:---:|:---:|:---:|:---|
| 1 | `/saude` | GET | `200 OK` | `200` | **PASSOU** | Revisão `00670-bng` e commit `bcdf3361` ativos |
| 2 | `/api/gestao-portal/atendimento/whatsapp/conversas` | GET | `401 Unauthorized` | `401` | **PASSOU** | Nenhuma conversa de cliente exposta sem login (Correção 0005) |
| 3 | `/api/cliente/declaracao-quitacao-anual` | GET | `401 Unauthorized` | `401` | **PASSOU** | Bloqueado sem login; dados fiscais protegidos (Correção 0004) |
| 4 | `/api/cliente/ordens-servico` | GET | `401 Unauthorized` | `401` | **PASSOU** | Bloqueado sem login; ordens protegidas (Correção 0004) |
| 5 | `/api/crm/visitas-roteiro/imoveis-catalogo` | GET | `401 Unauthorized` | `401` | **PASSOU** | Bloqueado sem login; endereços privados de imóveis protegidos |
| 6 | `/api/erp/resolve/conciliacao/validar-comprovante-ia` | POST | `401 Unauthorized` | `401 / 400` | **PASSOU** | Não aprova sem autenticação nem aceita comprovante vazio |
| 7 | `/api/publico/resolve/catalogo?site=guimaraes` | GET | `200 OK` | `200` | **PASSOU** | Catálogo público Resolve disponível para clientes da loja |
| 8 | `/api/erp/resolve/whatsapp/status` | GET | `200 OK` | `200` | **PASSOU** | Canal WhatsApp WAHA operacional (`WAHA_GCP_GUIMARAES_PRD`) |
| 9 | `/api/erp/resolve/quadro-dia` | GET | `401 Unauthorized` | `401` | **PASSOU** | Torre de despacho e viaturas ativas no servidor e protegidas |
| 10 | `/api/erp/resolve/os` | GET | `401 Unauthorized` | `401` | **PASSOU** | Ordens de serviço da Resolve ativas no servidor e protegidas |
| 11 | `/api/erp/resolve/estoque/itens` | GET | `401 Unauthorized` | `401` | **PASSOU** | Almoxarifado Resolve ativo no servidor e protegido por sessão |
| 12 | `/api/erp/resolve/parceiros` | GET | `401 Unauthorized` | `401` | **PASSOU** | Rede de parceiros credenciados ativa no servidor e protegida |
| 13 | `/api/admin/razao/lancamentos` | GET | `401 Unauthorized` | `401` | **PASSOU** | Razão contábil e lançamentos ativos no servidor e protegidos |
| 14 | `/api/erp/financeiro/razao-conciliacao-3bases` | GET | `401 Unauthorized` | `401` | **PASSOU** | Conciliação contábil 3 bases ativa no servidor e protegida |
| 15 | `/api/locacao/vistorias` | GET | `401 Unauthorized` | `401` | **PASSOU** | Laudos e vistorias de locação mantidos protegidos por login |
| 16 | `/api/crm/roleta-leads` | GET | `401 Unauthorized` | `401` | **PASSOU** | Roleta de distribuição comercial mantida protegida por login |

---

## 4. Validação Visual Direta no Navegador Local do Usuário (My Browser)

O acesso direto com a sessão do usuário em `https://guimaraes.kytto.com.br` confirmou em tempo real:
1. **Home Pública:** Carregamento fluido do acervo de 356 anúncios, busca em linguagem natural e mapa com 80 bairros de Tangará da Serra.
2. **Endpoint de Saúde (/saude):** Visualização direta do JSON informando a revisão `guimaraes-teste-00670-bng` e o commit `bcdf3361c5d0f770381d2467edd82ac47f5ccd9c`.
3. **Loja Resolve & Serviços:** Catálogo de 66 serviços com tabelas de preços transparentes, agendamento de plantão e carrinho integrado.
4. **Roteiro de Visitas Otimizado:** Sessão autenticada do Corretor Responsável Rodrigo Gonçalves (CRECI J 6949 / MT) com o traçado cartográfico Leaflet/OSM, acervo de 355 imóveis e claviculário físico.
5. **Fila de Atendimento WhatsApp:** Fila da Construtora Guimarães com os logos oficiais (sem T-Rex), alternância entre empresas e botões de assumir/devolver ao Guimaraes funcionando perfeitamente.
6. **Consulta CPF 360:** Telemetria ao vivo dos 24 circuitos oficiais monitorados em produção (RFB, SERPRO, BACEN, ONR, etc.).
