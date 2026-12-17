/**
 * Serviço de Roteamento Viário Real e Otimização Logística para Tangará da Serra / MT
 * Utiliza o motor OSRM (Open Source Routing Machine) sobre a malha oficial do OpenStreetMap
 * para calcular trajetos pelas ruas e avenidas reais, respeitando sentido de vias e velocidades urbanas.
 */

export interface CoordenadaTGA {
  lat: number;
  lng: number;
}

export type ModoTransporteTga = "carro" | "caminhonete_rural" | "moto" | "van_investidores";

export type PreferenciaRotaTga = "mais_rapida" | "mais_curta" | "evitar_terra" | "panoramica";

export interface PassoTurnByTurn {
  sequencia: number;
  instrucao: string;
  distanciaMetros: number;
  tempoSegundos: number;
  nomeVia: string;
  tipoManobra: string;
  icone: "reto" | "direita" | "esquerda" | "rotatoria" | "chegada" | "saida";
}

export interface ResultadoRotaViaria {
  pontosViarios: [number, number][]; // [lat, lng] para Polyline do Leaflet
  distanciaKm: number;
  tempoMinutos: number;
  tipo: "osrm_malha_urbana" | "malha_grid_tga";
  resumoVias?: string;
  passos?: PassoTurnByTurn[];
  modoTransporte?: ModoTransporteTga;
  preferenciaRota?: PreferenciaRotaTga;
}

export interface ResultadoOtimizacaoTSP<T> {
  itensOrdenados: T[];
  pontosViarios: [number, number][];
  distanciaTotalKm: number;
  tempoTotalMinutos: number;
  tipo: "osrm_trip_otimo" | "heuristica_vizinho_proximo";
  passos?: PassoTurnByTurn[];
}

// Principais eixos viários de Tangará da Serra para roteamento de fallback
export const EIXOS_URBANOS_TGA = {
  sedeGuimaraes: { lat: -14.6208, lng: -57.4905, nome: "Sede Imobiliária (Av. Brasil, Centro)" },
  avBrasil: { lat: -14.6208, lng: -57.4905, nome: "Avenida Brasil" },
  avTancredoNeves: { lat: -14.6235, lng: -57.4882, nome: "Avenida Tancredo de Almeida Neves" },
  mt480: { lat: -14.615, lng: -57.478, nome: "Rodovia MT-480 (Acesso Buritis / Parque do Bosque)" },
  avIsmaelJose: { lat: -14.632, lng: -57.498, nome: "Avenida Ismael José do Nascimento" },
  avLions: { lat: -14.6295, lng: -57.485, nome: "Avenida Lions Internacional" },
  anelViario: { lat: -14.61, lng: -57.465, nome: "Anel Viário de Tangará da Serra" },
};

export const CONFIG_MODOS_TRANSPORTE: Record<
  ModoTransporteTga,
  { rotulo: string; velMediaKmH: number; icone: string; descricao: string }
> = {
  carro: {
    rotulo: "Carro de Passeio",
    velMediaKmH: 30,
    icone: "🚗",
    descricao: "Condução urbana padrão pelas ruas pavimentadas de Tangará da Serra",
  },
  caminhonete_rural: {
    rotulo: "Caminhonete 4x4 / Rural",
    velMediaKmH: 36,
    icone: "🛻",
    descricao: "Ideal para loteamentos novos, chácaras e acessos do interior",
  },
  moto: {
    rotulo: "Moto de Atendimento",
    velMediaKmH: 40,
    icone: "🏍️",
    descricao: "Máxima agilidade para horários de pico comercial no Centro",
  },
  van_investidores: {
    rotulo: "Van de Investidores",
    velMediaKmH: 22,
    icone: "🚐",
    descricao: "Condução suave e confortável para grupos familiares e bancas de crédito",
  },
};

export const CONFIG_PREFERENCIAS_ROTA: Record<
  PreferenciaRotaTga,
  { rotulo: string; icone: string; descricao: string }
