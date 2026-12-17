#!/usr/bin/env bash
# Teste isolado: rede sem saída, PostgreSQL descartável e dados/credenciais fictícios.
set -euo pipefail
imagem="${1:?Informe a imagem}"
revisao="${2:?Informe o commit}"
sufixo="${BUILD_ID:-local}"
rede="portal-smoke-${sufixo}"
banco="portal-pg-${sufixo}"
api="portal-api-${sufixo}"
limpar() {
  codigo=$?
  if [ "$codigo" -ne 0 ]; then docker logs "$api" 2>/dev/null || true; fi
  docker rm -f "$api" "$banco" >/dev/null 2>&1 || true
  docker network rm "$rede" >/dev/null 2>&1 || true
}
trap limpar EXIT
[ "$(docker inspect --format '{{.Config.User}}' "$imagem")" = node ]
[ "$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$imagem")" = "$revisao" ]
docker run --rm --network none "$imagem" node -e 'const t=require("node:fs").readFileSync("licencas/documentos.txt","utf8");for(const n of ["jpeg-js@0.4.4","pngjs@7.0.0","pdf-lib@1.17.1","pako@1.0.11"])if(!t.includes(n))throw Error("Aviso de licença ausente: "+n)'
docker run --rm --network none "$imagem" openssl version
docker network create --internal "$rede" >/dev/null
docker run -d --name "$banco" --network "$rede" --network-alias postgres \
  -e POSTGRES_PASSWORD=senha-postgres-apenas-ficticia -e POSTGRES_DB=smoke \
  mirror.gcr.io/library/postgres:16-alpine >/dev/null
pronto=0
for tentativa in {1..45}; do
  if docker exec "$banco" pg_isready -h localhost -U postgres -d smoke >/dev/null 2>&1; then pronto=1; break; fi
  sleep 1
done
[ "$pronto" -eq 1 ]
url_migracao='postgresql://postgres:senha-postgres-apenas-ficticia@postgres:5432/smoke'
url_runtime='postgresql://portal_app:senha-runtime-apenas-ficticia@postgres:5432/smoke'
docker run --rm --network "$rede" -e "MIGRACAO_DATABASE_URL=$url_migracao" "$imagem" node dist/migrar.mjs
docker exec -i "$banco" psql -U postgres -d smoke -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE portal_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD 'senha-runtime-apenas-ficticia';
SQL
docker run --rm --network "$rede" -e "MIGRACAO_DATABASE_URL=$url_migracao" -e RUNTIME_DB_ROLE=portal_app \
  "$imagem" node dist/permissoes-banco.mjs
docker run --rm --network "$rede" -e "MIGRACAO_DATABASE_URL=$url_migracao" -e BOOTSTRAP_CONFIRMADO=1 \
  -e SITE_URL_PUBLICA=https://smoke.exemplo.invalid -e IMOB_USUARIO_PAINEL=admin \
  -e IMOB_SENHA_PAINEL=senha-equipe-apenas-ficticia "$imagem" node dist/bootstrap.mjs
if docker exec -e PGPASSWORD=senha-runtime-apenas-ficticia "$banco" \
  psql -h localhost -U portal_app -d smoke -v ON_ERROR_STOP=1 -c 'CREATE TABLE portal.ddl_proibido(id int)' >/dev/null 2>&1; then
  echo 'Falha: runtime recebeu permissão de DDL.' >&2
  exit 1
fi
# A rede do ensaio não tem saída; a coleta de fontes reais é desabilitada apenas neste contêiner de teste.
docker run -d --name "$api" --network "$rede" \
  -e "DATABASE_URL=$url_runtime" -e AMBIENTE_IMPLANTACAO=producao -e MIGRACOES_MODO=verificar \
  -e IMOB_REPOSITORIO=postgres -e GRUPO_REPOSITORIO=postgres -e SITE_URL_PUBLICA=https://smoke.exemplo.invalid \
  -e PAINEL_SEGREDO=segredo-apenas-ficticio-do-teste-de-imagem-2026 -e AUTOMACAO_AGENDADA=0 \
  -e LEILOES_CARGA_INICIAL=0 -e OTICA_EXEMPLO=0 \
  -e MODULOS_HABILITADOS=core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes \
  "$imagem" >/dev/null
