import { useCallback, useEffect, useState } from "react";
import "../plataforma/operacao/operacao.css";

/**
 * Informe para o Imposto de Renda na Área do cliente, com os valores do Portal: repasses recebidos pelo
 * proprietário (e a taxa de administração) e aluguéis pagos pelo locatário, mês a mês. Sem números fixos.
 */

interface Informe {
  ano: number;
  contratos: {
    contratoId: string;
    referencia: string;
    imovelCodigo: string | null;
    locatarioNome: string;
    meses: { mes: number; repasseLiquido: number; taxaAdministracao: number }[];
  }[];
  totalRepasses: number;
  totalTaxaAdministracao: number;
  alugueisPagos: { contratoId: string; referencia: string; meses: { mes: number; aluguelPago: number }[] }[];
  totalAlugueisPagos: number;
  observacao: string;
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface Props {
  clienteNome: string;
  papel: string;
}

export default function PainelInformeRendimentosIrpf({ clienteNome }: Props) {
  const [ano, setAno] = useState(new Date().getFullYear() - 1);
  const [informe, setInforme] = useState<Informe | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch(`/api/cliente/informe-rendimentos?ano=${ano}`, { credentials: "same-origin" });
      const j = (await r.json()) as { ok?: boolean; erro?: string; informe?: Informe };
      if (!r.ok || !j.informe) {
        setErro(j.erro ?? "Não foi possível carregar o informe.");
        setInforme(null);
        return;
      }
      setErro(null);
      setInforme(j.informe);
    } catch {
      setErro("Sem conexão.");
    }
  }, [ano]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const vazio = informe && informe.contratos.length === 0 && informe.alugueisPagos.length === 0;

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Informe para o Imposto de Renda</h1>
          <p>{clienteNome} · valores registrados no Portal no ano-calendário.</p>
        </div>
        <div className="op-acoes">
          <label>
            Ano{" "}
            <input
              type="number"
              min={2000}
              max={2100}
              value={ano}
              onChange={(e) => setAno(Number(e.target.value))}
              style={{ width: 90 }}
            />
          </label>
          <button type="button" className="op-botao sec" onClick={() => window.print()}>
            Imprimir
          </button>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {vazio && <div className="op-vazio">Nenhum repasse ou pagamento de aluguel registrado em {ano}.</div>}
      {informe && informe.contratos.length > 0 && (
        <section className="op-cartao">
          <h2>Aluguéis recebidos (repasses ao proprietário)</h2>
          {informe.contratos.map((k) => (
            <div key={k.contratoId}>
              <strong>
                Contrato {k.referencia}
                {k.imovelCodigo ? ` · imóvel ${k.imovelCodigo}` : ""} · locatário {k.locatarioNome}
              </strong>
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Mês</th>
                      <th className="op-num">Repasse recebido</th>
                      <th className="op-num">Taxa de administração</th>
                    </tr>
                  </thead>
                  <tbody>
                    {k.meses.map((m) => (
                      <tr key={m.mes}>
                        <td>{MESES[m.mes - 1]}</td>
                        <td className="op-num">{brl(m.repasseLiquido)}</td>
                        <td className="op-num">{brl(m.taxaAdministracao)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <div>
            Total de repasses: <strong>{brl(informe.totalRepasses)}</strong> · Taxa de administração:{" "}
            <strong>{brl(informe.totalTaxaAdministracao)}</strong>
          </div>
        </section>
      )}
      {informe && informe.alugueisPagos.length > 0 && (
        <section className="op-cartao">
          <h2>Aluguéis pagos</h2>
          {informe.alugueisPagos.map((k) => (
            <div key={k.contratoId}>
              <strong>Contrato {k.referencia}</strong>
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <tbody>
                    {k.meses
                      .filter((m) => m.aluguelPago > 0)
                      .map((m) => (
                        <tr key={m.mes}>
                          <td>{MESES[m.mes - 1]}</td>
                          <td className="op-num">{brl(m.aluguelPago)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <div>
            Total pago no ano: <strong>{brl(informe.totalAlugueisPagos)}</strong>
          </div>
        </section>
      )}
      {informe && <div className="op-aviso info">{informe.observacao}</div>}
    </div>
  );
}
