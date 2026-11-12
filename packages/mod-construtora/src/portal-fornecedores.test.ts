import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { criarFornecedoresRegionais } from "./fornecedores-regionais.ts";
import { criarPortalFornecedores } from "./portal-fornecedores.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000002";
async function preparar() {
  const repo = new RegistrosMemoria();
  const empresa = async () => ({ id: E });
  const fornecedor = await criarFornecedoresRegionais(repo, empresa).salvar(
    T,
    {
      nome: "Fornecedor de teste",
      documento: "12345678000195",
      cidade: "Cidade fictícia",
      uf: "MT",
      categorias: ["Materiais"],
      email: "fornecedor@example.test",
      telefone: "",
      versao: 0,
    },
    "equipe",
  );
  const enviar = vi.fn(async (_t: string, _e: string, _m: { para: string; texto: string; assunto: string }) => {});
  const config = {
    repo,
    empresa,
    email: { disponivel: async () => true, enviar },
    origem: "https://exemplo.test",
    agora: () => new Date("2026-11-09T12:00:00Z"),
  };
  const s = criarPortalFornecedores(config);
  const solicitacao = await s.criar(
    T,
    {
      id: "00000000-0000-4000-8000-000000000010",
      titulo: "Materiais da obra de teste",
      destino: "Canteiro de teste",
      prazoResposta: "2026-11-12",
      itens: [{ descricao: "Material", quantidade: 2, unidade: "un" }],
    },
    "equipe",
  );
  return { s, repo, enviar, config, fornecedor, solicitacao };
}
describe("portal de propostas reais", () => {
  it("convite é idempotente, não expõe segredo à equipe e isola fornecedor", async () => {
    const { s, enviar, fornecedor, solicitacao } = await preparar();
    const entrada = { solicitacaoId: solicitacao.id, fornecedorId: fornecedor.id };
    const convite = await s.convidar(T, entrada, "equipe");
    await s.convidar(T, entrada, "equipe");
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(convite)).not.toContain("tokenHash");
    const token = enviar.mock.calls[0]![2].texto.split("#acesso=")[1]!.split("\n")[0]!;
    expect((await s.acessar(token)).solicitacao.titulo).toBe(solicitacao.titulo);
    await expect(s.acessar(`${token}x`)).rejects.toThrow();
    await s.revogar(T, convite.id, "equipe");
    await expect(s.acessar(token)).rejects.toThrow();
  });
  it("recebe proposta completa, calcula total e conserva versão após reinício", async () => {
    const { s, enviar, fornecedor, solicitacao, config } = await preparar();
    await s.convidar(T, { solicitacaoId: solicitacao.id, fornecedorId: fornecedor.id }, "equipe");
    const token = enviar.mock.calls[0]![2].texto.split("#acesso=")[1]!.split("\n")[0]!;
    const p = await s.propor(token, {
      versao: 0,
      itens: [{ precoUnitarioCentavos: 1200, marca: "Marca declarada" }],
      freteCentavos: 500,
      descargaCentavos: 0,
      adicionaisCentavos: 0,
      descontoCentavos: 0,
      prazoDias: 3,
      validadeAte: "2026-11-13",
      pagamento: "À vista",
      tipoFrete: "CIF",
      observacoes: "",
      confirmado: true,
    });
    expect(p.totalCentavos).toBe(2900);
    expect((await criarPortalFornecedores(config).acessar(token)).proposta?.versao).toBe(1);
    await expect(s.propor(token, { ...p, versao: 0 } as never)).rejects.toThrow();
  });
  it("falha após envio não permite repetição automática", async () => {
    const { s, enviar, fornecedor, solicitacao } = await preparar();
    enviar.mockRejectedValue(new Error("Resposta incerta"));
    const i = { solicitacaoId: solicitacao.id, fornecedorId: fornecedor.id };
    expect((await s.convidar(T, i, "equipe")).estado).toBe("envio_incerto");
    await s.convidar(T, i, "equipe");
    expect(enviar).toHaveBeenCalledTimes(1);
  });
});
it("anexos exigem antivírus, ficam vinculados ao convite e download respeita empresa", async () => {
  const { s, enviar, fornecedor, solicitacao, config } = await preparar();
  await s.convidar(T, { solicitacaoId: solicitacao.id, fornecedorId: fornecedor.id }, "equipe");
  const token = enviar.mock.calls[0]![2].texto.split("#acesso=")[1]!.split("\n")[0]!;
  const objetos = new Map<string, Uint8Array>();
  const verificar = vi.fn(async () => true);
  const arquivos = {
    verificar,
    gravar: async (k: string, b: Uint8Array) => {
      objetos.set(k, b);
    },
    ler: async (k: string) => objetos.get(k) ?? null,
    remover: async (k: string) => {
      objetos.delete(k);
    },
  };
  const portal = criarPortalFornecedores({ ...config, arquivos });
  const b = new Uint8Array([1, 2, 3]);
  const anexo = await portal.anexar(token, "proposta.pdf", "application/pdf", b);
  expect((await portal.acessar(token)).anexos).toHaveLength(1);
  const conviteId = token.split(".")[1]!;
  expect((await portal.baixarEquipe(T, conviteId, anexo.id, "equipe")).conteudoBase64).toBe("AQID");
  await expect(
    criarPortalFornecedores({ ...config, arquivos, empresa: async () => ({ id: T }) }).baixarEquipe(
      T,
      conviteId,
      anexo.id,
      "equipe",
    ),
  ).rejects.toThrow();
  verificar.mockResolvedValue(false);
  await expect(portal.anexar(token, "infectado.pdf", "application/pdf", b)).rejects.toThrow(/segurança/);
  expect(objetos.size).toBe(1);
  const expirado = criarPortalFornecedores({ ...config, agora: () => new Date("2026-12-01T12:00:00Z") });
  await expect(expirado.acessar(token)).rejects.toThrow();
});

it("calcula quantidade ofertada e impostos acrescidos uma única vez, preservando propostas antigas", async () => {
  const { s, enviar, fornecedor, solicitacao } = await preparar();
  await s.convidar(T, { solicitacaoId: solicitacao.id, fornecedorId: fornecedor.id }, "equipe");
  const token = enviar.mock.calls[0]![2].texto.split("#acesso=")[1]!.split("\n")[0]!;
  const base = {
    versao: 0,
    itens: [
      {
        precoUnitarioCentavos: 1200,
        marca: "Marca fictícia",
        quantidade: 3,
        unidade: "un",
        tributacao: { situacao: "acrescidos" as const, valorCentavos: 240 },
      },
    ],
    freteCentavos: 500,
    descargaCentavos: 0,
    adicionaisCentavos: 100,
    descontoCentavos: 0,
    prazoDias: 3,
    validadeAte: "2026-11-13",
    pagamento: "30 dias",
    tipoFrete: "CIF" as const,
    observacoes: "",
    confirmado: true as const,
  };
  const p = await s.propor(token, base);
  expect(p.totalCentavos).toBe(4440);
  expect(p.itens[0]?.quantidade).toBe(3);
  await expect(
    s.propor(token, { ...base, versao: 1, itens: [{ ...base.itens[0]!, tributacao: { situacao: "acrescidos" } }] }),
  ).rejects.toThrow();
  const incluido = await s.propor(token, {
    ...base,
    versao: 1,
    itens: [{ ...base.itens[0]!, tributacao: { situacao: "incluidos", valorCentavos: 240 } }],
  });
  expect(incluido.totalCentavos).toBe(4200);
});
