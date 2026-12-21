export interface ParametrosGeracaoPranchas {
  idProjeto: string;
  nomeProjeto: string;
  areaConstruidaM2: number;
  areaTerrenoM2?: number;
  padraoConstrucao?: string;
  cidadeDestino?: string;
  ufDestino?: string;
  responsavelTecnico?: string;
  artRrtNumero?: string;
  ambientes?: Array<{ nome: string; areaM2: number }>;
  numeroPavimentos?: number;
  marcaAco?: string;
  marcaCimento?: string;
  marcaTubos?: string;
  marcaLoucas?: string;
  marcaPisos?: string;
  marcaTintas?: string;
  marcaEletrica?: string;
}

export interface AmbienteDefinido {
  nome: string;
  areaM2: number;
  tipo: "seco" | "molhado";
  x: number;
  y: number;
  w: number;
  h: number;
}
