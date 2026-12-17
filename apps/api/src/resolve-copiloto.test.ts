import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { IaOnda33 } from "./ia-onda33.ts";
import { registrarCopilotoResolve } from "./resolve-copiloto.ts";
import { ServicoResolve } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const url = "/api/erp/resolve/copilot-patologias";

async function montar(ia?: IaOnda33) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["resolve.operacao"], site: "guimaraes", expiraEm: 0 }
      : cab === "Bearer b"
        ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["resolve.operacao"], site: "outra", expiraEm: 0 }
        : null;
  const servico = new ServicoResolve({ repositorio, resolverSite: site, sessao });
  await servico.salvarItem(TENANT, "emp-a", "u-a", {
    codigo: "IMP-PAREDE",
    nome: "Impermeabilização de parede com infiltração",
    categoria: "alvenaria",
    precoCentavos: 45000,
  });
  // Ordem concluída com laudo do técnico: o histórico real da empresa.
  const o = await servico.abrirPedido({
    site: "guimaraes",
    nome: fakerPT_BR.person.fullName(),
    telefone: "65900007777",
    endereco: "Rua de Teste, 1",
    bairro: "Centro",
    servicos: [{ codigo: "IMP-PAREDE", descricao: "Infiltração", quantidade: 1 }],
    consentimento: true,
  });
  await repositorio.transacao(TENANT, async (tx) => {
    const atual = await tx.obter<object>("resolve_ordem", `emp-a:${o.protocolo}`);
    await tx.salvar("resolve_ordem", `emp-a:${o.protocolo}`, "emp-a", {
      ...atual,
      status: "concluida",
      valorCombinadoCentavos: 52000,
      observacao: "Mancha de umidade no rodapé da parede externa",
    });
    await tx.salvar("resolve_execucao", `emp-a:${o.protocolo}`, "emp-a", {
      protocolo: o.protocolo,
      laudo: {
        diagnostico: "Umidade ascendente no rodapé",
        solucao: "Remoção do reboco e argamassa impermeabilizante",
        recomendacoes: "",
      },
    });
  });
  registrarCopilotoResolve(app, { site, sessao, repositorio, servico, ia });
  return { app, protocolo: o.protocolo };
}

const corpo = { descricaoSintoma: "Mancha de umidade e bolor no rodapé da parede" };

describe("Copiloto de diagnóstico da Resolve", () => {
  it("401 sem sessão", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "POST", url, payload: corpo })).statusCode).toBe(401);
  });

  it("sem IA: regra rotulada sobre o histórico gravado, com valor médio real", async () => {
    const { app, protocolo } = await montar();
    const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer a" }, payload: corpo });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({
      origem: "regra",
      baseHistorica: 1,
      referenciaHistorica: { mediaCentavos: 52000, casos: 1 },
    });
    expect(r.json().casos[0].protocolo).toBe(protocolo);
    expect(r.json().diagnostico.servicos).toEqual([
      { codigo: "IMP-PAREDE", nome: "Impermeabilização de parede com infiltração", precoCentavos: 45000 },
    ]);
    // Nada dos modelos fixos antigos.
    expect(JSON.stringify(r.json())).not.toMatch(/Viaplus|NBR 9575|126175/);
  });

  it("isolamento: outra empresa não vê o histórico e recebe resposta vazia honesta", async () => {
    const { app } = await montar();
    const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer b" }, payload: corpo });
    expect(r.json()).toMatchObject({ origem: "regra", baseHistorica: 0, diagnostico: null, referenciaHistorica: null });
  });

  it("com o Cérebro: usa o histórico no prompt, sem dado pessoal, e descarta código fora do catálogo", async () => {
    const executar = vi.fn(async () => ({
      texto:
        '{"causaProvavel":"Umidade ascendente","procedimento":["Remover reboco"],"servicos":["IMP-PAREDE","INVENTADO"],"perguntas":[],"confianca":"media"}',
    }));
    const { app } = await montar({ executar });
    const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer a" }, payload: corpo });
    expect(r.json()).toMatchObject({ origem: "ia", baseHistorica: 1 });
    expect(r.json().diagnostico.servicos).toHaveLength(1);
    const prompt = (executar.mock.calls[0] as unknown as [{ prompt: string; tarefa: string }])[0];
    expect(prompt.tarefa).toBe("copiloto");
    expect(prompt.prompt).toContain("Umidade ascendente no rodapé");
    expect(prompt.prompt).not.toContain("65900007777");
  });
});
