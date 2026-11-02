import { RegistrosMemoria } from "@plataforma/db";
import {
  BarramentoMemoria,
  type OrigemCaptacaoDossie,
  RegistroServicos,
  type ServicoDossieCaptacao,
} from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { ArmazenamentoMemoria, criarModuloDocumentos } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const empresa = "00000000-0000-4000-8000-000000000011";
const outraEmpresa = "00000000-0000-4000-8000-000000000012";
const pessoa = "00000000-0000-4000-8000-000000000021";
async function montar(comServico = true) {
  const repositorio = new RegistrosMemoria();
  const armazenamento = new ArmazenamentoMemoria();
  const eventos = new BarramentoMemoria();
  const publicados: string[] = [];
  const publicar = eventos.publicar.bind(eventos);
  eventos.publicar = async <T>(tipo: string, tenantId: string, dados: T) => {
    publicados.push(tipo);
    return publicar(tipo, tenantId, dados);
  };
  const servicos = new RegistroServicos();
  if (comServico)
    servicos.registrar("core.empresas", {
      pertenceAoTenant: async (t: string, e: string) => t === tenant && e === empresa,
    });
  const m = criarModuloDocumentos({ repositorio, armazenamento });
  await m.modulo.iniciar!({ db: null, eventos, servicos });
  const ctx = {
    tenantId: tenant,
    usuarioId: "equipe-ficticia",
    permissoes: new Set(["*"]),
    db: null,
    eventos,
    servicos,
  };
  return { m, armazenamento, publicados, ctx, chamar: m.router.createCaller(ctx) };
}
const envio = (empresaId?: string | null) => ({
  pessoaId: pessoa,
  empresaId,
  tipo: "rg" as const,
  nomeArquivo: "arquivo-ficticio.pdf",
  mime: "application/pdf" as const,
  conteudoBase64: Buffer.from("%PDF-1.4\nficticio\n%%EOF").toString("base64"),
});
const origem = (empresaId: string): OrigemCaptacaoDossie => ({
  fichaId: "00000000-0000-4000-8000-000000000031",
  versao: 0,
  empresaId,
  pessoaId: pessoa,
  jornada: "captacao_venda",
  titulo: "Captação fictícia",
  proprietario: { nome: "", cpf: "", rg: "", profissao: "", telefone: "", endereco: "" },
  imovel: { codigoImovel: "", endereco: "", descricao: "", ucEnergia: "", ucAgua: "" },
});

describe("empresa informada nas entradas documentais", () => {
  for (const comServico of [true, false]) {
    it(`recusa empresa não validada antes de arquivos, dossiê, numeração ou evento (serviço ${comServico})`, async () => {
      const h = await montar(comServico);
      await expect(h.chamar.enviar(envio(outraEmpresa))).rejects.toThrow("Empresa não disponível neste contexto.");
      await expect(
        h.chamar.dossies.criar({ jornada: "compra", titulo: "Teste fictício", empresaId: outraEmpresa }),
      ).rejects.toThrow("Empresa não disponível neste contexto.");
      await expect(
        h.chamar.dossies.continuarNumeracao({
          ultimoNumero: 10,
          referencia: "Livro fictício",
          empresaId: outraEmpresa,
        }),
      ).rejects.toThrow("Empresa não disponível neste contexto.");
      const captacao = h.ctx.servicos.obter<ServicoDossieCaptacao>("documentos.dossie-captacao");
      await expect(captacao.abrir(h.ctx, origem(outraEmpresa))).rejects.toThrow(
        "Empresa não disponível neste contexto.",
      );
      expect(await h.chamar.listar()).toEqual([]);
      expect(await h.chamar.dossies.listar()).toEqual([]);
      expect(h.armazenamento.quantidade).toBe(0);
      expect(h.publicados).toEqual([]);
    });
  }
  it("preserva envio para empresa confirmada e documentos legados sem atribuir empresa", async () => {
    const h = await montar();
    const a = await h.chamar.enviar(envio(empresa));
    expect((await h.m.servico.obter(tenant, a.documento.id)).empresaId).toBe(empresa);
    const b = await h.chamar.enviar(envio(null));
    expect((await h.m.servico.obter(tenant, b.documento.id)).empresaId).toBeNull();
    expect(h.armazenamento.quantidade).toBe(2);
  });
  it("preserva numeração, criação e captação com empresa confirmada", async () => {
    const h = await montar();
    await h.chamar.dossies.continuarNumeracao({
      ultimoNumero: 42,
      referencia: "Livro fictício confirmado",
      empresaId: empresa,
    });
    const d = await h.chamar.dossies.criar({ jornada: "compra", titulo: "Dossiê fictício", empresaId: empresa });
    expect(d.empresaId).toBe(empresa);
    const captacao = h.ctx.servicos.obter<ServicoDossieCaptacao>("documentos.dossie-captacao");
    const aberta = await captacao.abrir(h.ctx, origem(empresa));
    expect((await h.chamar.dossies.detalhar({ id: aberta.id })).dossie.empresaId).toBe(empresa);
  });
});
