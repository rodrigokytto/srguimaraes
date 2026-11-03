import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { CadastroInicial, entradaCadastroInicial } from "./cadastro-inicial.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const outroTenant = "00000000-0000-4000-8000-000000000002";
const item = {
  idExterno: "documento-ficticio-1",
  nome: "Empresa fictícia de testes",
  cidade: "Tangará da Serra" as const,
  papelPesquisado: "locador" as const,
  evidencia: "Ato fictício de contratação pretendida, sem contrato assinado.",
  tipoEvidencia: "ato_preparatorio" as const,
  fonteUrl: "https://example.com/ato-ficticio",
  dataEvidencia: "2026-01-09",
  pendencias: ["Confirmar contrato"],
};
const servico = () => new CadastroInicial(new RegistrosMemoria(), () => new Date("2026-10-26T14:00:00Z"));
describe("cadastro inicial de fontes públicas", () => {
  it("reimporta sem duplicar e isola tenant e empresa", async () => {
    const s = servico();
    await s.importar(tenant, "empresa-a", [item], "equipe");
    await s.importar(tenant, "empresa-a", [item], "equipe");
    expect((await s.listar(tenant, "empresa-a")).registros).toHaveLength(1);
    expect((await s.listar(tenant, "empresa-b")).registros).toHaveLength(0);
    expect((await s.listar(outroTenant, "empresa-a")).registros).toHaveLength(0);
  });
  it("mantém ato preparatório como candidato sem inventar consentimento ou cliente", async () => {
    const s = servico();
    await s.importar(tenant, "a", [item], "equipe");
    const r = (await s.listar(tenant, "a")).registros[0]!;
    expect(r.situacao).toBe("a_confirmar");
    expect(r.clienteDoGrupo).toBe(false);
    expect(r.consentimentoMarketing).toBe("nao_comprovado");
    expect(r.autor).toBe("equipe");
  });
  it("recusa datas impossíveis, futuras, fora da janela e URLs inseguras sem gravação parcial", async () => {
    for (const alteracao of [
      { dataEvidencia: "2026-02-30" },
      { dataEvidencia: "2026-10-27" },
      { dataEvidencia: "2021-10-25" },
      { fonteUrl: "javascript:alert(1)" },
      { fonteUrl: "https://usuario:senha@example.com/x" },
    ]) {
      const s = servico();
      await expect(
        s.importar(tenant, "a", [item, { ...item, idExterno: "outro", ...alteracao }], "equipe"),
      ).rejects.toThrow();
      expect((await s.listar(tenant, "a")).registros).toHaveLength(0);
    }
  });
  it("não toma data de notícia como prova de conclusão", async () => {
    const s = servico();
    await s.importar(
      tenant,
      "a",
      [{ ...item, papelPesquisado: "construiu", tipoEvidencia: "noticia_oficial" }],
      "equipe",
    );
    expect((await s.listar(tenant, "a")).registros[0]?.situacao).toBe("a_confirmar");
  });
  it("preserva o histórico quando a evidência é corrigida", async () => {
    const s = servico();
    await s.importar(tenant, "a", [item], "equipe");
    await s.importar(
      tenant,
      "a",
      [{ ...item, evidencia: "Texto corrigido com evidência complementar fictícia." }],
      "revisor",
    );
    const r = (await s.listar(tenant, "a")).registros[0]!;
    expect(r.historico).toHaveLength(2);
    expect(r.autor).toBe("revisor");
  });
});

it("recusa CNPJ com dígitos inválidos e não presume situação cadastral", () => {
  expect(entradaCadastroInicial.safeParse({ ...item, cnpj: "11.111.111/1111-11" }).success).toBe(false);
  expect(entradaCadastroInicial.safeParse({ ...item, cnpj: "11.222.333/0001-81" }).success).toBe(true);
});
