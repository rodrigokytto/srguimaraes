import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";

export const STATUS_TERMO_VISITA = ["pendente", "assinado", "cancelado"] as const;
export type StatusTermoVisita = (typeof STATUS_TERMO_VISITA)[number];

export const CANAL_CONFIRMACAO = ["whatsapp_link", "presencial_tablet", "email_link"] as const;
export type CanalConfirmacao = (typeof CANAL_CONFIRMACAO)[number];

export const imovelVisitadoSchema = z.object({
  imovelId: z.string().trim().min(1),
  codigo: z.string().trim().min(1),
  endereco: z.string().trim().min(3),
  horarioVisita: z.string().trim().min(2), // Ex: "14:30"
  interesseCliente: z.enum(["alto", "medio", "baixo", "descartado"]).optional().default("medio"),
  observacoes: z.string().trim().optional(),
});
export type ImovelVisitado = z.output<typeof imovelVisitadoSchema>;
export type EntradaImovelVisitado = z.input<typeof imovelVisitadoSchema>;

export const assinaturaClienteVisitaSchema = z.object({
  nomeAssinante: z.string().trim().min(2),
  cpfMascarado: z.string().trim().optional(),
  assinadoEm: z.string(),
  hashSha256: z.string(),
  canalConfirmacao: z.enum(CANAL_CONFIRMACAO).default("presencial_tablet"),
  ipOrigem: z.string().optional(),
});
export type AssinaturaClienteVisita = z.infer<typeof assinaturaClienteVisitaSchema>;

