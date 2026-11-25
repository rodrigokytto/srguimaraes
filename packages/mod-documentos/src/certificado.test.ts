import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import {
  ArmazenamentoMemoria,
  type CofreSegredos,
  carregarCertificado,
  criarModuloDocumentos,
  gerarCertificadoTeste,
  PERMISSOES_DOCUMENTOS,
  ServicoCertificados,
} from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
/** Cofre de teste: reversível e marcado (o real é AES-256-GCM na API). */
const cofre: CofreSegredos = {
  disponivel: true,
  cifrar: (t) => `cifrado:${Buffer.from(t).toString("hex")}`,
  decifrar: (v) => Buffer.from(v.replace(/^cifrado:/, ""), "hex").toString(),
};
function montar(opcoes: { teste?: boolean; agora?: Date } = {}) {
  const repositorio = new RegistrosMemoria();
  const m = criarModuloDocumentos({
    repositorio,
    armazenamento: new ArmazenamentoMemoria(),
    cofreCertificado: cofre,
    certificadoTeste: opcoes.teste ?? true,
    agora: () => opcoes.agora ?? new Date("2026-10-29T15:00:00Z"),
    assinatura: { pimenta: "p", urlPublica: async () => "https://imobiliaria.teste" },
  });
  const ctx = (permissoes: string[]): ContextoPlataforma => ({
    tenantId: T,
    usuarioId: "gestor-1",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  return { m, repositorio, c: (p: string[] = [...PERMISSOES_DOCUMENTOS]) => m.router.createCaller(ctx(p)) };
}

describe("certificado ICP-Brasil enviado pela plataforma", () => {
  it("confere, guarda cifrado, mostra só os metadados e passa a selar as assinaturas", async () => {
    const { c, repositorio } = montar();
    const senha = faker.string.alphanumeric(14);
    const pfx = gerarCertificadoTeste("Imobiliária de Teste", senha, new Date("2026-10-29T15:00:00Z"));
    expect((await c().certificado.situacao()).situacao).toBe("ausente");
    await expect(
      c(["documentos.ler"]).certificado.enviar({ nomeArquivo: "a.pfx", conteudoBase64: pfx, senha }),
    ).rejects.toThrow("documentos.administrar");
    await expect(
      c().certificado.enviar({ nomeArquivo: "a.pfx", conteudoBase64: pfx, senha: "errada" }),
    ).rejects.toThrow("senha");
    await expect(c().certificado.enviar({ nomeArquivo: "a.txt", conteudoBase64: pfx, senha })).rejects.toThrow(".pfx");
    const info = await c().certificado.enviar({ nomeArquivo: "ecnpj.pfx", conteudoBase64: pfx, senha });
    expect(info.titular).toContain("Imobiliária de Teste");
    const s = await c().certificado.situacao();
    expect(s).toMatchObject({ origem: "plataforma", situacao: "valido", enviadoPor: "gestor-1" });
    expect(s.historico[0]?.acao).toBe("enviado");
    // Nada do arquivo ou da senha volta para a tela nem fica em claro no banco.
    expect(JSON.stringify(s)).not.toContain(senha);
    const bruto = JSON.stringify(await repositorio.transacao(T, (tx) => tx.listar("certificado_icp")));
    expect(bruto).not.toContain(senha);
    expect(bruto).not.toContain(pfx.slice(0, 40));
    expect((await c().envelopes.situacao()).certificado?.titular).toContain("Imobiliária de Teste");

    // Troca (renovação) e remoção ficam no histórico.
    const novo = gerarCertificadoTeste("Imobiliária Renovada", senha, new Date("2026-10-29T15:00:00Z"));
    await c().certificado.enviar({ nomeArquivo: "novo.p12", conteudoBase64: novo, senha });
    expect((await c().certificado.situacao()).historico.map((h) => h.acao)).toEqual(["substituido", "enviado"]);
    await expect(c().certificado.remover({ motivo: "" })).rejects.toThrow("motivo");
    await c().certificado.remover({ motivo: "Certificado revogado" });
    const depois = await c().certificado.situacao();
    expect(depois.situacao).toBe("ausente");
    expect(depois.historico[0]).toMatchObject({ acao: "removido", motivo: "Certificado revogado" });
    expect((await c().envelopes.situacao()).certificado).toBeNull();
  }, 30000);

  it("em produção recusa certificado fora da cadeia ICP-Brasil e avisa o vencimento", async () => {
    const senha = faker.string.alphanumeric(12);
    const pfx = gerarCertificadoTeste("Autoassinado", senha, new Date("2026-10-29T15:00:00Z"));
    await expect(
      montar({ teste: false }).c().certificado.enviar({ nomeArquivo: "a.pfx", conteudoBase64: pfx, senha }),
    ).rejects.toThrow("ICP-Brasil");
    // Certificado de teste vale 365 dias: 350 dias depois, a tela avisa.
    const { c } = montar();
    await c().certificado.enviar({ nomeArquivo: "a.pfx", conteudoBase64: pfx, senha });
    const tarde = montar({ agora: new Date("2027-10-14T15:00:00Z") });
    await tarde.c().certificado.enviar({
      nomeArquivo: "b.pfx",
      conteudoBase64: gerarCertificadoTeste("Outro", senha, new Date("2026-10-29T15:00:00Z")),
      senha,
    });
    expect((await tarde.c().certificado.situacao()).situacao).toBe("vencendo");
  }, 30000);
});

it("não chama de utilizável um certificado que não pode ser aberto e respeita o tenant da alternativa", async () => {
  const { c, repositorio } = montar();
  const agora = new Date("2026-10-29T15:00:00Z"),
    senha = "senha-ficticia";
  const pfx = gerarCertificadoTeste("Certificado fictício armazenado", senha, agora);
  await c().certificado.enviar({ nomeArquivo: "teste.pfx", conteudoBase64: pfx, senha });
  const indisponivel = new ServicoCertificados({
    repositorio,
    cofre: {
      disponivel: false,
      cifrar: () => {
        throw Error("indisponível");
      },
      decifrar: () => {
        throw Error("indisponível");
      },
    },
    ambiente: async (tenant) => (tenant === T ? carregarCertificado(pfx, senha, agora) : null),
    exigirIcp: false,
    agora: () => agora,
  });
  const s = await indisponivel.situacao(T);
  expect(s).toMatchObject({ origem: "plataforma", utilizavel: false, cofreDisponivel: false });
  expect(await indisponivel.carregar(T)).toBeNull();
  const outro = await indisponivel.situacao("00000000-0000-4000-8000-000000000099");
  expect(outro).toMatchObject({ certificado: null, origem: null, utilizavel: false });
}, 30000);
