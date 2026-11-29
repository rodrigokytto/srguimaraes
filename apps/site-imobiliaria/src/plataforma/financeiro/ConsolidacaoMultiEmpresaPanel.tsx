/**
 * Consolidação do grupo lida do razão (/api/admin/razao/consolidado).
 *
 * Até 29/11/2026 esta aba mostrava empresas, CNPJs, saldos e operações entre empresas fixos no código. Agora:
 * - por empresa, o DRE do mês é o da própria empresa no razão;
 * - o total do grupo sai sem os lançamentos entre empresas do grupo (marcados com a empresa contraparte);
 * - o lado sem par fica listado para acerto;
 * - a trilha de auditoria da empresa é conferida (cadeia SHA-256).
 */
import { Building2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { reais } from "../../lib/formato";
import { apiFinanceiro, type ConsolidadoGrupo, type VerificacaoTrilha } from "./apiFinanceiro";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

const cartao = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 18,
} as const;

export function QuadroConsolidado({ dados }: { dados: ConsolidadoGrupo }) {
  if (!dados.empresas.length)
    return <div style={cartao}>Nenhum lançamento no razão neste mês. Lance receitas e despesas para consolidar.</div>;
  const e = dados.eliminacoes;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ ...cartao, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", color: "#475569" }}>
              <th style={{ padding: 8 }}>Empresa</th>
              <th style={{ padding: 8, textAlign: "right" }}>Faturamento bruto</th>
              <th style={{ padding: 8, textAlign: "right" }}>Receita líquida</th>
              <th style={{ padding: 8, textAlign: "right" }}>EBITDA</th>
              <th style={{ padding: 8, textAlign: "right" }}>Lucro líquido</th>
            </tr>
          </thead>
          <tbody>
            {dados.empresas.map((x) => (
              <tr key={x.empresaId} style={{ borderTop: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>
                  <Building2 size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  {x.empresa}
                </td>
                <td style={{ padding: 8, textAlign: "right" }}>{reais(x.dre.faturamentoBruto)}</td>
                <td style={{ padding: 8, textAlign: "right" }}>{reais(x.dre.receitaLiquida)}</td>
                <td style={{ padding: 8, textAlign: "right" }}>{reais(x.dre.ebitda)}</td>
                <td style={{ padding: 8, textAlign: "right" }}>{reais(x.dre.lucroLiquido)}</td>
              </tr>
            ))}
            <tr style={{ borderTop: "2px solid #0f172a", fontWeight: 700 }}>
              <td style={{ padding: 8 }}>Grupo (sem operações entre empresas)</td>
              <td style={{ padding: 8, textAlign: "right" }}>{reais(dados.total.faturamentoBruto)}</td>
              <td style={{ padding: 8, textAlign: "right" }}>{reais(dados.total.receitaLiquida)}</td>
              <td style={{ padding: 8, textAlign: "right" }}>{reais(dados.total.ebitda)}</td>
              <td style={{ padding: 8, textAlign: "right" }}>{reais(dados.total.lucroLiquido)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style={cartao}>
        <strong>Eliminações</strong>
        <p style={{ margin: "6px 0", fontSize: 13 }}>
          {e.pares === 1 ? "1 par eliminado" : `${e.pares} pares eliminados`} · receitas entre empresas{" "}
          {reais(e.receitasEliminadas)} · despesas entre empresas {reais(e.despesasEliminadas)}
        </p>
        {e.semPar.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <strong style={{ color: "#b45309" }}>Sem par ({e.semPar.length})</strong>
            <ul style={{ margin: "6px 0 0 18px", fontSize: 13 }}>
              {e.semPar.map((s) => (
                <li key={s.lancamentoId}>
                  {s.empresa}: {s.tipo} de {reais(s.valor)} com {s.contraparte}, sem o lançamento do outro lado.
                </li>
              ))}
            </ul>
          </div>
        )}
        {dados.observacao && <p style={{ margin: "8px 0 0", fontSize: 12, color: "#64748b" }}>{dados.observacao}</p>}
      </div>
    </div>
  );
}

export function QuadroTrilha({ verificacao }: { verificacao: VerificacaoTrilha }) {
  const ok = verificacao.integra;
  return (
    <div style={{ ...cartao, display: "flex", gap: 10, alignItems: "center", borderColor: ok ? "#bbf7d0" : "#fecaca" }}>
      {ok ? <ShieldCheck size={18} color="#15803d" /> : <ShieldAlert size={18} color="#b91c1c" />}
      <span style={{ fontSize: 13 }}>
        {ok
          ? `Trilha íntegra: ${verificacao.total} eventos encadeados por SHA-256 nesta empresa.`
          : `Trilha adulterada a partir do evento ${verificacao.quebraEm ?? "?"} (de ${verificacao.total}).`}
      </span>
    </div>
  );
}

export default function ConsolidacaoMultiEmpresaPanel({ toast }: Props) {
  const [mesAno, setMesAno] = useState(() => new Date().toISOString().slice(0, 7));
  const [dados, setDados] = useState<ConsolidadoGrupo | null>(null);
  const [trilha, setTrilha] = useState<VerificacaoTrilha | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const [c, t] = await Promise.all([apiFinanceiro.obterConsolidado(mesAno), apiFinanceiro.verificarTrilha()]);
      setDados(c);
      setTrilha(t);
    } catch (e) {
      const m = (e as Error).message;
      setErro(m);
      toast?.(m, true);
    }
  }, [mesAno, toast]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }}>Consolidação do grupo</h3>
        <label style={{ fontSize: 13 }}>
          Mês{" "}
          <input
            type="month"
            value={mesAno}
            onChange={(e) => setMesAno(e.target.value)}
            aria-label="Mês do consolidado"
          />
        </label>
      </div>
      {erro && <div style={{ ...cartao, borderColor: "#fecaca", color: "#b91c1c" }}>{erro}</div>}
      {trilha && <QuadroTrilha verificacao={trilha} />}
      {dados ? <QuadroConsolidado dados={dados} /> : !erro && <div style={cartao}>Carregando o razão…</div>}
    </div>
  );
}
