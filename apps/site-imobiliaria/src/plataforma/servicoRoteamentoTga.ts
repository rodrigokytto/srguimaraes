/**
 * Serviço de Roteamento Viário Real e Otimização Logística para Tangará da Serra / MT
 * Utiliza o motor OSRM (Open Source Routing Machine) sobre a malha oficial do OpenStreetMap
 * para calcular trajetos pelas ruas e avenidas reais, respeitando sentido de vias e velocidades urbanas.
 */

export interface CoordenadaTGA {
  lat: number;
  lng: number;
}

export interface ResultadoRotaViaria {
  pontosViarios: [number, number][]; // [lat, lng] para Polyline do Leaflet
  distanciaKm: number;
  tempoMinutos: number;
  tipo: "osrm_malha_urbana" | "malha_grid_tga";
  resumoVias?: string;
}

export interface ResultadoOtimizacaoTSP<T> {
  itensOrdenados: T[];
  pontosViarios: [number, number][];
  distanciaTotalKm: number;
  tempoTotalMinutos: number;
  tipo: "osrm_trip_otimo" | "heuristica_vizinho_proximo";
}

// Principais eixos viários de Tangará da Serra para roteamento de fallback
const EIXOS_URBANOS_TGA = {
  avBrasil: { lat: -14.6208, lng: -57.4905 },
  avTancredoNeves: { lat: -14.6235, lng: -57.4882 },
  mt480: { lat: -14.615, lng: -57.478 },
  avIsmaelJose: { lat: -14.632, lng: -57.498 },
};

/**
 * Traça a rota viária real pelas ruas de Tangará da Serra
 */
export async function buscarRotaViariaOsrm(pontos: CoordenadaTGA[], timeoutMs = 6000): Promise<ResultadoRotaViaria> {
  if (pontos.length < 2) {
    return {
      pontosViarios: pontos.map((p) => [p.lat, p.lng]),
      distanciaKm: 0,
      tempoMinutos: 0,
      tipo: "osrm_malha_urbana",
    };
  }

  // Monta a string de coordenadas no padrão OSRM: lng1,lat1;lng2,lat2;...
  const coordsStr = pontos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson&steps=false`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.code === "Ok" && data?.routes?.[0]?.geometry?.coordinates?.length) {
        const rota = data.routes[0];
        // OSRM retorna GeoJSON [lng, lat]; Leaflet requer [lat, lng]
        const pontosViarios: [number, number][] = rota.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
        const distKm = Math.round((rota.distance / 1000) * 10) / 10;
        const durMin = Math.max(1, Math.round(rota.duration / 60));

        return {
          pontosViarios,
          distanciaKm: distKm,
          tempoMinutos: durMin,
          tipo: "osrm_malha_urbana",
          resumoVias: "Traçado oficial pelas ruas de Tangará da Serra via OSRM",
        };
      }
    }
  } catch (err) {
    console.warn("[Roteamento TGA] Falha ao consultar OSRM, aplicando malha ortogonal urbana:", err);
  }

  // Fallback: traçado Manhattan pelas quadras urbanas de Tangará da Serra
  return gerarMalhaGridUrbanoTga(pontos);
}

/**
 * Resolve o problema do caixeiro viajante (TSP), encontrando a ordem de paradas que
 * resulta no MENOR TEMPO e MENOR DISTÂNCIA total pelas ruas da cidade.
 */
export async function otimizarOrdemViariaMaisRapida<T extends { coordenadas?: CoordenadaTGA }>(
  pontoPartida: CoordenadaTGA,
  itens: T[],
  timeoutMs = 7000,
): Promise<ResultadoOtimizacaoTSP<T>> {
  if (itens.length <= 1) {
    const rota = await buscarRotaViariaOsrm([
      pontoPartida,
      ...(itens[0]?.coordenadas ? [itens[0].coordenadas] : []),
      pontoPartida,
    ]);
    return {
      itensOrdenados: itens,
      pontosViarios: rota.pontosViarios,
      distanciaTotalKm: rota.distanciaKm,
      tempoTotalMinutos: rota.tempoMinutos,
      tipo: "osrm_trip_otimo",
    };
  }

  // Monta lista completa de coordenadas: ponto inicial + imóveis
  const listaPontos = [pontoPartida, ...itens.map((it) => it.coordenadas || EIXOS_URBANOS_TGA.avBrasil)];
  const coordsStr = listaPontos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  const url = `https://router.project-osrm.org/trip/v1/driving/${coordsStr}?roundtrip=true&source=first&overview=full&geometries=geojson`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.code === "Ok" && data?.trips?.[0]?.geometry?.coordinates?.length) {
        const trip = data.trips[0];
        const waypoints: Array<{ waypoint_index: number; trips_index: number }> = data.waypoints || [];

        // Identifica a ordem ótima das paradas (excluindo o ponto 0 de partida)
        // Ordena os waypoints pelo trips_index (ordem de visitação na viagem)
        const waypointsOrdenados = [...waypoints]
          .filter((w) => w.waypoint_index > 0)
          .sort((a, b) => a.trips_index - b.trips_index);

        const itensReordenados: T[] = [];
        for (const wp of waypointsOrdenados) {
          const idxItem = wp.waypoint_index - 1;
          if (itens[idxItem]) {
            itensReordenados.push(itens[idxItem]!);
          }
        }

        // Se algum item ficou de fora, adiciona ao final
        for (const it of itens) {
          if (!itensReordenados.includes(it)) {
            itensReordenados.push(it);
          }
        }

        const pontosViarios: [number, number][] = trip.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
        const distTotalKm = Math.round((trip.distance / 1000) * 10) / 10;
        const durTotalMin = Math.max(1, Math.round(trip.duration / 60));

        return {
          itensOrdenados: itensReordenados,
          pontosViarios,
          distanciaTotalKm: distTotalKm,
          tempoTotalMinutos: durTotalMin,
          tipo: "osrm_trip_otimo",
        };
      }
    }
  } catch (err) {
    console.warn("[Roteamento TGA] OSRM Trip indisponível, usando heurística de vizinho mais próximo:", err);
  }

  // Fallback: heurística de vizinho mais próximo pelas vias
  return otimizarVizinhoMaisProximo(pontoPartida, itens);
}

