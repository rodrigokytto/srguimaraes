/**
 * Barramento de Eventos Internos em Tempo Real (Resolve Guimarães & ERP Kytto)
 * Implementa comunicação síncrona e assíncrona entre sistemas via BroadcastChannel,
 * window.dispatchEvent (CustomEvent) e sincronização cross-tab via Storage Events.
 */

export type TipoEventoInterno =
  | "os:criada"
  | "os:status_alterado"
  | "os:concluida"
  | "os:cancelada"
  | "estoque:insumo_baixado"
  | "estoque:reajuste_preco"
  | "comissao:pix_gerada"
  | "caixa:movimento_registrado"
  | "orcamento:gerado_balcao";

export interface EventoPayload<T = unknown> {
  id: string;
  tipo: TipoEventoInterno;
  origem: "loja_publica" | "erp_kytto" | "app_tecnico_mobile" | "motor_autonomo";
  dados: T;
  timestamp: number;
}

const NOME_CANAL = "resolve_kytto_internal_events_v1";

// Instância segura do BroadcastChannel para ambientes com SSR/Vite
let canalBroadcast: BroadcastChannel | null = null;
if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  try {
    canalBroadcast = new BroadcastChannel(NOME_CANAL);
  } catch (err) {
    console.warn("BroadcastChannel não suportado neste ambiente, operando com CustomEvents:", err);
  }
}

/**
 * Publica um evento interno que é distribuído para todas as abas, janelas e componentes da aplicação
 */
export function publicarEventoInterno<T = unknown>(
  tipo: TipoEventoInterno,
  dados: T,
  origem: EventoPayload["origem"] = "erp_kytto",
): EventoPayload<T> {
  const evento: EventoPayload<T> = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tipo,
    origem,
    dados,
    timestamp: Date.now(),
  };

  if (typeof window !== "undefined") {
    // 1. BroadcastChannel (cross-tab real time)
    if (canalBroadcast) {
      try {
        canalBroadcast.postMessage(evento);
      } catch (err) {
        console.warn("Erro ao postar mensagem no BroadcastChannel:", err);
      }
    }

    // 2. CustomEvent na janela atual
    try {
      window.dispatchEvent(new CustomEvent("resolve_evento_interno", { detail: evento }));
      // Compatibilidade legada com ouvintes do resolve_os_update
      window.dispatchEvent(new CustomEvent("resolve_os_update", { detail: { evento } }));
    } catch (err) {
      console.warn("Erro ao disparar CustomEvent interno:", err);
    }

    // 3. Storage event de backup para garantir persistência entre domínios locais
    try {
      localStorage.setItem("resolve_ultimo_evento_interno", JSON.stringify(evento));
    } catch (_e) {
      // Ignora erro de cota de storage
    }
  }

  return evento;
}

/**
 * Inscreve um callback para ser executado quando um tipo específico de evento interno ocorrer
 */
export function inscreverEventoInterno<T = unknown>(
  tipo: TipoEventoInterno | "*",
  callback: (evento: EventoPayload<T>) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handlerLocal = (e: Event) => {
    const custom = e as CustomEvent<EventoPayload<T>>;
    if (custom.detail) {
      if (tipo === "*" || custom.detail.tipo === tipo) {
        callback(custom.detail);
      }
    }
  };

  const handlerBroadcast = (e: MessageEvent<EventoPayload<T>>) => {
    if (e.data && (tipo === "*" || e.data.tipo === tipo)) {
      callback(e.data);
    }
  };

  const handlerStorage = (e: StorageEvent) => {
    if (e.key === "resolve_ultimo_evento_interno" && e.newValue) {
      try {
        const ev = JSON.parse(e.newValue) as EventoPayload<T>;
        if (tipo === "*" || ev.tipo === tipo) {
          callback(ev);
        }
      } catch (_err) {
        // Ignora JSON corrompido
      }
    }
  };

  window.addEventListener("resolve_evento_interno", handlerLocal);
  if (canalBroadcast) {
    canalBroadcast.addEventListener("message", handlerBroadcast);
  }
  window.addEventListener("storage", handlerStorage);

  // Retorna função de desinscrição para uso em useEffect
  return () => {
    window.removeEventListener("resolve_evento_interno", handlerLocal);
    if (canalBroadcast) {
      canalBroadcast.removeEventListener("message", handlerBroadcast);
    }
    window.removeEventListener("storage", handlerStorage);
  };
}
