/** Conversão da exportação autorizada da Gestão de Terceiros. Nunca atribui consentimento comercial. */
import { cpfValido, type EntradaRegistro, entradaRegistro } from "@plataforma/mod-pessoas";

export interface LinhaUisa {
  colunas: string[];
  valores: string[];
  empresaId: string;
}

export function prepararColaboradorUisa({ colunas, valores, empresaId }: LinhaUisa): {
  entrada: EntradaRegistro;
  operacional: { colunas: string[]; valores: string[] };
  pendencias: string[];
} {
  if (colunas.length !== valores.length) throw new Error("Layout incompleto na origem.");
  const campo = (nome: string, obrigatorio = false): string => {
    const indices = colunas.flatMap((c, i) => (c === nome ? [i] : []));
    if (indices.length > 1) throw new Error(`Coluna ${nome} ambígua.`);
    if (!indices.length && obrigatorio) throw new Error(`Coluna ${nome} ausente.`);
    return (indices.length ? valores[indices[0]!]! : "").trim();
  };
  const id = campo("ID Colaborador", true);
  const nome = campo("Colaborador", true);
  const cpf = campo("CPF", true).replace(/\D/g, "");
  if (!id) throw new Error("ID de origem ausente.");
  if (!/\p{L}/u.test(nome)) throw new Error("Nome sem identificação na origem.");
  if (!cpfValido(cpf)) throw new Error("CPF inválido na origem.");
  let nascimento: string | undefined;
  const bruto = campo("Col Data Nascimento");
  if (bruto) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})(?: \d{2}:\d{2}:\d{2})?$/.exec(bruto);
    if (!m) throw new Error("Nascimento inválido na origem.");
    nascimento = `${m[3]}-${m[2]}-${m[1]}`;
    const data = new Date(`${nascimento}T00:00:00Z`);
    if (!Number.isFinite(data.getTime()) || data.toISOString().slice(0, 10) !== nascimento)
      throw new Error("Nascimento inválido na origem.");
  }
  const estado = campo("Estado").toUpperCase();
  const uf = estado === "MATO GROSSO" ? "MT" : estado;
  if (uf && !/^[A-Z]{2}$/.test(uf)) throw new Error("UF inválida na origem.");
  const numero = campo("Col Numero");
  const numeroLongo = numero.length > 20;
  const endereco = Object.fromEntries(
    Object.entries({
      logradouro: campo("Col Endereco"),
      numero: numeroLongo ? "" : numero,
      complemento: numeroLongo ? numero : "",
      bairro: campo("Col Bairro"),
      cidade: campo("Cidade"),
      uf,
      cep: campo("Col Cep"),
    }).filter(([, valor]) => valor !== ""),
  );
  const entrada = entradaRegistro.parse({
    empresaId,
    empresaTipo: "outra",
    empresaNome: "uisa Biorrefinaria (Gestão de Terceiros)",
    sistema: "uisa_gt",
    idExterno: id,
    tipo: "PF",
    nome,
    documento: cpf,
    nascimento,
    endereco: Object.keys(endereco).length ? endereco : undefined,
    emails: [],
    telefones: [],
    vinculos: [],
    consentimentos: [],
    verificados: [],
  });
  // Não converter para objeto: a exportação possui dois campos diferentes chamados Empresa.
  return {
    entrada,
    operacional: { colunas: [...colunas], valores: [...valores] },
    pendencias: numeroLongo ? ["endereco.numero_longo_preservado_no_complemento"] : [],
  };
}
