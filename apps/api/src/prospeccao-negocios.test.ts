import { RegistrosMemoria } from "@plataforma/db";
import { EmpresasTga } from "@plataforma/mod-integracoes";
import { RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { fonteEmpresasTga } from "./prospeccao-negocios.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000011";
describe("empresas públicas para CRM", () => {
  it("não expõe contatos, sócios nem presume pessoa; retirar prospecção remove o sinal mesmo com cobertura parcial", async () => {
    const f = (async (u: string | URL | Request) =>
      String(u).endsWith("/updated")
        ? Response.json({ message: "2026-10" })
        : Response.json({
            data: [
              {
                cnpj: "11222333000181",
                razao_social: "Empresa fictícia LTDA",
                codigo_municipio_ibge: 5107958,
                municipio: "TANGARA DA SERRA",
                uf: "MT",
                cnae_fiscal: 4120400,
                cnae_fiscal_descricao: "Construção de edifícios",
                situacao_cadastral: 2,
                data_inicio_atividade: "2020-01-01",
                qsa: [{ cpf: "não copiar" }],
                email: "não copiar",
              },
            ],
            cursor: "mais",
          })) as typeof fetch;
    const s = new EmpresasTga(new RegistrosMemoria(), f, () => new Date("2026-10-29T12:00:00Z"));
    await s.coletar(t, e, "teste", 1);
    const servicos = new RegistroServicos();
    servicos.registrar("integracoes.empresasTga", s);
    const ctx = { tenantId: t, servicos, permissoes: new Set(["integracoes.ler"]) };
    const a = await fonteEmpresasTga(ctx, e);
    expect(a.flatMap((f) => f.sinais)).toHaveLength(1);
    expect(JSON.stringify(a)).not.toContain("não copiar");
    expect(a.every((f) => f.parcial === false)).toBe(true);
    await s.decidir(t, e, "11222333000181", true, "teste", "Não prospectar");
    expect((await fonteEmpresasTga(ctx, e)).flatMap((f) => f.sinais)).toHaveLength(0);
    expect((await fonteEmpresasTga({ ...ctx, permissoes: new Set() }, e)).every((f) => !f.disponivel)).toBe(true);
  });
});
