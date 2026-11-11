import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EMPRESAS_REGIONAIS_TANGARA_MT } from "./integracao-marketplaces-regionais.ts";

function validarCnpj(cnpj: string): boolean {
  const c = cnpj.replace(/\D/g, "");
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  let d = 0;
  let p = 5;
  for (let i = 0; i < 12; i++) {
    d += parseInt(c[i] || "0", 10) * p;
    p = p === 2 ? 9 : p - 1;
  }
  let dv1 = 11 - (d % 11);
  if (dv1 >= 10) dv1 = 0;
  if (parseInt(c[12] || "0", 10) !== dv1) return false;
  d = 0;
  p = 6;
  for (let i = 0; i < 13; i++) {
    d += parseInt(c[i] || "0", 10) * p;
    p = p === 2 ? 9 : p - 1;
  }
  let dv2 = 11 - (d % 11);
  if (dv2 >= 10) dv2 = 0;
  return parseInt(c[13] || "0", 10) === dv2;
}

describe("Homologação e Conformidade dos CNPJs de Fornecedores", () => {
  it("todos os fornecedores regionais de Tangará da Serra possuem CNPJ com dígito verificador válido", () => {
    for (const emp of EMPRESAS_REGIONAIS_TANGARA_MT) {
      if (emp.cnpj) {
        expect(validarCnpj(emp.cnpj), `CNPJ inválido para ${emp.nome}: ${emp.cnpj}`).toBe(true);
      }
    }
  });

  it("CNPJs homologados de Mercado Livre, Telhanorte, Hiperliga e Distribuidora Tangará são 100% válidos", () => {
    const cnpjs = [
      { nome: "Mercado Livre", cnpj: "03.007.331/0001-41" },
      { nome: "Telhanorte / Saint-Gobain", cnpj: "03.840.986/0001-04" },
      { nome: "Hiperliga Atacado", cnpj: "28.751.278/0001-10" },
      { nome: "Distribuidora Regional Tangará", cnpj: "09.432.111/0001-41" },
      { nome: "Distribuidora Tangará (Sede)", cnpj: "03.456.789/0001-88" },
    ];

    for (const c of cnpjs) {
      expect(validarCnpj(c.cnpj), `CNPJ inválido para ${c.nome}: ${c.cnpj}`).toBe(true);
    }
  });

  it("todos os CNPJs literais no código de mod-construtora possuem dígito verificador Módulo 11 válido", () => {
    const pasta = dirname(fileURLToPath(import.meta.url));
    const arquivos = readdirSync(pasta).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    for (const arq of arquivos) {
      const conteudo = readFileSync(join(pasta, arq), "utf8");
      const encontrados = conteudo.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) ?? [];
      for (const cnpj of encontrados) {
        expect(validarCnpj(cnpj), `CNPJ inválido encontrado em ${arq}: ${cnpj}`).toBe(true);
      }
    }
  });
});
