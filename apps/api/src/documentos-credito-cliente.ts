import { LIMITE_BYTES, MIMES, type ServicoDocumentos, TIPOS_DOCUMENTO } from "@plataforma/mod-documentos";
import type { SessaoCliente } from "@plataforma/mod-portal";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

export interface ConfigDocumentosCreditoCliente {
  servico: ServicoDocumentos;
  producao: boolean;
  habilitado: () => boolean;
  sessao: (req: FastifyRequest) => Promise<SessaoCliente | null>;
  painel: (
    s: SessaoCliente,
  ) => Promise<{ cliente: { pessoaId?: string }; creditos: { id: string; situacao: string }[] }>;
  pessoaNaEmpresa: (tenant: string, pessoa: string, empresa: string) => Promise<boolean>;
}
const entrada = z
  .object({
    tipo: z.enum(TIPOS_DOCUMENTO),
    nomeArquivo: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .refine(
        (v) => !v.includes("/") && !v.includes("\\") && [...v].every((c) => c.charCodeAt(0) >= 32),
        "Nome de arquivo inválido.",
      ),
    mime: z.enum(MIMES),
    conteudoBase64: z
      .string()
      .min(4)
      .max(Math.ceil((LIMITE_BYTES * 4) / 3) + 8)
      .regex(/^[A-Za-z0-9+/]*={0,2}$/),
    consentimentoConferencia: z.literal(true),
  })
  .strict();
const resumo = (d: { id: string; tipo: string; estado: string; motivoEstado: string | null }) => ({
  id: d.id,
  tipo: d.tipo,
  estado: d.estado,
  motivo: d.motivoEstado,
});
export type PainelDocumentosCreditoCliente = {
  envioLiberado: boolean;
  documentos: { id: string; tipo: string; estado: string; motivo: string | null }[];
  extrator: boolean;
  antivirus: boolean;
  limiteBytes: number;
};
export type ResultadoEnvioDocumentoCliente = {
  documento: PainelDocumentosCreditoCliente["documentos"][number];
  duplicado: boolean;
  leitura: string;
};
/** O cliente não escolhe tenant, empresa, pessoa ou processo: todos os vínculos vêm da sessão e do dossiê. */
export async function registrarDocumentosCreditoCliente(app: FastifyInstance, config: ConfigDocumentosCreditoCliente) {
  async function escopo(req: FastifyRequest, reply: FastifyReply) {
    const s = await config.sessao(req);
    if (!s) {
      reply.code(401).send({ erro: "Entre novamente no portal do cliente." });
      return null;
    }
    if (!config.habilitado() || (config.producao && config.servico.armazenamento.tipo !== "cloud_storage")) {
      reply.code(503).send({ erro: "Canal privado de documentos indisponível. Fale com a equipe." });
      return null;
    }
    const id = z
      .string()
      .uuid()
      .safeParse((req.params as { dossie: string }).dossie);
    if (!id.success) {
      reply.code(400).send({ erro: "Dossiê inválido." });
      return null;
    }
    const p = await config.painel(s);
    const d = p.creditos.find((d) => d.id === id.data);
    if (!d) {
      reply.code(404).send({ erro: "Dossiê não disponível." });
      return null;
    }
    const pessoaId = p.cliente.pessoaId;
    if (!pessoaId || !(await config.pessoaNaEmpresa(s.tenant, pessoaId, s.empresa))) {
      reply.code(409).send({ erro: "A equipe precisa confirmar seu vínculo individual antes de receber documentos." });
      return null;
    }
    return { s, pessoaId, dossie: id.data, envioLiberado: ["documentacao", "revisao"].includes(d.situacao) };
  }
  app.get("/api/cliente/credito/:dossie/anexos", async (req, reply) => {
    reply.header("cache-control", "no-store");
    const e = await escopo(req, reply);
    if (!e) return;
    const lista = await config.servico.listar(e.s.tenant, { pessoaId: e.pessoaId, processoId: e.dossie });
    return {
      envioLiberado: e.envioLiberado,
      documentos: lista
        .filter((d) => d.empresaId === e.s.empresa && d.processo?.tipo === "credito")
        .map((d) => ({ id: d.id, tipo: d.tipo, estado: d.estado, motivo: d.motivoEstado })),
      extrator: !!config.servico.extrator,
      antivirus: !!config.servico.antivirus,
      limiteBytes: LIMITE_BYTES,
    };
  });
  app.post("/api/cliente/credito/:dossie/anexos", { bodyLimit: 12 * 1024 * 1024 }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const e = await escopo(req, reply);
    if (!e) return;
    if (!e.envioLiberado)
      return reply
        .code(409)
        .send({ erro: "O envio está encerrado para esta etapa. Solicite à equipe a reabertura da documentação." });
    const corpo = entrada.safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ erro: "Confira o arquivo e autorize a conferência documental." });
    const existentes = (await config.servico.listar(e.s.tenant, { pessoaId: e.pessoaId, processoId: e.dossie })).filter(
      (d) => d.empresaId === e.s.empresa && d.processo?.tipo === "credito",
    );
    if (existentes.length >= 50)
      return reply.code(409).send({ erro: "Limite de documentos por dossiê atingido. Fale com a equipe." });
    const { tipo, nomeArquivo, mime, conteudoBase64 } = corpo.data;
    try {
      const r = await config.servico.enviar(
        e.s.tenant,
        `cliente:${e.s.clienteId}`,
        {
          pessoaId: e.pessoaId,
          empresaId: e.s.empresa,
          processo: { tipo: "credito", id: e.dossie },
          tipo,
          nomeArquivo,
          mime,
          descricao: "Enviado pelo titular autenticado para conferência de crédito; sem autorização de envio bancário.",
        },
        new Uint8Array(Buffer.from(conteudoBase64, "base64")),
      );
      let leitura =
        r.documento.estado === "rejeitado"
          ? "recusado"
          : r.duplicado
            ? "ja_recebido"
            : config.servico.extrator
              ? "pendente"
              : "nao_configurada";
      let documento = r.documento;
      if (!r.duplicado && config.servico.extrator && documento.versoes.at(-1)?.antivirus.situacao === "limpo") {
        try {
          documento = await config.servico.extrair(e.s.tenant, `cliente:${e.s.clienteId}`, documento.id);
          leitura =
            documento.estado === "rejeitado"
              ? "recusado"
              : documento.extracao?.campos.length
                ? "aguardando_revisao"
                : "sem_campos";
        } catch {
          leitura = "falha";
        }
      }
      return { documento: resumo(documento), duplicado: r.duplicado, leitura };
    } catch {
      return reply.code(400).send({
        erro: "Não foi possível receber o documento. Confira o formato, tamanho e conteúdo; tente novamente ou fale com a equipe.",
      });
    }
  });
}
