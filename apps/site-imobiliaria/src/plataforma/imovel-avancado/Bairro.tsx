/**
 * Gêmeo digital do bairro (E10): equipamentos públicos do OpenStreetMap em volta do imóvel, com distância em
 * linha reta e a data da consulta. Categoria sem dado aparece como "sem registro".
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "../operacao/api";
import { dataHoraBr, EscolhaImovel, useAviso } from "./comum";

interface Categoria {
  categoria: string;
  rotulo: string;
  total: number;
  maisProximoM: number | null;
  proximos: { nome: string | null; tipo: string; distanciaM: number }[];
  situacao: "com_registro" | "sem_registro";
}
interface VisaoBairro {
  consultado: boolean;
  mensagem?: string;
  consultadoEm?: string;
  fonte?: string;
  raioM?: number;
  desatualizado?: boolean;
  aviso?: string;
  categorias: Categoria[] | null;
}
const metros = (m: number) =>
  m >= 1000 ? `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km` : `${m} m`;

export default function Bairro() {
  const { setAviso, caixa } = useAviso();
  const [codigo, setCodigo] = useState("");
  const [raio, setRaio] = useState(1500);
  const [b, setB] = useState<VisaoBairro | null>(null);
  const [consultando, setConsultando] = useState(false);
  const carregar = useCallback(
    async (c: string) => {
      setB(null);
      if (!c) return;
      const r = await chamar<{ bairro: VisaoBairro }>(`/api/imobiliaria/bairro/${encodeURIComponent(c)}`);
      if (r.ok) setB(r.dados.bairro);
      else setAviso({ tipo: "erro", texto: r.erro });
    },
    [setAviso],
  );
  useEffect(() => {
    carregar(codigo);
  }, [codigo, carregar]);

  return (
    <section className="op-cartao">
      <h2>Gêmeo digital do bairro</h2>
      {caixa}
      <div className="op-form">
        <EscolhaImovel valor={codigo} aoMudar={setCodigo} />
        <label>
          Raio (m)
          <select value={raio} onChange={(e) => setRaio(Number(e.target.value))}>
            {[500, 1000, 1500, 2000, 3000].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          disabled={!codigo || consultando}
          onClick={async () => {
            setConsultando(true);
            const r = await chamar<{ bairro: VisaoBairro }>(
              `/api/imobiliaria/bairro/${encodeURIComponent(codigo)}/atualizar`,
              {
                corpo: { raioM: raio },
              },
            );
            setConsultando(false);
            if (r.ok) {
              setB(r.dados.bairro);
              setAviso({ tipo: "ok", texto: "Consulta ao OpenStreetMap gravada." });
            } else setAviso({ tipo: "erro", texto: r.erro });
          }}
        >
          {consultando ? "Consultando…" : "Consultar OpenStreetMap"}
        </button>
      </div>
      {b && !b.consultado && <div className="op-vazio">{b.mensagem}</div>}
      {b?.consultado && b.categorias && (
        <>
          <p>
            <small>
              {b.fonte} · consultado em {b.consultadoEm ? dataHoraBr(b.consultadoEm) : "—"} · raio {b.raioM} m.{" "}
              {b.aviso}
            </small>
          </p>
          {b.desatualizado && (
            <div className="op-aviso info">A coordenada do imóvel mudou depois da consulta: consulte de novo.</div>
          )}
          <table className="op-tabela">
            <thead>
              <tr>
                <th>Categoria</th>
                <th className="op-num">No raio</th>
                <th className="op-num">Mais próximo</th>
                <th>Próximos</th>
              </tr>
            </thead>
            <tbody>
              {b.categorias.map((c) => (
                <tr key={c.categoria}>
                  <td>{c.rotulo}</td>
                  <td className="op-num">{c.situacao === "sem_registro" ? "sem registro" : c.total}</td>
                  <td className="op-num">{c.maisProximoM === null ? "—" : metros(c.maisProximoM)}</td>
                  <td>
                    {c.proximos
                      .map((p) => `${p.nome ?? p.tipo.replace(/_/g, " ")} (${metros(p.distanciaM)})`)
                      .join(" · ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
