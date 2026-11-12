import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const ctx = (permissoes: string[], tenantId: string | null = T): ContextoPlataforma => ({
  tenantId,
  usuarioId: "equipe",
  permissoes: new Set(permissoes),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
});

it("recusa a aprovação facial simulada em PostgreSQL, mesmo com exemplo configurado", async () => {
  const repositorio = new RegistrosMemoria();
  Object.defineProperty(repositorio, "modo", { value: "postgres" });
  const modulo = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async () => ({ id: T, nome: "Construtora" }),
    exemplo: true,
  });
  const compras = modulo.router.createCaller(ctx(["construtora.orcar"])).compras;
  await expect(compras.aprovarPedidoWhatsAppFacial({ id: "pedido-inexistente" })).rejects.toMatchObject({
    code: "PRECONDITION_FAILED",
  });
});
it("bloqueia WebAuthn e upload não homologados também no modo PostgreSQL", async () => {
  const repositorio = new RegistrosMemoria();
  Object.defineProperty(repositorio, "modo", { value: "postgres" });
  const modulo = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async () => ({ id: T, nome: "Construtora" }),
    exemplo: true,
  });
  const compras = modulo.router.createCaller(ctx(["construtora.orcar", "construtora.ler"])).compras;
  await expect(compras.verificarCarimboTempoIcp({ hashSha256Documento: "a".repeat(64) })).resolves.toMatchObject({
    valido: false,
    carimboVerificado: false,
  });
  await expect(compras.gerarDesafioWebAuthn({})).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    compras.verificarAssinaturaWebAuthn({
      desafioId: "inexistente",
      credentialId: "teste",
      clientDataJSON: "a".repeat(16),
      authenticatorData: "a".repeat(32),
      signature: "a".repeat(16),
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    compras.gerarSignedUrlUploadGcs({ nomeArquivo: "teste.pdf", tamanhoBytes: 123, tipoMime: "application/pdf" }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
});
describe("comparador privado de cotações", () => {
  it("exige permissão de orçamento e tenant antes de processar preços privados", async () => {
    const resolverEmpresa = vi.fn(async () => ({ id: T, nome: "Construtora" }));
    const modulo = criarModuloConstrutora({
      repositorio: new RegistrosMemoria(),
      sinapi: new SinapiMemoria(),
      resolverEmpresa,
    });
    await expect(modulo.router.createCaller(ctx(["construtora.ler"])).compras.comparar({} as never)).rejects.toThrow(
      "construtora.orcar",
    );
    await expect(
      modulo.router.createCaller(ctx(["construtora.orcar"], null)).compras.comparar({} as never),
    ).rejects.toThrow("Tenant");
    expect(resolverEmpresa).not.toHaveBeenCalled();
  });
});

it("coletas persistidas são isoladas e falha preserva o último retrato", async () => {
  let falhar = false;
  const repositorio = new RegistrosMemoria();
  const modulo = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    coletarFonteSuprimentos: async (fonte) => {
      if (falhar) throw Error("Fonte indisponível");
      return {
        fonte,
        coletadoEm: "2026-10-24T15:00:00Z",
        registros: [
          {
            id: "catmat:454500",
            codigo: 454500,
            descricao: "CIMENTO",
            natureza: "catalogo_tecnico",
            url: "https://dadosabertos.compras.gov.br/modulo-material/4_consultarItemMaterial?codigoItem=454500",
          },
        ],
        cobertura: { descricao: "Amostra de teste", parcial: true, paginas: 1, totalInformado: 1, rejeitados: 0 },
      };
    },
  });
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_catalogo");
  const proprio = modulo.router.createCaller(ctx(["construtora.orcar"]));
  expect((await proprio.compras.fontes())[0]?.registros).toHaveLength(1);
  const outro = modulo.router.createCaller(ctx(["construtora.orcar"], "00000000-0000-4000-8000-000000000002"));
  expect(await outro.compras.fontes()).toEqual([]);
  falhar = true;
  await expect(modulo.fontesSuprimentos.coletar(T, "suprimentos_catalogo")).rejects.toThrow();
  expect((await proprio.compras.fontes())[0]?.totalColetado).toBe(1);
});

