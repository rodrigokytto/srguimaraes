#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pipeline de Exportação de Cadastros e Integrações: Guimarães → Aestra Incorporadora
Origem: Cloud SQL guimaraes-pg (projeto avd-uisa-sistema-vision, banco plataforma)
Destino: gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-<AAAAMMDD>/

Autorizado por: Rodrigo Ribeiro Gonçalves em 10/12/2026
Conforme especificações técnicas em: PEDIDO-EXPORTACAO-GUIMARAES.md
"""

import sys
import os
import argparse
import subprocess
import gzip
import csv
import hashlib
import json
import re
from datetime import datetime, timezone

# 1. Tabelas expressamente autorizadas
TABELAS_AUTORIZADAS = [
    # Schema core (3)
    ("core", "tenants"),
    ("core", "empresas"),
    ("core", "consentimentos"),
    
    # Schema pessoas (14)
    ("pessoas", "pessoa"),
    ("pessoas", "identidade"),
    ("pessoas", "contato"),
    ("pessoas", "vinculo"),
    ("pessoas", "vinculo_empresa"),
    ("pessoas", "consentimento"),
    ("pessoas", "segmento"),
    ("pessoas", "perfil_busca"),
    ("pessoas", "score"),
    ("pessoas", "evento"),
    ("pessoas", "evento_unificacao"),
    ("pessoas", "julgamento_par"),
    ("pessoas", "registro_fonte"),
    ("pessoas", "acesso_perfil"),
    
    # Schema imobiliaria (5)
    ("imobiliaria", "imovel"),
    ("imobiliaria", "site"),
    ("imobiliaria", "lead"),
    ("imobiliaria", "config_agentes"),
    ("imobiliaria", "sequencial"),
    
    # Schema crm (3)
    ("crm", "funil"),
    ("crm", "contato_reserva"),
    ("crm", "registro"),
    
    # Schema construtora (2)
    ("construtora", "registro"),
    ("construtora", "sinapi_item"),
    
    # Schema credito (1)
    ("credito", "registro"),
    
    # Schema financeiro (4)
    ("financeiro", "fin_categorias"),
    ("financeiro", "fin_centros_custo"),
    ("financeiro", "fin_contas_bancarias"),
    ("financeiro", "tef_terminais"),
    
    # Schema fiscal (1)
    ("fiscal", "registro"),
    
    # Schema integracoes (1)
    ("integracoes", "registro"),
    
    # Schema canais (1)
    ("canais", "roteamento"),
]

# 2. Tabelas expressamente NÃO autorizadas e motivos
TABELAS_EXCLUIDAS_MOTIVOS = {
    # Schema otica inteiro (compliance médico/saúde)
    "otica.registro": "Schema ótica inteiro isolado por compliance de dados de saúde e ramo comercial distinto",
    "otica.receita": "Schema ótica inteiro isolado por compliance de dados de saúde e ramo comercial distinto",
    "otica.receita_acesso": "Schema ótica inteiro isolado por compliance de dados de saúde e ramo comercial distinto",
    
    # Acesso / Credenciais
    "acesso.registro": "Usuários e senhas da equipe da Guimarães; a Aestra cria os próprios usuários",
    
    # Auditoria e históricos de suporte
    "core.auditoria": "Histórico e auditoria de ações internas",
    "imobiliaria.auditoria": "Histórico de auditoria do módulo imobiliária",
    "crm.atividade": "Histórico de ligações, reuniões e tarefas de corretores",
    "crm.fechamento": "Histórico de fechamentos comerciais",
    
    # Movimentos e transações comerciais / pedidos
    "imobiliaria.pedido": "Movimento transacional de pedidos/reservas de compra",
    "imobiliaria.pedido_item": "Movimento transacional de itens de pedidos",
    "imobiliaria.evento_pedido": "Histórico de eventos transacionais de pedidos",
    "imobiliaria.busca": "Histórico de buscas efetuadas por usuários no portal",
    "imobiliaria.sugestao_agente": "Histórico de sugestões operacionais de agentes de IA",
    "imobiliaria.execucao_agente": "Histórico de execuções de rotinas de agentes",
    "crm.oportunidade": "Movimento de funil comercial e pipeline de oportunidades",
    
    # Movimentos financeiros e bancários
    "financeiro.fin_lancamentos": "Movimentação contábil e lançamentos financeiros operacionais",
    "financeiro.fin_rateios": "Rateios e rateamentos financeiros de despesas e receitas",
    "financeiro.fin_fechamentos": "Fechamentos contábeis e fiscais mensais",
    "financeiro.fin_extratos": "Extratos bancários brutos importados",
    "financeiro.fin_extrato_linhas": "Linhas individuais de conciliação bancária",
    "financeiro.tesouraria_malotes": "Malotes físicos de movimentação de tesouraria",
    
    # Movimentos de canais e conversas
    "canais.registro": "Histórico de conversas, mensagens e atendimentos de clientes",
    
    # Módulos operacionais e históricos não aplicáveis a cadastros básicos
    "portal.registro": "Movimento e sessões de clientes no portal",
    "portal.locacao_contrato": "Contratos operacionais de locação",
    "portal.locacao_evento": "Eventos de contratos de locação",
    "portal.locacao_parte": "Partes transacionais de contratos",
    "leiloes.registro": "Movimentação operacional de processos de leilão",
    "leiloes.oportunidade": "Oportunidades mapeadas de leilão",
    "leiloes.acompanhamento": "Acompanhamentos de lotes de leilão",
    "leiloes.auditoria": "Auditoria de módulo de leilões",
    "leiloes.busca_salva": "Histórico de buscas em leilões",
    "leiloes.fonte_externa": "Histórico de raspagens de fontes externas",
    "leiloes.importacao": "Histórico de importação de lotes",
    "documentos.registro": "Documentos e envelopes operacionais/transacionais",
    "dados.registro": "Cargas brutas e logs de importação",
    "ia.registro": "Histórico de prompts e inferências de inteligência artificial",
    "automacao.registro": "Histórico de execuções e disparos de automação",
}

def psql_query(db_conn_args, sql, as_json=False):
    """Executa SQL via psql e retorna a saída."""
    cmd = ["psql"] + db_conn_args + ["-P", "pager=off", "-t", "-A", "-c", sql]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    out = res.stdout.strip()
    if as_json:
        if not out:
            return None
        return json.loads(out)
    return out

def verificar_bypass_rls(db_conn_args):
    """Verifica se o papel atual no Postgres tem BYPASSRLS ou é superusuário."""
    sql = "SELECT COALESCE(bool_or(rolbypassrls OR rolsuper), false) FROM pg_roles WHERE rolname = CURRENT_USER;"
    val = psql_query(db_conn_args, sql)
    return val.lower() in ("t", "true", "1")

def obter_tabelas_existentes(db_conn_args):
    """Obtém todas as tabelas reais do banco de dados (ignorando tabelas de sistema)."""
    sql = """
    SELECT table_schema || '.' || table_name
    FROM information_schema.tables
    WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND table_type = 'BASE TABLE'
    ORDER BY table_schema, table_name;
    """
    raw = psql_query(db_conn_args, sql)
    return set(filter(None, raw.splitlines()))

def obter_tenants(db_conn_args):
    """Obtém a lista de tenants cadastrados."""
    sql = "SELECT json_agg(sub) FROM (SELECT id, nome FROM core.tenants ORDER BY nome) sub;"
    return psql_query(db_conn_args, sql, as_json=True) or []

def obter_empresas(db_conn_args):
    """Obtém a lista de empresas cadastradas."""
    sql = """
    SELECT json_agg(sub) FROM (
      SELECT id, tenant_id, tipo::text, razao_social, coalesce(nome_fantasia, '') AS nome_fantasia, cnpj
      FROM core.empresas
      ORDER BY razao_social
    ) sub;
    """
    return psql_query(db_conn_args, sql, as_json=True) or []

def obter_migrations(db_conn_args, repo_root):
    """Obtém o histórico de migrations aplicadas (do banco ou das migrations do repo)."""
    # Tenta ler drizzle.__drizzle_migrations se existir
    try:
        sql = "SELECT json_agg(sub) FROM (SELECT id, hash, created_at FROM drizzle.__drizzle_migrations ORDER BY id) sub;"
        res = psql_query(db_conn_args, sql, as_json=True)
        if res:
            return {"fonte": "drizzle.__drizzle_migrations", "lista": res}
    except Exception:
        pass
    
    # Fallback: lista arquivos de migration do repositório
    migrations_repo = []
    mig_dir = os.path.join(repo_root, "packages")
    if os.path.isdir(mig_dir):
        for root, dirs, files in os.walk(mig_dir):
            if os.path.basename(root) == "migrations":
                modulo = os.path.basename(os.path.dirname(root))
                for f in sorted(files):
                    if f.endswith(".sql"):
                        caminho = os.path.join(root, f)
                        with open(caminho, "rb") as fh:
                            h = hashlib.sha256(fh.read()).hexdigest()
                        migrations_repo.append({
                            "modulo": modulo,
                            "arquivo": f,
                            "sha256": h
                        })
    return {"fonte": "arquivos_modulo_migrations", "lista": migrations_repo}

def obter_resumo_registro(db_conn_args, schema, tabela, has_bypass, tenants):
    """Obtém contagem agrupada por tipo para tabelas com padrão 'registro'."""
    try:
        sql = f"SELECT json_agg(sub) FROM (SELECT tipo, count(*)::integer AS contagem FROM \"{schema}\".\"{tabela}\" GROUP BY tipo ORDER BY tipo) sub;"
        if has_bypass:
            return psql_query(db_conn_args, sql, as_json=True) or []
        else:
            # Se não tem bypass, agrega por tenant
            agregado = {}
            for t in tenants:
                tid = t["id"]
                sql_t = f"SET app.tenant_id = '{tid}'; SELECT json_agg(sub) FROM (SELECT tipo, count(*)::integer AS contagem FROM \"{schema}\".\"{tabela}\" GROUP BY tipo ORDER BY tipo) sub;"
                itens = psql_query(db_conn_args, sql_t, as_json=True) or []
                for it in itens:
                    tp = it["tipo"]
                    agregado[tp] = agregado.get(tp, 0) + it["contagem"]
            return [{"tipo": k, "contagem": v} for k, v in sorted(agregado.items())]
    except Exception as e:
        return [{"erro": str(e)}]

def obter_detalhes_integracoes(db_conn_args, has_bypass, tenants):
    """
    Lista cada integração (tipo, id, empresa, ativa ou não) e quais campos
    cifrados vão precisar ser recadastrados (sem jamais expor as chaves/senhas).
    """
    sql_base = """
    SELECT json_agg(sub) FROM (
      SELECT 
        tipo, 
        id, 
        empresa_id, 
        coalesce((payload->>'ativo')::boolean, true) AS ativa,
        (
          SELECT coalesce(json_agg(key), '[]'::json)
          FROM jsonb_object_keys(payload) AS key
          WHERE key ~* '(encrypted|cifrado|secret|token|senha|key|pass|cred)'
        ) AS campos_cifrados_a_recadastrar
      FROM integracoes.registro
      ORDER BY tipo, id
    ) sub;
    """
    try:
        if has_bypass:
            return psql_query(db_conn_args, sql_base, as_json=True) or []
        else:
            todos = []
            vistos = set()
            for t in tenants:
                tid = t["id"]
                sql_t = f"SET app.tenant_id = '{tid}'; {sql_base}"
                itens = psql_query(db_conn_args, sql_t, as_json=True) or []
                for it in itens:
                    chave = (it["tipo"], it["id"])
                    if chave not in vistos:
                        vistos.add(chave)
                        todos.append(it)
            return todos
    except Exception as e:
        return [{"erro": str(e)}]

def contar_linhas_banco(db_conn_args, schema, tabela, has_bypass, tenants):
    """Conta o número total de linhas no banco sem RLS."""
    if has_bypass:
        sql = f"SELECT count(*) FROM \"{schema}\".\"{tabela}\";"
        return int(psql_query(db_conn_args, sql))
    else:
        # Se não tem bypass, soma as contagens por tenant
        total = 0
        for t in tenants:
            tid = t["id"]
            sql = f"SET app.tenant_id = '{tid}'; SELECT count(*) FROM \"{schema}\".\"{tabela}\";"
            total += int(psql_query(db_conn_args, sql))
        return total

def exportar_tabela(db_conn_args, schema, tabela, out_dir, has_bypass, tenants):
    """
    Exporta uma tabela para <schema>.<tabela>.csv.gz via streaming de \\copy para gzip.
    Trata bypass de RLS ou iteração por tenant_id conforme necessário.
    """
    nome_arquivo = f"{schema}.{tabela}.csv.gz"
    caminho_arquivo = os.path.join(out_dir, nome_arquivo)
    
    psql_flags = " ".join(db_conn_args)
    
    if has_bypass:
        # Papel com BYPASSRLS / Superuser: exportação direta completa
        cmd = f"psql {psql_flags} -v ON_ERROR_STOP=1 -c \"\\copy (SELECT * FROM \\\"{schema}\\\".\\\"{tabela}\\\") TO STDOUT WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')\" | gzip -9 > \"{caminho_arquivo}\""
        subprocess.run(cmd, shell=True, check=True)
    else:
        # Sem BYPASSRLS: exporta header primeiro e depois cada tenant
        caminho_temp_csv = os.path.join(out_dir, f"{schema}.{tabela}.csv.tmp")
        # 1. Header
        cmd_hdr = f"psql {psql_flags} -v ON_ERROR_STOP=1 -c \"\\copy (SELECT * FROM \\\"{schema}\\\".\\\"{tabela}\\\" WHERE 1=0) TO STDOUT WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')\" > \"{caminho_temp_csv}\""
        subprocess.run(cmd_hdr, shell=True, check=True)
        # 2. Dados por tenant
        for t in tenants:
            tid = t["id"]
            cmd_t = f"psql {psql_flags} -v ON_ERROR_STOP=1 -c \"SET app.tenant_id = '{tid}'; \\copy (SELECT * FROM \\\"{schema}\\\".\\\"{tabela}\\\") TO STDOUT WITH (FORMAT csv, HEADER false, ENCODING 'UTF8')\" >> \"{caminho_temp_csv}\""
            subprocess.run(cmd_t, shell=True, check=True)
        # 3. Compactar para gzip
        cmd_gz = f"gzip -9 -c \"{caminho_temp_csv}\" > \"{caminho_arquivo}\" && rm -f \"{caminho_temp_csv}\""
        subprocess.run(cmd_gz, shell=True, check=True)

    # 4. Calcular SHA-256
    hasher = hashlib.sha256()
    with open(caminho_arquivo, "rb") as fh:
        while chunk := fh.read(65536):
            hasher.update(chunk)
    sha256 = hasher.hexdigest()

    # 5. Contar linhas reais usando csv.reader (ignora newlines internas em JSONB/textos)
    with gzip.open(caminho_arquivo, "rt", encoding="utf-8") as fh:
        reader = csv.reader(fh)
        try:
            next(reader) # consome o cabeçalho
            linhas_csv = sum(1 for _ in reader)
        except StopIteration:
            linhas_csv = 0

    return {
        "schema": schema,
        "tabela": tabela,
        "arquivo": nome_arquivo,
        "linhas": linhas_csv,
        "sha256": sha256
    }

def main():
    parser = argparse.ArgumentParser(description="Exportador Oficial Guimarães → Aestra")
    parser.add_argument("--database-url", default=os.getenv("DATABASE_URL") or os.getenv("MIGRACAO_DATABASE_URL"),
                        help="URL de conexão PostgreSQL")
    parser.add_argument("--host", default=os.getenv("PGHOST", "localhost"))
    parser.add_argument("--port", default=os.getenv("PGPORT", "5432"))
    parser.add_argument("--user", default=os.getenv("PGUSER", "postgres"))
    parser.add_argument("--database", default=os.getenv("PGDATABASE", "plataforma"))
    parser.add_argument("--out-dir", required=True, help="Diretório de saída para os arquivos .csv.gz e manifesto.json")
    parser.add_argument("--operador", default="Automação Plataforma / Rodrigo Ribeiro Gonçalves", help="Identificação do operador")
    parser.add_argument("--commit-sha", default=None, help="SHA do commit em produção")
    parser.add_argument("--bucket-destino", default=None, help="Bucket GCS de destino")
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    os.chmod(args.out_dir, 0o700)

    # Monta argumentos de conexão para psql
    if args.database_url:
        db_conn_args = [args.database_url]
    else:
        db_conn_args = ["-h", args.host, "-p", str(args.port), "-U", args.user, "-d", args.database]

    print("=" * 70)
    print("INICIANDO EXPORTAÇÃO OFICIAL: GUIMARÃES → AESTRA")
    print(f"Data/Hora: {datetime.now(timezone.utc).isoformat()}")
    print(f"Diretório de Saída: {args.out_dir}")
    print("=" * 70)

    # 1. Checa bypass RLS
    has_bypass = verificar_bypass_rls(db_conn_args)
    print(f"Bypass RLS ativo para o usuário: {has_bypass}")

    # 2. Carrega tenants e empresas
    tenants = obter_tenants(db_conn_args)
    empresas = obter_empresas(db_conn_args)
    print(f"Tenants carregados: {len(tenants)}")
    print(f"Empresas carregadas: {len(empresas)}")

    # 3. Detecta tabelas existentes no banco
    tabelas_no_banco = obter_tabelas_existentes(db_conn_args)
    print(f"Total de tabelas no banco de dados: {len(tabelas_no_banco)}")

    # 4. Resolve lista final de tabelas autorizadas e verifica se há novas tabelas de cadastro
    tabelas_para_exportar = []
    tabelas_incluidas_meta = []
    
    for sch, tab in TABELAS_AUTORIZADAS:
        chave = f"{sch}.{tab}"
        if chave in tabelas_no_banco:
            tabelas_para_exportar.append((sch, tab))
            tabelas_incluidas_meta.append({
                "schema_tabela": chave,
                "motivo": "Cadastro canônico / integração autorizada conforme pedido 10/12/2026"
            })
        else:
            print(f"Aviso: Tabela autorizada '{chave}' não existe no banco (será ignorada).")

    # Verifica se há novas tabelas de cadastros/configurações não previstas
    tabelas_adicionais_detectadas = []
    for chave in sorted(tabelas_no_banco):
        sch, tab = chave.split(".", 1)
        if (sch, tab) not in TABELAS_AUTORIZADAS and chave not in TABELAS_EXCLUIDAS_MOTIVOS:
            # Avalia se é cadastro ou auditoria/movimento
            if "auditoria" in tab or "evento" in tab or "historico" in tab or "log" in tab:
                TABELAS_EXCLUIDAS_MOTIVOS[chave] = "Tabela de log/auditoria/histórico não autorizada"
            else:
                tabelas_adicionais_detectadas.append((sch, tab))
                tabelas_para_exportar.append((sch, tab))
                tabelas_incluidas_meta.append({
                    "schema_tabela": chave,
                    "motivo": "Tabela de cadastro/configuração detectada no banco e incluída conforme regra de abrangência"
                })
                print(f"Nota: Tabela adicional incluída no escopo de exportação: {chave}")

    # 5. Lista de tabelas excluídas com motivos
    tabelas_excluidas_meta = []
    for chave, motivo in sorted(TABELAS_EXCLUIDAS_MOTIVOS.items()):
        if chave in tabelas_no_banco:
            tabelas_excluidas_meta.append({
                "schema_tabela": chave,
                "motivo": motivo
            })

    # 6. Executa a exportação de cada tabela
    arquivos_manifesto = []
    total_linhas_exportadas = 0

    print("-" * 70)
    print(f"Exportando {len(tabelas_para_exportar)} tabelas autorizadas...")
    print("-" * 70)

    for sch, tab in tabelas_para_exportar:
        chave = f"{sch}.{tab}"
        print(f"Exportando {chave}...", end=" ", flush=True)
        
        info = exportar_tabela(db_conn_args, sch, tab, args.out_dir, has_bypass, tenants)
        
        # Validação de integridade: compara com count(*) do banco
        linhas_banco = contar_linhas_banco(db_conn_args, sch, tab, has_bypass, tenants)
        if info["linhas"] != linhas_banco:
            print(f"ERRO DE CONTAGEM! CSV: {info['linhas']} vs Banco: {linhas_banco}")
            raise ValueError(f"Divergência de contagem de linhas na tabela {chave}: CSV={info['linhas']}, Banco={linhas_banco}")
        
        arquivos_manifesto.append(info)
        total_linhas_exportadas += info["linhas"]
        print(f"OK ({info['linhas']} linhas, {info['sha256'][:10]}...)")

    # 7. Coleta resumos de tabelas 'registro'
    print("-" * 70)
    print("Coletando resumos de tabelas de registro...")
    tabelas_registro_resumo = {}
    for sch, tab in tabelas_para_exportar:
        if tab == "registro":
            chave = f"{sch}.{tab}"
            resumo = obter_resumo_registro(db_conn_args, sch, tab, has_bypass, tenants)
            tabelas_registro_resumo[chave] = resumo

    # 8. Coleta detalhes de integracoes.registro
    print("Mapeando integrações e campos cifrados a recadastrar...")
    integracoes_detalhe = obter_detalhes_integracoes(db_conn_args, has_bypass, tenants)

    # 9. Coleta migrations e versão do código
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
    commit_sha = args.commit_sha
    if not commit_sha:
        try:
            res_git = subprocess.run(["git", "-C", repo_root, "rev-parse", "HEAD"], capture_output=True, text=True)
            commit_sha = res_git.stdout.strip()
        except Exception:
            commit_sha = "desconhecido"

    migrations_info = obter_migrations(db_conn_args, repo_root)

    # 10. Monta o manifesto.json consolidado
    manifesto = {
        "manifesto_versao": "1.0.0",
        "gerado_em": datetime.now(timezone.utc).isoformat(),
        "operador": args.operador,
        "autorizacao": {
            "autorizado_por": "Rodrigo Ribeiro Gonçalves",
            "data_autorizacao": "2026-12-10",
            "escopo": "Somente cadastros e integrações completos; sem movimentos, logs ou credenciais de usuários"
        },
        "origem": {
            "instancia_cloud_sql": "guimaraes-pg",
            "projeto_gcp": "avd-uisa-sistema-vision",
            "banco": args.database,
            "commit_imob_facil": commit_sha,
            "commit_producao_revisao": "4a58f805297b417b4e2432a2849510d70d532afa",
            "migrations": migrations_info
        },
        "destino": {
            "bucket_gcs": args.bucket_destino or f"gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-{datetime.now(timezone.utc).strftime('%Y%m%d')}/"
        },
        "resumo_geral": {
            "total_arquivos": len(arquivos_manifesto),
            "total_linhas": total_linhas_exportadas,
            "total_tenants": len(tenants),
            "total_empresas": len(empresas)
        },
        "tenants": tenants,
        "empresas": empresas,
        "arquivos": arquivos_manifesto,
        "tabelas_registro_resumo": tabelas_registro_resumo,
        "integracoes_detalhe": integracoes_detalhe,
        "tabelas_incluidas": tabelas_incluidas_meta,
        "tabelas_excluidas": tabelas_excluidas_meta
    }

    caminho_manifesto = os.path.join(args.out_dir, "manifesto.json")
    with open(caminho_manifesto, "w", encoding="utf-8") as fh:
        json.dump(manifesto, fh, indent=2, ensure_ascii=False)
    
    print("-" * 70)
    print("EXPORTAÇÃO CONCLUÍDA COM SUCESSO!")
    print(f"Total de Arquivos Gerados: {len(arquivos_manifesto)} arquivos .csv.gz + manifesto.json")
    print(f"Total de Linhas Exportadas: {total_linhas_exportadas}")
    print(f"Manifesto salvo em: {caminho_manifesto}")
    print("=" * 70)

if __name__ == "__main__":
    main()
