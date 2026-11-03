import { randomUUID } from "node:crypto";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import { diagnosticarComplementacao, sugerirMunicipios } from "./complementacao.ts";
import { cpfFicticio } from "./exemplo.ts";
import { criarModuloPessoas } from "./modulo.ts";
import type { Pessoa360, RegistroFonte } from "./tipos.ts";

const municipio = { id: 5107958, nome: "Tangará da Serra", uf: "MT" as const };
const pessoa = { id: randomUUID(), tipo: "PF", status: "ativa" } as Pessoa360;
const registro = {
  id: randomUUID(),
  pessoaId: pessoa.id,
  documento: cpfFicticio("401203305"),
  nome: "Pessoa Inteiramente Fictícia",
  emails: [],
  telefones: [],
  nascimento: null,
  endereco: { cidade: "TANGARA DA SERRA", uf: "MT", cep: "78300000" },
  anonimizadoEm: null,
} as unknown as RegistroFonte;

describe("complementação cadastral", () => {
  it("diagnostica ausência e conflito sem inventar contato ou alterar fontes", () => {
    const fontes = [
      registro,
      { ...registro, id: randomUUID(), nascimento: "2000-01-01" },
      { ...registro, id: randomUUID(), nascimento: "2001-02-02" },
    ];
    const antes = structuredClone(fontes);
    const d = diagnosticarComplementacao(pessoa, fontes);
    expect(d.ausentes).toEqual(expect.arrayContaining(["telefone", "email", "logradouro", "bairro"]));
    expect(d.ausentes).not.toContain("documento");
    expect(d.conflitos).toContain("nascimento");
    expect(d.conflitos).not.toContain("telefone");
    expect(fontes).toEqual(antes);
    expect(sugerirMunicipios(fontes, [municipio])).toEqual([
      {
        registroId: registro.id,
        municipioId: 5107958,
        municipio: "Tangará da Serra",
        uf: "MT",
        fonte: "IBGE",
        exigeConfirmacao: true,
      },
      ...fontes.slice(1).map((r) => ({
        registroId: r.id,
        municipioId: 5107958,
        municipio: "Tangará da Serra",
        uf: "MT",
        fonte: "IBGE",
        exigeConfirmacao: true,
      })),
    ]);
  });

  it("não supõe MT sem UF nem aproxima nomes ou mistura fontes fora do estado", () => {
    const fontes = [
      { ...registro, endereco: { cidade: "Tangara da Serra" } },
      { ...registro, endereco: { cidade: "Tangara da Serra", uf: "SP" } },
      { ...registro, endereco: { cidade: "Tangara", uf: "MT" } },
      { ...registro, anonimizadoEm: new Date().toISOString() },
    ];
    expect(sugerirMunicipios(fontes, [municipio])).toEqual([]);
    expect(sugerirMunicipios([registro], [municipio, { ...municipio, id: 1234567 }])).toEqual([]);
    expect(
      sugerirMunicipios([{ ...registro, endereco: { cidade: "Tangara da Serra", uf: "Mato Grosso" } }], [municipio]),
    ).toHaveLength(1);
  });

  it("diagnóstico agrupa matrículas da mesma pessoa e isola tenant sem gravar", async () => {
    const tenant = randomUUID(),
      armazem = new ArmazemPessoasMemoria();
    const s = new ServicoCliente360({ armazem, identificacaoPorDocumento: true });
    const entrada = {
      empresaId: randomUUID(),
      empresaTipo: "outra" as const,
      empresaNome: "Empresa fictícia",
      sistema: "uisa_gt",
      nome: registro.nome,
      documento: registro.documento!,
    };
    await s.identificar(tenant, { ...entrada, idExterno: "01" }, "teste");
    await s.identificar(tenant, { ...entrada, idExterno: "02" }, "teste");
    const antes = await s.resumo(tenant);
    const d = await s.diagnosticoComplementacao(tenant);
    expect(d.pessoas).toBe(1);
    expect(d.cadastros).toBe(2);
    expect(d.lacunas.find((c) => c.campo === "telefone")?.pessoas).toBe(1);
    expect(d.operacionaisUisa).toBe(1);
    expect(await s.resumo(tenant)).toEqual(antes);
    expect((await s.diagnosticoComplementacao(randomUUID())).pessoas).toBe(0);
  });

  it("protege diagnóstico, impede consulta entre tenants e audita o acesso individual", async () => {
    const tenant = randomUUID();
    const fonte = vi.fn(async () => ({
      municipios: [municipio],
      coletadoEm: "2026-10-30T12:00:00Z",
      url: "https://servicodados.ibge.gov.br/",
    }));
    const m = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria(), municipiosReferencia: fonte });
    const r = await m.servico.identificar(
      tenant,
      {
        empresaId: randomUUID(),
        empresaTipo: "outra",
        empresaNome: "Empresa fictícia",
        sistema: "uisa_gt",
        idExterno: "01",
        nome: registro.nome,
        documento: registro.documento!,
        endereco: registro.endereco!,
      },
      "teste",
    );
    const caller = (permissoes: string[], t = tenant) =>
      m.router.createCaller({
        tenantId: t,
        usuarioId: "teste",
        permissoes: new Set(permissoes),
        db: null,
        eventos: new BarramentoMemoria(),
        servicos: new RegistroServicos(),
      });
    await expect(caller(["pessoas.ler"]).clientes.complementacao.diagnostico()).rejects.toThrow(
      "pessoas.ver_dados_completos",
    );
    await expect(caller(["pessoas.ver_dados_completos"]).clientes.complementacao.diagnostico()).rejects.toThrow(
      "pessoas.ler",
    );
    await expect(caller(["*"]).clientes.complementacao.perfil({ pessoaId: randomUUID() })).rejects.toThrow(
      "Pessoa não encontrada",
    );
    await expect(caller(["*"], randomUUID()).clientes.complementacao.perfil({ pessoaId: r.pessoaId })).rejects.toThrow(
      "Pessoa não encontrada",
    );
    expect(fonte).not.toHaveBeenCalled();
    const antes = await m.servico.resumo(tenant);
    const p = await caller(["*"]).clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(p.sugestoes[0]?.municipioId).toBe(5107958);
    expect(fonte).toHaveBeenCalledWith();
    expect(await m.servico.resumo(tenant)).toEqual(antes);
    expect((await m.servico.acessos(tenant, r.pessoaId)).length).toBe(1);
    fonte.mockRejectedValueOnce(Error("indisponível"));
    expect((await caller(["*"]).clientes.complementacao.perfil({ pessoaId: r.pessoaId })).estadoFonte).toBe(
      "indisponivel",
    );
  });

  it("não sugere complemento para pessoas anonimizadas", () => {
    expect(diagnosticarComplementacao({ ...pessoa, status: "anonimizada" }, [registro])).toEqual({
      ausentes: [],
      conflitos: [],
      operacionalUisa: false,
    });
  });
});
