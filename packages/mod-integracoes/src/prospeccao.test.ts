import { RegistrosMemoria, type TransacaoRegistros } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { EmpresasTga, normalizarEmpresaPublica } from "./prospeccao.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000011";
const hoje = () => new Date("2026-10-29T12:00:00Z");
const empresa = {
  cnpj: "11222333000181",
  razao_social: "Empresa Fictícia de Teste LTDA",
  municipio: "TANGARA DA SERRA",
  codigo_municipio_ibge: 5107958,
  uf: "MT",
  cnae_fiscal: 4120400,
  cnae_fiscal_descricao: "Construção de edifícios",
  situacao_cadastral: 2,
  data_inicio_atividade: "2020-01-01",
  bairro: "CENTRO",
  qsa: [{ cpf: "nao persistir" }],
  ddd_telefone_1: "nao persistir",
  email: "nao persistir",
};
describe("prospecção empresarial TGA", () => {
  it("valida cidade/CNPJ e descarta contatos e quadro societário", () => {
    const r = normalizarEmpresaPublica(empresa, "2026-10-01", hoje());
    expect(r.cnpj).toBe(empresa.cnpj);
    expect(JSON.stringify(r)).not.toContain("nao persistir");
    expect(() => normalizarEmpresaPublica({ ...empresa, uf: "SP" }, "2026-10-01", hoje())).toThrow();
    expect(() => normalizarEmpresaPublica({ ...empresa, cnpj: "11111111111111" }, "2026-10-01", hoje())).toThrow();
    expect(() => normalizarEmpresaPublica(empresa, "2027-01-01", hoje())).toThrow();
  });
  it("retoma cursor opaco sem duplicar, isola empresa e preserva supressão", async () => {
    const chamadas: string[] = [];
    const f = (async (u: string | URL | Request, init?: RequestInit) => {
      expect(init?.redirect).toBe("error");
      chamadas.push(String(u));
      if (String(u).endsWith("/updated")) return Response.json("2026-10-01");
      return Response.json({ data: [empresa], ...(String(u).includes("cursor=") ? {} : { cursor: "cursor-opaco" }) });
    }) as typeof fetch;
    const s = new EmpresasTga(new RegistrosMemoria(), f, hoje);
    await s.coletar(t, e, "operador", 1);
    expect((await s.consultar(t, e)).cobertura.concluida).toBe(false);
    await s.decidir(t, e, empresa.cnpj, true, "operador", "Não prospectar esta empresa");
    await s.coletar(t, e, "operador", 1);
    const r = await s.consultar(t, e);
    expect(r.empresas).toHaveLength(1);
    expect(r.empresas[0]?.suprimida).toBe(true);
    expect(r.cobertura.concluida).toBe(true);
    expect(chamadas.at(-1)).toContain("cursor=cursor-opaco");
    expect((await s.consultar(t, "00000000-0000-4000-8000-000000000012")).empresas).toHaveLength(0);
    expect((await s.consultar("00000000-0000-4000-8000-000000000002", e)).empresas).toHaveLength(0);
    expect((await s.comercial(t, e)).candidatos).toHaveLength(0);
  });
  it("429 preserva dados/cursor, informa falha e impede insistência imediata", async () => {
    let falha = false,
      n = 0;
    const f = (async (u: string | URL | Request) => {
      n++;
      if (String(u).endsWith("/updated")) return Response.json("2026-10-01");
      return falha
        ? new Response("", { status: 429, headers: { "retry-after": "3600" } })
        : Response.json({ data: [empresa], cursor: "opaco" });
    }) as typeof fetch;
    const s = new EmpresasTga(new RegistrosMemoria(), f, hoje);
    await s.coletar(t, e, "operador", 1);
    falha = true;
    await expect(s.coletar(t, e, "operador", 1)).rejects.toThrow();
    const r = await s.consultar(t, e);
    expect(r.empresas).toHaveLength(1);
    expect(r.cobertura.estado).toBe("falha");
    const antes = n;
    await expect(s.coletar(t, e, "operador", 1)).rejects.toThrow();
    expect(n).toBe(antes);
  });
  it("não declara interesse, renda ou urgência e não qualifica empresa inativa", async () => {
    const f = (async (u: string | URL | Request) =>
      String(u).endsWith("/updated")
        ? Response.json("2026-10-01")
        : Response.json({ data: [empresa] })) as typeof fetch;
    const s = new EmpresasTga(new RegistrosMemoria(), f, hoje);
    await s.coletar(t, e, "operador", 1);
    const r = await s.comercial(t, e);
    expect(r.candidatos[0]?.cnpj).toBe(empresa.cnpj);
    expect(r.candidatos[0]?.pendencias.length).toBeGreaterThan(0);
    expect(r.candidatos[0]).not.toHaveProperty("pessoaId");
    expect(r.candidatos[0]).not.toHaveProperty("telefone");
  });
});
it("aceita CNPJ alfanumérico com DV e rejeita cursor repetido sem perder página válida", async () => {
  expect(normalizarEmpresaPublica({ ...empresa, cnpj: "12ABC34501DE35" }, "2026-10-01", hoje()).cnpj).toBe(
    "12ABC34501DE35",
  );
  const f = (async (u: string | URL | Request) =>
    String(u).endsWith("/updated")
      ? Response.json({ message: "2026-10" })
      : Response.json({ data: [empresa], cursor: "igual" })) as typeof fetch;
  const s = new EmpresasTga(new RegistrosMemoria(), f, hoje);
  await expect(s.coletar(t, e, "operador", 2)).rejects.toThrow();
  expect((await s.consultar(t, e)).empresas).toHaveLength(1);
});
it("não permite duas instâncias durante uma coleta e recusa página de cidade diferente atomicamente", async () => {
  let liberar!: () => void;
  const bloqueio = new Promise<void>((r) => {
    liberar = r;
  });
  const repo = new RegistrosMemoria();
  const f = (async (u: string | URL | Request) => {
    await bloqueio;
    return String(u).endsWith("/updated")
      ? Response.json({ message: "2026-10" })
      : Response.json({ data: [empresa, { ...empresa, uf: "SP" }] });
  }) as typeof fetch;
  const a = new EmpresasTga(repo, f, hoje),
    b = new EmpresasTga(repo, f, hoje),
    rodando = a.coletar(t, e, "a", 1);
  await new Promise((r) => setTimeout(r, 5));
  await expect(b.coletar(t, e, "b", 1)).rejects.toThrow("já em execução");
  liberar();
  await expect(rodando).rejects.toThrow();
  expect((await a.consultar(t, e)).empresas).toHaveLength(0);
});