it("monitoramento exige administração, confirmação e código no catálogo", async () => {
  const modulo = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    coletarFonteSuprimentos: async (fonte) => ({
      fonte,
      coletadoEm: "2026-10-24T15:00:00Z",
      registros: [
        {
          id: "catmat:454500",
          codigo: 454500,
          descricao: "CIMENTO",
          natureza: "catalogo_tecnico",
          url: "https://dadosabertos.compras.gov.br/modulo-material/4_consultarItemMaterial?codigoItem=454500",
        },
      ],
      cobertura: { descricao: "Teste", parcial: true, paginas: 1, totalInformado: 1, rejeitados: 0 },
    }),
  });
  const leitor = modulo.router.createCaller(ctx(["construtora.orcar"]));
  const admin = modulo.router.createCaller(ctx(["construtora.orcar", "automacao.administrar"]));
  await expect(leitor.compras.monitorarMateriais({ codigos: [454500], confirmado: true })).rejects.toThrow(
    "automacao.administrar",
  );
  await expect(admin.compras.monitorarMateriais({ codigos: [454500], confirmado: false } as never)).rejects.toThrow();
  await expect(admin.compras.monitorarMateriais({ codigos: [454500], confirmado: true })).rejects.toThrow(
    "Colete o catálogo",
  );
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_catalogo");
  await expect(admin.compras.monitorarMateriais({ codigos: [1], confirmado: true })).rejects.toThrow();
  await admin.compras.monitorarMateriais({ codigos: [454500], confirmado: true });
  expect((await admin.compras.codigosMonitorados()).codigos).toEqual([454500]);
  const outro = modulo.router.createCaller(ctx(["construtora.orcar"], "00000000-0000-4000-8000-000000000002"));
  expect((await outro.compras.codigosMonitorados()).codigos).toHaveLength(3);
});

it("oculta embalagem zerada em retrato anterior sem apagar o registro armazenado", async () => {
  const repositorio = new RegistrosMemoria();
  await repositorio.transacao(T, (tx) =>
    tx.salvar("fonte_suprimentos", `${T}:suprimentos_precos`, T, {
      fonte: "suprimentos_precos",
      coletadoEm: "2026-10-24T15:00:00Z",
      registros: [
        {
          id: "antigo",
          codigo: 454500,
          descricao: "Referência pública",
          natureza: "contrato_publico",
          unidade: "Unidade · 0 KG",
          valorCentavos: 3500,
          url: "https://dadosabertos.compras.gov.br/modulo-pesquisa-preco/1_consultarMaterial",
        },
      ],
      cobertura: { descricao: "Amostra", parcial: true, paginas: 1, totalInformado: 1, rejeitados: 0 },
    }),
  );
  const modulo = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
  });
  const fontes = await modulo.router.createCaller(ctx(["construtora.orcar"])).compras.fontes();
  expect(fontes[0]?.registros).toEqual([]);
  expect(fontes[0]?.cobertura.rejeitados).toBe(1);
  const armazenado = await repositorio.transacao(T, (tx) =>
    tx.listar<{ registros: unknown[] }>("fonte_suprimentos", T),
  );
  expect(armazenado[0]?.registros).toHaveLength(1);
});

it("caderno e habilitação exigem orçamento, confirmação e administração para andamento", async () => {
  const modulo = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
  });
  const leitura = modulo.router.createCaller(ctx(["construtora.ler"]));
  await expect(leitura.compras.cadernos()).rejects.toThrow();
  await expect(
    leitura.compras.importarPropostas({ conteudo: "{}", formato: "json", confirmado: true }),
  ).rejects.toThrow();
  const orcar = modulo.router.createCaller(ctx(["construtora.orcar"]));
  expect(await orcar.compras.cadernos()).toEqual([]);
  await expect(
    orcar.compras.importarPropostas({ conteudo: "{}", formato: "json", confirmado: false } as never),
  ).rejects.toThrow();
  await expect(
    orcar.compras.registrarHabilitacao({
      provedor: "magalu",
      etapa: "solicitado",
      versao: 0,
      evidencia: "Consulta fictícia",
      confirmado: true,
    }),
  ).rejects.toThrow("automacao.administrar");
  await expect(modulo.router.createCaller(ctx(["construtora.orcar"], null)).compras.cadernos()).rejects.toThrow(
    "Tenant",
  );
});
