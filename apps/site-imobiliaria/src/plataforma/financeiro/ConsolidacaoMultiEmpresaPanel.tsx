import { Building2, FileSpreadsheet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { reais } from "../../lib/formato";
import { apiFinanceiro, type BalanceteConsolidado, type ConsolidadoGrupo } from "./apiFinanceiro";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

/**
 * Consolidação do grupo calculada do razão de cada empresa. Lançamento marcado com contraparte do grupo é
 * intercompany e sai do consolidado (eliminação); divergência entre os dois lados aparece para conferência.
 * Até 29/11/2026 esta tela trazia empresas, CNPJs, saldos e eliminações fixos.
 */
export default function ConsolidacaoMultiEmpresaPanel({ toast }: Props) {
  const [mesAno, setMesAno] = useState(new Date().toISOString().slice(0, 7));
  const [consolidado, setConsolidado] = useState<ConsolidadoGrupo | null>(null);
  const [balancete, setBalancete] = useState<BalanceteConsolidado | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const [c, b] = await Promise.all([apiFinanceiro.consolidado(mesAno), apiFinanceiro.balanceteConsolidado(mesAno)]);
      setConsolidado(c);
      setBalancete(b);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a consolidação.");
    }
  }, [mesAno]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const exportarCsv = () => {
    if (!balancete) return;
    const cab = [
      "Grupo DRE",
      "Categoria",
      "Natureza",
      ...balancete.empresas.map((e) => e.empresa),
      "Soma",
      "Eliminação",
      "Consolidado",
    ];
    const linhas = balancete.linhas.map((l) => [
      l.grupoDre,
      l.categoria,
      l.natureza,
      ...balancete.empresas.map((e) => (l.porEmpresa[e.empresaId] ?? 0).toFixed(2)),
      l.soma.toFixed(2),
      l.eliminacao.toFixed(2),
      l.consolidado.toFixed(2),
    ]);
    const csv = [cab, ...linhas].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `balancete_consolidado_${mesAno}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast?.("Balancete consolidado exportado.");
  };

  const celula = { padding: "6px 8px", borderBottom: "1px solid #f1f5f9" } as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 16, display: "flex", gap: 8, alignItems: "center" }}>
          <Building2 size={18} /> Consolidação do grupo (razão)
        </h3>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="month" value={mesAno} onChange={(e) => setMesAno(e.target.value)} aria-label="Competência" />
          <button type="button" onClick={exportarCsv} disabled={!balancete?.linhas.length}>
            <FileSpreadsheet size={14} /> Exportar balancete
          </button>
        </div>
      </div>
      {erro && <div style={{ color: "#b91c1c" }}>{erro}</div>}

      {consolidado && (
        <>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <span>Faturamento somado: {reais(consolidado.totalSemEliminacao.faturamentoBruto)}</span>
            <span>
              Eliminações: {reais(consolidado.totalSemEliminacao.faturamentoBruto - consolidado.total.faturamentoBruto)}
            </span>
            <strong>Faturamento consolidado: {reais(consolidado.total.faturamentoBruto)}</strong>
            <span>EBITDA consolidado: {reais(consolidado.total.ebitda)}</span>
            <span>Lucro líquido consolidado: {reais(consolidado.total.lucroLiquido)}</span>
          </div>
          {consolidado.empresas.length === 0 && <div>Nenhum lançamento no razão das empresas do grupo.</div>}
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th style={celula}>Empresa</th>
                <th style={celula}>Faturamento</th>
                <th style={celula}>Receita líquida</th>
                <th style={celula}>EBITDA</th>
                <th style={celula}>Lucro líquido</th>
              </tr>
            </thead>
            <tbody>
              {consolidado.empresas.map((e) => (
                <tr key={e.empresaId}>
                  <td style={celula}>{e.empresa}</td>
                  <td style={celula}>{reais(e.dre.faturamentoBruto)}</td>
                  <td style={celula}>{reais(e.dre.receitaLiquida)}</td>
                  <td style={celula}>{reais(e.dre.ebitda)}</td>
                  <td style={celula}>{reais(e.dre.lucroLiquido)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <strong>Eliminações intercompany</strong>
            {consolidado.eliminacoes.length === 0 ? (
              <div style={{ color: "#64748b" }}>
                Nenhum lançamento marcado com contraparte do grupo nesta competência.
              </div>
            ) : (
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {consolidado.eliminacoes.map((x) => (
                  <li key={`${x.receitaDe}>${x.despesaDe}`}>
                    {x.receitaDeNome} → {x.despesaDeNome}: receita {reais(x.receitaEliminada)}, despesa{" "}
                    {reais(x.despesaEliminada)}
                    {Math.abs(x.divergencia) > 0.009 && (
                      <strong style={{ color: "#b45309" }}> · divergência {reais(x.divergencia)}</strong>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {balancete && balancete.linhas.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <strong>Balancete consolidado por categoria</strong>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th style={celula}>Categoria</th>
                {balancete.empresas.map((e) => (
                  <th key={e.empresaId} style={celula}>
                    {e.empresa}
                  </th>
                ))}
                <th style={celula}>Soma</th>
                <th style={celula}>Eliminação</th>
                <th style={celula}>Consolidado</th>
              </tr>
            </thead>
            <tbody>
              {balancete.linhas.map((l) => (
                <tr key={`${l.grupoDre}|${l.categoria}|${l.natureza}`}>
                  <td style={celula}>
                    {l.categoria} <span style={{ color: "#64748b" }}>({l.natureza})</span>
                  </td>
                  {balancete.empresas.map((e) => (
                    <td key={e.empresaId} style={celula}>
                      {reais(l.porEmpresa[e.empresaId] ?? 0)}
                    </td>
                  ))}
                  <td style={celula}>{reais(l.soma)}</td>
                  <td style={celula}>{reais(l.eliminacao)}</td>
                  <td style={celula}>{reais(l.consolidado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 8 }}>
            Disponibilidades (contas bancárias do razão):{" "}
            {balancete.disponibilidades.map((d) => `${d.empresa} ${reais(d.saldoContas)}`).join(" · ")}
          </div>
        </div>
      )}
    </div>
  );
}
