/**
 * Relatório de investimento (E9): yield pelo aluguel do acervo, valorização pelo histórico do próprio acervo (com
 * n) e CDI da série SGS 4389 do BCB com fonte e data. Sem dado, "sem registro". Relatório versionado para PDF.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "../operacao/api";
import { abrirHtmlAutenticado, diaBr, EscolhaImovel, reais, useAviso } from "./comum";

interface Relatorio {
  imovel: { codigo: string; titulo: string; precoVenda: number };
  aluguel: { aluguelMensal: number | null; origem: string; n: number; medianaM2: number | null };
  yieldBrutoAnualPct: number | null;
  valorizacao: {
    taxaAnualPct: number | null;
    recorte: string;
    serie: { ano: number; n: number; medianaM2: number }[];
    n: number;
    aviso: string;
  };
  cdi: { taxaAnualPct: number; data: string; fonte: string; consultadoEm: string; origem: string } | null;
  avisoCdi: string | null;
  comparacao: { retornoTotalAnualPct: number | null; diferencaParaCdiPp: number | null; leitura: string };
  observacoes: string[];
}
const pct = (v: number | null) => (v === null ? "sem registro" : `${v.toLocaleString("pt-BR")}% a.a.`);

export default function Investimento() {
  const { setAviso, caixa } = useAviso();
  const [codigo, setCodigo] = useState("");
  const [dados, setDados] = useState<{
    relatorio: Relatorio;
    versoes: { versao: number; geradoEm: string; sha256: string }[];
  } | null>(null);
  const carregar = useCallback(
    async (c: string) => {
      setDados(null);
      if (!c) return;
      const r = await chamar<{ relatorio: Relatorio; versoes: { versao: number; geradoEm: string; sha256: string }[] }>(
        `/api/imobiliaria/investimento/${encodeURIComponent(c)}`,
      );
      if (r.ok) setDados(r.dados);
      else setAviso({ tipo: "erro", texto: r.erro });
    },
    [setAviso],
  );
  useEffect(() => {
    carregar(codigo);
  }, [codigo, carregar]);
  const rel = dados?.relatorio;
  const abrirVersao = async (versao: number) => {
    const erro = await abrirHtmlAutenticado(
      `/api/imobiliaria/investimento/${encodeURIComponent(codigo)}/relatorios/${versao}`,
    );
    if (erro) setAviso({ tipo: "erro", texto: erro });
  };

  return (
    <section className="op-cartao">
      <h2>Relatório de investimento</h2>
      {caixa}
      <div className="op-form">
        <EscolhaImovel valor={codigo} aoMudar={setCodigo} />
      </div>
      {rel && (
        <>
          <div className="op-grade">
            <div className="op-indicador">
              <span>Yield bruto</span>
              <strong>{pct(rel.yieldBrutoAnualPct)}</strong>
              <small>
                aluguel {reais(rel.aluguel.aluguelMensal)}/mês · {rel.aluguel.origem.replace(/_/g, " ")} · n ={" "}
                {rel.aluguel.n}
              </small>
            </div>
            <div className="op-indicador">
              <span>Valorização do acervo</span>
              <strong>{pct(rel.valorizacao.taxaAnualPct)}</strong>
              <small>
                {rel.valorizacao.recorte.replace(/_/g, " ")} · n = {rel.valorizacao.n}
              </small>
            </div>
            <div className="op-indicador">
              <span>CDI</span>
              <strong>{rel.cdi ? pct(rel.cdi.taxaAnualPct) : "sem registro"}</strong>
              <small>{rel.cdi ? `${rel.cdi.fonte} · ${diaBr(rel.cdi.data)}` : (rel.avisoCdi ?? "")}</small>
            </div>
          </div>
          {rel.avisoCdi && rel.cdi && <div className="op-aviso info">{rel.avisoCdi}</div>}
          <p>
            <strong>{rel.comparacao.leitura}</strong>
          </p>
          {rel.valorizacao.serie.length > 0 && (
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Ano de entrada</th>
                  <th className="op-num">n</th>
                  <th className="op-num">Mediana R$/m²</th>
                </tr>
              </thead>
              <tbody>
                {rel.valorizacao.serie.map((s) => (
                  <tr key={s.ano}>
                    <td>{s.ano}</td>
                    <td className="op-num">{s.n}</td>
                    <td className="op-num">{reais(s.medianaM2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <ul>
            {rel.observacoes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              onClick={async () => {
                const r = await chamar<{ versao: number }>(
                  `/api/imobiliaria/investimento/${encodeURIComponent(codigo)}/relatorio`,
                  { metodo: "POST" },
                );
                if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
                setAviso({ tipo: "ok", texto: `Relatório versão ${r.dados.versao} gravado.` });
                await carregar(codigo);
                abrirVersao(r.dados.versao);
              }}
            >
              Gerar relatório (imprimir em PDF)
            </button>
          </div>
          {dados.versoes.length > 0 && (
            <ul>
              {dados.versoes.map((v) => (
                <li key={v.versao}>
                  <button type="button" className="op-botao sec" onClick={() => abrirVersao(v.versao)}>
                    Versão {v.versao}
                  </button>{" "}
                  {new Date(v.geradoEm).toLocaleString("pt-BR")} · SHA-256 {v.sha256.slice(0, 16)}…
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