it("informa HTTP e etapa sem revelar corpo da fonte nem contornar a espera", async () => {
  const f = (async () => new Response("conteudo-nao-expor", { status: 403 })) as typeof fetch;
  const s = new EmpresasTga(new RegistrosMemoria(), f, hoje);
  await expect(s.coletar(t, e, "operador", 1)).rejects.toThrow();
  const r = await s.consultar(t, e);
  expect(r.cobertura.detalhe).toContain("HTTP 403");
  expect(r.cobertura.detalhe).toContain("atualização da base");
  expect(JSON.stringify(r)).not.toContain("conteudo-nao-expor");
  expect(r.cobertura.retomarEm).toBe("2026-10-29T13:00:00.000Z");
});
it("distingue falha interna de persistência sem atribuí-la à fonte ou expor o driver", async () => {
  class FalhaAoSalvarEmpresa extends RegistrosMemoria {
    override transacao<V>(tenant: string, executar: (tx: TransacaoRegistros) => Promise<V>): Promise<V> {
      return super.transacao(tenant, (tx) =>
        executar({
          ...tx,
          salvar: async <D>(tipo: string, id: string, empresaId: string | null, valor: D) => {
            if (tipo === "empresa_publica") throw Error("driver-com-conteudo-nao-expor");
            await tx.salvar(tipo, id, empresaId, valor);
          },
        }),
      );
    }
  }
  const f = (async (url: string | URL | Request) =>
    String(url).endsWith("/updated")
      ? Response.json({ message: "2026-10" })
      : Response.json({ data: [empresa] })) as typeof fetch;
  const s = new EmpresasTga(new FalhaAoSalvarEmpresa(), f, hoje);
  await expect(s.coletar(t, e, "operador", 1)).rejects.toThrow();
  const r = await s.consultar(t, e);
  expect(r.empresas).toHaveLength(0);
  expect(r.cobertura.detalhe).toContain("persistência interna");
  expect(JSON.stringify(r)).not.toContain("driver-com-conteudo-nao-expor");
});