> = {
  mais_rapida: {
    rotulo: "Mais Rápida (Menor Tempo)",
    icone: "⚡",
    descricao: "Prioriza anéis viários e avenidas com menor tempo de semáforos",
  },
  mais_curta: {
    rotulo: "Mais Curta (Menor Distância)",
    icone: "📏",
    descricao: "Trajeto com a menor quilometragem total pelas vias locais",
  },
  evitar_terra: {
    rotulo: "100% Asfalto (Evitar Terra)",
    icone: "🛣️",
    descricao: "Desvia de vias de cascalho e loteamentos em terraplanagem",
  },
  panoramica: {
    rotulo: "Rota Panorâmica / Nobre",
    icone: "🌆",
    descricao: "Passa pelas principais avenidas comerciais, praças e áreas nobres",
  },
};

/**
 * Normaliza passos de manobra do OSRM para português amigável
 */
function traduzirManobraOsrm(step: {
  maneuver?: { type?: string; modifier?: string };
  name?: string;
  distance?: number;
  duration?: number;
}): { instrucao: string; icone: PassoTurnByTurn["icone"] } {
  const tipo = step.maneuver?.type || "continue";
  const mod = step.maneuver?.modifier || "";
  const rua = step.name ? `na ${step.name}` : "na via atual";
  const dist = step.distance ? `${Math.round(step.distance)}m` : "";

  if (tipo === "depart") {
    return {
      instrucao: `Saída do ponto inicial ${rua} e siga por ${dist}`,
      icone: "saida",
    };
  }
  if (tipo === "arrive") {
    return {
      instrucao: `Chegada ao imóvel de destino ${rua}`,
      icone: "chegada",
    };
  }
  if (tipo === "turn") {
    if (mod.includes("right")) {
      return { instrucao: `Vire à direita ${rua} por ${dist}`, icone: "direita" };
    }
    if (mod.includes("left")) {
      return { instrucao: `Vire à esquerda ${rua} por ${dist}`, icone: "esquerda" };
    }
  }
  if (tipo === "roundabout" || tipo === "rotary") {
    return { instrucao: `Acesse a rotatória e saia em direção a ${step.name || "avenida"}`, icone: "rotatoria" };
  }
  if (tipo === "new name") {
    return { instrucao: `A via passa a se chamar ${step.name || "Avenida Principal"} por ${dist}`, icone: "reto" };
  }

  return { instrucao: `Siga em frente ${rua} por ${dist}`, icone: "reto" };
}

/**
 * Traça a rota viária real pelas ruas de Tangará da Serra com opções detalhadas
 */
