export interface EvidenciaPecaProjeto {
  codigo: string;
  arquivo: string;
  pagina?: number;
  leitura: string;
  origem?: "quadro-conferido";
}

export type SeletorCorrespondenciaIa = (pedido: string, timeoutMs: number) => Promise<string | null>;
