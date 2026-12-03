import { createHash, randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import {
  canonico,
  hashRegistroCampoImobiliaria,
  referenciasAnexo,
  registrarAppCampoImobiliaria,
} from "./imobiliaria-app-campo.ts";

const TENANT = "77777777-7777-4777-8777-777777777777";
const sessao = (usuarioId: string, permissoes: string[]): Sessao => ({
  tenantId: TENANT,
  usuarioId,
  permissoes,
  site: "casanova",
  expiraEm: 0,
});
const sessoes: Record<string, Sessao> = {
  "Bearer corretor": sessao("u-corretor", ["imobiliaria.ler", "imobiliaria.lead.ler", "imobiliaria.lead.gravar"]),
  "Bearer outro": sessao("u-outro", ["imobiliaria.ler", "imobiliaria.lead.gravar"]),
  "Bearer gestor": sessao("u-gestor", ["*"]),
  "Bearer cliente": sessao("u-cliente", ["documentos.ler"]),
};

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  await registrarAppCampoImobiliaria(app, {
    repositorio,
    sessao: async (cab) => (cab ? (sessoes[cab] ?? null) : null),
    empresa: async () => ({ id: "emp-imob" }),
    visitas: async () => [
      {
        id: "lead-1",
        protocolo: "CN-1",
        nome: `${faker.person.firstName()} ${faker.person.lastName()}`,
        imovelCodigo: "CN-5120",
        status: "visita_agendada",
        responsavelId: null,
        visita: {
          data: "2026-12-02",
          periodo: "manha",
          agendamento: { inicio: "2026-12-02T13:00:00Z", fim: "2026-12-02T14:00:00Z", responsavelId: "u-corretor" },
        },
      },
      {
        id: "lead-2",
        protocolo: "CN-2",
        nome: faker.person.fullName(),
        imovelCodigo: null,
        status: "visita_agendada",
        responsavelId: "u-outro",
        visita: { data: "2026-12-03", periodo: "tarde" },
      },
      {
        id: "lead-3",
        protocolo: "CN-3",
        nome: faker.person.fullName(),
        imovelCodigo: null,
        status: "novo",
        responsavelId: "u-corretor",
        visita: null,
      },
    ],
    imoveis: async () => [{ codigo: "CN-5120", titulo: "Sobrado", bairro: "Jardim Europa" }],
    agora: () => new Date("2026-12-01T12:00:00Z"),
  });
  return app;
}

function registro(tipo: string, conteudo: unknown) {
  const base = { id: randomUUID(), tipo, criadoEm: "2026-12-01T11:00:00.000Z", conteudo };
  return { ...base, sha256: hashRegistroCampoImobiliaria(base) };
}

const checkin = () =>
  registro("checkin", {
    visitaId: "lead-1",
    referencia: "CN-5120",
    posicao: { latitude: -14.62, longitude: -57.49, precisaoMetros: 12, capturadaEm: "2026-12-01T11:00:00.000Z" },
    observacao: "",
  });

const captacao = (autorizado: boolean) =>
  registro("captacao", {
    proprietarioNome: faker.person.fullName(),
    proprietarioTelefone: "65999990000",
    autorizacaoProprietario: autorizado,
    endereco: faker.location.streetAddress(),
    bairro: "Centro",
    tipo: "casa",
    finalidade: "venda",
    valorPretendido: 450000,
    quartos: 3,
    areaM2: 180,
    observacoes: "",
    posicao: null,
    fotos: [],
  });

