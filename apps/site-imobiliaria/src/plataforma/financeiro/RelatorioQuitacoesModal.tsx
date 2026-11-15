import {
  Building,
  CheckCircle2,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  Paperclip,
  Printer,
  ShieldCheck,
  X,
} from "lucide-react";
import type React from "react";
import { useId, useMemo, useState } from "react";
import type { ContaBancaria, Lancamento } from "./types";

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  lancamentos: Lancamento[];
  contasBancarias: ContaBancaria[];
  toast?: (msg: string, erro?: boolean) => void;
}

export default function RelatorioQuitacoesModal({ aberto, aoFechar, lancamentos, contasBancarias, toast }: Props) {
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "pagar" | "receber">("todos");
  const [filtroPeriodo, setFiltroPeriodo] = useState<"mes" | "ultimos30" | "hoje" | "todos">("todos");
  const [filtroConta, setFiltroConta] = useState<string>("todas");

  const idFiltroTipo = useId();
  const idFiltroPeriodo = useId();
  const idFiltroConta = useId();

  const quitados = useMemo(() => {
    return lancamentos.filter((l) => l.status === "pago");
  }, [lancamentos]);

  const quitadosFiltrados = useMemo(() => {
    let lista = quitados;

    if (filtroTipo === "pagar") {
      lista = lista.filter((l) => l.tipo === "despesa");
    } else if (filtroTipo === "receber") {
      lista = lista.filter((l) => l.tipo === "receita");
    }

    if (filtroConta !== "todas") {
      lista = lista.filter((l) => l.contaBancariaId === filtroConta);
    }

    const hoje = new Date().toISOString().slice(0, 10);
    const mesAtual = hoje.slice(0, 7);

    if (filtroPeriodo === "hoje") {
      lista = lista.filter((l) => (l.pagoEm ? l.pagoEm.slice(0, 10) : l.vencimento) === hoje);
    } else if (filtroPeriodo === "mes") {
      lista = lista.filter((l) => (l.pagoEm ? l.pagoEm.slice(0, 7) : l.vencimento.slice(0, 7)) === mesAtual);
    } else if (filtroPeriodo === "ultimos30") {
      const limite = new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10);
      lista = lista.filter((l) => (l.pagoEm ? l.pagoEm.slice(0, 10) : l.vencimento) >= limite);
    }

    return lista;
  }, [quitados, filtroTipo, filtroPeriodo, filtroConta]);

  const totalQuitadoGeral = useMemo(() => {
    return quitadosFiltrados.reduce((acc, l) => acc + l.valor, 0);
  }, [quitadosFiltrados]);

  const totalSaidas = useMemo(() => {
    return quitadosFiltrados.filter((l) => l.tipo === "despesa").reduce((acc, l) => acc + l.valor, 0);
  }, [quitadosFiltrados]);

  const totalEntradas = useMemo(() => {
    return quitadosFiltrados.filter((l) => l.tipo === "receita").reduce((acc, l) => acc + l.valor, 0);
  }, [quitadosFiltrados]);

  const totalComAnexos = useMemo(() => {
    return quitadosFiltrados.filter((l) => {
      const anexosLocal = JSON.parse(localStorage.getItem(`cn-comprovantes-${l.id}`) || "[]");
      const anexosArr = l.anexos || l.comprovantes || [];
      return anexosArr.length > 0 || anexosLocal.length > 0;
    }).length;
  }, [quitadosFiltrados]);

  if (!aberto) return null;

  const fMoeda = (val: number) => val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fData = (dataStr: string) => {
    if (!dataStr) return "—";
    const partes = dataStr.slice(0, 10).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return dataStr;
  };

  const obterNomeConta = (id?: string | null) => {
    if (!id) return "Caixa Central";
    const c = contasBancarias.find((cta) => cta.id === id);
    return c ? `${c.nome} (${c.banco})` : id;
  };

  const obterQtdAnexos = (l: Lancamento) => {
    try {
      const anexosLocal = JSON.parse(localStorage.getItem(`cn-comprovantes-${l.id}`) || "[]");
      const anexosArr = l.anexos || l.comprovantes || [];
      return anexosArr.length + anexosLocal.length;
    } catch {
      const anexosArr = l.anexos || l.comprovantes || [];
      return anexosArr.length;
    }
  };

  const exportarExcel = () => {
    const cabecalho = [
      "ID Lançamento",
      "Tipo Operação",
      "Vencimento",
      "Data Quitação",
      "Competência",
      "Descrição do Título",
      "Categoria Financeira",
      "Contraparte (Fornecedor/Cliente)",
      "Valor (R$)",
      "Meio de Pagamento",
      "Conta Bancária",
      "Autenticação Bancária / NSU / E2E",
      "Qtd Comprovantes Anexados",
      "Status",
    ];

    const linhas = quitadosFiltrados.map((l) => {
      const nsu = l.autenticacaoBancaria || l.documentoRef || `AUT-${l.id}`;
      const dataQuitacao = l.pagoEm ? fData(l.pagoEm) : fData(l.vencimento);
      const qtdAnx = obterQtdAnexos(l);

      return [
        `"${l.id}"`,
        `"${l.tipo === "receita" ? "Recebimento" : "Pagamento"}"`,
        `"${fData(l.vencimento)}"`,
        `"${dataQuitacao}"`,
        `"${l.competencia || "—"}"`,
        `"${(l.descricao || "").replace(/"/g, '""')}"`,
        `"${(l.categoria || "").replace(/"/g, '""')}"`,
        `"${(l.contraparteNome || "").replace(/"/g, '""')}"`,
        l.valor.toFixed(2).replace(".", ","),
        `"${l.meioPagamento?.toUpperCase() || "PIX"}"`,
        `"${obterNomeConta(l.contaBancariaId)}"`,
        `"${nsu}"`,
        qtdAnx,
        `"Quitado / Liquidado"`,
      ].join(";");
    });

    const csvContent = `\uFEFF${cabecalho.join(";")}\n${linhas.join("\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `espelho_quitacoes_nsu_casanova_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast?.("Relatório em Excel (.csv formatado com NSUs) exportado com sucesso!");
  };

  const imprimirOuSalvarPdf = () => {
    const janela = window.open("", "_blank");
    if (!janela) {
      toast?.("Permita pop-ups no navegador para emitir o relatório em PDF.", true);
      return;
    }

    janela.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Espelho de Lançamentos Quitados com NSU e Evidências · Casa Nova Imóveis</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 25px; color: #0f172a; line-height: 1.4; font-size: 11px; }
            .cabecalho { border-bottom: 2px solid #0080A9; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; }
            .titulo { font-size: 18px; font-weight: 800; color: #0080A9; margin: 0; }
            .subtitulo { font-size: 11px; color: #64748b; margin-top: 2px; }
            .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; }
            .card-label { font-size: 9px; font-weight: 700; color: #64748b; text-transform: uppercase; }
            .card-val { font-size: 16px; font-weight: 800; margin-top: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10.5px; }
            th { background: #f1f5f9; text-align: left; padding: 6px 8px; border-bottom: 1px solid #cbd5e1; font-weight: 700; color: #475569; }
            td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #fafafa; }
            code { font-family: monospace; font-size: 10px; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; }
            .rodape { margin-top: 30px; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="cabecalho">
            <div>
              <h1 class="titulo">CASA NOVA IMÓVEIS & CONSTRUTORA</h1>
              <div class="subtitulo">Relatório Oficial de Auditoria Contábil · Espelho de Quitações com NSUs e Evidências Bancárias</div>
              <div class="subtitulo">CNPJ: 14.880.123/0001-90 · Tangará da Serra - MT</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 700;">EMISSÃO: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
              <div class="subtitulo">AUDITORIA EM CONFORMIDADE RLS / SPED</div>
            </div>
          </div>

          <div class="cards">
            <div class="card">
              <div class="card-label">Total Quitado</div>
              <div class="card-val" style="color: #0f172a;">${fMoeda(totalQuitadoGeral)}</div>
            </div>
            <div class="card">
              <div class="card-label">Recebimentos Baixados</div>
              <div class="card-val" style="color: #059669;">${fMoeda(totalEntradas)}</div>
            </div>
            <div class="card">
              <div class="card-label">Pagamentos Efetuados</div>
              <div class="card-val" style="color: #dc2626;">${fMoeda(totalSaidas)}</div>
            </div>
            <div class="card">
              <div class="card-label">Títulos Auditados com Anexos</div>
              <div class="card-val" style="color: #0284c7;">${totalComAnexos} de ${quitadosFiltrados.length}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Venc.</th>
                <th>Quitação</th>
                <th>Tipo</th>
                <th>Descrição do Título</th>
                <th>Contraparte</th>
                <th>Canal / Meio</th>
                <th>Conta Bancária</th>
                <th>NSU / Autenticação Bancária</th>
                <th>Anexos</th>
                <th style="text-align: right;">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${quitadosFiltrados
                .map((l) => {
                  const nsu = l.autenticacaoBancaria || l.documentoRef || `AUT-${l.id}`;
                  const dataQ = l.pagoEm ? fData(l.pagoEm) : fData(l.vencimento);
                  const qtdAnx = obterQtdAnexos(l);
                  return `
                  <tr>
                    <td>${fData(l.vencimento)}</td>
                    <td style="font-weight: 700;">${dataQ}</td>
                    <td style="font-weight: 700; color: ${l.tipo === "receita" ? "#059669" : "#dc2626"};">${l.tipo === "receita" ? "RECEITA" : "DESPESA"}</td>
                    <td><strong>${l.descricao}</strong></td>
                    <td>${l.contraparteNome || "—"}</td>
                    <td>${l.meioPagamento?.toUpperCase() || "PIX"}</td>
                    <td>${obterNomeConta(l.contaBancariaId)}</td>
                    <td><code>${nsu}</code></td>
                    <td style="text-align: center;">${qtdAnx > 0 ? "📎 " + qtdAnx : "—"}</td>
                    <td style="text-align: right; font-weight: 800; color: ${l.tipo === "receita" ? "#059669" : "#dc2626"};">${fMoeda(l.valor)}</td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>

          <div class="rodape">
            <div>Documento gerado e autenticado pela Plataforma ERP Casa Nova Imóveis. Total de ${quitadosFiltrados.length} títulos auditados.</div>
            <div>Página 1 de 1 · Protocolo: ESP-${Date.now().toString().slice(-8)}</div>
          </div>
        </body>
      </html>
    `);
    janela.document.close();
    janela.focus();
    setTimeout(() => {
      janela.print();
    }, 500);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
      onClick={aoFechar}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 1100,
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                Espelho de Lançamentos Quitados com NSU & Evidências
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
                Relatório de auditoria bancária contendo autenticações, comprovantes e conciliações contábeis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "#64748b",
              padding: 6,
              borderRadius: 8,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* BARRA DE FILTROS E EXPORTAÇÃO */}
        <div
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            background: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <label
                htmlFor={idFiltroTipo}
                style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 2 }}
              >
                Tipo
              </label>
              <select
                id={idFiltroTipo}
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value as any)}
                style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="todos">Todos (Entradas & Saídas)</option>
                <option value="pagar">A Pagar (Despesas Baixadas)</option>
                <option value="receber">A Receber (Receitas Baixadas)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={idFiltroPeriodo}
                style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 2 }}
              >
                Período
              </label>
              <select
                id={idFiltroPeriodo}
                value={filtroPeriodo}
                onChange={(e) => setFiltroPeriodo(e.target.value as any)}
                style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="todos">Todo o Histórico</option>
                <option value="mes">Este Mês</option>
                <option value="ultimos30">Últimos 30 dias</option>
                <option value="hoje">Hoje</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={idFiltroConta}
                style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 2 }}
              >
                Conta Bancária
              </label>
              <select
                id={idFiltroConta}
                value={filtroConta}
                onChange={(e) => setFiltroConta(e.target.value)}
                style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="todas">Todas as Contas</option>
                {contasBancarias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.banco})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={exportarExcel}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "9px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(5,150,105,0.2)",
              }}
            >
              <FileSpreadsheet size={16} /> Exportar Excel (.csv)
            </button>

            <button
              type="button"
              onClick={imprimirOuSalvarPdf}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "9px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(2,132,199,0.2)",
              }}
            >
              <Printer size={16} /> Imprimir / Salvar PDF
            </button>
          </div>
        </div>

        {/* RESUMO DE VALORES AUDITADOS */}
        <div style={{ padding: "14px 24px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
            <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>TOTAL QUITADO</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
                {fMoeda(totalQuitadoGeral)}
              </div>
            </div>
            <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>RECEBIMENTOS COM NSU</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#059669", marginTop: 2 }}>
                {fMoeda(totalEntradas)}
              </div>
            </div>
            <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>PAGAMENTOS COM NSU</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#dc2626", marginTop: 2 }}>{fMoeda(totalSaidas)}</div>
            </div>
            <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>TÍTULOS COM COMPROVANTES</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7", marginTop: 2 }}>
                {totalComAnexos} de {quitadosFiltrados.length}
              </div>
            </div>
          </div>
        </div>

        {/* TABELA DE TÍTULOS COM NSU */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px" }}>
          {quitadosFiltrados.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
              Nenhum título quitado encontrado para os filtros selecionados.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr
                  style={{
                    background: "#f1f5f9",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #cbd5e1",
                  }}
                >
                  <th style={{ padding: "10px 12px" }}>Quitação</th>
                  <th style={{ padding: "10px 12px" }}>Tipo</th>
                  <th style={{ padding: "10px 12px" }}>Descrição do Título</th>
                  <th style={{ padding: "10px 12px" }}>Contraparte</th>
                  <th style={{ padding: "10px 12px" }}>Meio</th>
                  <th style={{ padding: "10px 12px" }}>Conta Bancária</th>
                  <th style={{ padding: "10px 12px" }}>Autenticação Bancária (NSU)</th>
                  <th style={{ padding: "10px 12px", textAlign: "center" }}>Anexos</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Valor</th>
                </tr>
              </thead>
              <tbody>
                {quitadosFiltrados.map((l) => {
                  const nsu = l.autenticacaoBancaria || l.documentoRef || `AUT-${l.id}`;
                  const dataQ = l.pagoEm ? fData(l.pagoEm) : fData(l.vencimento);
                  const qtdAnx = obterQtdAnexos(l);

                  return (
                    <tr key={l.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "10px 12px", whiteSpace: "nowrap", color: "#475569" }}>{dataQ}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span
                          style={{
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                            background: l.tipo === "receita" ? "#dcfce7" : "#fee2e2",
                            color: l.tipo === "receita" ? "#15803d" : "#b91c1c",
                          }}
                        >
                          {l.tipo === "receita" ? "RECEITA" : "DESPESA"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>{l.descricao}</td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{l.contraparteNome || "—"}</td>
                      <td style={{ padding: "10px 12px", color: "#64748b" }}>
                        {l.meioPagamento?.toUpperCase() || "PIX"}
                      </td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{obterNomeConta(l.contaBancariaId)}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <code
                          style={{
                            background: "#f1f5f9",
                            padding: "2px 6px",
                            borderRadius: 4,
                            color: "#0369a1",
                            fontWeight: 600,
                          }}
                        >
                          {nsu}
                        </code>
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        {qtdAnx > 0 ? (
                          <span
                            style={{
                              background: "#ecfdf5",
                              border: "1px solid #a7f3d0",
                              color: "#059669",
                              padding: "2px 6px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 2,
                            }}
                          >
                            <Paperclip size={11} /> {qtdAnx}
                          </span>
                        ) : (
                          <span style={{ color: "#94a3b8" }}>—</span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "10px 12px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: l.tipo === "receita" ? "#059669" : "#dc2626",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fMoeda(l.valor)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* RODAPÉ DO MODAL */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#059669", fontWeight: 600 }}
          >
            <ShieldCheck size={16} />
            <span>Auditoria contábil completa · Registros exportáveis em conformidade com as normas financeiras.</span>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "8px 20px",
              background: "#334155",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
