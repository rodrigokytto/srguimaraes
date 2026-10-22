import type { MercadoCredito } from "@plataforma/api/catalogo";
import { useRef, useState } from "react";
import { requisicao } from "../portal/api";

const modalidades = [
  ["pessoal", "Pessoal não consignado · prefixado"],
  ["imobiliario_prefixado", "Imobiliário · mercado · prefixado"],
  ["imobiliario_tr", "Imobiliário · mercado · TR"],
  ["imobiliario_ipca", "Imobiliário · mercado · IPCA"],
  ["imobiliario_regulado_prefixado", "Imobiliário · regulado · prefixado"],
  ["imobiliario_regulado_tr", "Imobiliário · regulado · TR"],
  ["imobiliario_regulado_ipca", "Imobiliário · regulado · IPCA"],
];
const percentual = (v: number) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const data = (v: string) => v.split("-").reverse().join("/");
export default function MercadoCreditoPublico() {
  const [modalidade, setModalidade] = useState("pessoal");
  const [resultado, setResultado] = useState<MercadoCredito | null>(null);
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const geracao = useRef(0);
  return (
    <section className="credito-inteligencia" aria-label="Taxas públicas por instituição">
      <span className="portal-sobrancelha">Banco Central · dados abertos</span>
      <h2>Consulte taxas por instituição</h2>
      <p>
        Consulta sem convênio e sem envio de dados de clientes. As taxas históricas ajudam a pesquisar instituições; a
        proposta individual depende do perfil e das condições do banco.
      </p>
      <label htmlFor="modalidade-mercado">Modalidade e indexador</label>
      <select
        id="modalidade-mercado"
        value={modalidade}
        onChange={(e) => {
          geracao.current++;
          setModalidade(e.target.value);
          setResultado(null);
          setErro("");
          setBuscando(false);
        }}
      >
        {modalidades.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={buscando}
        onClick={async () => {
          const atual = ++geracao.current;
          setResultado(null);
          setErro("");
          setBuscando(true);
          try {
            const r = await requisicao<MercadoCredito>(
              `/credito/mercado/${encodeURIComponent(modalidade)}`,
              undefined,
              true,
            );
            if (atual === geracao.current) setResultado(r);
          } catch (e) {
            if (atual === geracao.current) setErro(e instanceof Error ? e.message : "Consulta indisponível.");
          } finally {
            if (atual === geracao.current) setBuscando(false);
          }
        }}
      >
        {buscando ? "Consultando instituições…" : "Consultar taxas por instituição"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {resultado && (
        <div aria-live="polite">
          <h3>{resultado.descricao}</h3>
          <p>
            Período: {data(resultado.inicio)} a {data(resultado.fim)} · consulta{" "}
            {new Date(resultado.consultadaEm).toLocaleString("pt-BR")}
          </p>
          <p>{resultado.aviso}</p>
          <p>
            Comparação restrita ao mesmo período e modalidade. Ordenação pela taxa mensal publicada, sem avaliar
            elegibilidade, tarifas ou qualidade da instituição.
          </p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <caption>{resultado.instituicoes.length} instituições na consulta pública</caption>
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Juros ao mês</th>
                  <th scope="col">Juros ao ano</th>
                </tr>
              </thead>
              <tbody>
                {resultado.instituicoes.map((i) => (
                  <tr key={i.cnpjBase}>
                    <th scope="row">{i.instituicao}</th>
                    <td>{percentual(i.taxaMensal)}</td>
                    <td>{percentual(i.taxaAnual)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href={resultado.fonte} target="_blank" rel="noreferrer">
            Consultar dados originais do Banco Central
          </a>
        </div>
      )}
      <p>
        Garantia de imóvel: esta fonte não publica uma modalidade específica de home equity. Os financiamentos acima se
        referem à aquisição de imóveis.
      </p>
    </section>
  );
}
