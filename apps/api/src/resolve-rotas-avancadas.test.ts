import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarResolveServidor } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const EMPRESA = "emp-resolve";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  await registrarResolveServidor(app, {
    repositorio,
    resolverSite: async (chave) => (chave === "casanova" ? { tenantId: TENANT, empresaId: EMPRESA } : null),
    sessao: async (cab) =>
      cab === "Bearer equipe"
        ? { tenantId: TENANT, usuarioId: "u-equipe", permissoes: ["portal.gerenciar"], site: "casanova", expiraEm: 0 }
        : null,
    agora: () => new Date("2026-11-21T12:00:00Z"),
  });
  const equipe = { authorization: "Bearer equipe" };
  return { app, equipe };
}

describe("Rotas Fastify Avançadas do Módulo Resolve Casa Nova", () => {
  it("GET /api/publico/resolve/reputacao-prestadores deve listar avaliações públicas e reputação geral", async () => {
    const { app } = await montar();
    const resp = await app.inject({
      method: "GET",
      url: "/api/publico/resolve/reputacao-prestadores",
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.avaliacoes.length).toBeGreaterThanOrEqual(2);
    expect(body.reputacaoGeral.mediaGeral).toBeGreaterThanOrEqual(4.5);
  });

  it("POST /api/publico/resolve/orcamento-express deve calcular orçamento e gerar link WhatsApp", async () => {
    const { app } = await montar();
    const resp = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/orcamento-express",
      payload: {
        clienteNome: "Camila Guimarães",
        clienteTelefone: "(65) 99876-5432",
        bairro: "Centro",
        itens: [
          {
            descricao: "Troca de Quadro de Distribuição",
            codigoSinapiMt: "SINAPI-101878",
            quantidade: 1,
            unidade: "UN",
            valorUnitarioCentavos: 35000,
          },
        ],
      },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.orcamento.id).toMatch(/^ORC-/);
    expect(body.orcamento.mensagemFormatadaWhatsApp).toContain("SINAPI-101878");
  });

  it("POST /api/publico/resolve/garantia/consultar deve emitir certificado de 90 dias", async () => {
    const { app } = await montar();
    const resp = await app.inject({
      method: "POST",
      url: "/api/publico/resolve/garantia/consultar",
      payload: {
        protocoloOrdem: "RES-2026-000001",
        clienteNome: "Mariana Albuquerque",
        endereco: "Rua Antonio Hortolani, 100",
        servicosExecutados: ["Instalação Elétrica"],
      },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.garantia.ativa).toBe(true);
    expect(body.garantia.hashAutenticidadeSha256).toHaveLength(64);
  });

  it("POST /api/resolve/equipe/roteirizacao deve otimizar ordens do dia para a equipe", async () => {
    const { app, equipe } = await montar();
    const resp = await app.inject({
      method: "POST",
      url: "/api/resolve/equipe/roteirizacao",
      headers: equipe,
      payload: {
        tecnicoId: "tec-carlos",
        tecnicoNome: "Carlos Eletricista",
        data: "2026-11-22",
        paradas: [
          {
            protocoloOrdem: "RES-2026-000001",
            clienteNome: "Mariana Albuquerque",
            endereco: "Rua 10, Tarumã",
            bairro: "Jardim Tarumã",
            lat: -14.635,
            lon: -57.502,
            turno: "manha",
            tempoEstimadoMinutos: 40,
          },
        ],
      },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.rota.totalParadas).toBe(1);
  });

  it("GET /api/resolve/equipe/planos-catalogo deve listar planos preventivos recorrentes", async () => {
    const { app, equipe } = await montar();
    const resp = await app.inject({
      method: "GET",
      url: "/api/resolve/equipe/planos-catalogo",
      headers: equipe,
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.planos.length).toBeGreaterThanOrEqual(3);
  });

  it("POST /api/resolve/equipe/nfse/emitir deve gerar NFS-e com alíquota de 3%", async () => {
    const { app, equipe } = await montar();
    const resp = await app.inject({
      method: "POST",
      url: "/api/resolve/equipe/nfse/emitir",
      headers: equipe,
      payload: {
        numeroRps: 105,
        tomadorNome: "Empresa Parceira Ltda",
        tomadorCpfCnpj: "05.123.456/0001-99",
        endereco: "Av. Brasil, 500",
        bairro: "Centro",
        servicosExecutados: "Revisão geral do quadro elétrico",
        valorServicosCentavos: 100000,
      },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.nfse.servico.aliquotaIssPct).toBe(3);
    expect(body.nfse.prestador.municipioIbge).toBe("5107958");
  });
});
