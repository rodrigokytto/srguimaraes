/**
 * Locação na operação da Imobiliária: garantias e seguro contra incêndio, reajuste anual pelo índice do
 * contrato (séries do Banco Central) e informe de rendimentos do proprietário na Área do cliente.
 * Lê contratos, cobranças e repasses do Portal (carteiraLocacao); grava só os próprios registros no schema
 * portal (garantia_locacao, reajuste_locacao), com RLS por tenant.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { ArquivosEstudio } from "./estudio-arquivos.ts";
import {
  aplicarReajuste,
  calcularReajuste,
  mesesDoReajuste,
  pendenciasGarantias,
  situacaoGarantia,
  type TipoGarantia,
} from "./imobiliaria-operacao-regras.ts";
import { type ContratoCarteira, ErroHttp, type Escopo } from "./imobiliaria-operacao-tipos.ts";

type Rota = (
  fn: (
    req: FastifyRequest<{ Body: unknown; Params: Record<string, string>; Querystring: Record<string, string> }>,
    reply: FastifyReply,
  ) => Promise<unknown>,
) => (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

export interface ContextoLocacao {
  escopo: (req: FastifyRequest, permissao?: string) => Promise<Escopo>;
  exigirGestor: (e: Escopo) => void;
  rota: Rota;
  portal: RepositorioRegistros;
  carteira: (e: Escopo) => Promise<ContratoCarteira[]>;
  carteiraDoTenant?: (tenant: string, empresa: string) => Promise<ContratoCarteira[]>;
  arquivos?: ArquivosEstudio;
  variacoesIndice?: (indice: "IGPM" | "IPCA", de: string, ate: string) => Promise<Record<string, number>>;
  sessaoCliente?: (req: FastifyRequest) => Promise<{ tenant: string; empresa: string; clienteId: string } | null>;
  agora: () => Date;
}

interface GarantiaGravada {
  id: string;
  contratoId: string;
  tipo: TipoGarantia;
  seguradoraOuGarante: string;
  numeroApolice: string | null;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  valorCoberturaCentavos: number | null;
  premioCentavos: number | null;
  observacoes: string;
  apolice: { arquivo: string; nome: string; tamanho: number } | null;
  ativa: boolean;
  encerramento: { em: string; motivo: string; por: string } | null;
  criadoEm: string;
  criadoPor: string;
}

interface ReajusteGravado {
  id: string; // contratoId:AAAA-MM
  contratoId: string;
  referencia: string;
  aniversario: string; // AAAA-MM
  indice: "IGPM" | "IPCA";
  acumuladoPct: number;
  deCentavos: number;
  paraCentavos: number;
  meses: string[];
  registradoEm: string;
  registradoPor: string;
}

const uuid = z.string().uuid();
const iso = (d: Date) => d.toISOString();
const mesDe = (d: string) => Number(d.slice(5, 7));

export function registrarLocacaoImobiliaria(app: FastifyInstance, c: ContextoLocacao) {
  const { escopo, exigirGestor, rota } = c;
  const hoje = () => iso(c.agora()).slice(0, 10);

  // ===========================================================================================================
  // Garantias e seguro contra incêndio
  // ===========================================================================================================

  const entradaGarantia = z.object({
    contratoId: uuid,
    tipo: z.enum(["seguro_incendio", "seguro_fianca", "caucao", "fiador", "titulo_capitalizacao"]),
    seguradoraOuGarante: z.string().trim().min(2).max(120),
    numeroApolice: z.string().trim().max(60).optional(),
    inicioVigencia: z.string().date().optional(),
    fimVigencia: z.string().date().optional(),
    valorCoberturaCentavos: z.number().int().positive().optional(),
    premioCentavos: z.number().int().positive().optional(),
    observacoes: z.string().trim().max(1000).default(""),
  });

  app.get(
    "/api/locacao/garantias",
    rota(async (req) => {
      const e = await escopo(req);
      const contratos = await c.carteira(e);
      const garantias = await c.portal.transacao(e.tenantId, (tx) =>
        tx.listar<GarantiaGravada>("garantia_locacao", e.empresaId),
      );
      return {
        ok: true,
        contratos: contratos.map((k) => {
          const doContrato = garantias.filter((g) => g.contratoId === k.contratoId);
          return {
            contratoId: k.contratoId,
            referencia: k.referencia,
            imovelCodigo: k.imovelCodigo,
            locatarioNome: k.locatarioNome,
            pendencias: pendenciasGarantias(doContrato, hoje()),
            garantias: doContrato
              .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
              .map((g) => ({
                ...g,
                apolice: g.apolice ? { nome: g.apolice.nome, tamanho: g.apolice.tamanho } : null,
                situacao: g.ativa ? situacaoGarantia(g.fimVigencia, hoje()) : "encerrada",
              })),
          };
        }),
      };
    }),
  );

  app.post(
    "/api/locacao/garantias",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.lead.gravar");
      const b = entradaGarantia.parse(req.body);
      if (b.inicioVigencia && b.fimVigencia && b.fimVigencia < b.inicioVigencia)
        throw new ErroHttp(400, "Fim da vigência antes do início.");
      if (!(await c.carteira(e)).some((k) => k.contratoId === b.contratoId))
        throw new ErroHttp(404, "Contrato de locação não encontrado no Portal.");
      const g: GarantiaGravada = {
        id: randomUUID(),
        ...b,
        numeroApolice: b.numeroApolice ?? null,
        inicioVigencia: b.inicioVigencia ?? null,
        fimVigencia: b.fimVigencia ?? null,
        valorCoberturaCentavos: b.valorCoberturaCentavos ?? null,
        premioCentavos: b.premioCentavos ?? null,
        apolice: null,
        ativa: true,
        encerramento: null,
        criadoEm: iso(c.agora()),
        criadoPor: e.usuarioId,
      };
      await c.portal.transacao(e.tenantId, (tx) => tx.salvar("garantia_locacao", g.id, e.empresaId, g));
      return { ok: true, garantia: g, mensagem: "Garantia registrada." };
    }),
  );

  app.post(
    "/api/locacao/garantias/:id/encerrar",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.lead.gravar");
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      const b = z.object({ motivo: z.string().trim().min(5).max(300) }).parse(req.body);
      const g = await c.portal.transacao(e.tenantId, async (tx) => {
        const g = await tx.obter<GarantiaGravada>("garantia_locacao", id, e.empresaId);
        if (!g) throw new ErroHttp(404, "Garantia não encontrada.");
        if (!g.ativa) throw new ErroHttp(409, "Garantia já encerrada.");
        const nova = { ...g, ativa: false, encerramento: { em: iso(c.agora()), motivo: b.motivo, por: e.usuarioId } };
        await tx.salvar("garantia_locacao", id, e.empresaId, nova);
        return nova;
      });
      return { ok: true, garantia: g, mensagem: "Garantia encerrada." };
    }),
  );

  app.post(
    "/api/locacao/garantias/:id/apolice",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.lead.gravar");
      if (!c.arquivos) throw new ErroHttp(503, "Armazenamento de documentos não configurado (ESTUDIO_GCS).");
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          arquivoBase64: z.string().min(100).max(14_000_000),
          nome: z
            .string()
            .trim()
            .min(3)
            .max(120)
            .regex(/\.pdf$/i, "Envie a apólice em PDF."),
        })
        .parse(req.body);
      const bytes = Buffer.from(b.arquivoBase64, "base64");
      if (bytes.subarray(0, 4).toString("latin1") !== "%PDF") throw new ErroHttp(400, "O arquivo não é um PDF.");
      const g = await c.portal.transacao(e.tenantId, async (tx) => {
        const g = await tx.obter<GarantiaGravada>("garantia_locacao", id, e.empresaId);
        if (!g) throw new ErroHttp(404, "Garantia não encontrada.");
        const chave = `${e.tenantId}/${e.empresaId}/${g.contratoId}/${g.id}`;
        await c.arquivos!.salvar(chave, bytes, "application/pdf");
        const nova = { ...g, apolice: { arquivo: chave, nome: b.nome, tamanho: bytes.length } };
        await tx.salvar("garantia_locacao", id, e.empresaId, nova);
        return nova;
      });
      return {
        ok: true,
        apolice: { nome: g.apolice!.nome, tamanho: g.apolice!.tamanho },
        mensagem: "Apólice anexada.",
      };
    }),
  );

  app.get(
    "/api/locacao/garantias/:id/apolice",
    rota(async (req, reply) => {
      const e = await escopo(req);
      if (!c.arquivos) throw new ErroHttp(503, "Armazenamento de documentos não configurado.");
      const id = uuid.parse(req.params.id);
      const g = await c.portal.transacao(e.tenantId, (tx) =>
        tx.obter<GarantiaGravada>("garantia_locacao", id, e.empresaId),
      );
      if (!g?.apolice) throw new ErroHttp(404, "Apólice não anexada.");
      const bytes = await c.arquivos.ler(g.apolice.arquivo);
      return reply
        .type("application/pdf")
        .header("content-disposition", `inline; filename="${g.apolice.nome.replace(/[^\w.-]/g, "_")}"`)
        .send(bytes);
    }),
  );

  // ===========================================================================================================
  // Reajuste anual
  // ===========================================================================================================

  async function reajustesDoMes(e: Escopo, ano: number, mes: number) {
    const contratos = (await c.carteira(e)).filter((k) => {
      const t = k.termos;
      if (!t || !t.indice || t.indice === "FIXO" || !t.aluguelCentavos) return false;
      const mesAniversario = t.mesReajuste ?? mesDe(k.inicio);
      // Só a partir do primeiro aniversário e enquanto o contrato vale.
      return (
        mesAniversario === mes &&
        `${ano}-${String(mes).padStart(2, "0")}` > k.inicio.slice(0, 7) &&
        (!t.fim || t.fim >= `${ano}-${String(mes).padStart(2, "0")}-01`)
      );
    });
    const meses = mesesDoReajuste(ano, mes);
    const variacoes: Partial<Record<"IGPM" | "IPCA", Record<string, number>>> = {};
    const indices = [...new Set(contratos.map((k) => k.termos!.indice as "IGPM" | "IPCA"))];
    let erroIndice: string | null = null;
    for (const ind of indices) {
      if (!c.variacoesIndice) {
        erroIndice = "Consulta aos índices do Banco Central não configurada.";
        break;
      }
      try {
        variacoes[ind] = await c.variacoesIndice(ind, meses[0]!, meses.at(-1)!);
      } catch {
        erroIndice = "Não foi possível consultar o Banco Central agora. Tente de novo mais tarde.";
      }
    }
    const registrados = await c.portal.transacao(e.tenantId, (tx) =>
      tx.listar<ReajusteGravado>("reajuste_locacao", e.empresaId),
    );
    const aniversario = `${ano}-${String(mes).padStart(2, "0")}`;
    return {
      erroIndice,
      itens: contratos.map((k) => {
        const ind = k.termos!.indice as "IGPM" | "IPCA";
        const calc = variacoes[ind] ? calcularReajuste(variacoes[ind]!, ano, mes) : null;
        const registrado =
          registrados.find((r) => r.contratoId === k.contratoId && r.aniversario === aniversario) ?? null;
        return {
          contratoId: k.contratoId,
          referencia: k.referencia,
          imovelCodigo: k.imovelCodigo,
          locatarioNome: k.locatarioNome,
          indice: ind,
          aluguelAtualCentavos: k.termos!.aluguelCentavos!,
          acumuladoPct: calc?.acumuladoPct ?? null,
          novoAluguelCentavos: calc?.fator ? aplicarReajuste(k.termos!.aluguelCentavos!, calc.fator) : null,
          mesesFaltando: calc?.faltando ?? null,
          registrado,
        };
      }),
    };
  }

  const entradaMes = z.object({
    ano: z.coerce.number().int().min(2000).max(2100),
    mes: z.coerce.number().int().min(1).max(12),
  });

  app.get(
    "/api/locacao/reajustes",
    rota(async (req) => {
      const e = await escopo(req);
      const agora = c.agora();
      const { ano, mes } = entradaMes.parse({
        ano: req.query.ano ?? agora.getUTCFullYear(),
        mes: req.query.mes ?? agora.getUTCMonth() + 1,
      });
      const r = await reajustesDoMes(e, ano, mes);
      return { ok: true, ano, mes, ...r };
    }),
  );

  app.post(
    "/api/locacao/reajustes/:contratoId/registrar",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.lead.gravar");
      exigirGestor(e);
      const contratoId = uuid.parse(req.params.contratoId);
      const { ano, mes } = entradaMes.parse(req.body);
      const r = await reajustesDoMes(e, ano, mes);
      if (r.erroIndice) throw new ErroHttp(503, r.erroIndice);
      const item = r.itens.find((x) => x.contratoId === contratoId);
      if (!item) throw new ErroHttp(404, "Contrato sem reajuste neste mês.");
      if (item.registrado) throw new ErroHttp(409, "Reajuste já registrado.");
      if (item.novoAluguelCentavos === null || item.acumuladoPct === null)
        throw new ErroHttp(409, `Índice ainda não divulgado para: ${(item.mesesFaltando ?? []).join(", ")}.`);
      const registro: ReajusteGravado = {
        id: `${contratoId}:${ano}-${String(mes).padStart(2, "0")}`,
        contratoId,
        referencia: item.referencia,
        aniversario: `${ano}-${String(mes).padStart(2, "0")}`,
        indice: item.indice,
        acumuladoPct: item.acumuladoPct,
        deCentavos: item.aluguelAtualCentavos,
        paraCentavos: item.novoAluguelCentavos,
        meses: mesesDoReajuste(ano, mes),
        registradoEm: iso(c.agora()),
        registradoPor: e.usuarioId,
      };
      await c.portal.transacao(e.tenantId, (tx) => tx.salvar("reajuste_locacao", registro.id, e.empresaId, registro));
      return {
        ok: true,
        reajuste: registro,
        mensagem:
          "Reajuste registrado. Atualize o valor do aluguel no contrato do Portal antes de gerar as próximas cobranças.",
      };
    }),
  );

  app.get(
    "/api/locacao/reajustes/:contratoId/carta",
    rota(async (req, reply) => {
      const e = await escopo(req);
      const contratoId = uuid.parse(req.params.contratoId);
      const { ano, mes } = entradaMes.parse(req.query);
      const id = `${contratoId}:${ano}-${String(mes).padStart(2, "0")}`;
      const r = await c.portal.transacao(e.tenantId, (tx) =>
        tx.obter<ReajusteGravado>("reajuste_locacao", id, e.empresaId),
      );
      if (!r) throw new ErroHttp(404, "Registre o reajuste antes de gerar a carta.");
      const k = (await c.carteira(e)).find((x) => x.contratoId === contratoId);
      const esc = (t: unknown) =>
        String(t ?? "").replace(
          /[&<>"']/g,
          (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
        );
      const brl = (cent: number) => (cent / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const nomeIndice = r.indice === "IGPM" ? "IGP-M (FGV)" : "IPCA (IBGE)";
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Reajuste ${esc(r.referencia)}</title>
<style>@page{size:A4;margin:20mm}body{font-family:Arial,sans-serif;font-size:11pt;color:#111;line-height:1.5}</style></head><body>
<p>${esc(new Date(r.registradoEm).toLocaleDateString("pt-BR"))}</p>
<p>Prezado(a) ${esc(k?.locatarioNome ?? "locatário(a)")},</p>
<p>Conforme o contrato de locação ${esc(r.referencia)}, o aluguel é reajustado anualmente pelo ${nomeIndice}.
A variação acumulada de ${esc(r.meses[0])} a ${esc(r.meses.at(-1))} foi de <strong>${r.acumuladoPct.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%</strong>
(séries do Banco Central, SGS ${r.indice === "IGPM" ? "189" : "433"}).</p>
<p>A partir do vencimento de ${esc(r.aniversario.slice(5))}/${esc(r.aniversario.slice(0, 4))}, o aluguel passa de <strong>${brl(r.deCentavos)}</strong>
para <strong>${brl(r.paraCentavos)}</strong>.</p>
<p>Em caso de dúvida, fale com a nossa equipe de locação.</p>
</body></html>`;
      return reply.type("text/html; charset=utf-8").send(html);
    }),
  );

  // ===========================================================================================================
  // Informe de rendimentos do proprietário (Área do cliente)
  // ===========================================================================================================

  async function informeDoCliente(req: FastifyRequest, ano: number) {
    const s = c.sessaoCliente ? await c.sessaoCliente(req) : null;
    if (!s) throw new ErroHttp(401, "Entre novamente na Área do cliente.");
    if (!c.carteiraDoTenant) throw new ErroHttp(503, "Carteira de locação indisponível.");
    const contratos = await c.carteiraDoTenant(s.tenant, s.empresa);
    const prefixo = String(ano);
    const pagamentos = contratos
      .map((k) => {
        const pagas = k.cobrancas.filter((x) => x.clienteId === s.clienteId && x.pago && x.pagoEm?.startsWith(prefixo));
        if (pagas.length === 0) return null;
        return {
          contratoId: k.contratoId,
          referencia: k.referencia,
          meses: Array.from({ length: 12 }, (_, m) => {
            const chave = `${prefixo}-${String(m + 1).padStart(2, "0")}`;
            return {
              mes: m + 1,
              aluguelPago:
                Math.round(pagas.filter((x) => x.pagoEm!.startsWith(chave)).reduce((t, x) => t + x.valor, 0) * 100) /
                100,
            };
          }),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const linhas = contratos
      .map((k) => {
        const meus = k.repasses.filter((r) => r.clienteId === s.clienteId && r.pago && r.pagoEm?.startsWith(prefixo));
        if (meus.length === 0) return null;
        const meses = Array.from({ length: 12 }, (_, m) => {
          const chave = `${prefixo}-${String(m + 1).padStart(2, "0")}`;
          return {
            mes: m + 1,
            repasseLiquido:
              Math.round(meus.filter((r) => r.pagoEm!.startsWith(chave)).reduce((t, r) => t + r.valor, 0) * 100) / 100,
            taxaAdministracao: k.taxaAdministracaoPorMes[chave] ?? 0,
          };
        });
        return {
          contratoId: k.contratoId,
          referencia: k.referencia,
          imovelCodigo: k.imovelCodigo,
          locatarioNome: k.locatarioNome,
          meses,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return {
      ano,
      contratos: linhas,
      totalRepasses: Math.round(linhas.flatMap((l) => l.meses).reduce((t, m) => t + m.repasseLiquido, 0) * 100) / 100,
      alugueisPagos: pagamentos,
      totalAlugueisPagos:
        Math.round(pagamentos.flatMap((p) => p.meses).reduce((t, m) => t + m.aluguelPago, 0) * 100) / 100,
      totalTaxaAdministracao:
        Math.round(linhas.flatMap((l) => l.meses).reduce((t, m) => t + m.taxaAdministracao, 0) * 100) / 100,
      observacao:
        "Valores conforme os repasses pagos e as taxas registradas no Portal. Confira com seus comprovantes antes de declarar; o aluguel recebido de pessoa física entra no carnê-leão mensal.",
    };
  }

  /**
   * Declaração anual de quitação de débitos (Lei 12.007/2009): só é emitida quando todas as cobranças do
   * cliente com vencimento no ano estão pagas; senão, lista o que falta.
   */
  app.get(
    "/api/cliente/quitacao-anual",
    rota(async (req) => {
      const ano = z.coerce
        .number()
        .int()
        .min(2000)
        .max(2100)
        .parse(req.query.ano ?? c.agora().getUTCFullYear() - 1);
      const s = c.sessaoCliente ? await c.sessaoCliente(req) : null;
      if (!s) throw new ErroHttp(401, "Entre novamente na Área do cliente.");
      if (!c.carteiraDoTenant) throw new ErroHttp(503, "Carteira de locação indisponível.");
      const contratos = await c.carteiraDoTenant(s.tenant, s.empresa);
      const doAno = contratos.flatMap((k) =>
        k.cobrancas
          .filter((x) => x.clienteId === s.clienteId && x.vencimento.startsWith(String(ano)))
          .map((x) => ({ ...x, referencia: k.referencia })),
      );
      const abertas = doAno.filter((x) => !x.pago);
      return {
        ok: true,
        ano,
        cobrancasNoAno: doAno.length,
        quitado: doAno.length > 0 && abertas.length === 0,
        emAberto: abertas.map((x) => ({ referencia: x.referencia, vencimento: x.vencimento, valor: x.valor })),
        contratos: [...new Set(doAno.map((x) => x.referencia))],
        emitidaEm: iso(c.agora()),
        fundamento: "Lei 12.007/2009",
      };
    }),
  );

  app.get(
    "/api/cliente/informe-rendimentos",
    rota(async (req) => {
      const ano = z.coerce
        .number()
        .int()
        .min(2000)
        .max(2100)
        .parse(req.query.ano ?? c.agora().getUTCFullYear() - 1);
      return { ok: true, informe: await informeDoCliente(req, ano) };
    }),
  );
}
