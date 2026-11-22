import { ServicoConectoresCorban } from "../packages/mod-credito/src/conectores-oficiais-corban.ts";
import { CATALOGO_INTEGRACOES } from "../packages/mod-integracoes/src/index.ts";

console.log("================================================================================");
console.log("   AUDITORIA GERAL DE INTEGRAÇÕES DO SISTEMA CASA NOVA (IMOB_FACIL)");
console.log("================================================================================\n");

// 1. CATALOGO_INTEGRACOES (Módulo Integrações do Grupo)
console.log(
  `>>> 1. CATÁLOGO GERAL DE INTEGRAÇÕES DO GRUPO (mod-integracoes): Total ${CATALOGO_INTEGRACOES.length} itens`,
);
const catGeral = CATALOGO_INTEGRACOES.map((item) => {
  const isOficial =
    !item.via.toLowerCase().includes("scraper") &&
    !item.via.toLowerCase().includes("git") &&
    !item.via.toLowerCase().includes("biblioteca") &&
    !item.via.toLowerCase().includes("comunitár") &&
    (item.via.toLowerCase().includes("oficial") ||
      item.via.toLowerCase().includes("rest") ||
      item.via.toLowerCase().includes("mTLS") ||
      item.via.toLowerCase().includes("web service") ||
      item.via.toLowerCase().includes("portal") ||
      item.via.toLowerCase().includes("governo") ||
      item.via.toLowerCase().includes("prefeitura") ||
      item.via.toLowerCase().includes("banco"));

  const isAtiva = item.pendencias.length === 0;

  return {
    id: item.id,
    nome: item.nome,
    categoria: item.categoria,
    via: item.via,
    oficial: isOficial,
    ativa: isAtiva,
    pendencias: item.pendencias,
  };
});

// 2. CONECTORES_CORBAN (Módulo Crédito Imobiliário & Correspondente)
const corbanConexoes = ServicoConectoresCorban.obterStatusConexoes();
console.log(`>>> 2. CONECTORES OFICIAIS CORBAN HABITAÇÃO (mod-credito): Total ${corbanConexoes.length} itens`);

// 3. Resumo
console.log("\n--- DETALHAMENTO DO CATÁLOGO GERAL (mod-integracoes) ---");
catGeral.forEach((c, idx) => {
  console.log(
    `[${idx + 1}] ID: ${c.id.padEnd(25)} | Nome: ${c.nome.padEnd(45)} | Via: ${c.via.padEnd(30)} | Oficial: ${c.oficial ? "SIM" : "NÃO"} | Ativa: ${c.ativa ? "SIM" : "NÃO (Pendências: " + c.pendencias.length + ")"}`,
  );
});

console.log("\n--- DETALHAMENTO DOS CONECTORES CORBAN (mod-credito) ---");
corbanConexoes.forEach((c, idx) => {
  console.log(
    `[${idx + 1}] Código: ${c.codigo.padEnd(24)} | Nome: ${c.nome.padEnd(50)} | Tipo: ${c.tipoIntegracao.padEnd(22)} | Status: ${c.status} | Ambiente: ${c.ambiente}`,
  );
});
