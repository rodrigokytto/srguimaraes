import { useCallback, useEffect, useState } from "react";
import { AssinaturaTouchModal } from "../plataforma/operacao/AssinaturaTouchModal";
import "../plataforma/operacao/operacao.css";

/**
 * Vistorias na Área do cliente (App do Cliente / PWA):
 * 1. O locatário visualiza o laudo pericial completo dos seus contratos.
 * 2. O próprio cliente pode anexar suas fotos com campo de observação por foto e cômodo.
 * 3. Vistoria automática com IA de visão computacional (escore de conservação e detecção de avarias).
 * 4. Comparativo automático de imagens Entrada x Saída (distinguindo desgaste natural do Art. 23 da Lei 8.245/91).
 * 5. Assinatura eletrônica na tela touch do celular ou via link de anuência WhatsApp.
 * 6. Selamento e download do laudo oficial assinado com certificado digital ICP-Brasil PAdES A1.
 */

interface Foto {
  id: string;
  url?: string;
  legenda: string;
  hashSha256: string;
  dataHora?: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
}

interface Comodo {
  nome: string;
  estadoGeral: string;
  observacoes: string;
  fotos: Foto[];
}

interface LaudoIaAmbiente {
  comodo: string;
  estadoGeral: string;
  avarias: string[];
  nota: number;
  parecer: string;
}

interface LaudoIa {
  analisadoEm: string;
  escoreGeral: number;
  parecerGeral: string;
  totalAvarias: number;
  ambientes: LaudoIaAmbiente[];
}

interface ComparativoItem {
  comodo: string;
  estadoEntrada: string | null;
  estadoSaida: string | null;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA" | "SEM_PARAMETRO";
  parecerTecnico: string;
  avariasNovas: string[];
  responsabilidade: "nenhuma" | "locador_desgaste_natural" | "locatario";
  fotosEntrada: { id: string; legenda: string; hashSha256: string }[];
  fotosSaida: { id: string; legenda: string; hashSha256: string }[];
}

interface ComparativoResultado {
  comparadoEm: string;
  resumoJuridico: string;
  desgasteNaturalIdentificado: boolean;
  danosImputaveisLocatario: boolean;
  totalItensDesgasteNatural: number;
  totalItensAvariasNovas: number;
  itens: ComparativoItem[];
}

interface AssinaturaIcp {
  seladoEm: string;
  titular: string;
  emissor: string;
  numeroSerie: string;
  padrao: string;
  hashPdf: string;
  carimboTempoRfc3161: boolean;
}

interface Vistoria {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: string;
  dataHora: string;
  status: string;
  prazoContestacaoLimite: string | null;
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string; parecerImobiliaria?: string }[];
  laudoIa?: LaudoIa | null;
  comparativoEntradaSaida?: ComparativoResultado | null;
  assinaturaIcp?: AssinaturaIcp | null;
}

const STATUS: Record<string, string> = {
  em_andamento: "Em andamento",
  concluida: "Pronta para conferência",
  contestada: "Contestação em análise",
  assinada: "Assinada e Selada",
};

