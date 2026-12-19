import fs from "node:fs";
import path from "node:path";
import { gerarArquivoIfcProjeto } from "../packages/mod-construtora/src/bim-ifc-integrador.ts";

const conteudoIfc = gerarArquivoIfcProjeto({
  nomeProjeto: "CHALE-DAS-MAES-HARAS-AROEIRA",
  areaConstruidaM2: 74.5,
  cidadeDestino: "Tangará da Serra",
  responsavelTecnico: "Eng. Thiago Guimarães · CREA-MT 120489/D",
  artRrtNumero: "ART-MT-2026-0849201",
});

const dest1 = path.resolve("apps/site-imobiliaria/public/projetos/executivos/CHALE-DAS-MAES-HARAS-AROEIRA.ifc");
const dest2 = path.resolve("apps/site-imobiliaria/public/projetos/chale-das-maes/CHALE-DAS-MAES-HARAS-AROEIRA.ifc");

fs.writeFileSync(dest1, conteudoIfc, "utf-8");
fs.writeFileSync(dest2, conteudoIfc, "utf-8");

console.log("IFC gerado com sucesso em:");
console.log(`- ${dest1} (${fs.statSync(dest1).size} bytes)`);
console.log(`- ${dest2} (${fs.statSync(dest2).size} bytes)`);
