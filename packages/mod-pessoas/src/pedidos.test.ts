import { fakerPT_BR as faker } from "@faker-js/faker";
import { BarramentoMemoria, novoEvento, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { criarModuloPessoas } from "./modulo.ts";
import type { Identidade } from "./tipos.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const OUTRO = "00000000-0000-4000-8000-000000000002";
const entrada = () => ({
  leadId: faker.string.uuid(),
  empresaId: E,
  empresaNome: "Imobiliária Teste",
  tipo: "visita",
  nome: faker.person.fullName(),
  telefone: `+55659${faker.string.numeric(8)}`,
  email: faker.internet.email(),
  imovelId: null,
  consentimentoGrupo: true,
  origem: "site",
});

async function montar() {
  const m = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria() });
  const eventos = new BarramentoMemoria();
  await m.modulo.iniciar?.({ db: null, eventos, servicos: new RegistroServicos() });
  const consumir = m.modulo.eventosConsumidos?.["imobiliaria.lead.recebido"];
  expect(consumir).toBeTypeOf("function");
  return { m, eventos, consumir: consumir! };
}

describe("pedidos imobiliários no Cliente 360", () => {
  it("identifica e registra atendimento uma vez, sem marketing próprio e sem PII na notificação", async () => {
    const { m, eventos, consumir } = await montar();
    const dados = entrada();
    const evento = novoEvento("imobiliaria.lead.recebido", T, dados);
    for (let n = 0; n < 3; n++) await consumir(evento);
    const pessoas = await m.servico.listar(T, "");
    expect(pessoas).toHaveLength(1);
    const perfil = await m.servico.perfil(T, pessoas[0]!.id, { completo: true, autor: "teste" });
    expect(perfil.cadastros).toHaveLength(1);
    expect(perfil.linhaDoTempo.filter((e) => e.tipo === "atendimento")).toHaveLength(1);
    const notificados = eventos.historico.filter((e) => e.tipo === "pessoas.lead.vinculado");
    expect(notificados).toHaveLength(1);
    expect(notificados[0]?.dados).toMatchObject({ leadId: dados.leadId, empresaId: E, pessoaId: pessoas[0]!.id });
    expect(JSON.stringify(notificados)).not.toContain(dados.telefone);
    expect(JSON.stringify(notificados)).not.toContain(dados.nome);
    expect(JSON.stringify(notificados)).not.toContain(dados.email);
    // Só o que o titular marcou no site: atendimento e, com a caixa marcada, compartilhamento no grupo.
    const registros = await m.servico.armazem.transacao(T, (tx) => tx.listar<{ finalidade: string }>("consentimento"));
    expect(registros.map((r) => r.finalidade).sort()).toEqual(["atendimento", "compartilhamento_grupo"]);
    expect(await m.servico.listar(OUTRO, "")).toEqual([]);
  });

  it("não transforma telefone compartilhado em identidade forte", async () => {
    const { m, consumir } = await montar();
    const primeiro = entrada();
    const segundo = { ...entrada(), telefone: primeiro.telefone };
    await consumir(novoEvento("imobiliaria.lead.recebido", T, primeiro));
    await consumir(novoEvento("imobiliaria.lead.recebido", T, segundo));
    const identidades = await m.servico.armazem.transacao(T, (tx) => tx.listar<Identidade>("identidade"));
    const telefones = identidades.filter((i) => i.tipo === "telefone");
    expect(telefones).toHaveLength(2);
    expect(telefones.every((i) => !i.verificada && i.forca !== "forte")).toBe(true);
  });

  it("replay de pedido antigo preserva revogação posterior", async () => {
    const { m, consumir } = await montar();
    const dados = entrada();
    const evento = novoEvento("imobiliaria.lead.recebido", T, dados);
    await consumir(evento);
    const revogado = await m.servico.registrarConsentimento(
      T,
      {
        empresaId: E,
        sistema: "imobiliaria",
        idExterno: dados.leadId,
      },
      { finalidade: "compartilhamento_grupo", situacao: "revogado", canal: "site" },
      "titular",
    );
    const antes = await m.servico.armazem.transacao(T, (tx) => tx.listar("consentimento"));
    await consumir(evento);
    // Replay não recria a concessão: a revogação posterior continua sendo a última palavra.
    expect(await m.servico.armazem.transacao(T, (tx) => tx.listar("consentimento"))).toEqual(antes);
    expect(antes).toContainEqual(revogado);
  });

  it("replay do pedido depois de unificar cadastros não trava no id do evento", async () => {
    const { m, eventos, consumir } = await montar();
    const dados = entrada();
    // Cadastro mais antigo vira a pessoa canônica depois da unificação.
    const outro = await m.servico.identificar(
      T,
      {
        empresaId: E,
        empresaTipo: "imobiliaria",
        empresaNome: "Imobiliária Teste",
        sistema: "crm",
        idExterno: "cadastro-antigo",
        nome: faker.person.fullName(),
      },
      "teste",
    );
    await consumir(novoEvento("imobiliaria.lead.recebido", T, dados));
    await m.servico.aliar(
      T,
      { empresaId: E, sistema: "imobiliaria", idExterno: dados.leadId },
      { empresaId: E, sistema: "crm", idExterno: "cadastro-antigo" },
      "teste",
    );
    // Reconciliação republica o mesmo lead com outro id de evento.
    await expect(consumir(novoEvento("imobiliaria.lead.recebido", T, dados))).resolves.not.toThrow();
    const vinculos = eventos.historico.filter((e) => e.tipo === "pessoas.lead.vinculado");
    expect(vinculos.length).toBeGreaterThanOrEqual(1);
    expect(outro.pessoaId).toBeTruthy();
  });

  it("recusa payload sem empresa antes de gravar", async () => {
    const { m, consumir } = await montar();
    await expect(
      consumir(novoEvento("imobiliaria.lead.recebido", T, { ...entrada(), empresaId: "" })),
    ).rejects.toThrow();
    expect(await m.servico.listar(T, "")).toEqual([]);
  });
});
