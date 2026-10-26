import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => {
    const t = new Date(`${d}T12:00:00Z`);
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === d;
  }, "Data inválida.");
const fonte = z
  .string()
  .url()
  .max(1000)
  .refine((s) => {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash;
  }, "Informe uma fonte HTTPS pública sem credenciais ou parâmetros.");
function cnpjValido(texto: string) {
  const digitos = texto.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(digitos)) return false;
  const calcular = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const resto = [...base].reduce((s, n, i) => s + Number(n) * pesos[i]!, 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return (
    String(calcular(digitos.slice(0, 12))) === digitos[12] && String(calcular(digitos.slice(0, 13))) === digitos[13]
  );
}
export const entradaCadastroInicial = z
  .object({
    idExterno: z.string().trim().min(2).max(160),
    nome: z.string().trim().min(2).max(200),
    tipo: z.literal("PJ").default("PJ"),
    cnpj: z
      .string()
      .regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/)
      .refine(cnpjValido, "CNPJ com dígitos verificadores inválidos.")
      .optional(),
    cidade: z.enum([
      "Tangará da Serra",
      "Barra do Bugres",
      "Nova Olímpia",
      "Denise",
      "Campo Novo do Parecis",
      "Sapezal",
      "Diamantino",
      "Arenápolis",
    ]),
    papelPesquisado: z.enum(["comprador", "locador", "construiu", "executora"]),
    evidencia: z.string().trim().min(20).max(1200),
    tipoEvidencia: z.enum([
      "ato_preparatorio",
      "contrato_publicado",
      "habite_se",
      "noticia_oficial",
      "registro_transacao",
    ]),
    fonteUrl: fonte,
    dataEvidencia: data,
    pendencias: z.array(z.string().trim().min(3).max(250)).max(15).default([]),
  })
  .strict();
export type EntradaCadastroInicial = z.input<typeof entradaCadastroInicial>;
type Revisao = { registradoEm: string; autor: string; entrada: z.output<typeof entradaCadastroInicial> };
type Registro = z.output<typeof entradaCadastroInicial> & {
  id: string;
  empresaId: string;
  situacao: "a_confirmar";
  clienteDoGrupo: false;
  consentimentoMarketing: "nao_comprovado";
  autor: string;
  atualizadoEm: string;
  historico: Revisao[];
};
export class CadastroInicial {
  private repositorio: RepositorioRegistros;
  private agora: () => Date;
  constructor(repositorio: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repositorio = repositorio;
    this.agora = agora;
  }
  private janela() {
    const ate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Cuiaba",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.agora());
    const inicio = new Date(`${ate}T12:00:00Z`);
    inicio.setUTCMonth(inicio.getUTCMonth() - 60);
    // A janela de 60 meses pode terminar em 29/02; ajustar o limite ao último dia do mês.
    if (inicio.getUTCMonth() !== Number(ate.slice(5, 7)) - 1) inicio.setUTCDate(0);
    return { de: inicio.toISOString().slice(0, 10), ate };
  }
  async listar(tenant: string, empresa: string) {
    const janela = this.janela();
    const registros = await this.repositorio.transacao(tenant, (tx) =>
      tx.listar<Registro>("cadastro_inicial_publico", empresa),
    );
    return {
      janela,
      registros: registros.sort((a, b) => b.dataEvidencia.localeCompare(a.dataEvidencia)),
      ativosNaJanela: registros.filter((r) => r.dataEvidencia >= janela.de && r.dataEvidencia <= janela.ate).length,
    };
  }
  async importar(tenant: string, empresa: string, bruto: EntradaCadastroInicial[], autor: string) {
    const itens = z.array(entradaCadastroInicial).min(1).max(200).parse(bruto),
      janela = this.janela();
    const chaves = itens.map((i) =>
      createHash("sha256")
        .update(JSON.stringify([empresa, i.fonteUrl, i.idExterno]))
        .digest("hex"),
    );
    if (new Set(chaves).size !== chaves.length) throw Error("O lote repete identificadores da mesma fonte.");
    if (itens.some((i) => i.dataEvidencia < janela.de || i.dataEvidencia > janela.ate))
      throw Error("Evidência fora dos últimos 60 meses.");
    const registradoEm = this.agora().toISOString();
    return this.repositorio.transacao(tenant, async (tx) => {
      let novos = 0,
        atualizados = 0;
      for (const [indice, entrada] of itens.entries()) {
        const id = chaves[indice]!,
          anterior = await tx.obter<Registro>("cadastro_inicial_publico", id, empresa);
        if (anterior && JSON.stringify(anterior.historico.at(-1)?.entrada) === JSON.stringify(entrada)) continue;
        const historico = [...(anterior?.historico ?? []), { registradoEm, autor, entrada }];
        await tx.salvar<Registro>("cadastro_inicial_publico", id, empresa, {
          ...entrada,
          id,
          empresaId: empresa,
          situacao: "a_confirmar",
          clienteDoGrupo: false,
          consentimentoMarketing: "nao_comprovado",
          autor,
          atualizadoEm: registradoEm,
          historico,
        });
        if (anterior) atualizados++;
        else novos++;
      }
      return { novos, atualizados, total: itens.length };
    });
  }
}
