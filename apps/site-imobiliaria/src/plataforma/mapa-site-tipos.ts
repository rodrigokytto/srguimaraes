import type { api } from "../lib/api";
export type DadosMapaSite = Awaited<ReturnType<typeof api.imobiliaria.admin.plataforma.mapaSite.query>>;
export type CamadaMapa =
  | "ofertas"
  | "buscas"
  | "semResultado"
  | "pedidos"
  | "novasPublicacoes"
  | "visualizacoesAcumuladas"
  | "precoVendaMediano"
  | "precoAluguelMediano"
  | "contratosConfirmados";
