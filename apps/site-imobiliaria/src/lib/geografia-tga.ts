/**
 * Coordenadas de referência de bairros de Tangará da Serra (MT), ainda sem comprovação de fonte por ponto.
 * Não representam limites oficiais nem a localização exata de imóveis.
 * Utilizado para cálculo de raio de captação (1 a 5 km) e mapas interativos com Leaflet.
 */

export interface BairroCoordenada {
  nome: string;
  lat: number;
  lng: number;
  zona?: "Norte" | "Sul" | "Leste" | "Oeste" | "Central" | "Expansão";
}

/** Coordenadas dos principais bairros de Tangará da Serra - MT */
export const BAIRROS_TANGARA_DA_SERRA: BairroCoordenada[] = [
  { nome: "Centro", lat: -14.619706, lng: -57.487543, zona: "Central" },
  { nome: "Jardim Tanaka", lat: -14.611104, lng: -57.490422, zona: "Norte" },
  { nome: "Parque do Bosque", lat: -14.61452, lng: -57.48512, zona: "Central" },
  { nome: "Jardim Itália", lat: -14.61895, lng: -57.47864, zona: "Leste" },
  { nome: "Tarumã", lat: -14.601298, lng: -57.498642, zona: "Norte" },
  { nome: "Jardim Tarumã", lat: -14.601298, lng: -57.498642, zona: "Norte" },
  { nome: "Vila Alta", lat: -14.62841, lng: -57.48123, zona: "Sul" },
  { nome: "Vila Alta III", lat: -14.6312, lng: -57.4795, zona: "Sul" },
  { nome: "Reserva do Parque", lat: -14.6118, lng: -57.4765, zona: "Leste" },
  { nome: "Jardim Europa", lat: -14.606884, lng: -57.475023, zona: "Norte" },
  { nome: "Jardim Buritis", lat: -14.60487, lng: -57.514096, zona: "Oeste" },
  { nome: "Jardim Buritis II", lat: -14.6065, lng: -57.5182, zona: "Oeste" },
  { nome: "Jardim Acapulco", lat: -14.6223, lng: -57.5125, zona: "Oeste" },
  { nome: "Jardim Morada do Sol", lat: -14.619329, lng: -57.517492, zona: "Oeste" },
  { nome: "Parque Mansões", lat: -14.61127, lng: -57.495462, zona: "Norte" },
  { nome: "Jardim Horizonte", lat: -14.603196, lng: -57.485649, zona: "Norte" },
  { nome: "Jardim Dona Júlia", lat: -14.606716, lng: -57.50506, zona: "Norte" },
  { nome: "Jardim Santa Lúcia", lat: -14.618155, lng: -57.502779, zona: "Oeste" },
  { nome: "Parque Tangará", lat: -14.624056, lng: -57.507734, zona: "Oeste" },
  { nome: "Jardim Shangri-lá", lat: -14.632321, lng: -57.482226, zona: "Sul" },
  { nome: "Jardim Rio Preto", lat: -14.631689, lng: -57.49157, zona: "Sul" },
  { nome: "Jardim dos Ipês", lat: -14.640225, lng: -57.471654, zona: "Sul" },
  { nome: "Jardim Cidade Alta", lat: -14.634157, lng: -57.500717, zona: "Sul" },
  { nome: "Jardim Esmeralda", lat: -14.641159, lng: -57.521331, zona: "Sul" },
  { nome: "Parque Figueira", lat: -14.646376, lng: -57.512331, zona: "Sul" },
  { nome: "Jardim São Paulo", lat: -14.592151, lng: -57.483909, zona: "Norte" },
  { nome: "Jardim Goiás", lat: -14.624591, lng: -57.475803, zona: "Leste" },
  { nome: "Jardim Floriza", lat: -14.614969, lng: -57.475358, zona: "Leste" },
  { nome: "Jardim Aeroporto", lat: -14.65563, lng: -57.445938, zona: "Expansão" },
  { nome: "Barcelona", lat: -14.625, lng: -57.489, zona: "Central" },
  { nome: "Tangará II", lat: -14.618, lng: -57.505, zona: "Oeste" },
];

/** Ponto central de Tangará da Serra */
export const CENTRO_TANGARA: [number, number] = [-14.62, -57.49];

/** Fórmula de Haversine para cálculo de distância em quilômetros entre duas coordenadas */
export function calcularDistanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Raio da Terra em km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/** Obtém a coordenada de um bairro pelo nome ou normalização */
export function obterCoordenadaBairro(nome: string): BairroCoordenada | undefined {
  if (!nome) return undefined;
  const normalizado = nome.toLowerCase().trim();
  return (
    BAIRROS_TANGARA_DA_SERRA.find((b) => b.nome.toLowerCase() === normalizado) ||
    BAIRROS_TANGARA_DA_SERRA.find(
      (b) => normalizado.includes(b.nome.toLowerCase()) || b.nome.toLowerCase().includes(normalizado),
    )
  );
}

/** Retorna todos os bairros dentro de um raio de N km a partir de um bairro de origem */
export function obterBairrosNoRaio(
  bairroOrigem: string,
  raioKm: number,
): { bairro: BairroCoordenada; distanciaKm: number }[] {
  const origem = obterCoordenadaBairro(bairroOrigem) || {
    nome: bairroOrigem,
    lat: CENTRO_TANGARA[0],
    lng: CENTRO_TANGARA[1],
  };
  return BAIRROS_TANGARA_DA_SERRA.map((b) => ({
    bairro: b,
    distanciaKm: calcularDistanciaKm(origem.lat, origem.lng, b.lat, b.lng),
  }))
    .filter((item) => item.distanciaKm <= raioKm)
    .sort((a, b) => a.distanciaKm - b.distanciaKm);
}