export const termoVisitaSchema = z.object({
  id: z.string().default(() => randomUUID()),
  tenantId: z.string(),
  numeroTermo: z.string(),
  dataVisita: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  corretor: z.object({
    id: z.string().trim().min(1),
    nome: z.string().trim().min(2),
    creci: z.string().trim().optional(),
  }),
  cliente: z.object({
    nome: z.string().trim().min(2),
    telefone: z.string().trim().min(8),
    email: z.string().trim().optional(),
    cpfMascarado: z.string().trim().optional(),
  }),
  imoveisVisitados: z.array(imovelVisitadoSchema).min(1),
  declaracaoNaoBurla: z.string(),
  status: z.enum(STATUS_TERMO_VISITA).default("pendente"),
  assinatura: assinaturaClienteVisitaSchema.optional(),
  sha256Termo: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type TermoVisita = z.infer<typeof termoVisitaSchema>;

export const entradaCriarTermoVisita = z.object({
  dataVisita: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  corretor: z.object({
    id: z.string().trim().min(1),
    nome: z.string().trim().min(2),
    creci: z.string().trim().optional(),
  }),
  cliente: z.object({
    nome: z.string().trim().min(2),
    telefone: z.string().trim().min(8),
    email: z.string().trim().optional(),
    cpfMascarado: z.string().trim().optional(),
  }),
  imoveisVisitados: z.array(imovelVisitadoSchema).min(1),
  declaracaoCustomizada: z.string().optional(),
});
export type EntradaCriarTermoVisita = z.input<typeof entradaCriarTermoVisita>;

export const entradaAssinarTermoVisita = z.object({
  id: z.string().uuid(),
  nomeAssinante: z.string().trim().min(2),
  cpfMascarado: z.string().trim().optional(),
  canalConfirmacao: z.enum(CANAL_CONFIRMACAO).default("presencial_tablet"),
  ipOrigem: z.string().optional(),
});
export type EntradaAssinarTermoVisita = z.infer<typeof entradaAssinarTermoVisita>;

const DECLARACAO_PADRAO =
  "Declaro, para os devidos fins de direito, que nesta data visitei o(s) imóvel(is) acima relacionado(s) acompanhado pelo corretor de imóveis credenciado pela Guimarães / Nossa Guimarães Imobiliária. Comprometo-me formalmente a realizar qualquer proposta, negociação ou conclusão de negócio relativa a tais imóveis exclusivamente por intermédio desta imobiliária, sob pena de incidência dos honorários de corretagem devidos conforme art. 727 do Código Civil Brasileiro.";

// biome-ignore lint/complexity/noStaticOnlyClass: serviço com persistência estática
export class ServicoTermoVisita {
  private static repositorio: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    if (repo) {
      ServicoTermoVisita.repositorio = repo;
    }
    ServicoTermoVisita.barramento = barramento;
  }

  static calcularHashTermo(dados: Omit<TermoVisita, "assinatura" | "sha256Termo">): string {
    const json = JSON.stringify({
      numeroTermo: dados.numeroTermo,
      dataVisita: dados.dataVisita,
      corretor: dados.corretor,
      cliente: dados.cliente,
      imoveis: dados.imoveisVisitados,
      declaracao: dados.declaracaoNaoBurla,
    });
    return createHash("sha256").update(json).digest("hex");
  }

  static async criar(tenantId: string, entrada: EntradaCriarTermoVisita): Promise<TermoVisita> {
    const dados = entradaCriarTermoVisita.parse(entrada);
    const agora = new Date().toISOString();
    const id = randomUUID();
    const dataLimpa = dados.dataVisita.replace(/-/g, "");
    const numeroTermo = `VIS-${dataLimpa}-${id.slice(0, 6).toUpperCase()}`;

    const dadosBase = {
      id,
      tenantId,
      numeroTermo,
      dataVisita: dados.dataVisita,
      corretor: dados.corretor,
      cliente: dados.cliente,
      imoveisVisitados: dados.imoveisVisitados,
      declaracaoNaoBurla: dados.declaracaoCustomizada || DECLARACAO_PADRAO,
      status: "pendente" as const,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    const sha256 = ServicoTermoVisita.calcularHashTermo(dadosBase);
    const termo: TermoVisita = {
      ...dadosBase,
      sha256Termo: sha256,
    };

    await ServicoTermoVisita.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_termo_visita", termo.id, null, termo);
    });

    if (ServicoTermoVisita.barramento) {
      try {
        await ServicoTermoVisita.barramento.publicar("imobiliaria.visita.agendada", tenantId, {
          termoId: termo.id,
          numeroTermo: termo.numeroTermo,
          corretorNome: termo.corretor.nome,
          clienteNome: termo.cliente.nome,
          totalImoveis: termo.imoveisVisitados.length,
        });
      } catch (err) {
        console.warn(`[TermoVisita] Erro ao emitir evento: ${(err as Error).message}`);
      }
    }

    return termo;
  }

  static async assinar(tenantId: string, entrada: EntradaAssinarTermoVisita): Promise<TermoVisita> {
    const termo = await ServicoTermoVisita.obterPorId(tenantId, entrada.id);
    if (!termo) {
      throw new Error(`Termo de visita ${entrada.id} não encontrado.`);
    }
    if (termo.status === "assinado" && termo.assinatura) {
      return termo;
    }

    const agora = new Date().toISOString();
    const shaBase = termo.sha256Termo || ServicoTermoVisita.calcularHashTermo(termo);
    const hashAssinatura = createHash("sha256").update(`${shaBase}:${entrada.nomeAssinante}:${agora}`).digest("hex");

    const assinado: TermoVisita = {
      ...termo,
      status: "assinado",
      assinatura: {
        nomeAssinante: entrada.nomeAssinante,
        cpfMascarado: entrada.cpfMascarado,
        assinadoEm: agora,
        hashSha256: hashAssinatura,
        canalConfirmacao: entrada.canalConfirmacao,
        ipOrigem: entrada.ipOrigem || "127.0.0.1",
      },
      atualizadoEm: agora,
    };

    await ServicoTermoVisita.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_termo_visita", assinado.id, null, assinado);
    });

    if (ServicoTermoVisita.barramento) {
      try {
        await ServicoTermoVisita.barramento.publicar("imobiliaria.visita.assinada", tenantId, {
          termoId: assinado.id,
          numeroTermo: assinado.numeroTermo,
          clienteNome: assinado.cliente.nome,
          hashAssinatura,
        });
      } catch (err) {
        console.warn(`[TermoVisita] Erro evento: ${(err as Error).message}`);
      }
    }

    return assinado;
  }

  static async obterPorId(tenantId: string, id: string): Promise<TermoVisita | undefined> {
    const res = await ServicoTermoVisita.repositorio.transacao(tenantId, async (tx) =>
      tx.obter<TermoVisita>("imobiliaria_termo_visita", id),
    );
    return res ?? undefined;
  }

  static async listar(
    tenantId: string,
    filtros?: { corretorId?: string; status?: StatusTermoVisita; dataInicio?: string; dataFim?: string },
  ): Promise<TermoVisita[]> {
    const lista = await ServicoTermoVisita.repositorio.transacao(tenantId, async (tx) =>
      tx.listar<TermoVisita>("imobiliaria_termo_visita"),
    );
    let filtrada = lista;

    if (filtros?.corretorId) {
      filtrada = filtrada.filter((t) => t.corretor.id === filtros.corretorId);
    }
    if (filtros?.status) {
      filtrada = filtrada.filter((t) => t.status === filtros.status);
    }
    if (filtros?.dataInicio) {
      filtrada = filtrada.filter((t) => t.dataVisita >= filtros.dataInicio!);
    }
    if (filtros?.dataFim) {
      filtrada = filtrada.filter((t) => t.dataVisita <= filtros.dataFim!);
    }

    return filtrada.sort((a, b) => b.dataVisita.localeCompare(a.dataVisita) || b.criadoEm.localeCompare(a.criadoEm));
  }
}