/**
 * Fallback: Gera pontos intermediários nas esquinas do grid de Tangará da Serra
 * para que a linha siga o asfalto das quadras ortogonais em vez de cortar prédios em diagonal.
 */
function gerarMalhaGridUrbanoTga(pontos: CoordenadaTGA[]): ResultadoRotaViaria {
  const pontosViarios: [number, number][] = [];
  let distKmAcum = 0;

  for (let i = 0; i < pontos.length - 1; i++) {
    const p1 = pontos[i]!;
    const p2 = pontos[i + 1]!;

    pontosViarios.push([p1.lat, p1.lng]);
    // Esquina intermediária (acompanhando avenidas Norte-Sul e Leste-Oeste de Tangará)
    const esquinaLat = p2.lat;
    const esquinaLng = p1.lng;
    pontosViarios.push([esquinaLat, esquinaLng]);

    // Distância Manhattan estimada
    const dLatKm = Math.abs(p2.lat - p1.lat) * 111.32;
    const dLngKm = Math.abs(p2.lng - p1.lng) * 111.32 * Math.cos((p1.lat * Math.PI) / 180);
    distKmAcum += dLatKm + dLngKm;
  }

  const ult = pontos[pontos.length - 1]!;
  pontosViarios.push([ult.lat, ult.lng]);

  const distFinalKm = Math.round(distKmAcum * 10) / 10;
  // Tempo médio a 30 km/h no trânsito de Tangará da Serra
  const tempoMin = Math.max(1, Math.round((distFinalKm / 30) * 60));

  return {
    pontosViarios,
    distanciaKm: distFinalKm,
    tempoMinutos: tempoMin,
    tipo: "malha_grid_tga",
    resumoVias: "Malha em grade ortogonal de Tangará da Serra (Av. Brasil e transversais)",
  };
}

/**
 * Fallback heurístico: Vizinho mais próximo para reordenação
 */
async function otimizarVizinhoMaisProximo<T extends { coordenadas?: CoordenadaTGA }>(
  pontoPartida: CoordenadaTGA,
  itens: T[],
): Promise<ResultadoOtimizacaoTSP<T>> {
  const naoVisitados = [...itens];
  const ordenados: T[] = [];
  let atualCoord = pontoPartida;

  while (naoVisitados.length > 0) {
    let menorDist = Infinity;
    let melhorIndice = 0;

    for (let i = 0; i < naoVisitados.length; i++) {
      const cand = naoVisitados[i]!.coordenadas || EIXOS_URBANOS_TGA.avBrasil;
      const d = Math.abs(cand.lat - atualCoord.lat) + Math.abs(cand.lng - atualCoord.lng);
      if (d < menorDist) {
        menorDist = d;
        melhorIndice = i;
      }
    }

    const escolhido = naoVisitados.splice(melhorIndice, 1)[0]!;
    ordenados.push(escolhido);
    atualCoord = escolhido.coordenadas || atualCoord;
  }

  const rota = await buscarRotaViariaOsrm([
    pontoPartida,
    ...ordenados.map((it) => it.coordenadas || pontoPartida),
    pontoPartida,
  ]);

  return {
    itensOrdenados: ordenados,
    pontosViarios: rota.pontosViarios,
    distanciaTotalKm: rota.distanciaKm,
    tempoTotalMinutos: rota.tempoMinutos,
    tipo: "heuristica_vizinho_proximo",
  };
}
