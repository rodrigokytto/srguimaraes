import type { Projeto } from "./estudio";

export const PROJETOS_OFICIAIS_MAP: Record<string, { video: string; id: string; nome: string }> = {
  "fab1a000-0001-4000-8000-000000000001": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "residencial-fabiano": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "1e09a57e-0002-4000-8000-000000000002": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "1e0a57e1-0002-4000-8000-000000000002": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "residencial-leo-pastel": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "9a781c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "fa741c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "9a7b1c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "residencial-patricia": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "0666c51c-d250-45c9-a014-9779da17ac01": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "f1a10000-0004-4000-8000-000000000004": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "f1a10004-0004-4000-8000-000000000004": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "sobrado-contemporaneo": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    nome: "Residencial Léo Pastel (09b0b0f3)",
  },
  "79658124-290b-4d26-9dee-2de6f5728514": {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  "casa-parque-do-bosque-ca2235": {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  ca2235: {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  "c2660000-0001-4000-8000-000000002660": {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  "casa-reserva-do-parque-ca2660": {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  ca2660: {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  "c2648000-0002-4000-8000-000000002648": {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  "casa-jardim-italia-ca2648": {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  ca2648: {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  "c2644000-0003-4000-8000-000000002644": {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  "casa-jardim-tanaka-ca2644": {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  ca2644: {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  "c2623000-0004-4000-8000-000000002623": {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
  "casa-parque-do-bosque-ca2623": {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
  ca2623: {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
};

/** Referência oficial só pode ser associada ao identificador confirmado, nunca ao título. */
export function identificarVideoAutomatico(projeto: Projeto | null, idOuSlug: string | null): string | null {
  if (!idOuSlug) return null;
  const item = PROJETOS_OFICIAIS_MAP[idOuSlug];
  if (!item || (projeto && projeto.id !== item.id && projeto.id !== idOuSlug)) return null;
  if (projeto?.render?.arquivo && projeto.render.arquivo !== item.video.split("/").at(-1)) return null;
  return item.video;
}