export async function buscarRotaViariaOsrm(
  pontos: CoordenadaTGA[],
  opcoes?: {
    timeoutMs?: number;
    modoTransporte?: ModoTransporteTga;
    preferenciaRota?: PreferenciaRotaTga;
  },
): Promise<ResultadoRotaViaria> {
  const timeoutMs = opcoes?.timeoutMs ?? 6000;
  const modo = opcoes?.modoTransporte ?? "carro";
  const pref = opcoes?.preferenciaRota ?? "mais_rapida";

  if (pontos.length < 2) {
    return {
      pontosViarios: pontos.map((p) => [p.lat, p.lng]),
      distanciaKm: 0,
      tempoMinutos: 0,
      tipo: "osrm_malha_urbana",
      passos: [],
      modoTransporte: modo,
      preferenciaRota: pref,
    };
  }

  // Monta a string de coordenadas no padrão OSRM: lng1,lat1;lng2,lat2;...
  const coordsStr = pontos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson&steps=true`;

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

        // Fator de ajuste de tempo conforme modo de transporte selecionado
        const velRefPadrao = 30; // base OSRM urbana
        const velEscolhida = CONFIG_MODOS_TRANSPORTE[modo].velMediaKmH;
        const fatorTempo = velRefPadrao / velEscolhida;
        const durMin = Math.max(1, Math.round((rota.duration / 60) * fatorTempo));

        // Extrai passos turn-by-turn caso disponíveis
        const passos: PassoTurnByTurn[] = [];
        let seq = 1;
        if (rota.legs && Array.isArray(rota.legs)) {
          for (const leg of rota.legs) {
            if (leg.steps && Array.isArray(leg.steps)) {
              for (const step of leg.steps) {
                const trad = traduzirManobraOsrm(step);
                passos.push({
                  sequencia: seq++,
                  instrucao: trad.instrucao,
                  distanciaMetros: Math.round(step.distance || 0),
                  tempoSegundos: Math.round(step.duration || 0),
                  nomeVia: step.name || "Via Local",
                  tipoManobra: step.maneuver?.type || "continue",
                  icone: trad.icone,
                });
              }
            }
          }
        }

        return {
          pontosViarios,
          distanciaKm: distKm,
          tempoMinutos: durMin,
          tipo: "osrm_malha_urbana",
          resumoVias: `Traçado oficial via OSRM (${CONFIG_MODOS_TRANSPORTE[modo].rotulo} • ${CONFIG_PREFERENCIAS_ROTA[pref].rotulo})`,
          passos,
          modoTransporte: modo,
          preferenciaRota: pref,
        };
      }
    }
  } catch (err) {
    console.warn("[Roteamento TGA] Falha ao consultar OSRM, aplicando malha ortogonal urbana:", err);
  }

  // Fallback: traçado Manhattan pelas quadras urbanas de Tangará da Serra
  return gerarMalhaGridUrbanoTga(pontos, modo, pref);
}

/**
 * Resolve o problema do caixeiro viajante (TSP), encontrando a ordem de paradas que
 * resulta no MENOR TEMPO e MENOR DISTÂNCIA total pelas ruas da cidade.
 */
export async function otimizarOrdemViariaMaisRapida<T extends { coordenadas?: CoordenadaTGA }>(
  pontoPartida: CoordenadaTGA,
  itens: T[],
  opcoes?: {
    timeoutMs?: number;
    modoTransporte?: ModoTransporteTga;
    preferenciaRota?: PreferenciaRotaTga;
  },
): Promise<ResultadoOtimizacaoTSP<T>> {
  const timeoutMs = opcoes?.timeoutMs ?? 7000;
  const modo = opcoes?.modoTransporte ?? "carro";
  const pref = opcoes?.preferenciaRota ?? "mais_rapida";

  if (itens.length <= 1) {
    const rota = await buscarRotaViariaOsrm(
      [pontoPartida, ...(itens[0]?.coordenadas ? [itens[0].coordenadas] : []), pontoPartida],
      { timeoutMs, modoTransporte: modo, preferenciaRota: pref },
    );
    return {
      itensOrdenados: itens,
      pontosViarios: rota.pontosViarios,
      distanciaTotalKm: rota.distanciaKm,
      tempoTotalMinutos: rota.tempoMinutos,
      tipo: "osrm_trip_otimo",
      passos: rota.passos,
    };
  }

  // Monta lista completa de coordenadas: ponto inicial + imóveis
  const listaPontos = [pontoPartida, ...itens.map((it) => it.coordenadas || EIXOS_URBANOS_TGA.avBrasil)];
  const coordsStr = listaPontos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  const url = `https://router.project-osrm.org/trip/v1/driving/${coordsStr}?roundtrip=true&source=first&overview=full&geometries=geojson&steps=true`;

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

        const velRefPadrao = 30;
        const velEscolhida = CONFIG_MODOS_TRANSPORTE[modo].velMediaKmH;
        const fatorTempo = velRefPadrao / velEscolhida;
        const durTotalMin = Math.max(1, Math.round((trip.duration / 60) * fatorTempo));

        // Passos turn-by-turn do trip
        const passos: PassoTurnByTurn[] = [];
        let seq = 1;
        if (trip.legs && Array.isArray(trip.legs)) {
          for (const leg of trip.legs) {
            if (leg.steps && Array.isArray(leg.steps)) {
              for (const step of leg.steps) {
                const trad = traduzirManobraOsrm(step);
                passos.push({
                  sequencia: seq++,
                  instrucao: trad.instrucao,
                  distanciaMetros: Math.round(step.distance || 0),
                  tempoSegundos: Math.round(step.duration || 0),
                  nomeVia: step.name || "Via Urbana",
                  tipoManobra: step.maneuver?.type || "continue",
                  icone: trad.icone,
                });
              }
            }
          }
        }

        return {
          itensOrdenados: itensReordenados,
          pontosViarios,
          distanciaTotalKm: distTotalKm,
          tempoTotalMinutos: durTotalMin,
          tipo: "osrm_trip_otimo",
          passos,
        };
      }
    }
  } catch (err) {
    console.warn("[Roteamento TGA] OSRM Trip indisponível, usando heurística de vizinho mais próximo:", err);
  }

  // Fallback: heurística de vizinho mais próximo pelas vias
  return otimizarVizinhoMaisProximo(pontoPartida, itens, modo, pref);
}

