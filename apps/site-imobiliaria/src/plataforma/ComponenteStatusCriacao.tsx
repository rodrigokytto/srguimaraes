import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Clock,
  Copy,
  Download,
  Mic,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import type { CapacidadesEstudio, Projeto } from "../lib/estudio";

export interface ComponenteStatusCriacaoProps {
  projeto: Projeto;
  capacidades: CapacidadesEstudio | null;
  ocupado?: string;
  sujo?: boolean;
  onSalvar?: () => void;
  onAtualizar?: () => Promise<void>;
  onExportar?: () => void;
  filmePronto?: boolean;
  videoUrl?: string | null;
  aoAbrirPrevia?: () => void;
  aoBaixarVideo?: () => void;
  compacto?: boolean;
}

export function ComponenteStatusCriacao({
  projeto,
  capacidades,
  ocupado = "",
  sujo = false,
  onSalvar,
  onAtualizar,
  onExportar,
  filmePronto = false,
  videoUrl,
  aoAbrirPrevia,
  aoBaixarVideo,
  compacto = false,
}: ComponenteStatusCriacaoProps) {
  const [copiado, setCopiado] = useState(false);
  const [atualizando, setAtualizando] = useState(false);

  const emProducaoServidor =
    projeto.producaoServidor && !["pronto", "falhou"].includes(projeto.producaoServidor.estado);
  const emProducaoGpu = projeto.producaoGpu && !["pronto", "falhou"].includes(projeto.producaoGpu.estado);
  const emProducaoLocal = !!ocupado;
  const estaProduzindo = emProducaoServidor || emProducaoGpu || emProducaoLocal;

  const progressoAtual = emProducaoServidor
    ? (projeto.producaoServidor?.progresso ?? 15)
    : emProducaoGpu
      ? (projeto.producaoGpu?.progresso ?? 25)
      : emProducaoLocal
        ? 50
        : filmePronto
          ? 100
          : 0;

  const etapaAtualTexto = emProducaoServidor
    ? projeto.producaoServidor?.etapa || "Processando no Servidor Guimarães Construtora (Cloud Run)…"
    : emProducaoGpu
      ? projeto.producaoGpu?.etapa || "Processando renderização e animação GPU…"
      : ocupado
        ? ocupado
        : filmePronto
          ? "Filme completo gerado em Full HD e pronto para distribuição."
          : "Roteiro e mídias em edição. Pronto para iniciar renderização.";

  // Status visual
  let statusBadge = {
    texto: "Rascunho em Edição",
    cor: "#e2e8f0",
    fundo: "#1e293b",
    borda: "#475569",
    icone: <Clock size={15} color="#94a3b8" />,
  };

  if (projeto.aprovado) {
    statusBadge = {
      texto: "Aprovado para Publicação",
      cor: "#0f172a",
      fundo: "#10b981",
      borda: "#059669",
      icone: <CheckCircle2 size={15} color="#0f172a" />,
    };
  } else if (filmePronto) {
    statusBadge = {
      texto: "Filme Pronto em Full HD",
      cor: "#0f172a",
      fundo: "#00f0ff",
      borda: "#00c4d4",
      icone: <Sparkles size={15} color="#0f172a" />,
    };
  } else if (estaProduzindo) {
    statusBadge = {
      texto: `Em Produção (${progressoAtual}%)`,
      cor: "#ffffff",
      fundo: "#0284c7",
      borda: "#0369a1",
      icone: <Activity size={15} className="ev-icon-spin" color="#ffffff" />,
    };
  } else if (projeto.producaoServidor?.estado === "falhou" || projeto.render?.estado === "falhou") {
    statusBadge = {
      texto: "Falha na Renderização",
      cor: "#ffffff",
      fundo: "#ef4444",
      borda: "#dc2626",
      icone: <AlertCircle size={15} color="#ffffff" />,
    };
  } else if (sujo) {
    statusBadge = {
      texto: "Alterações Não Salvas",
      cor: "#0f172a",
      fundo: "#f59e0b",
      borda: "#d97706",
      icone: <Clock size={15} color="#0f172a" />,
    };
  }

  // Estatísticas de Áudio
  const totalPalavras = projeto.narracao ? projeto.narracao.trim().split(/\s+/).filter(Boolean).length : 0;
  const tempoEstimadoFala = Math.round(totalPalavras / 2.2);
  const narracaoOk = totalPalavras > 5;
  const referenciasOk = (projeto.ativos ?? []).length > 0;
  const cenasOk = (projeto.cenas ?? []).length > 0;

  async function dispararAtualizacao() {
    if (!onAtualizar) return;
    setAtualizando(true);
    try {
      await onAtualizar();
    } finally {
      setAtualizando(false);
    }
  }

  function copiarId() {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(projeto.id);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  }

  return (
    <div
      className="ev-status-card"
      style={{
        background: "linear-gradient(145deg, #0b1924 0%, #112734 100%)",
        border: "1px solid #1e3d4d",
        borderRadius: "14px",
        padding: compacto ? "1rem" : "1.25rem",
        marginBottom: "1.25rem",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
        color: "#f8fafc",
      }}
    >
      {/* CABEÇALHO DO STATUS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "0.75rem",
          flexWrap: "wrap",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          paddingBottom: "0.85rem",
          marginBottom: "0.85rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.76rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                padding: "0.3rem 0.65rem",
                borderRadius: "20px",
                color: statusBadge.cor,
                backgroundColor: statusBadge.fundo,
                border: `1px solid ${statusBadge.borda}`,
              }}
            >
              {statusBadge.icone}
              {statusBadge.texto}
            </span>

            <span
              style={{
                fontSize: "0.75rem",
                color: "#94a3b8",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                padding: "0.25rem 0.5rem",
                borderRadius: "6px",
                border: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              Revisão v{projeto.revisao}
            </span>

            <span
              style={{
                fontSize: "0.75rem",
                color: "#38bdf8",
                backgroundColor: "rgba(56, 189, 248, 0.1)",
                padding: "0.25rem 0.5rem",
                borderRadius: "6px",
                border: "1px solid rgba(56, 189, 248, 0.25)",
              }}
            >
              {projeto.formato === "vertical"
                ? "9:16 Vertical (1080x1920)"
                : projeto.formato === "quadrado"
                  ? "1:1 Feed (1080x1080)"
                  : "16:9 TV (1920x1080)"}
            </span>
          </div>

          <h3
            style={{
              fontSize: "1.1rem",
              fontWeight: 700,
              color: "#ffffff",
              margin: "0.45rem 0 0.2rem 0",
              lineHeight: 1.3,
            }}
          >
            {projeto.titulo || "Projeto sem título"}
          </h3>

          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem", color: "#64748b" }}>
            <span>ID:</span>
            <code
              style={{
                color: "#94a3b8",
                backgroundColor: "rgba(0, 0, 0, 0.2)",
                padding: "0.15rem 0.4rem",
                borderRadius: "4px",
                fontFamily: "monospace",
              }}
            >
              {projeto.id}
            </code>
            <button
              type="button"
              onClick={copiarId}
              style={{
                background: "transparent",
                border: "none",
                color: copiado ? "#10b981" : "#38bdf8",
                cursor: "pointer",
                padding: "0.1rem 0.3rem",
                fontSize: "0.72rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.2rem",
              }}
              title="Copiar ID do projeto"
            >
              <Copy size={12} />
              {copiado ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>

        {/* AÇÕES DE CABEÇALHO */}
        <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
          {onAtualizar && (
            <button
              type="button"
              onClick={dispararAtualizacao}
              disabled={atualizando}
              style={{
                fontSize: "0.75rem",
                padding: "0.35rem 0.65rem",
                borderRadius: "6px",
                background: "rgba(255, 255, 255, 0.08)",
                color: "#e2e8f0",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                cursor: "pointer",
              }}
              title="Verificar status da fila e sincronizar dados com o servidor"
            >
              <RefreshCw size={13} className={atualizando ? "ev-icon-spin" : ""} />
              {atualizando ? "Atualizando…" : "Atualizar Status"}
            </button>
          )}

          {sujo && onSalvar && (
            <button
              type="button"
              onClick={onSalvar}
              style={{
                fontSize: "0.75rem",
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                background: "#f59e0b",
                color: "#0f172a",
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
              }}
            >
              Salvar Edição
            </button>
          )}

          {filmePronto && aoBaixarVideo && (
            <button
              type="button"
              onClick={aoBaixarVideo}
              style={{
                fontSize: "0.75rem",
                padding: "0.35rem 0.75rem",
                borderRadius: "6px",
                background: "#00f0ff",
                color: "#0f172a",
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
              }}
            >
              <Download size={13} />
              Baixar MP4
            </button>
          )}
        </div>
      </div>

      {/* BARRA DE PROGRESSO EM TEMPO REAL (SE ESTIVER PRODUZINDO) */}
      {estaProduzindo && (
        <div
          style={{
            backgroundColor: "rgba(2, 132, 199, 0.15)",
            border: "1px solid rgba(2, 132, 199, 0.4)",
            borderRadius: "10px",
            padding: "0.85rem",
            marginBottom: "1rem",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontSize: "0.82rem" }}
          >
            <span
              style={{
                fontWeight: 600,
                color: "#38bdf8",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <Activity size={15} className="ev-icon-spin" />
              {etapaAtualTexto}
            </span>
            <span style={{ fontWeight: 700, color: "#ffffff" }}>{progressoAtual}%</span>
          </div>

          <div
            style={{
              width: "100%",
              height: "8px",
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              borderRadius: "4px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.max(5, progressoAtual)}%`,
                height: "100%",
                background: "linear-gradient(90deg, #0284c7 0%, #00f0ff 100%)",
                borderRadius: "4px",
                transition: "width 0.4s ease",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "0.45rem",
              fontSize: "0.72rem",
              color: "#94a3b8",
            }}
          >
            <span>Conectado ao Cloud Run · Sincronização automática a cada 5s</span>
            <span>
              {projeto.duracao}s Full HD ·{" "}
              {projeto.edicao?.motor === "gpu" ? "GPU Dedicada" : "Servidor Guimarães Construtora"}
            </span>
          </div>
        </div>
      )}

      {/* STEPPER / TIMELINE DE ANDAMENTO DA CRIAÇÃO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "0.6rem",
          marginTop: "0.5rem",
        }}
      >
        {/* ETAPA 1: REFERÊNCIAS */}
        <a
          href="#ev-referencias"
          style={{
            textDecoration: "none",
            backgroundColor: referenciasOk ? "rgba(16, 185, 129, 0.08)" : "rgba(255, 255, 255, 0.03)",
            border: `1px solid ${referenciasOk ? "rgba(16, 185, 129, 0.3)" : "rgba(255, 255, 255, 0.08)"}`,
            borderRadius: "8px",
            padding: "0.65rem 0.75rem",
            color: "inherit",
            display: "block",
            transition: "all 0.2s ease",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}
          >
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: referenciasOk ? "#10b981" : "#94a3b8" }}>
              01. REFERÊNCIAS
            </span>
            {referenciasOk ? <CheckCircle2 size={13} color="#10b981" /> : <Clock size={13} color="#64748b" />}
          </div>
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#ffffff" }}>
            {(projeto.ativos ?? []).length} arquivo(s)
          </div>
          <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>SKP, imagens e plantas</div>
        </a>

        {/* ETAPA 2: DIREÇÃO E CENAS */}
        <a
          href="#ev-cenas"
          style={{
            textDecoration: "none",
            backgroundColor: cenasOk ? "rgba(16, 185, 129, 0.08)" : "rgba(255, 255, 255, 0.03)",
            border: `1px solid ${cenasOk ? "rgba(16, 185, 129, 0.3)" : "rgba(255, 255, 255, 0.08)"}`,
            borderRadius: "8px",
            padding: "0.65rem 0.75rem",
            color: "inherit",
            display: "block",
            transition: "all 0.2s ease",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}
          >
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: cenasOk ? "#10b981" : "#94a3b8" }}>
              02. DIREÇÃO & CENAS
            </span>
            {cenasOk ? <CheckCircle2 size={13} color="#10b981" /> : <Clock size={13} color="#64748b" />}
          </div>
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#ffffff" }}>
            {(projeto.cenas ?? []).length} cena(s) · {projeto.duracao}s
          </div>
          <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Movimentos e enquadramento</div>
        </a>

        {/* ETAPA 3: ÁUDIO E NARRAÇÃO */}
        <a
          href="#ev-audio"
          style={{
            textDecoration: "none",
            backgroundColor: narracaoOk ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.08)",
            border: `1px solid ${narracaoOk ? "rgba(16, 185, 129, 0.4)" : "rgba(245, 158, 11, 0.3)"}`,
            borderRadius: "8px",
            padding: "0.65rem 0.75rem",
            color: "inherit",
            display: "block",
            transition: "all 0.2s ease",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}
          >
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: narracaoOk ? "#10b981" : "#f59e0b" }}>
              03. ÁUDIO & NARRAÇÃO
            </span>
            {narracaoOk ? <CheckCircle2 size={13} color="#10b981" /> : <Mic size={13} color="#f59e0b" />}
          </div>
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#ffffff" }}>
            {narracaoOk ? `~${tempoEstimadoFala}s de locução (${totalPalavras} pal.)` : "Narração pendente"}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>
            Trilha: {projeto.trilha === "sem" ? "Sem música" : `Vol. ${Math.round(projeto.volumeMusica * 100)}%`}
          </div>
        </a>

        {/* ETAPA 4: ENTREGA E PRODUÇÃO */}
        <a
          href="#ev-entrega"
          style={{
            textDecoration: "none",
            backgroundColor: filmePronto
              ? "rgba(0, 240, 255, 0.12)"
              : estaProduzindo
                ? "rgba(2, 132, 199, 0.15)"
                : "rgba(255, 255, 255, 0.03)",
            border: `1px solid ${filmePronto ? "rgba(0, 240, 255, 0.4)" : estaProduzindo ? "rgba(2, 132, 199, 0.4)" : "rgba(255, 255, 255, 0.08)"}`,
            borderRadius: "8px",
            padding: "0.65rem 0.75rem",
            color: "inherit",
            display: "block",
            transition: "all 0.2s ease",
          }}
        >
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}
          >
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: filmePronto ? "#00f0ff" : estaProduzindo ? "#38bdf8" : "#94a3b8",
              }}
            >
              04. QUALIDADE & ENTREGA
            </span>
            {filmePronto ? (
              <Sparkles size={13} color="#00f0ff" />
            ) : estaProduzindo ? (
              <Activity size={13} className="ev-icon-spin" color="#38bdf8" />
            ) : (
              <Clapperboard size={13} color="#64748b" />
            )}
          </div>
          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#ffffff" }}>
            {filmePronto
              ? "Vídeo Pronto (Full HD)"
              : estaProduzindo
                ? `Produzindo (${progressoAtual}%)`
                : "Aguardando exportação"}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>H.264 · 30 fps · WhatsApp / Redes</div>
        </a>
      </div>

      {/* METADADOS TÉCNICOS RESUMIDOS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.6rem",
          marginTop: "0.85rem",
          paddingTop: "0.75rem",
          borderTop: "1px solid rgba(255, 255, 255, 0.06)",
          fontSize: "0.75rem",
          color: "#94a3b8",
        }}
      >
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <span>
            <strong style={{ color: "#cbd5e1" }}>Duração:</strong> {projeto.duracao} segundos
          </span>
          <span>
            <strong style={{ color: "#cbd5e1" }}>Motor:</strong>{" "}
            {projeto.edicao?.motor === "gpu" ? "GPU Própria" : "Guimarães Construtora Servidor (Recomendado)"}
          </span>
          <span>
            <strong style={{ color: "#cbd5e1" }}>Legendas:</strong>{" "}
            {projeto.edicao?.legendas === false
              ? "Desativadas"
              : projeto.edicao?.estiloLegenda === "cinema"
                ? "Cinema Clássico"
                : "Karaoke Dinâmico"}
          </span>
          <span>
            <strong style={{ color: "#cbd5e1" }}>Trilha:</strong>{" "}
            {projeto.trilha === "sem" ? "Sem música" : `Instrumental (${Math.round(projeto.volumeMusica * 100)}%)`}
          </span>
        </div>

        {onExportar && (
          <button
            type="button"
            onClick={onExportar}
            disabled={estaProduzindo || !cenasOk}
            style={{
              fontSize: "0.75rem",
              padding: "0.35rem 0.85rem",
              borderRadius: "6px",
              background: estaProduzindo ? "rgba(255,255,255,0.1)" : "#00f0ff",
              color: estaProduzindo ? "#94a3b8" : "#0f172a",
              fontWeight: 700,
              border: "none",
              cursor: estaProduzindo ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <Clapperboard size={13} />
            {estaProduzindo ? "Produzindo…" : filmePronto ? "Regerar Filme" : "Iniciar Produção"}
          </button>
        )}
      </div>
    </div>
  );
}
