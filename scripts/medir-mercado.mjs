/** Benchmark local de CPU com dados sintéticos, não mede rede, banco ou concorrentes. */

import { deepStrictEqual } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { cpus, platform } from "node:os";
import { performance } from "node:perf_hooks";
import { imoveisDemonstracao } from "../packages/mod-imobiliaria/src/demo.ts";
import { indicadoresMercado } from "../packages/mod-imobiliaria/src/mercado.ts";
import { normalizarTexto, precoReferencia } from "../packages/mod-imobiliaria/src/regras.ts";

const revisaoAnterior = "a7e3d7507769ad7670b85f0caa76a436156cf051";
const fonteAnterior = execFileSync("git", ["show", `${revisaoAnterior}:packages/mod-imobiliaria/src/mercado.ts`], {
  encoding: "utf8",
});
// Referência reproduz o algoritmo anterior. A equivalência usa um único escopo, sem IDs repetidos.
function anterior(imoveis, minimoAmostra = 4) {
  const grupos = {
    casa: "casas",
    casa_condominio: "casas",
    sobrado: "casas",
    apartamento: "apartamentos",
    terreno: "terrenos",
  };
  const porGrupo = new Map();
  for (const i of imoveis) {
    const grupo = grupos[i.tipo],
      preco = precoReferencia(i, "venda"),
      area = grupo === "terrenos" ? i.areaTerreno : i.areaConstruida;
    if (
      !grupo ||
      !preco ||
      !area ||
      area < 20 ||
      (!["publicado", "reservado"].includes(i.status) && i.status !== "vendido")
    )
      continue;
    const m2 = preco / area;
    if (m2 < 20 || m2 > 30000) continue;
    const chave = `${grupo}|${normalizarTexto(i.bairro)}`;
    porGrupo.set(chave, [...(porGrupo.get(chave) ?? []), { id: i.id, m2 }]);
  }
  const resultado = new Map();
  for (const [chave, lista] of porGrupo) {
    if (lista.length < minimoAmostra + 1) continue;
    const grupo = chave.split("|")[0];
    for (const item of lista) {
      const outros = lista.filter((x) => x.id !== item.id).map((x) => x.m2);
      const s = [...outros].sort((a, b) => a - b),
        m = Math.floor(s.length / 2);
      const med = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
      resultado.set(item.id, {
        precoM2: Math.round(item.m2),
        medianaBairro: Math.round(med),
        diferencaPct: Math.round(((item.m2 - med) / med) * 100),
        amostra: outros.length,
        base: grupo === "terrenos" ? "terreno" : "construida",
        grupo,
      });
    }
  }
  return resultado;
}
const base = imoveisDemonstracao(new Date("2026-10-27T12:00:00Z"))[0];
function dados(total, grupos) {
  let semente = 74321;
  return Array.from({ length: total }, (_, n) => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return {
      ...base,
      id: `sintetico-${n}`,
      tipo: "casa",
      finalidades: ["venda"],
      status: "publicado",
      bairro: `Bairro ${n % grupos}`,
      cidade: "Cidade sintética",
      uf: "MT",
      areaConstruida: 100,
      precoVenda: 100000 + (semente % 900000),
    };
  });
}
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const normalizarMapa = (mapa) => [...mapa].sort(([a], [b]) => a.localeCompare(b));
const casos = [];
for (const [quantidade, grupos] of [
  [355, 12],
  [1500, 12],
  [1500, 1],
  [3000, 1],
]) {
  const lote = dados(quantidade, grupos);
  deepStrictEqual(normalizarMapa(indicadoresMercado(lote)), normalizarMapa(anterior(lote)));
  const velho = [],
    novo = [];
  anterior(lote);
  indicadoresMercado(lote);
  for (let rodada = 0; rodada < 7; rodada++) {
    const medir = (fn, tempos) => {
      const inicio = performance.now();
      fn(lote);
      tempos.push(performance.now() - inicio);
    };
    if (rodada % 2) {
      medir(indicadoresMercado, novo);
      medir(anterior, velho);
    } else {
      medir(anterior, velho);
      medir(indicadoresMercado, novo);
    }
  }
  const antesMs = mediana(velho),
    depoisMs = mediana(novo);
  casos.push({
    quantidade,
    grupos,
    equivalencia: true,
    rodadas: 7,
    antesMedianaMs: Number(antesMs.toFixed(3)),
    depoisMedianaMs: Number(depoisMs.toFixed(3)),
    reducaoPct: Number(((1 - depoisMs / antesMs) * 100).toFixed(1)),
    amostrasAntesMs: velho,
    amostrasDepoisMs: novo,
  });
}
const resultado = {
  executadoEm: new Date().toISOString(),
  escopo: "CPU local, dados sintéticos, sem rede/banco/navegador",
  node: process.version,
  plataforma: platform(),
  cpu: cpus()[0]?.model,
  revisaoAnterior,
  sha256FonteAnterior: createHash("sha256").update(fonteAnterior).digest("hex"),
  casos,
};
if (process.argv[2]) writeFileSync(process.argv[2], `${JSON.stringify(resultado, null, 2)}\n`);
console.log(JSON.stringify(resultado, null, 2));