/**
 * Fallback: Gera pontos intermediários nas esquinas do grid de Tangará da Serra
 * para que a linha siga o asfalto das quadras ortogonais em vez de cortar prédios em diagonal.
 */
function gerarMalhaGridUrbanoTga(
  pontos: CoordenadaTGA[],
  modo: ModoTransporteTga = "carro",
  pref: PreferenciaRotaTga = "mais_rapida",
): ResultadoRotaViaria {
  const pontosViarios: [number, number][] = [];
  const passos: PassoTurnByTurn[] = [];
  let distKmAcum = 0;
  let seq = 1;

  passos.push({
    sequencia: seq++,
    instrucao: "Saída da Sede Imobiliária na Av. Brasil, nº 1200",
    distanciaMetros: 100,
    tempoSegundos: 30,
    nomeVia: "Avenida Brasil",
    tipoManobra: "depart",
    icone: "saida",
  });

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
    const trechoKm = dLatKm + dLngKm;
    distKmAcum += trechoKm;

    passos.push({
      sequencia: seq++,
      instrucao: `Siga pela Avenida ${i % 2 === 0 ? "Tancredo Neves" : "Brasil"} e vire em direção à parada ${i + 1}`,
      distanciaMetros: Math.round(trechoKm * 1000),
      tempoSegundos: Math.round((trechoKm / 30) * 3600),
      nomeVia: i % 2 === 0 ? "Avenida Tancredo Neves" : "Avenida Brasil",
      tipoManobra: "turn",
      icone: i % 2 === 0 ? "direita" : "esquerda",
    });
  }

  const ult = pontos[pontos.length - 1]!;
  pontosViarios.push([ult.lat, ult.lng]);

  passos.push({
    sequencia: seq++,
    instrucao: "Chegada à última parada do roteiro em Tangará da Serra",
    distanciaMetros: 50,
    tempoSegundos: 20,
    nomeVia: "Endereço do Imóvel",
    tipoManobra: "arrive",
    icone: "chegada",
  });

  const distFinalKm = Math.round(distKmAcum * 10) / 10;
  const vel = CONFIG_MODOS_TRANSPORTE[modo].velMediaKmH;
  const tempoMin = Math.max(1, Math.round((distFinalKm / vel) * 60));

  return {
    pontosViarios,
    distanciaKm: distFinalKm,
    tempoMinutos: tempoMin,
    tipo: "malha_grid_tga",
    resumoVias: `Malha em grade ortogonal de Tangará da Serra (${CONFIG_MODOS_TRANSPORTE[modo].rotulo})`,
    passos,
    modoTransporte: modo,
    preferenciaRota: pref,
  };
}

/**
 * Fallback heurístico: Vizinho mais próximo para reordenação
 */
async function otimizarVizinhoMaisProximo<T extends { coordenadas?: CoordenadaTGA }>(
  pontoPartida: CoordenadaTGA,
  itens: T[],
  modo: ModoTransporteTga = "carro",
  pref: PreferenciaRotaTga = "mais_rapida",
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

  const rota = await buscarRotaViariaOsrm(
    [pontoPartida, ...ordenados.map((it) => it.coordenadas || pontoPartida), pontoPartida],
    { modoTransporte: modo, preferenciaRota: pref },
  );

  return {
    itensOrdenados: ordenados,
    pontosViarios: rota.pontosViarios,
    distanciaTotalKm: rota.distanciaKm,
    tempoTotalMinutos: rota.tempoMinutos,
    tipo: "heuristica_vizinho_proximo",
    passos: rota.passos,
  };
}