async function chamarPortal<T>(
  url: string,
  corpo?: unknown,
): Promise<{ ok: true; dados: T } | { ok: false; erro: string }> {
  try {
    const r = await fetch(url, {
      method: corpo === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: corpo === undefined ? {} : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
    if (!r.ok || j.ok === false) return { ok: false, erro: j.erro ?? `Falha (${r.status}).` };
    return { ok: true, dados: j as T };
  } catch {
    return { ok: false, erro: "Sem conexão com o servidor." };
  }
}

function arquivoParaBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

export function PainelVistoriasCliente() {
  const [vistorias, setVistorias] = useState<Vistoria[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [contestar, setContestar] = useState<{ vistoriaId: string; comodoNome: string; relato: string } | null>(null);

  // Upload de fotos pelo cliente
  const [modalFoto, setModalFoto] = useState<{
    vistoriaId: string;
    comodoNome: string;
    legenda: string;
    avariaDetectada: boolean;
    tipoAvaria: string;
    arquivo?: File;
  } | null>(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  // Vistoria Automática IA e Comparativo
  const [processandoIa, setProcessandoIa] = useState<string | null>(null);
  const [comparativoAberto, setComparativoAberto] = useState<Record<string, ComparativoResultado>>({});

  // Assinatura touch
  const [modalAssinatura, setModalAssinatura] = useState<Vistoria | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamarPortal<{ vistorias: Vistoria[] }>("/api/cliente/vistorias");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setVistorias(r.dados.vistorias);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const acao = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) return setErro(r.erro ?? "Falha na operação.");
    setErro(null);
    setAviso(msg);
    setContestar(null);
    setModalFoto(null);
    setModalAssinatura(null);
    await carregar();
  };

  const enviarFotoCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalFoto || !modalFoto.arquivo) return setErro("Selecione uma foto para anexar.");
    setEnviandoFoto(true);
    setErro(null);
    try {
      const base64 = await arquivoParaBase64(modalFoto.arquivo);
      const gps = await new Promise<string | undefined>((resolve) =>
        navigator.geolocation
          ? navigator.geolocation.getCurrentPosition(
              (p) => resolve(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
              () => resolve(undefined),
              { timeout: 5000 },
            )
          : resolve(undefined),
      );

      const r = await chamarPortal(`/api/cliente/vistorias/${modalFoto.vistoriaId}/fotos`, {
        comodoNome: modalFoto.comodoNome,
        imagemBase64: base64,
        mime: modalFoto.arquivo.type || "image/jpeg",
        legenda: modalFoto.legenda.trim() || `Foto registrada pelo cliente em ${modalFoto.comodoNome}`,
        ...(gps ? { gps } : {}),
        avariaDetectada: modalFoto.avariaDetectada,
        ...(modalFoto.tipoAvaria ? { tipoAvaria: modalFoto.tipoAvaria } : {}),
      });

      if (!r.ok) {
        setErro(r.erro);
      } else {
        setAviso(`Foto adicionada com sucesso no cômodo ${modalFoto.comodoNome}.`);
        setModalFoto(null);
        await carregar();
      }
    } catch {
      setErro("Falha ao processar arquivo da foto.");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const dispararVistoriaIa = async (vistoriaId: string) => {
    setProcessandoIa(vistoriaId);
    setErro(null);
    try {
      const r = await chamarPortal<{ laudoIa: LaudoIa }>(
        `/api/cliente/vistorias/${vistoriaId}/vistoria-automatica`,
        {},
      );
      if (!r.ok) setErro(r.erro);
      else {
        setAviso("Vistoria automática por IA concluída! Escore pericial calculado.");
        await carregar();
      }
    } finally {
      setProcessandoIa(null);
    }
  };

  const carregarComparativo = async (vistoriaId: string) => {
    setErro(null);
    const r = await chamarPortal<{ comparativo: ComparativoResultado }>(
      `/api/cliente/vistorias/${vistoriaId}/comparativo`,
    );
    if (!r.ok) setErro(r.erro);
    else {
      setComparativoAberto((prev) => ({ ...prev, [vistoriaId]: r.dados.comparativo }));
      setAviso("Comparativo pericial de Entrada x Saída atualizado com sucesso.");
    }
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Minhas Vistorias de Imóveis</h1>
          <p>
            Anexe suas fotos com observações periciais, confira a vistoria automática com IA, compare imagens de entrada
            e saída e assine digitalmente na tela ou via WhatsApp.
          </p>
        </div>
      </div>

      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      {vistorias && vistorias.length === 0 && (
        <div className="op-vazio">Nenhuma vistoria dos seus contratos de locação até o momento.</div>
      )}

      {vistorias?.map((v) => {
        const prazoAberto = !!v.prazoContestacaoLimite && new Date(v.prazoContestacaoLimite) > new Date();
        const jaAssinei = v.assinaturas.some((a) => a.papel === "locatario");
        const comp = comparativoAberto[v.id] || v.comparativoEntradaSaida;

        return (
          <section key={v.id} className="op-cartao">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <h2>
                Vistoria de {v.tipoVistoria.toUpperCase()} · Protocolo {v.protocolo}
              </h2>
              <div>
                <span className="op-selo">{STATUS[v.status] ?? v.status}</span>
                {v.assinaturaIcp && (
                  <span className="op-badge-icp" style={{ marginLeft: "8px" }}>
                    ✓ Selado ICP-Brasil A1 (PAdES)
                  </span>
                )}
              </div>
            </div>

            <div style={{ color: "#475569", fontSize: "0.9rem" }}>
              <strong>Imóvel:</strong> {v.imovelCodigo} — {v.imovelTitulo} · Realizada em{" "}
              {new Date(v.dataHora).toLocaleString("pt-BR")}
            </div>

            {prazoAberto && (
              <div className="op-aviso info">
                ⏰ Prazo para envio de fotos e contestações aberto até{" "}
                <strong>{new Date(v.prazoContestacaoLimite!).toLocaleString("pt-BR")}</strong>.
              </div>
            )}

            {/* Ações principais do Cliente */}
            <div className="op-acoes" style={{ marginTop: "6px" }}>
              {v.status !== "assinada" && (
                <button
                  type="button"
                  className="op-botao"
                  onClick={() =>
                    setModalFoto({
                      vistoriaId: v.id,
                      comodoNome: v.comodos[0]?.nome || "Sala",
                      legenda: "",
                      avariaDetectada: false,
                      tipoAvaria: "",
                    })
                  }
                >
                  📷 Anexar Minha Foto com Observação
                </button>
              )}

              <button
                type="button"
                className="op-botao sec"
                disabled={processandoIa === v.id}
                onClick={() => void dispararVistoriaIa(v.id)}
              >
                {processandoIa === v.id ? "Analisando com IA…" : "🤖 Vistoria Automática com IA"}
              </button>

              {v.tipoVistoria === "saida" && (
                <button type="button" className="op-botao sec" onClick={() => void carregarComparativo(v.id)}>
                  🔍 Comparar Entrada x Saída (IA)
                </button>
              )}

              {v.assinaturaIcp && (
                <a
                  href={`/api/cliente/vistorias/${v.id}/laudo-pades-icp`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="op-botao"
                  style={{ background: "#065f46", borderColor: "#065f46", textDecoration: "none" }}
                >
                  📄 Baixar Laudo Oficial ICP-Brasil (PDF)
                </a>
              )}
            </div>

            {/* Box do Laudo Automático por IA */}
            {v.laudoIa && (
              <div className="op-box-ia">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ color: "#166534", fontSize: "1rem" }}>
                    🎯 Parecer Técnico da Vistoria Automática (IA)
                  </strong>
                  <span
                    style={{
                      background: v.laudoIa.escoreGeral >= 8.0 ? "#dcfce7" : "#fee2e2",
                      color: v.laudoIa.escoreGeral >= 8.0 ? "#166534" : "#991b1b",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                    }}
                  >
                    Escore de Conservação: {v.laudoIa.escoreGeral.toFixed(1)} / 10
                  </span>
                </div>
                <p style={{ margin: "6px 0 8px", fontSize: "0.88rem", color: "#334155" }}>{v.laudoIa.parecerGeral}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {v.laudoIa.ambientes.map((amb) => (
                    <div
                      key={amb.comodo}
                      style={{
                        padding: "4px 8px",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        fontSize: "0.8rem",
                      }}
                    >
                      <strong>{amb.comodo}:</strong> Nota {amb.nota.toFixed(1)} ({amb.estadoGeral})
                      {amb.avarias.length > 0 && (
                        <span style={{ color: "#dc2626", marginLeft: "4px" }}>· {amb.avarias.length} ressalva(s)</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Box Comparativo Entrada x Saída com Distinção de Desgaste Natural (Lei 8.245/91) */}
            {comp && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "12px",
                  marginTop: "8px",
                }}
              >
                <strong style={{ color: "#0f766e", fontSize: "0.95rem" }}>
                  ⚖️ Comparativo Pericial de Imagens: Entrada vs. Saída
                </strong>
                <p style={{ margin: "4px 0 10px", fontSize: "0.85rem", color: "#475569" }}>{comp.resumoJuridico}</p>
                <div className="op-tabela-rolagem">
                  <table className="op-tabela">
                    <thead>
                      <tr>
                        <th>Cômodo</th>
                        <th>Entrada</th>
                        <th>Saída</th>
                        <th>Classificação Pericial</th>
                        <th>Responsabilidade Legal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comp.itens.map((it) => (
                        <tr key={it.comodo}>
                          <td>
                            <strong>{it.comodo}</strong>
                          </td>
                          <td>{it.estadoEntrada || "—"}</td>
                          <td>{it.estadoSaida || "—"}</td>
                          <td>
                            <span
                              className={`op-selo ${
                                it.statusComparacao === "IDENTICO"
                                  ? "bom"
                                  : it.statusComparacao === "DESGASTE_NATURAL"
                                    ? "alerta"
                                    : "ruim"
                              }`}
                            >
                              {it.statusComparacao === "IDENTICO"
                                ? "Idêntico"
                                : it.statusComparacao === "DESGASTE_NATURAL"
                                  ? "Desgaste Natural de Uso"
                                  : it.statusComparacao === "AVARIA_DETECTADA"
                                    ? "Avaria Detectada"
                                    : "Sem Parâmetro"}
                            </span>
                            <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                              {it.parecerTecnico}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontSize: "0.82rem", fontWeight: 500 }}>
                              {it.responsabilidade === "locador_desgaste_natural"
                                ? "Locador (Desgaste Regular - Art. 23, III)"
                                : it.responsabilidade === "locatario"
                                  ? "Locatário (Reparo Necessário)"
                                  : "Isento / Em Conformidade"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tabela de Cômodos com Fotos e Contestações */}
            <div className="op-tabela-rolagem" style={{ marginTop: "10px" }}>
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Cômodo</th>
                    <th>Estado</th>
                    <th>Observações Técnicas</th>
                    <th className="op-num">Fotos Anexadas</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {v.comodos.map((c) => (
                    <tr key={c.nome}>
                      <td>
                        <strong>{c.nome}</strong>
                      </td>
                      <td>{c.estadoGeral}</td>
                      <td>{c.observacoes || "Sem ressalvas relatadas."}</td>
                      <td className="op-num">
                        <strong>{c.fotos.length}</strong> foto(s)
                      </td>
                      <td>
                        <div className="op-acoes">
                          {prazoAberto && v.status !== "assinada" && (
                            <>
                              <button
                                type="button"
                                className="op-botao sec"
                                style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                                onClick={() =>
                                  setModalFoto({
                                    vistoriaId: v.id,
                                    comodoNome: c.nome,
                                    legenda: "",
                                    avariaDetectada: false,
                                    tipoAvaria: "",
                                  })
                                }
                              >
                                + Foto
                              </button>
                              <button
                                type="button"
                                className="op-botao sec"
                                style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                                onClick={() => setContestar({ vistoriaId: v.id, comodoNome: c.nome, relato: "" })}
                              >
                                Contestar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Galeria de Fotos com Observações e Hashes SHA-256 */}
            {v.comodos.some((c) => c.fotos.length > 0) && (
              <div style={{ marginTop: "12px" }}>
                <strong style={{ fontSize: "0.92rem", color: "#334155" }}>
                  📸 Fotos Registradas na Vistoria (com Observação por Foto e Cômodo):
                </strong>
                <div className="op-galeria-fotos">
                  {v.comodos.flatMap((c) =>
                    c.fotos.map((f) => (
                      <div key={f.id} className="op-foto-card">
                        <img
                          src={f.url || `/api/cliente/vistorias/${v.id}/fotos/${f.id}`}
                          alt={f.legenda || `Foto ${c.nome}`}
                          className="op-foto-thumb"
                          loading="lazy"
                          onError={(e) => {
                            // fallback quando estiver sem backend real de imagem
                            (e.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                        <div className="op-foto-info">
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ fontWeight: 600, color: "#0f766e" }}>{c.nome}</span>
                            {f.avariaDetectada && <span className="op-selo ruim">Avaria</span>}
                          </div>
                          <div>{f.legenda || "Sem observação"}</div>
                          <div className="op-foto-hash" title={`Hash SHA-256: ${f.hashSha256}`}>
                            🔒 SHA-256: {f.hashSha256.slice(0, 16)}…
                          </div>
                        </div>
                      </div>
                    )),
                  )}
                </div>
              </div>
            )}

            {/* Formulário de Contestação */}
            {contestar?.vistoriaId === v.id && (
              <form
                className="op-form"
                style={{ marginTop: "10px" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void acao(
                    chamarPortal(`/api/cliente/vistorias/${v.id}/contestar`, {
                      comodoNome: contestar.comodoNome,
                      relato: contestar.relato,
                    }),
                    "Contestação enviada à imobiliária com sucesso.",
                  );
                }}
              >
                <label className="op-inteiro">
                  <strong>O que está diferente em “{contestar.comodoNome}”?</strong>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Descreva detalhadamente a divergência ou vício pré-existente..."
                    value={contestar.relato}
                    onChange={(e) => setContestar({ ...contestar, relato: e.target.value })}
                  />
                </label>
                <div className="op-acoes">
                  <button type="submit" className="op-botao">
                    Enviar Contestação
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setContestar(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* Histórico de Contestações */}
            {v.contestacoes.length > 0 && (
              <div style={{ marginTop: "10px", padding: "10px", background: "#f8fafc", borderRadius: "6px" }}>
                <strong>Histórico de Contestações:</strong>
                {v.contestacoes.map((c) => (
                  <div key={c.id} style={{ marginTop: "4px", fontSize: "0.85rem" }}>
                    • <strong>{c.comodoNome}:</strong> {c.relato} —{" "}
                    <span
                      className={`op-selo ${
                        c.status === "deferida" ? "bom" : c.status === "indeferida" ? "ruim" : "alerta"
                      }`}
                    >
                      {c.status === "em_analise" ? "Em análise" : c.status === "deferida" ? "Deferida" : "Indeferida"}
                    </span>
                    {c.parecerImobiliaria && (
                      <div style={{ color: "#475569", marginLeft: "12px", fontStyle: "italic" }}>
                        Parecer da Imobiliária: {c.parecerImobiliaria}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Assinatura do Cliente */}
            <div className="op-acoes" style={{ marginTop: "12px", alignItems: "center" }}>
              {v.status === "concluida" && !jaAssinei && (
                <>
                  <button
                    type="button"
                    className="op-botao"
                    onClick={() => setModalAssinatura(v)}
                    style={{ fontWeight: 600 }}
                  >
                    ✍️ Assinar na Tela do Celular (Touch)
                  </button>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={() =>
                      void acao(
                        chamarPortal(`/api/cliente/vistorias/${v.id}/assinar`, {}),
                        "Assinatura eletrônica de concordância registrada.",
                      )
                    }
                  >
                    Li e Concordo (Assinatura Simples Lei 14.063/2020)
                  </button>
                </>
              )}
              {jaAssinei && <span className="op-selo bom">✓ Você já assinou este laudo</span>}
            </div>

            {/* Informações da Assinatura Digital ICP-Brasil */}
            {v.assinaturaIcp && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "10px",
                  border: "1px solid #10b981",
                  borderRadius: "6px",
                  background: "#ecfdf5",
                  fontSize: "0.82rem",
                  color: "#065f46",
                }}
              >
                <div>
                  <strong>Certificação Digital ICP-Brasil:</strong> {v.assinaturaIcp.padrao}
                </div>
                <div>
                  Titular: {v.assinaturaIcp.titular} · Emissor: {v.assinaturaIcp.emissor}
                </div>
                <div style={{ fontFamily: "monospace", fontSize: "0.75rem", marginTop: "2px" }}>
                  Hash SHA-256 do Documento: {v.assinaturaIcp.hashPdf} · Carimbo do Tempo RFC 3161: Ativo
                </div>
              </div>
            )}
          </section>
        );
      })}

      {/* Modal para Upload de Foto pelo Cliente com Campo de Observação */}
      {modalFoto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            className="op-cartao"
            style={{ width: "100%", maxWidth: "480px", background: "#fff", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 style={{ color: "#0f766e" }}>Anexar Foto na Vistoria</h2>
              <button
                type="button"
                onClick={() => setModalFoto(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
              Fotografe ou anexe imagens com observações específicas para cada cômodo.
            </p>

            <form className="op-form" onSubmit={(e) => void enviarFotoCliente(e)}>
              <label className="op-inteiro">
                Cômodo
                <input
                  required
                  value={modalFoto.comodoNome}
                  onChange={(e) => setModalFoto({ ...modalFoto, comodoNome: e.target.value })}
                  placeholder="Ex.: Sala, Cozinha, Quarto 1, Banheiro..."
                />
              </label>

              <label className="op-inteiro">
                Foto do aparelho / câmera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  required
                  onChange={(e) => {
                    const arq = e.target.files?.[0];
                    if (arq) setModalFoto({ ...modalFoto, arquivo: arq });
                  }}
                />
              </label>

              <label className="op-inteiro">
                Observações desta Foto
                <textarea
                  rows={2}
                  value={modalFoto.legenda}
                  onChange={(e) => setModalFoto({ ...modalFoto, legenda: e.target.value })}
                  placeholder="Ex.: Vista da parede norte, pintura uniforme sem marcas..."
                />
              </label>

              <label
                className="op-inteiro"
                style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
              >
                <input
                  type="checkbox"
                  checked={modalFoto.avariaDetectada}
                  onChange={(e) => setModalFoto({ ...modalFoto, avariaDetectada: e.target.checked })}
                />
                <span style={{ fontSize: "0.85rem", color: "#b91c1c", fontWeight: 500 }}>
                  Reportar avaria ou vício visível nesta foto
                </span>
              </label>

              {modalFoto.avariaDetectada && (
                <label className="op-inteiro">
                  Tipo da avaria
                  <input
                    value={modalFoto.tipoAvaria}
                    onChange={(e) => setModalFoto({ ...modalFoto, tipoAvaria: e.target.value })}
                    placeholder="Ex.: Mancha de umidade, trinco no vidro, furo na parede..."
                  />
                </label>
              )}

              <div className="op-acoes" style={{ marginTop: "8px" }}>
                <button type="submit" className="op-botao" disabled={enviandoFoto}>
                  {enviandoFoto ? "Enviando foto…" : "Salvar Foto"}
                </button>
                <button type="button" className="op-botao sec" onClick={() => setModalFoto(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Assinatura Touch e Link de Anuência via WhatsApp */}
      {modalAssinatura && (
        <AssinaturaTouchModal
          titulo="Assinatura Eletrônica da Vistoria"
          subtitulo={`Imóvel: ${modalAssinatura.imovelCodigo} · Protocolo: ${modalAssinatura.protocolo}`}
          papel="Locatário"
          protocolo={modalAssinatura.protocolo}
          urlAnuencia={
            typeof window !== "undefined"
              ? `${window.location.origin}/portal/vistorias?protocolo=${modalAssinatura.protocolo}`
              : ""
          }
          onConfirmar={async () => {
            await acao(
              chamarPortal(`/api/cliente/vistorias/${modalAssinatura.id}/assinar`, {}),
              "Assinatura na tela do celular registrada com sucesso!",
            );
          }}
          onCancelar={() => setModalAssinatura(null)}
        />
      )}
    </div>
  );
}

export default PainelVistoriasCliente;
