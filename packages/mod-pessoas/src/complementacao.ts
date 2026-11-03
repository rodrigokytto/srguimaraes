import { normalizarDocumento } from "./documentos.ts";
import { normalizarCep } from "./endereco.ts";
import { limparTexto } from "./texto.ts";
import type { Pessoa360, RegistroFonte } from "./tipos.ts";

export const CAMPOS_COMPLEMENTACAO = [
  { campo: "documento", rotulo: "Documento válido", fonte: "Titular ou sistema operacional autorizado" },
  { campo: "nascimento", rotulo: "Data de nascimento", fonte: "Titular ou sistema operacional autorizado" },
  { campo: "telefone", rotulo: "Telefone", fonte: "Contato confirmado pelo titular" },
  { campo: "email", rotulo: "E-mail", fonte: "Contato confirmado pelo titular" },
  { campo: "logradouro", rotulo: "Logradouro", fonte: "Titular ou sistema operacional autorizado" },
  { campo: "bairro", rotulo: "Bairro", fonte: "Titular ou sistema operacional autorizado" },
  { campo: "municipio", rotulo: "Município e UF", fonte: "IBGE e confirmação do titular" },
  { campo: "cep", rotulo: "CEP com formato válido", fonte: "Titular ou sistema operacional autorizado" },
] as const;
type Campo = (typeof CAMPOS_COMPLEMENTACAO)[number]["campo"];
export interface MunicipioReferencia {
  id: number;
  nome: string;
  uf: "MT";
}
export interface CatalogoMunicipios {
  municipios: MunicipioReferencia[];
  coletadoEm: string;
  url: string;
}
export type FonteMunicipios = () => Promise<CatalogoMunicipios>;

const preenchido = (v: string | null | undefined) => !!v?.trim();
const uf = (v?: string) => (limparTexto(v ?? "") === "mato grosso" ? "MT" : v?.trim().toUpperCase());

/** Só avalia a presença nos cadastros existentes. Presença não significa documento/contato verificado. */
export function diagnosticarComplementacao(pessoa: Pessoa360, fontes: RegistroFonte[]) {
  if (pessoa.status !== "ativa") return { ausentes: [] as Campo[], conflitos: [] as Campo[], operacionalUisa: false };
  const registros = fontes.filter((r) => r.pessoaId === pessoa.id && !r.anonimizadoEm);
  const presenca: Record<Campo, boolean> = {
    documento: registros.some((r) => !!normalizarDocumento(r.documento ?? "")),
    nascimento: registros.some((r) => preenchido(r.nascimento)),
    telefone: registros.some((r) => r.telefones.some(preenchido)),
    email: registros.some((r) => r.emails.some(preenchido)),
    logradouro: registros.some((r) => preenchido(r.endereco?.logradouro)),
    bairro: registros.some((r) => preenchido(r.endereco?.bairro)),
    municipio: registros.some((r) => preenchido(r.endereco?.cidade) && /^[A-Z]{2}$/.test(uf(r.endereco?.uf) ?? "")),
    cep: registros.some((r) => !!normalizarCep(r.endereco?.cep)),
  };
  const ausentes = CAMPOS_COMPLEMENTACAO.filter((c) => c.campo !== "nascimento" || pessoa.tipo === "PF")
    .filter((c) => !presenca[c.campo])
    .map((c) => c.campo);
  const conflitos: Campo[] = [];
  for (const campo of ["documento", "nascimento"] as const) {
    if (campo === "nascimento" && pessoa.tipo !== "PF") continue;
    const valores = new Set(registros.map((r) => r[campo]).filter(preenchido));
    if (valores.size > 1) conflitos.push(campo);
  }
  return { ausentes, conflitos, operacionalUisa: registros.some((r) => r.sistema === "uisa_gt") };
}

/** Referência geográfica pública, nunca comprovação da residência nem correção automática. */
export function sugerirMunicipios(registros: RegistroFonte[], municipios: MunicipioReferencia[]) {
  const porNome = new Map<string, MunicipioReferencia[]>();
  for (const m of municipios) {
    if (m.uf !== "MT") continue;
    const chave = limparTexto(m.nome);
    porNome.set(chave, [...(porNome.get(chave) ?? []), m]);
  }
  return registros
    .filter((r) => !r.anonimizadoEm)
    .flatMap((r) => {
      if (uf(r.endereco?.uf) !== "MT" || !preenchido(r.endereco?.cidade)) return [];
      const correspondencias = porNome.get(limparTexto(r.endereco!.cidade!)) ?? [];
      if (correspondencias.length !== 1) return [];
      const m = correspondencias[0]!;
      return [
        {
          registroId: r.id,
          municipioId: m.id,
          municipio: m.nome,
          uf: m.uf,
          fonte: "IBGE" as const,
          exigeConfirmacao: true as const,
        },
      ];
    });
}
