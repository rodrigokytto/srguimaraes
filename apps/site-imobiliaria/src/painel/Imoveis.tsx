import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
  QrCode,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { ModalConsorcioImovel } from "../components/ModalConsorcioImovel";
import { ModalPaperPdfImovel } from "../components/ModalPaperPdfImovel";
import { type DadosImovelQrTour, ModalQrCodeTour } from "../components/ModalQrCodeTour";
import { ModalRelatorioProprietario } from "../components/ModalRelatorioProprietario";
import { ModalVistoriaImovel } from "../components/ModalVistoriaImovel";
import { api, type ImovelAdmin, SITE } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { ehGamaPatrimonial, useCarregar, useSite } from "../lib/marca";
import { useRaizGestao } from "./gestao/rotas";
import { TabelaGestao } from "./gestao/TabelaGestao";
import { ErroPainel } from "./Resumo";

export const STATUS: Record<string, string> = {
  rascunho: "Rascunho",
  publicado: "No site",
  reservado: "Reservado",
  vendido: "Vendido",
  alugado: "Alugado",
  inativo: "Fora do ar",
};

export function calcularDiasCarteira(i: ImovelAdmin): number {
  const anyI = i as unknown as {
    diasNaCarteira?: number;
    dataCaptacaoOriginal?: string;
    publicadoEm?: string;
    criadoEm?: string;
  };
  if (typeof anyI.diasNaCarteira === "number") return anyI.diasNaCarteira;
  const dataRef = anyI.dataCaptacaoOriginal
    ? new Date(anyI.dataCaptacaoOriginal)
    : anyI.publicadoEm
      ? new Date(anyI.publicadoEm)
      : anyI.criadoEm
        ? new Date(anyI.criadoEm)
        : new Date();
  const diff = Date.now() - new Date(dataRef).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function verificarVideoImovel(i: ImovelAdmin): { temVideo: boolean; projetoId?: string } {
  const mapaOficiais: Record<string, string> = {
    CA2660: "c2660000-0001-4000-8000-000000002660",
    CA2648: "c2648000-0002-4000-8000-000000002648",
    CA2644: "c2644000-0003-4000-8000-000000002644",
    CA2623: "c2623000-0004-4000-8000-000000002623",
    CA2235: "79658124-290b-4d26-9dee-2de6f5728514",
    "565b5ada-cee2-4e21-a4b0-912b07e24810": "79658124-290b-4d26-9dee-2de6f5728514",
  };
  const chave = i.codigo ?? i.id ?? "";
  if (mapaOficiais[chave] || (i.id && mapaOficiais[i.id])) {
    return { temVideo: true, projetoId: mapaOficiais[chave] || (i.id ? mapaOficiais[i.id] : undefined) };
  }
  if (i.videoUrl || (Array.isArray(i.videos) && i.videos.length > 0)) {
    return { temVideo: true };
  }
  if (typeof window !== "undefined") {
    try {
      const salvos = JSON.parse(localStorage.getItem("cn-imoveis-videos-publicados") || "{}");
      const pub = salvos[i.id] || (i.codigo && salvos[i.codigo]);
      if (pub?.publicado || pub?.url) {
        return { temVideo: true, projetoId: pub.projetoId };
      }
    } catch {}
  }
  return { temVideo: false };
}

export function Imoveis() {
  const raiz = useRaizGestao();
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const [params, setParams] = useSearchParams();
  const statusParametro = params.get("status") ?? "";
  const status = Object.hasOwn(STATUS, statusParametro) ? (statusParametro as ImovelAdmin["status"]) : "";
  const busca = params.get("q") ?? "";
  const tempoFiltro = params.get("tempo") ?? "todos"; // todos | recentes | maturacao | mais_6_meses
  const [texto, setTexto] = useState(busca);
  const [imovelQr, setImovelQr] = useState<DadosImovelQrTour | null>(null);
  const [imovelRelatorio, setImovelRelatorio] = useState<ImovelAdmin | null>(null);
  const [imovelPaper, setImovelPaper] = useState<ImovelAdmin | null>(null);
  const [imovelConsorcio, setImovelConsorcio] = useState<ImovelAdmin | null>(null);
  const [imovelVistoria, setImovelVistoria] = useState<ImovelAdmin | null>(null);

  const r = useCarregar(
    () =>
      api.imobiliaria.admin.imoveis.listar.query({
        site: SITE,
        status: status ? [status] : undefined,
        texto: busca || undefined,
      }),
    [status, busca],
  );

  // Filtragem adicional no cliente por tempo de carteira
  const dadosFiltrados = useMemo(() => {
    if (!r.dados) return [];
    if (tempoFiltro === "recentes") {
      return r.dados.filter((i) => calcularDiasCarteira(i) < 60);
    }
    if (tempoFiltro === "maturacao") {
      return r.dados.filter((i) => {
        const d = calcularDiasCarteira(i);
        return d >= 60 && d <= 180;
      });
    }
    if (tempoFiltro === "mais_6_meses") {
      return r.dados.filter((i) => calcularDiasCarteira(i) > 180);
    }
    return r.dados;
  }, [r.dados, tempoFiltro]);

  // Métricas agregadas do acervo
  const metricas = useMemo(() => {
    if (!r.dados || r.dados.length === 0) {
      return {
        total: 0,
        mediaDias: 0,
        recentes: 0,
        maturacao: 0,
        mais6Meses: 0,
        pctMais6Meses: 0,
        maisAntigoDias: 0,
        maisAntigoCodigo: "",
      };
    }
    let somaDias = 0;
    let recentes = 0;
    let maturacao = 0;
    let mais6Meses = 0;
    let maisAntigoDias = 0;
    let maisAntigoCodigo = "";

    for (const i of r.dados) {
      const d = calcularDiasCarteira(i);
      somaDias += d;
      if (d < 60) recentes++;
      else if (d <= 180) maturacao++;
      else mais6Meses++;

      if (d > maisAntigoDias) {
        maisAntigoDias = d;
        maisAntigoCodigo = i.codigo;
      }
    }

    const total = r.dados.length;
    const mediaDias = Math.round(somaDias / total);
    const pctMais6Meses = Math.round((mais6Meses / total) * 100);

    return { total, mediaDias, recentes, maturacao, mais6Meses, pctMais6Meses, maisAntigoDias, maisAntigoCodigo };
  }, [r.dados]);

  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;

  return (
    <div className="painel-pagina">
      {/* Topo da Página */}
      <div className="secao-topo">
        <div>
          <h1 style={{ margin: 0 }}>Acervo de Imóveis</h1>
          <span style={{ fontSize: "13px", color: "#64748b" }}>
            Gestão completa de acervo, tempo de carteira, proprietários e tours com IA
          </span>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {!ehGama && (
            <Link
              className="botao"
              to="/plataforma/estudio-videos"
              style={{
                background: "#eff6ff",
                color: "#1e40af",
                borderColor: "#bfdbfe",
                fontWeight: 700,
              }}
            >
              <Video aria-hidden="true" size={16} /> Estúdio de Vídeos IA
            </Link>
          )}
          <Link
            className="botao"
            to="/plataforma/vistorias"
            style={{
              background: ehGama ? "#c6a15b" : "#0080A9",
              color: ehGama ? "#121212" : "#ffffff",
              borderColor: ehGama ? "#a88440" : "#006687",
              fontWeight: 700,
            }}
          >
            <ClipboardCheck aria-hidden="true" size={16} /> {ehGama ? "Central de Vistorias" : "Vistorias com IA"}
          </Link>
          <Link className="botao" to={`${raiz}/imoveis/novo`}>
            <Plus aria-hidden="true" /> Cadastrar imóvel
          </Link>
        </div>
      </div>

      {/* Painel Executivo de Tempo de Carteira (Áudio 02) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Total no Acervo
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
            {metricas.total} imóveis
          </div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Média: <strong>{metricas.mediaDias} dias</strong> na carteira
          </div>
        </div>

        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
            Recentes (&lt; 60 dias)
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#15803d", marginTop: "2px" }}>
            {metricas.recentes} imóveis
          </div>
          <div style={{ fontSize: "12px", color: "#166534" }}>Captações novas em alta liquidez</div>
        </div>

        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#92400e", textTransform: "uppercase" }}>
            Em Maturação (60 a 180 dias)
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#b45309", marginTop: "2px" }}>
            {metricas.maturacao} imóveis
          </div>
          <div style={{ fontSize: "12px", color: "#92400e" }}>Período normal de negociação</div>
        </div>

        {/* Destaque Principal do Áudio 02: > 6 meses (180 dias) */}
        <div
          style={{
            background: metricas.mais6Meses > 0 ? "#fff1f2" : "#f8fafc",
            border: `2px solid ${metricas.mais6Meses > 0 ? "#f43f5e" : "#e2e8f0"}`,
            borderRadius: "10px",
            padding: "12px 16px",
            boxShadow: metricas.mais6Meses > 0 ? "0 4px 12px rgba(244, 63, 94, 0.12)" : "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#be123c", textTransform: "uppercase" }}>
              🚨 Mais de 6 meses (&gt; 180 dias)
            </span>
            <span
              style={{
                background: "#be123c",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 6px",
                borderRadius: "10px",
              }}
            >
              {metricas.pctMais6Meses}% do acervo
            </span>
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#9f1239", marginTop: "2px" }}>
            {metricas.mais6Meses} imóveis parados
          </div>
          <div style={{ fontSize: "12px", color: "#be123c" }}>
            Mais antigo: <strong>{metricas.maisAntigoCodigo}</strong> ({metricas.maisAntigoDias} dias)
          </div>
        </div>
      </div>

      {/* Filtros de Busca e Pílulas */}
      <div className="painel-filtros" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const proximo = new URLSearchParams(params);
            texto.trim() ? proximo.set("q", texto.trim()) : proximo.delete("q");
            setParams(proximo);
          }}
        >
          <label htmlFor="busca-painel" className="so-leitor">
            Buscar
          </label>
          <input
            id="busca-painel"
            placeholder="Código, título, bairro ou proprietário"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit" className="botao botao-contorno">
            Buscar
          </button>
        </form>

        {/* Linha 1 de Filtros: Situação do Imóvel */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Situação:</span>
          <div className="pilulas">
            {["", "publicado", "rascunho", "reservado", "vendido", "alugado", "inativo"].map((s) => (
              <button
                key={s || "todos"}
                type="button"
                aria-pressed={status === s}
                className={status === s ? "ativo" : ""}
                onClick={() => {
                  const proximo = new URLSearchParams(params);
                  s ? proximo.set("status", s) : proximo.delete("status");
                  setParams(proximo);
                }}
              >
                {s ? STATUS[s] : "Todos"}
              </button>
            ))}
          </div>
        </div>

        {/* Linha 2 de Filtros: Tempo de Carteira (Áudio 02) */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Clock size={14} /> Tempo na carteira:
          </span>
          <div className="pilulas">
            <button
              type="button"
              className={tempoFiltro === "todos" ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                proximo.delete("tempo");
                setParams(proximo);
              }}
            >
              Todos os prazos ({metricas.total})
            </button>
            <button
              type="button"
              className={tempoFiltro === "recentes" ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                proximo.set("tempo", "recentes");
                setParams(proximo);
              }}
            >
              Até 60 dias ({metricas.recentes})
            </button>
            <button
              type="button"
              className={tempoFiltro === "maturacao" ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                proximo.set("tempo", "maturacao");
                setParams(proximo);
              }}
            >
              60 a 180 dias ({metricas.maturacao})
            </button>
            <button
              type="button"
              className={tempoFiltro === "mais_6_meses" ? "ativo" : ""}
              style={{
                borderColor: tempoFiltro === "mais_6_meses" ? "#f43f5e" : "#fecdd3",
                background: tempoFiltro === "mais_6_meses" ? "#be123c" : "#fff1f2",
                color: tempoFiltro === "mais_6_meses" ? "#ffffff" : "#be123c",
                fontWeight: 700,
              }}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                proximo.set("tempo", "mais_6_meses");
                setParams(proximo);
              }}
            >
              🚨 Mais de 6 meses (&gt; 180 dias) ({metricas.mais6Meses})
            </button>
          </div>
        </div>
      </div>

      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : dadosFiltrados.length === 0 ? (
        <div className="vazio">
          <p>Nenhum imóvel com esse filtro.</p>
        </div>
      ) : (
        <>
          <div className="imoveis-desktop">
            <TabelaGestao
              dados={dadosFiltrados}
              colunas={obterColunasImoveis(
                setImovelRelatorio,
                setImovelPaper,
                setImovelConsorcio,
                setImovelVistoria,
                setImovelQr,
                ehGama,
                raiz,
              )}
              nome="Acervo de imóveis"
            />
          </div>
          <ListaMovel
            dados={dadosFiltrados}
            onAbrirRelatorio={setImovelRelatorio}
            onAbrirPaper={setImovelPaper}
            onAbrirConsorcio={setImovelConsorcio}
            onAbrirVistoria={setImovelVistoria}
            onAbrirQr={setImovelQr}
            ehGama={ehGama}
          />
        </>
      )}

      {/* Modal de Paper Executivo em PDF para WhatsApp */}
      {imovelPaper && <ModalPaperPdfImovel imovel={imovelPaper} aoFechar={() => setImovelPaper(null)} />}

      {/* Modal de Simulação de Consórcio e Carta Contemplada */}
      {ehGama && imovelConsorcio && (
        <ModalConsorcioImovel imovel={imovelConsorcio} aoFechar={() => setImovelConsorcio(null)} />
      )}

      {/* Modal de Vistoria Pericial com Fotos, IA e Assinatura Digital */}
      {imovelVistoria && <ModalVistoriaImovel imovel={imovelVistoria} aoFechar={() => setImovelVistoria(null)} />}

      {/* Modal de QR Code do Tour pelo Celular (Áudio 04) */}
      {imovelQr && <ModalQrCodeTour imovel={imovelQr} aoFechar={() => setImovelQr(null)} />}
      {imovelRelatorio && (
        <ModalRelatorioProprietario
          imovel={imovelRelatorio}
          todosImoveis={r.dados || []}
          aoFechar={() => setImovelRelatorio(null)}
        />
      )}
    </div>
  );
}