pronto=0
for tentativa in {1..45}; do
  if docker exec "$api" node -e 'fetch("http://localhost:8080/saude/pronto").then(async r=>{const j=await r.json();if(!r.ok||!j.persistente)process.exit(1)}).catch(()=>process.exit(1))' >/dev/null 2>&1; then pronto=1; break; fi
  sleep 1
done
[ "$pronto" -eq 1 ]
# O bundle resolve os acervos regionais em /app/dados no runtime.
docker exec "$api" node --input-type=module -e '
import { readFileSync } from "node:fs";
for (const fonte of ["bem-mais", "habitabem", "moradda", "potencial", "remax-tga", "versare", "vilar"]) {
  const acervo = JSON.parse(readFileSync(`dados/${fonte}-acervo.json`, "utf8"));
  if (!Array.isArray(acervo) || acervo.length === 0) throw Error(`Acervo regional indisponível na imagem: ${fonte}`);
}
'
docker exec "$api" node -e 'if(require("node:fs").existsSync("/usr/local/lib/node_modules/npm"))process.exit(1);console.log(JSON.stringify({node:process.version,undici:process.versions.undici,runtimeSemNpm:true}))'
resultado_validacao="$(docker exec "$api" node --input-type=module -e '
const base="http://localhost:8080";
const login=await fetch(`${base}/painel/entrar`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({site:"guimaraes",usuario:"admin",senha:"senha-equipe-apenas-ficticia"})});
if(!login.ok)throw new Error("Falha no acesso da equipe na imagem");
const {token}=await login.json();
const headers={"content-type":"application/json","x-portal-request":"1",authorization:`Bearer ${token}`};
const analise=await fetch(`${base}/api/gestao-portal/credito/analisar?site=guimaraes`,{method:"POST",headers,body:JSON.stringify({valorBemCentavos:30000000,entradaCentavos:6000000,rendaCentavos:1000000,compromissosCentavos:100000,limiteComprometimento:30,taxaAnual:0,prazoMeses:360})});
if(!analise.ok)throw new Error("Falha na análise explicável na imagem");
const calculo=await analise.json();
if(calculo.alternativas.length!==2||calculo.cenarios.length!==3||calculo.alternativas[0].primeiraParcelaCentavos!==66667)throw new Error("Cálculo divergente na imagem");
const bloqueada=await fetch(`${base}/api/gestao-portal/credito/analisar?site=guimaraes`,{method:"POST",headers:{"content-type":"application/json","x-portal-request":"1"},body:"{}"});
if(bloqueada.status!==401)throw new Error("Análise permite acesso sem sessão");
const emprestimo=await fetch(`${base}/api/gestao-portal/credito/emprestimos/analisar?site=guimaraes`,{method:"POST",headers,body:JSON.stringify({modalidade:"emprestimo_pessoal",solicitadoCentavos:1200000,custosFinanciadosCentavos:0,taxaMensal:0,prazoMeses:12,rendaCentavos:500000,compromissosCentavos:0,limiteComprometimento:30})});
const resultadoEmprestimo=await emprestimo.json();
if(!emprestimo.ok||resultadoEmprestimo.parcelaCentavos!==100000||resultadoEmprestimo.concessaoAutomatica!==false)throw new Error("Falha na simulação de empréstimos na imagem");
const rotasValidadas=[];
for (const rota of ["ia.painel.resumo","pessoas.clientes.resumo","canais.resumo"]) {
 const r=await fetch(`${base}/trpc/${rota}`,{headers});
 const j=await r.json();
 if(!r.ok||j.error||!j.result)throw new Error(`Falha no acesso persistente a ${rota}`);
 rotasValidadas.push(rota);
}
for (const rota of ["fiscal.resumo","ia.conhecimento.resumo","integracoes.mercado.saude"]) {
 const r=await fetch(`${base}/trpc/${rota}?input=${encodeURIComponent(JSON.stringify({site:"guimaraes"}))}`,{headers});
 const j=await r.json();
 if(!r.ok||j.error||!j.result)throw new Error(`Falha nos módulos novos: ${rota}`);
 if(rota.includes("conhecimento")&&r.headers.get("cache-control")!=="no-store")throw new Error("Busca documental sem proteção de cache");
 rotasValidadas.push(rota);
}
const empresasResposta=await fetch(`${base}/trpc/crm.negocios.empresas`,{headers});
const empresasJson=await empresasResposta.json();
const empresas=empresasJson.result?.data;
if(!empresasResposta.ok||!Array.isArray(empresas)||empresas.length<2)throw new Error("Central de negócios sem empresas autorizadas");
for(const empresa of empresas){
 const r=await fetch(`${base}/trpc/crm.negocios.painel?input=${encodeURIComponent(JSON.stringify({empresaId:empresa.id}))}`,{headers});
 const j=await r.json();
 if(!r.ok||!j.result?.data?.frentes?.length)throw new Error("Central de negócios indisponível no runtime restrito");
}
rotasValidadas.push("crm.negocios.painel");
for (const rota of ["integracoes.mercado.consultar","leiloes.mercado.consultar","integracoes.coletas.listar"]) {
 const r=await fetch(`${base}/trpc/${rota}`,{method:"POST",headers,body:JSON.stringify({site:"guimaraes"})});const j=await r.json();
 if(!r.ok||j.error||!j.result)throw new Error(`Falha no radar/controles persistentes: ${rota}`);rotasValidadas.push(rota);
}
const convite=await fetch(`${base}/api/gestao-portal/clientes?site=guimaraes`,{method:"POST",headers,body:JSON.stringify({nome:"Cliente fictício da imagem",login:"imagem-ficticia",papel:"comprador"})});
if(!convite.ok)throw new Error("Falha ao cadastrar cliente fictício na imagem");
const j=await convite.json();
const ativar=await fetch(`${base}/api/cliente/ativar`,{method:"POST",headers,body:JSON.stringify({site:"guimaraes",codigo:j.codigo,senha:"senha-cliente-apenas-ficticia"})});
if(!ativar.ok)throw new Error("Falha na ativação do cliente na imagem");
const cliente=await fetch(`${base}/api/cliente/entrar`,{method:"POST",headers,body:JSON.stringify({site:"guimaraes",login:"imagem-ficticia",senha:"senha-cliente-apenas-ficticia"})});
const cookie=cliente.headers.get("set-cookie")??"";
if(!cliente.ok||!cookie.includes("Secure")||!cookie.includes("HttpOnly"))throw new Error("Falha no acesso/cookie de produção");
const painel=await fetch(`${base}/api/cliente/resumo`,{headers:{cookie:cookie.split(";")[0]}});
if(!painel.ok)throw new Error("Falha na persistência do portal na imagem");
const semSessao=await fetch(`${base}/api/cliente/resumo`);
if(semSessao.status!==401)throw new Error("Portal permite acesso sem sessão");
const verificacoes={saudeFontesRuntimeRestrito:rotasValidadas.includes("integracoes.mercado.saude"),centralNegociosRuntimeRestrito:rotasValidadas.includes("crm.negocios.painel"),fiscalDocumentalRuntimeRestrito:rotasValidadas.includes("fiscal.resumo")&&rotasValidadas.includes("ia.conhecimento.resumo"),radarMercadoRuntimeRestrito:rotasValidadas.includes("integracoes.mercado.consultar"),autenticacaoEquipeCliente:login.ok&&ativar.ok&&cliente.ok&&painel.ok,cookieSeguro:cookie.includes("Secure")&&cookie.includes("HttpOnly"),emprestimos:emprestimo.ok&&resultadoEmprestimo.parcelaCentavos===100000,inteligenciaCredito:analise.ok&&calculo.alternativas.length===2&&calculo.cenarios.length===3&&calculo.alternativas[0].primeiraParcelaCentavos===66667&&bloqueada.status===401,iaCliente360RuntimeRestrito:rotasValidadas.includes("ia.painel.resumo")&&rotasValidadas.includes("pessoas.clientes.resumo"),acessoSemSessaoNegado:semSessao.status===401};
if(!Object.values(verificacoes).every(Boolean))throw new Error("Validação incompleta da imagem");
console.log(JSON.stringify({ok:Object.values(verificacoes).every(Boolean),...verificacoes}));
')"
docker stop --time 10 "$api" >/dev/null
[ "$(docker inspect --format '{{.State.ExitCode}}' "$api")" = 0 ]
mkdir -p /workspace/relatorios
# A atribuição propaga o código de saída do docker exec; set -e interrompe qualquer falha.
printf '%s\n' "$resultado_validacao" > /workspace/relatorios/smoke-imagem.json
