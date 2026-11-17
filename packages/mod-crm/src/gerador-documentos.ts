import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const STATUS_DOCUMENTO = ["rascunho", "gerado", "enviado", "aceito", "recusado"] as const;
export type StatusDocumento = (typeof STATUS_DOCUMENTO)[number];

export const modeloDocumentoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  empresaId: z.string().uuid(),
  codigo: z.string().trim().min(2),
  titulo: z.string().trim().min(3),
  conteudoTemplate: z.string(), // Texto com placeholders: {{cliente.nome}}, {{proposta.valor}}, etc.
  ativo: z.boolean().default(true),
});
export type ModeloDocumento = z.infer<typeof modeloDocumentoSchema>;

export const documentoGeradoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  empresaId: z.string().uuid(),
  modeloId: z.string().uuid(),
  oportunidadeId: z.string().uuid(),
  pessoaId: z.string().uuid(),
  titulo: z.string(),
  conteudoRenderizado: z.string(),
  hashSha256: z.string(),
  status: z.enum(STATUS_DOCUMENTO).default("gerado"),
  geradoPorNome: z.string().trim().min(2),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type DocumentoGerado = z.infer<typeof documentoGeradoSchema>;

export const entradaGerarDocumento = z.object({
  modeloId: z.string().uuid(),
  oportunidadeId: z.string().uuid(),
  pessoaId: z.string().uuid(),
  empresaId: z.string().uuid(),
  geradoPorNome: z.string().trim().min(2),
  variaveis: z.record(z.string(), z.string().or(z.number())),
});
export type EntradaGerarDocumento = z.infer<typeof entradaGerarDocumento>;

// biome-ignore lint/complexity/noStaticOnlyClass: serviço com persistência estática
export class ServicoGeradorDocumentosCrm {
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  static configurar(repositorio: RepositorioRegistros | null) {
    if (repositorio) {
      ServicoGeradorDocumentosCrm.repo = repositorio;
    }
  }

  static async cadastrarModelo(tenantId: string, entrada: Omit<ModeloDocumento, "id">): Promise<ModeloDocumento> {
    const id = randomUUID();
    const modelo: ModeloDocumento = {
      id,
      ...entrada,
    };

    await ServicoGeradorDocumentosCrm.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("crm_modelo_documento", modelo.id, null, modelo);
    });

    return modelo;
  }

  static renderizarTemplate(template: string, variaveis: Record<string, string | number>): string {
    let renderizado = template;
    for (const [chave, valor] of Object.entries(variaveis)) {
      const regex = new RegExp(`{{\\s*${chave}\\s*}}`, "g");
      renderizado = renderizado.replace(regex, String(valor));
    }
    return renderizado;
  }

  static async gerarDocumento(tenantId: string, entrada: EntradaGerarDocumento): Promise<DocumentoGerado> {
    const modelos = await ServicoGeradorDocumentosCrm.repo.transacao(tenantId, async (tx) =>
      tx.listar<ModeloDocumento>("crm_modelo_documento"),
    );
    const modelo = modelos.find((m) => m.id === entrada.modeloId);
    if (!modelo) {
      throw new Error(`Modelo de documento ${entrada.modeloId} não encontrado.`);
    }

    const agora = new Date().toISOString();
    const id = randomUUID();
    const conteudoRenderizado = ServicoGeradorDocumentosCrm.renderizarTemplate(
      modelo.conteudoTemplate,
      entrada.variaveis,
    );
    const hashSha256 = createHash("sha256").update(conteudoRenderizado).digest("hex");

    const doc: DocumentoGerado = {
      id,
      empresaId: entrada.empresaId,
      modeloId: modelo.id,
      oportunidadeId: entrada.oportunidadeId,
      pessoaId: entrada.pessoaId,
      titulo: `${modelo.titulo} - ${entrada.variaveis["cliente.nome"] || "Cliente"}`,
      conteudoRenderizado,
      hashSha256,
      status: "gerado",
      geradoPorNome: entrada.geradoPorNome,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    await ServicoGeradorDocumentosCrm.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("crm_documento_gerado", doc.id, null, doc);
    });

    return doc;
  }

  static async listarPorOportunidade(tenantId: string, oportunidadeId: string): Promise<DocumentoGerado[]> {
    const todos = await ServicoGeradorDocumentosCrm.repo.transacao(tenantId, async (tx) =>
      tx.listar<DocumentoGerado>("crm_documento_gerado"),
    );

    return todos
      .filter((d) => d.oportunidadeId === oportunidadeId)
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }
}