describe("app de campo da imobiliária", () => {
  it("exige sessão e permissão", async () => {
    const app = await montar();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/app-campo/agenda" })).statusCode).toBe(401);
    const semPermissao = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/app-campo/sincronizar",
      headers: { authorization: "Bearer cliente" },
      payload: { dispositivoId: "tablet-01", registros: [checkin()] },
    });
    expect(semPermissao.statusCode).toBe(403);
    const resumo = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/app-campo/resumo",
      headers: { authorization: "Bearer corretor" },
    });
    expect(resumo.statusCode).toBe(403);
  });

  it("agenda mostra só as visitas do corretor, com o primeiro nome do cliente", async () => {
    const app = await montar();
    const r = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/app-campo/agenda",
      headers: { authorization: "Bearer corretor" },
    });
    const visitas = r.json().visitas;
    expect(visitas).toHaveLength(1);
    expect(visitas[0]).toMatchObject({ id: "lead-1", imovelTitulo: "Sobrado", bairro: "Jardim Europa" });
    expect(visitas[0].clientePrimeiroNome).not.toContain(" ");
    expect(JSON.stringify(visitas)).not.toMatch(/telefone|email/);
    const gestor = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/app-campo/agenda",
      headers: { authorization: "Bearer gestor" },
    });
    expect(gestor.json().visitas).toHaveLength(2);
  });

  it("grava, não duplica e recusa hash adulterado, conteúdo inválido e captação sem autorização", async () => {
    const app = await montar();
    const ok = checkin();
    const adulterado = { ...checkin(), sha256: "0".repeat(64) };
    const envio = (registros: unknown[]) =>
      app.inject({
        method: "POST",
        url: "/api/imobiliaria/app-campo/sincronizar",
        headers: { authorization: "Bearer corretor" },
        payload: { dispositivoId: "tablet-01", registros },
      });
    const r1 = (await envio([ok, adulterado, captacao(false), captacao(true)])).json();
    expect(r1).toMatchObject({ gravados: 2, rejeitados: 2 });
    expect(r1.resultados[1].motivo).toContain("SHA-256");
    expect(r1.resultados[2].motivo).toContain("autorizacaoProprietario");
    const r2 = (await envio([ok])).json();
    expect(r2).toMatchObject({ gravados: 0, jaSincronizados: 1 });
    const outroConteudo = { ...ok, conteudo: { ...(ok.conteudo as Record<string, unknown>), observacao: "x" } };
    const r3 = (await envio([{ ...outroConteudo, sha256: hashRegistroCampoImobiliaria(outroConteudo) }])).json();
    expect(r3.resultados[0].motivo).toContain("outro conteúdo");

    const resumo = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/app-campo/resumo",
      headers: { authorization: "Bearer gestor" },
    });
    expect(resumo.json().porTipo).toMatchObject({ checkin: 1, captacao: 1, cliente: 0, vistoria: 0 });
  });

  it("fotos vão uma a uma, sem duplicar; o registro espera as fotos que faltam e grava quando chegam", async () => {
    const app = await montar();
    // Duas "fotos" sintéticas (PNG mínimo com bytes diferentes), sem imagem real.
    const fotos = [1, 2].map((n) => `data:image/png;base64,${Buffer.from(`foto-sintetica-${n}`).toString("base64")}`);
    const shas = fotos.map((f) => createHash("sha256").update(f).digest("hex"));
    const anexo = (dados: string, sha256: string, auth = "Bearer corretor") =>
      app.inject({
        method: "POST",
        url: "/api/imobiliaria/app-campo/anexos",
        headers: { authorization: auth },
        payload: { sha256, dados },
      });
    const reg = registro("vistoria", {
      tipo: "entrada",
      imovelReferencia: "CN-5120",
      ambientes: [{ nome: "Sala", estado: "bom", observacao: "", fotos: shas.map((s) => `anexo:${s}`) }],
      acompanhanteNome: "",
      assinaturaAcompanhante: null,
      posicao: null,
    });
    expect(referenciasAnexo(reg.conteudo)).toEqual(shas);
    const envio = () =>
      app.inject({
        method: "POST",
        url: "/api/imobiliaria/app-campo/sincronizar",
        headers: { authorization: "Bearer corretor" },
        payload: { dispositivoId: "tablet-01", registros: [reg] },
      });

    expect((await anexo(fotos[0]!, shas[0]!, "Bearer cliente")).statusCode).toBe(403);
    expect((await anexo(fotos[0]!, shas[1]!)).statusCode).toBe(400); // SHA-256 trocado
    expect((await anexo(fotos[0]!, shas[0]!)).json()).toMatchObject({ situacao: "gravado" });
    expect((await anexo(fotos[0]!, shas[0]!)).json()).toMatchObject({ situacao: "ja_recebido" });

    // Falta a segunda foto: o registro não é gravado nem recusado; fica aguardando.
    const r1 = (await envio()).json();
    expect(r1).toMatchObject({ gravados: 0, rejeitados: 0, aguardandoFotos: 1 });
    expect(r1.resultados[0].situacao).toBe("aguardando_fotos");

    await anexo(fotos[1]!, shas[1]!);
    expect((await envio()).json()).toMatchObject({ gravados: 1 });
    expect((await envio()).json()).toMatchObject({ jaSincronizados: 1 });
    const resumo = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/app-campo/resumo",
      headers: { authorization: "Bearer gestor" },
    });
    expect(resumo.json()).toMatchObject({ fotos: 2, porTipo: { vistoria: 1 } });
  });

  it("recusa número negativo na captação", async () => {
    const app = await montar();
    const ruim = captacao(true);
    const conteudo = { ...(ruim.conteudo as Record<string, unknown>), valorPretendido: -1, areaM2: -5 };
    const base = { ...ruim, conteudo };
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/app-campo/sincronizar",
      headers: { authorization: "Bearer corretor" },
      payload: { dispositivoId: "tablet-01", registros: [{ ...base, sha256: hashRegistroCampoImobiliaria(base) }] },
    });
    expect(r.json().resultados[0]).toMatchObject({ situacao: "rejeitado" });
  });

  it("JSON canônico independe da ordem das chaves", () => {
    expect(canonico({ b: 1, a: [{ d: 2, c: null }] })).toBe(canonico({ a: [{ c: null, d: 2 }], b: 1 }));
  });
});
