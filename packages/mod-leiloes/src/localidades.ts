import municipiosIbge from "../dados/municipios-ibge.json" with { type: "json" };
import type { Localidade } from "./tipos.ts";

/** Nome sem acento, em maiúsculas e com espaço simples: "Várzea Grande" → "VARZEA GRANDE". */
export function normalizarNome(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/['’\-.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Linha = [number, string, string, string, string, string, string, string];

/**
 * Municípios do IBGE (API de Localidades) com região, mesorregião, microrregião e regiões
 * intermediária e imediata. Arquivo gerado em dados/municipios-ibge.json.
 */
export class Localidades {
  private readonly porChave = new Map<string, Linha>();
  private readonly linhas: Linha[];
  readonly ufs: { uf: string; regiao: string }[];

  constructor(linhas: Linha[]) {
    this.linhas = linhas;
    const ufs = new Map<string, string>();
    for (const l of linhas) {
      if (!l[2]) continue;
      this.porChave.set(`${l[2]}|${normalizarNome(l[1])}`, l);
      ufs.set(l[2], l[3]);
    }
    this.ufs = [...ufs.entries()].map(([uf, regiao]) => ({ uf, regiao })).sort((a, b) => a.uf.localeCompare(b.uf));
  }

  /** Tabela embutida no pacote (o bundle do servidor leva o JSON junto). */
  static doArquivo(): Localidades {
    return new Localidades((municipiosIbge as unknown as { municipios: Linha[] }).municipios);
  }

  /** Grafias da fonte que não batem com o IBGE. O DF é um município só (Brasília) com regiões administrativas. */
  private static APELIDOS: Record<string, string> = {
    "MT|SANTO ANTONIO DO LEVERGER": "SANTO ANTONIO DE LEVERGER",
    "PA|SANTA ISABEL DO PARA": "SANTA IZABEL DO PARA",
    "PA|SAO LUIZ DO TAPAJOS": "ITAITUBA",
  };

  /** Municípios de uma UF (ou de todas), com as divisões regionais do IBGE. */
  municipios(uf?: string): Localidade[] {
    return this.linhas
      .filter((l) => !uf || l[2] === uf)
      .map((l) => ({
        codigoIbge: l[0],
        cidade: l[1],
        uf: l[2],
        regiao: l[3],
        mesorregiao: l[4],
        microrregiao: l[5],
        regiaoIntermediaria: l[6],
        regiaoImediata: l[7],
      }))
      .sort((a, b) => a.cidade.localeCompare(b.cidade, "pt-BR"));
  }

  achar(uf: string, cidade: string): Localidade {
    const u = uf.trim().toUpperCase();
    const nome = normalizarNome(cidade);
    const chave = `${u}|${nome}`;
    const l =
      this.porChave.get(chave) ??
      this.porChave.get(`${u}|${Localidades.APELIDOS[chave] ?? ""}`) ??
      (u === "DF" ? this.porChave.get("DF|BRASILIA") : undefined);
    if (!l) {
      return {
        codigoIbge: null,
        cidade: tituloCidade(cidade),
        uf: u,
        regiao: this.ufs.find((x) => x.uf === u)?.regiao ?? null,
        mesorregiao: null,
        microrregiao: null,
        regiaoIntermediaria: null,
        regiaoImediata: null,
      };
    }
    return {
      codigoIbge: l[0],
      cidade: l[1],
      uf: l[2],
      regiao: l[3],
      mesorregiao: l[4],
      microrregiao: l[5],
      regiaoIntermediaria: l[6],
      regiaoImediata: l[7],
    };
  }
}

/** "VARZEA GRANDE" → "Varzea Grande" (só para cidade que o IBGE não achou). */
function tituloCidade(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}
