export interface MaloteInput {
  id?: string;
  lojaId?: string | null;
  numeroLacre: string;
  transportadora?: string;
  valorCedulas: number;
  valorMoedas: number;
  responsavel: string;
}

export interface MaloteRegistro extends MaloteInput {
  id: string;
  tenantId: string;
  empresaId: string;
  valorTotal: number;
  status: "aberto" | "em_custodia" | "depositado" | "conferido";
  depositadoEm?: string | null;
  contaBancariaId?: string | null;
  criadoEm: string;
}

export function validarMalote(input: MaloteInput): { valido: boolean; erro?: string; total: number } {
  if (!input.numeroLacre || input.numeroLacre.trim().length < 3) {
    return { valido: false, erro: "Número de lacre do malote é obrigatório.", total: 0 };
  }
  const cedulas = Number(input.valorCedulas) || 0;
  const moedas = Number(input.valorMoedas) || 0;
  if (cedulas < 0 || moedas < 0) {
    return { valido: false, erro: "Valores não podem ser negativos.", total: 0 };
  }
  const total = Math.round((cedulas + moedas) * 100) / 100;
  if (total <= 0) {
    return { valido: false, erro: "O valor total do malote deve ser maior que zero.", total: 0 };
  }
  if (!input.responsavel || input.responsavel.trim().length < 2) {
    return { valido: false, erro: "Nome do responsável pela sangria/lacre é obrigatório.", total: 0 };
  }
  return { valido: true, total };
}
