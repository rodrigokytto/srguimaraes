import { useCallback, useEffect, useState } from "react";
import { apiFinanceiro, type MovimentoContaDigital, type SituacaoContaDigital } from "./apiFinanceiro";

interface Props {
  toast?: (msg: string, erro?: boolean) => void;
}

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Conta digital da empresa: subconta Asaas. Saldo e extrato são consultados no provedor na hora; sem a subconta ou
 * sem a chave do Asaas a tela diz isso, sem número de conta nem saldo de exemplo.
 */
export default function ContaDigitalPanel({ toast }: Props) {
  const [situacao, setSituacao] = useState<SituacaoContaDigital | null>(null);
  const [saldo, setSaldo] = useState<number | null>(null);
  const [movimentos, setMovimentos] = useState<MovimentoContaDigital[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [destino, setDestino] = useState("");
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const s = await apiFinanceiro.contaDigital();
      setSituacao(s);
      if (!s.conta) return;
      const hoje = new Date().toISOString().slice(0, 10);
      const inicio = `${hoje.slice(0, 8)}01`;
      const [sd, ex] = await Promise.all([
        apiFinanceiro.saldoContaDigital(),
        apiFinanceiro.extratoContaDigital(inicio, hoje),
      ]);
      setSaldo(sd.saldo);
      setMovimentos(ex.movimentos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar a conta digital.");
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const transferir = async () => {
    try {
      const t = await apiFinanceiro.transferirContaDigital({
        destinoEmpresaId: destino,
        valor: Number(valor.replace(",", ".")),
        descricao,
      });
      toast?.(`Transferência enviada ao Asaas (situação: ${t.statusProvedor}).`);
      setValor("");
      setDescricao("");
      carregar();
    } catch (e) {
      toast?.(e instanceof Error ? e.message : "Transferência recusada.", true);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13 }}>
      <h3 style={{ margin: 0, fontSize: 16 }}>Conta digital (subconta Asaas)</h3>
      {erro && <div style={{ color: "#b91c1c" }}>{erro}</div>}
      {situacao && !situacao.asaasConfigurado && <div>Integração Asaas não configurada (ASAAS_API_KEY).</div>}
      {situacao?.asaasConfigurado && !situacao.conta && (
        <div>
          Esta empresa ainda não tem subconta no Asaas. A administração financeira cria pela rota
          /api/admin/financeiro/conta-digital/subconta com os dados cadastrais da empresa.
        </div>
      )}
      {situacao?.conta && (
        <>
          <div>
            Carteira {situacao.conta.walletId} · ambiente {situacao.conta.ambiente} · saldo no Asaas agora:{" "}
            <strong>{saldo === null ? "—" : reais(saldo)}</strong>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th>Data</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {movimentos.length === 0 && (
                <tr>
                  <td colSpan={4}>Sem movimento neste mês.</td>
                </tr>
              )}
              {movimentos.map((m) => (
                <tr key={m.id}>
                  <td>{m.data.split("-").reverse().join("/")}</td>
                  <td>{m.tipo}</td>
                  <td>{m.descricao}</td>
                  <td>{reais(m.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <fieldset style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
            <legend>Transferir para outra empresa do grupo</legend>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                placeholder="Id da empresa de destino"
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
              />
              <input placeholder="Valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
              <input placeholder="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              <button type="button" onClick={transferir} disabled={!destino || !valor || descricao.length < 2}>
                Transferir
              </button>
            </div>
          </fieldset>
        </>
      )}
    </div>
  );
}
