import type { ContextoPlataforma } from "./trpc.ts";

export const NOME_SERVICO_DOSSIE_CAPTACAO = "documentos.dossie-captacao";
/** Contrato restrito: sem dados bancários, saúde ou conteúdo dos arquivos. */
export interface OrigemCaptacaoDossie {
  fichaId: string;
  versao: number;
  empresaId: string;
  pessoaId: string;
  jornada: "captacao_venda" | "captacao_locacao";
  titulo: string;
  proprietario: { nome: string; cpf: string; rg: string; profissao: string; telefone: string; endereco: string };
  imovel: {
    codigoImovel: string;
    endereco: string;
    areaTerreno?: number;
    areaConstruida?: number;
    descricao: string;
    ucEnergia: string;
    ucAgua: string;
  };
  valorPretendido?: number;
  comissaoPct?: number;
  administracaoPct?: number;
  primeiroAluguelPct?: number;
  renovacaoPct?: number;
}
export interface ServicoDossieCaptacao {
  abrir(
    ctx: ContextoPlataforma,
    origem: OrigemCaptacaoDossie,
  ): Promise<{ id: string; criado: boolean; versaoOrigemDivergente: boolean }>;
}
