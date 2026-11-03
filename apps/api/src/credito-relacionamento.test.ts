import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { AndamentosCreditoCrm } from "@plataforma/mod-crm";
import { ArmazemPessoasMemoria, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { MesaCredito, ServicoPortal } from "@plataforma/mod-portal";
import { describe, expect, it } from "vitest";

const tenant = randomUUID(),
  empresa = randomUUID(),
  outra = randomUUID();
const escopo = { tenant, empresa, ator: "equipe-ficticia" };
async function preparar(vinculado = true) {
  const pessoas = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
  const pessoa = await pessoas.identificar(
    tenant,
    {
      empresaId: empresa,
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária fictícia",
      sistema: "teste",
      idExterno: "titular",
      nome: "Titular fictício",
    },
    "teste",
  );
  const repo = new RegistrosMemoria(),
    portal = new ServicoPortal(repo, false);
  const { cliente } = await portal.convidar(escopo, {
    nome: "Titular fictício",
    login: "titular-ficticio",
    papel: "comprador",
    ...(vinculado ? { pessoaId: pessoa.pessoaId } : {}),
  });
  const mesa = new MesaCredito(repo, false),
    crm = new AndamentosCreditoCrm(new RegistrosMemoria());
  const d = await mesa.criar(escopo, {
    clienteId: cliente.id,
    produto: "imobiliario",
    referencia: "Imóvel fictício",
    responsavel: "Equipe fictícia",
    prazo: "2026-12-31",
    valorBemCentavos: 30000000,
    entradaCentavos: 6000000,
    rendaCentavos: 1000000,
    compromissosCentavos: 100000,
    limiteComprometimento: 30,
  });
  const entregar = async (item: Parameters<typeof pessoas.registrarAndamentoCredito>[1]) => {
    await pessoas.registrarAndamentoCredito(tenant, item);
    await crm.receber(tenant, item);
  };
  return { pessoas, pessoa, repo, portal, cliente, mesa, crm, d, entregar };
}
describe("Crédito integrado ao relacionamento", () => {
  it("sincroniza etapa mínima e repete sem duplicar nem expor finanças", async () => {
    const f = await preparar();
    const antes = await f.pessoas.perfil(tenant, f.pessoa.pessoaId, { completo: true, autor: "teste" });
    expect(await f.mesa.sincronizarRelacionamento(escopo, f.entregar)).toMatchObject({
      sincronizados: 1,
      pendente: false,
    });
    expect(await f.mesa.sincronizarRelacionamento(escopo, f.entregar)).toMatchObject({ sincronizados: 0 });
    const perfil = await f.pessoas.perfil(tenant, f.pessoa.pessoaId, { completo: true, autor: "teste" });
    const eventos = perfil.linhaDoTempo.filter((e) => e.canal === "mesa_credito");
    expect(eventos).toHaveLength(1);
    expect(eventos[0]?.resumo).toContain("documentação");
    const crm = await f.crm.listar(tenant, empresa, f.pessoa.pessoaId);
    expect(crm).toHaveLength(1);
    expect(Object.keys(crm[0]!).sort()).toEqual(
      ["dossieId", "empresaId", "etapa", "ocorridoEm", "pessoaId", "versao"].sort(),
    );
    expect(perfil.scores.map((s) => [s.tipo, s.valor, s.faixa])).toEqual(
      antes.scores.map((s) => [s.tipo, s.valor, s.faixa]),
    );
    expect(await f.crm.listar(randomUUID(), empresa, f.pessoa.pessoaId)).toEqual([]);
    expect(await f.crm.listar(tenant, outra, f.pessoa.pessoaId)).toEqual([]);
  });
  it("recupera falha parcial com idempotência e mantém último estado", async () => {
    const f = await preparar();
    expect(
      await f.mesa.sincronizarRelacionamento(escopo, async (item) => {
        await f.pessoas.registrarAndamentoCredito(tenant, item);
        throw Error("Destino indisponível");
      }),
    ).toMatchObject({ falhas: 1, pendente: true });
    await f.mesa.sincronizarRelacionamento(escopo, f.entregar);
    const d = await f.mesa.comandar(escopo, f.d.id, {
      acao: "cancelar",
      versao: 1,
      evidencia: "Encerramento fictício solicitado",
    });
    await f.mesa.sincronizarRelacionamento(escopo, f.entregar);
    const ultimo = (await f.crm.listar(tenant, empresa, f.pessoa.pessoaId))[0]!;
    expect(ultimo).toMatchObject({ versao: d.versao, etapa: "encerrado" });
    await f.crm.receber(tenant, { ...ultimo, versao: 1, etapa: "documentacao" });
    expect((await f.crm.listar(tenant, empresa, f.pessoa.pessoaId))[0]?.etapa).toBe("encerrado");
    const p = await f.pessoas.perfil(tenant, f.pessoa.pessoaId, { completo: true, autor: "teste" });
    expect(p.linhaDoTempo.filter((e) => e.canal === "mesa_credito")).toHaveLength(2);
  });
  it("não adivinha identidade nem compartilha com outra empresa", async () => {
    const f = await preparar(false);
    expect(await f.mesa.sincronizarRelacionamento(escopo, f.entregar)).toMatchObject({
      sincronizados: 0,
      semVinculo: 1,
      pendente: true,
    });
    await expect(
      f.pessoas.registrarAndamentoCredito(tenant, {
        pessoaId: f.pessoa.pessoaId,
        empresaId: outra,
        dossieId: f.d.id,
        versao: 1,
        ocorridoEm: f.d.atualizadoEm,
        etapa: "documentacao",
      }),
    ).rejects.toThrow("confirmado");
    expect(await f.mesa.sincronizarRelacionamento({ ...escopo, empresa: outra }, f.entregar)).toMatchObject({
      sincronizados: 0,
    });
  });
});
