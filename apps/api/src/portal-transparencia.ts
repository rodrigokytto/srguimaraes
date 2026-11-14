/**
 * Cliente HTTP da API de dados do Portal da Transparência (CGU): PEP, CEIS, CNEP e CEAF por CPF.
 *
 * - Chave gratuita, emitida por cadastro com conta gov.br em portaldatransparencia.gov.br/api-de-dados, enviada no
 *   cabeçalho `chave-api-dados`. Fica no Secret Manager (PORTAL_TRANSPARENCIA_CHAVE); sem ela a fonte não é ligada.
 * - Limite da CGU: 90 requisições por minuto de dia (400 de madrugada). Cada consulta faz de 4 a poucas chamadas.
 * - Datas da API vêm como DD/MM/AAAA e são guardadas como AAAA-MM-DD. Nada de CPF em log.
 */
import type { ClientePortalTransparencia, RegistroPep, RegistroSancao } from "@plataforma/mod-credito";

const BASE = "https://api.portaldatransparencia.gov.br/api-de-dados";
const PAGINAS_MAX = 5;

export interface ConfigPortalTransparencia {
  chave: string;
  base?: string;
  prazoMs?: number;
}

/** "31/12/2024" ou "2024-12-31…" → "2024-12-31"; vazio ou "Sem informação" → null. */
export function dataIso(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const br = v.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = v.match(/^(\d{4}-\d{2}-\d{2})/);
  return iso ? iso[1]! : null;
}
/** Texto de um campo que a API às vezes manda como string e às vezes como objeto (descricaoResumida, nome…). */
export function texto(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["descricaoResumida", "descricaoPortal", "descricao", "nome", "sigla"])
      if (typeof o[k] === "string" && (o[k] as string).trim()) return (o[k] as string).trim();
  }
  return "";
}

export function criarClientePortalTransparencia(
  c: ConfigPortalTransparencia,
  requisitar: typeof fetch = fetch,
): ClientePortalTransparencia {
  if (!c.chave) throw new Error("Portal da Transparência exige PORTAL_TRANSPARENCIA_CHAVE.");
  const base = c.base ?? BASE;
  const prazo = c.prazoMs ?? 15_000;

  async function todas(caminho: string, parametros: Record<string, string>) {
    const itens: Record<string, unknown>[] = [];
    for (let pagina = 1; pagina <= PAGINAS_MAX; pagina++) {
      const q = new URLSearchParams({ ...parametros, pagina: String(pagina) });
      const r = await requisitar(`${base}${caminho}?${q}`, {
        headers: { "chave-api-dados": c.chave, Accept: "application/json" },
        signal: AbortSignal.timeout(prazo),
      });
      if (r.status === 401 || r.status === 403)
        throw new Error("Portal da Transparência recusou a chave. Confira PORTAL_TRANSPARENCIA_CHAVE.");
      if (r.status === 429)
        throw new Error("Limite de consultas do Portal da Transparência atingido. Tente em 1 minuto.");
      if (!r.ok) throw new Error(`Portal da Transparência indisponível (HTTP ${r.status}).`);
      const lote = (await r.json()) as unknown;
      if (!Array.isArray(lote)) throw new Error("Resposta inesperada do Portal da Transparência.");
      itens.push(...(lote as Record<string, unknown>[]));
      if (lote.length < 15) break;
    }
    return itens;
  }
  const doCpf = (cpf: string) => (x: Record<string, unknown>) => {
    // As bases filtram pelo CPF, mas a CEAF e a PEP às vezes devolvem o CPF mascarado: aceita quando os dígitos
    // visíveis batem com o CPF consultado.
    const v = String(
      x.cpf ?? x.cpfFormatado ?? (x.sancionado as Record<string, unknown> | undefined)?.codigoFormatado ?? "",
    );
    const d = v.replace(/\D/g, "");
    if (!d) return true;
    if (d.length === 11) return d === cpf;
    return cpf.includes(d);
  };

  return {
    async pep(cpf) {
      const itens = (await todas("/peps", { cpf })).filter(doCpf(cpf));
      return itens.map(
        (x): RegistroPep => ({
          funcao: texto(x.descricao_funcao) || texto(x.sigla_funcao) || "Função pública",
          orgao: texto(x.nome_orgao),
          inicioExercicio: dataIso(x.dt_inicio_exercicio),
          fimExercicio: dataIso(x.dt_fim_exercicio),
          fimCarencia: dataIso(x.dt_fim_carencia),
        }),
      );
    },
    async sancoes(cpf) {
      const [ceis, cnep, ceaf] = await Promise.all([
        todas("/ceis", { codigoSancionado: cpf }),
        todas("/cnep", { codigoSancionado: cpf }),
        todas("/ceaf", { cpfSancionado: cpf }),
      ]);
      const sancao =
        (cadastro: RegistroSancao["cadastro"]) =>
        (x: Record<string, unknown>): RegistroSancao => ({
          cadastro,
          tipo: texto(x.tipoSancao) || texto(x.tipoPunicao) || texto(x.punicao) || "Sanção",
          orgao: texto(x.orgaoSancionador) || texto(x.orgaoLotacao),
          inicio: dataIso(x.dataInicioSancao ?? x.dataPublicacao),
          fim: dataIso(x.dataFimSancao),
        });
      return [
        ...ceis.filter(doCpf(cpf)).map(sancao("CEIS")),
        ...cnep.filter(doCpf(cpf)).map(sancao("CNEP")),
        ...ceaf.filter(doCpf(cpf)).map(sancao("CEAF")),
      ];
    },
  };
}

export function configPortalTransparenciaDoAmbiente(
  env: Record<string, string | undefined>,
): ConfigPortalTransparencia | null {
  const chave = env.PORTAL_TRANSPARENCIA_CHAVE?.trim();
  return chave ? { chave } : null;
}
