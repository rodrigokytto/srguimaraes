import type { ContextoPlataforma } from "./trpc.ts";
export const NOME_SERVICO_ASSINATURA_CAPTACAO = "documentos.assinatura-captacao";
export interface OrigemAssinaturaCaptacao {
  fichaId: string;
  versao: number;
  empresaId: string;
  pessoaId: string;
}
export interface ResumoAssinaturaCaptacao {
  id: string;
  codigo: string;
  estado: string;
  versao: number;
  pdfPronto: boolean;
  finalizacaoPendente: boolean;
  expiraEm: string;
  signatarios: { id: string; nome: string; estado: string; canal: "email" | "presencial" }[];
}
/** Somente o servidor do CRM produz o texto; o navegador escolhe o canal, não o contrato. */
export interface ServicoAssinaturaCaptacao {
  listar(
    ctx: ContextoPlataforma,
    origem: Omit<OrigemAssinaturaCaptacao, "versao"> & { aliasesPessoa?: readonly string[] },
  ): Promise<ResumoAssinaturaCaptacao[]>;
  criar(
    ctx: ContextoPlataforma,
    entrada: {
      origem: OrigemAssinaturaCaptacao;
      empresaNome: string;
      titulo: string;
      texto: string;
      signatarios: { nome: string; cpf: string; papel: string; canal: "email" | "presencial"; email?: string | null }[];
    },
  ): Promise<{ id: string; links: { nome: string; link: string }[] }>;
}
