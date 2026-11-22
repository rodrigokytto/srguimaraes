import { ServicoConectoresCorban } from "../packages/mod-credito/src/conectores-oficiais-corban.ts";
import { CATALOGO_INTEGRACOES } from "../packages/mod-integracoes/src/index.ts";

console.log("=== RELATÓRIO ANALÍTICO COMPLETO DE INTEGRAÇÕES ===");

// Análise por Domínio / Categoria
const itens = CATALOGO_INTEGRACOES;
console.log(`Total no Catálogo de Integrações (mod-integracoes): ${itens.length}`);

const corban = ServicoConectoresCorban.obterStatusConexoes();
console.log(`Total no Barramento Corban (mod-credito): ${corban.length}`);

// Vamos detalhar cada item do Catálogo Geral:
console.log("\n--- DETALHES DE CADA INTEGRAÇÃO DO CATÁLOGO GERAL ---");
for (const item of itens) {
  console.log(
    JSON.stringify(
      {
        id: item.id,
        nome: item.nome,
        categoria: item.categoria,
        via: item.via,
        automatico: item.automatico,
        pendencias: item.pendencias,
        documentacao: item.documentacao,
        referenciasGit: item.referenciasGit,
        dominios: item.dominios,
      },
      null,
      2,
    ),
  );
}