export function obterColunasImoveis(
  onAbrirRelatorio: (imovel: ImovelAdmin) => void,
  onAbrirPaper: (imovel: ImovelAdmin) => void,
  onAbrirConsorcio: (imovel: ImovelAdmin) => void,
  onAbrirVistoria: (imovel: ImovelAdmin) => void,
  onAbrirQr: (imovel: DadosImovelQrTour) => void,
  ehGama: boolean,
  _raiz: string,
): ColumnDef<ImovelAdmin>[] {
  return [
    {
      id: "foto",
      header: () => <span className="so-leitor">Foto</span>,
      enableSorting: false,
      cell: ({ row: { original: i } }) => (
        <div className="tabela-foto">
          <Foto src={i.fotos[0]?.url} alt="" />
        </div>
      ),
    },
    {
      accessorKey: "titulo",
      header: "Imóvel",
      cell: ({ row: { original: i } }) => <CelulaImovel imovel={i} />,
    },
    {
      id: "preco",
      accessorFn: (i) => i.precoVenda ?? i.precoAluguel ?? 0,
      header: "Preço",
      cell: ({ row: { original: i } }) => (
        <>
          {precos(i).map((p) => (
            <span key={p.rotulo} className="bloco">
              {p.valor}
            </span>
          ))}
        </>
      ),
    },
    {
      accessorKey: "status",
      header: "Situação",
      cell: ({ row: { original: i } }) => <span className={`status status-${i.status}`}>{STATUS[i.status]}</span>,
    },
    /* Coluna: Tempo de Carteira com Badge e Alerta > 6 Meses (Áudio 02) */
    {
      id: "tempoCarteira",
      header: "Tempo na Carteira",
      accessorFn: (i) => calcularDiasCarteira(i),
      cell: ({ row: { original: i } }) => {
        const dias = calcularDiasCarteira(i);
        const meses = Math.floor(dias / 30);
        const eAntigo = dias > 180;
        const eMaturacao = dias >= 60 && dias <= 180;

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "2px 8px",
                borderRadius: "12px",
                fontSize: "11px",
                fontWeight: 700,
                background: eAntigo ? "#ffe4e6" : eMaturacao ? "#fef3c7" : "#dcfce7",
                color: eAntigo ? "#9f1239" : eMaturacao ? "#92400e" : "#166534",
                border: `1px solid ${eAntigo ? "#fda4af" : eMaturacao ? "#fcd34d" : "#86efac"}`,
                whiteSpace: "nowrap",
                width: "fit-content",
              }}
            >
              <Clock size={12} />
              {dias} dias {meses > 0 ? `(${meses}m)` : ""}
            </span>
            <small
              style={{ fontSize: "10px", color: eAntigo ? "#be123c" : "#64748b", fontWeight: eAntigo ? 700 : 400 }}
            >
              {eAntigo ? "🚨 Parado > 6 meses" : eMaturacao ? "Em maturação" : "Recente"}
            </small>
          </div>
        );
      },
    },
    {
      id: "validacao",
      header: "Anúncio",
      enableSorting: false,
      cell: ({ row: { original: i } }) =>
        i.validacao.ok ? (
          <span className="ok-texto" title={i.validacao.avisos.join(" ")}>
            <CheckCircle2 aria-hidden="true" />
            {i.validacao.avisos.length ? `${i.validacao.avisos.length} sugestão(ões)` : "Completo"}
          </span>
        ) : (
          <span className="erro-texto" title={i.validacao.erros.join(" ")}>
            <AlertTriangle aria-hidden="true" /> Falta {i.validacao.erros.length}
          </span>
        ),
    },
    /* Coluna de Ações Rápidas: QR Code do Tour (Áudio 04), Vídeo IA (Áudio 05) e Nova Análise (Áudio 02) */
    {
      id: "acoesRapidas",
      header: !ehGama ? "Tours & IA" : "Paper PDF",
      enableSorting: false,
      cell: ({ row: { original: i } }) => {
        const dias = calcularDiasCarteira(i);
        const eAntigo = dias > 180;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            {eAntigo && (
              <button
                type="button"
                onClick={() => onAbrirRelatorio(i)}
                title="Propor nova análise de mercado ao proprietário"
                style={{
                  padding: "5px 8px",
                  background: "#fff1f2",
                  color: "#be123c",
                  border: "1px solid #fecdd3",
                  borderRadius: "6px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <AlertTriangle size={13} /> Nova análise
              </button>
            )}
            <button
              type="button"
              title="Vistoria pericial do imóvel com Inteligência Artificial e Laudo Oficial"
              onClick={() => onAbrirVistoria(i)}
              style={{
                padding: "5px 9px",
                background: ehGama ? "#fdf8ee" : "#f0f9ff",
                color: ehGama ? "#8a6d2b" : "#0369a1",
                border: ehGama ? "1px solid #c6a15b" : "1px solid #38bdf8",
                borderRadius: "6px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11px",
                fontWeight: 700,
                boxShadow: ehGama ? "0 1px 2px rgba(198, 161, 91, 0.12)" : "0 1px 2px rgba(0, 128, 169, 0.15)",
                whiteSpace: "nowrap",
              }}
            >
              <ClipboardCheck size={14} /> {ehGama ? "Vistoria" : "Vistoria IA"}
            </button>
            {ehGama && (
              <button
                type="button"
                title="Simular Consórcio Imobiliário & Cartas Contempladas"
                onClick={() => onAbrirConsorcio(i)}
                style={{
                  padding: "5px 9px",
                  background: "#ecfdf5",
                  color: "#065f46",
                  border: "1px solid #a7f3d0",
                  borderRadius: "6px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 700,
                  boxShadow: "0 1px 2px rgba(6, 95, 70, 0.08)",
                  whiteSpace: "nowrap",
                }}
              >
                <Calculator size={14} /> Consórcio
              </button>
            )}
            <button
              type="button"
              title="Gerar Paper em PDF do imóvel para envio via WhatsApp"
              onClick={() => onAbrirPaper(i)}
              style={{
                padding: "5px 9px",
                background: "#f0fdf4",
                color: "#047857",
                border: "1px solid #86efac",
                borderRadius: "6px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11px",
                fontWeight: 700,
                boxShadow: "0 1px 2px rgba(4, 120, 87, 0.08)",
                whiteSpace: "nowrap",
              }}
            >
              <FileText size={14} /> Gerar PDF
            </button>
            {!ehGama && (
              <>
                <button
                  type="button"
                  title="Gerar QR Code do Tour para celular"
                  onClick={() =>
                    onAbrirQr({
                      codigo: i.codigo,
                      titulo: i.titulo,
                      slug: i.slug,
                      bairro: i.bairro,
                      cidade: i.cidade,
                      precoVenda: i.precoVenda,
                      precoAluguel: i.precoAluguel,
                      tourUrl: i.tourUrl,
                      fotoCapa: i.fotos[0]?.url,
                      videoUrl: i.videoUrl,
                      videos: i.videos,
                    })
                  }
                  style={{
                    padding: "5px 9px",
                    background: "#ecfdf5",
                    color: "#059669",
                    border: "1px solid #a7f3d0",
                    borderRadius: "6px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11px",
                    fontWeight: 700,
                    boxShadow: "0 1px 2px rgba(5, 150, 105, 0.08)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <QrCode size={14} /> QR Code
                </button>
                {(() => {
                  const info = verificarVideoImovel(i);
                  const linkDestino = info.projetoId
                    ? `/plataforma/estudio-videos?projeto=${info.projetoId}`
                    : `/plataforma/estudio-videos?imovel=${i.id}`;
                  if (info.temVideo) {
                    return (
                      <Link
                        to={linkDestino}
                        title="Vídeo IA Aprovado e Publicado no Anúncio e no QR Code (Clique para abrir no Estúdio)"
                        style={{
                          padding: "5px 9px",
                          background: "#ecfdf5",
                          color: "#059669",
                          border: "1px solid #10b981",
                          borderRadius: "6px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "11px",
                          fontWeight: 700,
                          textDecoration: "none",
                          boxShadow: "0 1px 2px rgba(16, 185, 129, 0.2)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <CheckCircle2 size={14} /> Vídeo IA
                      </Link>
                    );
                  }
                  return (
                    <Link
                      to={linkDestino}
                      title="Gerar Vídeo de Tour IA a partir das Fotos"
                      style={{
                        padding: "5px 9px",
                        background: "#eff6ff",
                        color: "#2563eb",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Video size={14} /> Vídeo IA
                    </Link>
                  );
                })()}
              </>
            )}
          </div>
        );
      },
    },
  ];
}

function CelulaImovel({ imovel: i }: { imovel: ImovelAdmin }) {
  const raiz = useRaizGestao();
  return (
    <>
      <Link to={`${raiz}/imoveis/${i.id}`} className="tabela-titulo">
        {i.titulo}
      </Link>
      <small>
        {i.codigo} · {TIPOS[i.tipo]} · {i.bairro}
      </small>
    </>
  );
}

function ListaMovel({
  dados,
  onAbrirRelatorio,
  onAbrirPaper,
  onAbrirConsorcio,
  onAbrirVistoria,
  onAbrirQr,
  ehGama,
}: {
  dados: ImovelAdmin[];
  onAbrirRelatorio: (i: ImovelAdmin) => void;
  onAbrirPaper: (i: ImovelAdmin) => void;
  onAbrirConsorcio: (i: ImovelAdmin) => void;
  onAbrirVistoria: (i: ImovelAdmin) => void;
  onAbrirQr: (i: DadosImovelQrTour) => void;
  ehGama: boolean;
}) {
  const raiz = useRaizGestao();
  const [limite, setLimite] = useState(12);

  return (
    <section className="imoveis-movel" aria-label="Imóveis em cartões">
      <p>
        {Math.min(limite, dados.length)} de {dados.length} imóveis
      </p>
      {dados.slice(0, limite).map((i) => {
        const dias = calcularDiasCarteira(i);
        const eAntigo = dias > 180;

        return (
          <article className="imovel-movel" key={i.id}>
            <Foto src={i.fotos[0]?.url} alt="" />
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <small>
                  {i.codigo} · {STATUS[i.status]}
                </small>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "1px 6px",
                    borderRadius: "8px",
                    background: eAntigo ? "#ffe4e6" : "#f1f5f9",
                    color: eAntigo ? "#be123c" : "#475569",
                  }}
                >
                  {dias} dias na carteira
                </span>
              </div>
              <h2>
                <Link to={`${raiz}/imoveis/${i.id}`}>{i.titulo}</Link>
              </h2>
              <p>
                {precos(i)
                  .map((p) => p.valor)
                  .join(" · ")}
              </p>
              <p>
                {i.bairro} · {i.validacao.ok ? "Cadastro válido" : "Cadastro com pendências"}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                {eAntigo && (
                  <button
                    type="button"
                    onClick={() => onAbrirRelatorio(i)}
                    style={{
                      padding: "4px 8px",
                      background: "#fff1f2",
                      color: "#be123c",
                      border: "1px solid #fecdd3",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <AlertTriangle size={13} /> Nova análise
                  </button>
                )}
                <button
                  type="button"
                  title="Vistoria pericial do imóvel com Inteligência Artificial e Laudo Oficial"
                  onClick={() => onAbrirVistoria(i)}
                  style={{
                    padding: "5px 10px",
                    background: ehGama ? "#fdf8ee" : "#f0f9ff",
                    color: ehGama ? "#8a6d2b" : "#0369a1",
                    border: ehGama ? "1px solid #c6a15b" : "1px solid #38bdf8",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    boxShadow: ehGama ? "0 1px 2px rgba(198, 161, 91, 0.12)" : "0 1px 2px rgba(0, 128, 169, 0.15)",
                  }}
                >
                  <ClipboardCheck size={13} /> {ehGama ? "Vistoria" : "Vistoria IA"}
                </button>
                {ehGama && (
                  <button
                    type="button"
                    title="Simular Consórcio Imobiliário & Cartas Contempladas"
                    onClick={() => onAbrirConsorcio(i)}
                    style={{
                      padding: "5px 10px",
                      background: "#ecfdf5",
                      color: "#065f46",
                      border: "1px solid #a7f3d0",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      boxShadow: "0 1px 2px rgba(6, 95, 70, 0.08)",
                    }}
                  >
                    <Calculator size={13} /> Consórcio
                  </button>
                )}
                <button
                  type="button"
                  title="Gerar Paper em PDF do imóvel para envio via WhatsApp"
                  onClick={() => onAbrirPaper(i)}
                  style={{
                    padding: "5px 10px",
                    background: "#f0fdf4",
                    color: "#047857",
                    border: "1px solid #86efac",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    boxShadow: "0 1px 2px rgba(4, 120, 87, 0.08)",
                  }}
                >
                  <FileText size={13} /> Gerar PDF
                </button>
                {!ehGama && (
                  <>
                    <button
                      type="button"
                      title="Gerar QR Code do Tour para celular"
                      onClick={() =>
                        onAbrirQr({
                          codigo: i.codigo,
                          titulo: i.titulo,
                          slug: i.slug,
                          bairro: i.bairro,
                          cidade: i.cidade,
                          precoVenda: i.precoVenda,
                          precoAluguel: i.precoAluguel,
                          tourUrl: i.tourUrl,
                          fotoCapa: i.fotos[0]?.url,
                          videoUrl: i.videoUrl,
                          videos: i.videos,
                        })
                      }
                      style={{
                        padding: "5px 10px",
                        background: "#ecfdf5",
                        color: "#059669",
                        border: "1px solid #a7f3d0",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        boxShadow: "0 1px 2px rgba(5, 150, 105, 0.08)",
                      }}
                    >
                      <QrCode size={13} /> QR Code
                    </button>
                    {(() => {
                      const info = verificarVideoImovel(i);
                      const linkDestino = info.projetoId
                        ? `/plataforma/estudio-videos?projeto=${info.projetoId}`
                        : `/plataforma/estudio-videos?imovel=${i.id}`;
                      if (info.temVideo) {
                        return (
                          <Link
                            to={linkDestino}
                            title="Vídeo IA Aprovado e Publicado no Anúncio e no QR Code"
                            style={{
                              padding: "5px 10px",
                              background: "#ecfdf5",
                              color: "#059669",
                              border: "1px solid #10b981",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              boxShadow: "0 1px 2px rgba(16, 185, 129, 0.2)",
                            }}
                          >
                            <CheckCircle2 size={13} /> Vídeo IA
                          </Link>
                        );
                      }
                      return (
                        <Link
                          to={linkDestino}
                          title="Gerar Vídeo de Tour IA a partir das Fotos"
                          style={{
                            padding: "5px 10px",
                            background: "#eff6ff",
                            color: "#2563eb",
                            border: "1px solid #bfdbfe",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Video size={13} /> Vídeo IA
                        </Link>
                      );
                    })()}
                  </>
                )}
              </div>
            </div>
          </article>
        );
      })}
      {dados.length > limite && (
        <button type="button" className="plat-botao sec" onClick={() => setLimite(limite + 12)}>
          Mostrar mais imóveis
        </button>
      )}
    </section>
  );
}
