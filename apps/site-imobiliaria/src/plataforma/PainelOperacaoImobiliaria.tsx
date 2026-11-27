import { useCallback, useEffect, useState } from "react";
import { ImoveisMenosLiquidos } from "../painel/LiquidezImovel";
import { chamar, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/** Painel da gestão da Imobiliária: atendimento, vistorias, locação e comissões, com números do banco. */

interface Painel {
  periodoDias: number;
  atendimento: {
    pedidosNaRoleta: number;
    porOrigem: Record<string, number>;
    aguardandoCorretor: number;
    transbordados: number;
    respondidosNoPrazoPct: number | null;
    primeiraRespostaPorCorretor: { corretor: string; atendimentos: number; mediaMinutos: number }[];
  };
  vistorias: { emAndamento: number; aguardandoAssinatura: number; contestadas: number; assinadas: number };
  locacao: {
    contratos: number;
    cobrancasEmAtraso: number;
    valorEmAtraso: number;
    repassesAFazer: number;
    valorRepassesAFazer: number;
    contratosSemSeguroIncendio: number | null;
    garantiasVencendoEm30Dias: number;
  } | null;
  comissoes: { pagamentosPendentes: number; valorPendente: number };
  consultadoEm: string;
}

function Indicador({ valor, rotulo, alerta }: { valor: string | number; rotulo: string; alerta?: boolean }) {
  return (
    <div className="op-indicador">
      <strong style={alerta ? { color: "#b91c1c" } : undefined}>{valor}</strong>
      <span>{rotulo}</span>
    </div>
  );
}

export default function PainelOperacaoImobiliaria() {
  const [p, setP] = useState<Painel | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    const r = await chamar<Painel>("/api/imobiliaria/painel-operacao");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setP(r.dados);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Painel da operação</h1>
          <p>Atendimento dos últimos {p?.periodoDias ?? 30} dias, vistorias, locação e comissões.</p>
        </div>
        <button type="button" className="op-botao sec" onClick={() => void carregar()}>
          Atualizar
        </button>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      <ImoveisMenosLiquidos />
      {p && (
        <>
          <section className="op-cartao">
            <h2>Atendimento</h2>
            <div className="op-grade">
              <Indicador valor={p.atendimento.pedidosNaRoleta} rotulo="pedidos distribuídos" />
              <Indicador
                valor={p.atendimento.respondidosNoPrazoPct === null ? "—" : `${p.atendimento.respondidosNoPrazoPct}%`}
                rotulo="respondidos no prazo"
                alerta={(p.atendimento.respondidosNoPrazoPct ?? 100) < 80}
              />
              <Indicador valor={p.atendimento.transbordados} rotulo="passaram para outro corretor" />
              <Indicador
                valor={p.atendimento.aguardandoCorretor}
                rotulo="sem corretor disponível"
                alerta={p.atendimento.aguardandoCorretor > 0}
              />
            </div>
            <div>
              Por origem:{" "}
              {Object.entries(p.atendimento.porOrigem)
                .map(([o, n]) => `${o} ${n}`)
                .join(" · ") || "—"}
            </div>
            {p.atendimento.primeiraRespostaPorCorretor.length > 0 && (
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Corretor</th>
                    <th className="op-num">Atendimentos</th>
                    <th className="op-num">1ª resposta (média)</th>
                  </tr>
                </thead>
                <tbody>
                  {p.atendimento.primeiraRespostaPorCorretor.map((c) => (
                    <tr key={c.corretor}>
                      <td>{c.corretor}</td>
                      <td className="op-num">{c.atendimentos}</td>
                      <td className="op-num">{c.mediaMinutos} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <section className="op-cartao">
            <h2>Vistorias</h2>
            <div className="op-grade">
              <Indicador valor={p.vistorias.emAndamento} rotulo="em andamento" />
              <Indicador valor={p.vistorias.aguardandoAssinatura} rotulo="aguardando assinatura" />
              <Indicador valor={p.vistorias.contestadas} rotulo="contestadas" alerta={p.vistorias.contestadas > 0} />
              <Indicador valor={p.vistorias.assinadas} rotulo="assinadas" />
            </div>
          </section>
          <section className="op-cartao">
            <h2>Locação</h2>
            {p.locacao ? (
              <div className="op-grade">
                <Indicador valor={p.locacao.contratos} rotulo="contratos" />
                <Indicador
                  valor={`${p.locacao.cobrancasEmAtraso} · ${moeda(p.locacao.valorEmAtraso)}`}
                  rotulo="cobranças em atraso"
                  alerta={p.locacao.cobrancasEmAtraso > 0}
                />
                <Indicador
                  valor={`${p.locacao.repassesAFazer} · ${moeda(p.locacao.valorRepassesAFazer)}`}
                  rotulo="repasses a fazer"
                />
                <Indicador
                  valor={p.locacao.contratosSemSeguroIncendio ?? "—"}
                  rotulo="contratos sem seguro incêndio"
                  alerta={(p.locacao.contratosSemSeguroIncendio ?? 0) > 0}
                />
                <Indicador
                  valor={p.locacao.garantiasVencendoEm30Dias}
                  rotulo="garantias vencendo em 30 dias"
                  alerta={p.locacao.garantiasVencendoEm30Dias > 0}
                />
              </div>
            ) : (
              <div className="op-vazio">Carteira de locação indisponível.</div>
            )}
          </section>
          <section className="op-cartao">
            <h2>Comissões</h2>
            <div className="op-grade">
              <Indicador valor={p.comissoes.pagamentosPendentes} rotulo="pagamentos de comissão pendentes" />
              <Indicador valor={moeda(p.comissoes.valorPendente)} rotulo="valor a pagar" />
            </div>
          </section>
          <div className="op-vazio">Consultado em {new Date(p.consultadoEm).toLocaleString("pt-BR")}.</div>
        </>
      )}
    </div>
  );
}
