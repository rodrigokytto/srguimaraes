import type { ComparacaoInstituicoes, DossieCredito, MercadoCredito } from "@plataforma/api/catalogo";
import { useRef, useState } from "react";
import { moeda, requisicao } from "../portal/api";

const MODALIDADES = [
  ["imobiliario_prefixado", "Aquisição · mercado · prefixado"],
  ["imobiliario_tr", "Aquisição · mercado · TR"],
  ["imobiliario_ipca", "Aquisição · mercado · IPCA"],
  ["imobiliario_regulado_prefixado", "Aquisição · regulado · prefixado"],
  ["imobiliario_regulado_tr", "Aquisição · regulado · TR"],
  ["imobiliario_regulado_ipca", "Aquisição · regulado · IPCA"],
] as const;
export function ComparacaoBancariaCredito({ dossie }: { dossie: DossieCredito }) {
  const pessoal = dossie.produto === "emprestimo_pessoal";
  const [modalidade, setModalidade] = useState(pessoal ? "pessoal" : "imobiliario_prefixado");
  const [sistema, setSistema] = useState<"sac" | "price">(pessoal ? "price" : "sac");
  const [prazo, setPrazo] = useState(pessoal ? 24 : 360);
  const [referencia, setReferencia] = useState<MercadoCredito | null>(null);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [resultado, setResultado] = useState<(ComparacaoInstituicoes & { dossie: { versao: number } }) | null>(null);
  const [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const geracao = useRef(0);
  function editar(acao: () => void) {
    geracao.current++;
    acao();
    setResultado(null);
    setErro("");
  }
  async function consultar() {
    const g = ++geracao.current;
    setOcupado(true);
    setErro("");
    setResultado(null);
    setReferencia(null);
    try {
      const r = await requisicao<MercadoCredito>(`/credito/mercado/${modalidade}`, undefined, true);
      if (g === geracao.current) {
        setReferencia(r);
        setSelecionadas(r.instituicoes.slice(0, 5).map((i) => i.cnpjBase));
      }
    } catch (e) {
      if (g === geracao.current) setErro(e instanceof Error ? e.message : "Referência indisponível.");
    } finally {
      if (g === geracao.current) setOcupado(false);
    }
  }
  async function comparar() {
    const g = ++geracao.current;
    setOcupado(true);
    setErro("");
    setResultado(null);
    try {
      const r = await requisicao<ComparacaoInstituicoes & { dossie: { versao: number } }>(
        `/credito/${dossie.id}/comparar-instituicoes`,
        { versao: dossie.versao, modalidade, sistema, prazoMeses: prazo, instituicoes: selecionadas },
        true,
      );
      if (r.dossie.versao !== dossie.versao) throw Error("O dossiê mudou. Recarregue a mesa antes de comparar.");
      if (g === geracao.current) setResultado(r);
    } catch (e) {
      if (g === geracao.current) setErro(e instanceof Error ? e.message : "Não foi possível comparar.");
    } finally {
      if (g === geracao.current) setOcupado(false);
    }
  }
  return (
    <section className="credito-inteligencia" aria-label="Comparação automática por instituição">
      <h3>Simulação automática por instituição</h3>
      <p>
        Calcule cenários com referências públicas do Banco Central e os valores deste dossiê. A consulta não envia dados
        pessoais nem solicita crédito aos bancos.
      </p>
      {!["imobiliario", "emprestimo_pessoal"].includes(dossie.produto) ? (
        <p>
          Este produto exige condições específicas da instituição. Não usamos taxas de aquisição de imóvel como se
          fossem home equity, construção, consignado ou capital de giro.
        </p>
      ) : (
        <>
          <div className="portal-form">
            <label>
              Modalidade e indexador da comparação
              <select
                value={modalidade}
                disabled={ocupado}
                onChange={(e) =>
                  editar(() => {
                    setModalidade(e.target.value);
                    setReferencia(null);
                    setSelecionadas([]);
                  })
                }
              >
                {(pessoal ? [["pessoal", "Pessoal não consignado · prefixado"]] : MODALIDADES).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Prazo do cenário (meses)
              <input
                type="number"
                min={pessoal ? 1 : 12}
                max={pessoal ? 600 : 420}
                value={prazo}
                disabled={ocupado}
                onChange={(e) => editar(() => setPrazo(Number(e.target.value)))}
              />
            </label>
            <label>
              Sistema do cenário
              <select
                value={sistema}
                disabled={ocupado || pessoal}
                onChange={(e) => editar(() => setSistema(e.target.value as "sac" | "price"))}
              >
                {!pessoal && <option value="sac">SAC</option>}
                <option value="price">Price</option>
              </select>
            </label>
          </div>
          <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={consultar}>
            Consultar instituições disponíveis
          </button>
          {referencia && (
            <>
              <p>
                Referência: {referencia.inicio.split("-").reverse().join("/")} a{" "}
                {referencia.fim.split("-").reverse().join("/")}. Selecione até 10 instituições do mesmo período e
                modalidade. A seleção inicial segue a ordem das taxas históricas, sem avaliar qualidade ou
                elegibilidade.
              </p>
              <fieldset disabled={ocupado} className="credito-selecao-instituicoes">
                <legend>Instituições para simular</legend>
                {referencia.instituicoes.map((i) => (
                  <label key={i.cnpjBase}>
                    <input
                      type="checkbox"
                      checked={selecionadas.includes(i.cnpjBase)}
                      disabled={!selecionadas.includes(i.cnpjBase) && selecionadas.length >= 10}
                      onChange={(e) =>
                        editar(() =>
                          setSelecionadas(
                            e.target.checked
                              ? [...selecionadas, i.cnpjBase]
                              : selecionadas.filter((c) => c !== i.cnpjBase),
                          ),
                        )
                      }
                    />
                    {i.instituicao} · {i.taxaAnual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% a.a.
                  </label>
                ))}
              </fieldset>
              {!referencia.instituicoes.length && (
                <p>Nenhuma instituição disponível nesta referência. Nenhuma taxa substituta foi usada.</p>
              )}
              <button
                type="button"
                className="portal-botao"
                disabled={ocupado || !selecionadas.length}
                onClick={comparar}
              >
                {ocupado ? "Calculando…" : "Comparar cenário por instituição"}
              </button>
            </>
          )}
          {erro && <p role="alert">{erro}</p>}
          {resultado && (
            <div aria-live="polite">
              <p>{resultado.aviso}</p>
              <div className="credito-tabela credito-tabela-comparacao">
                <table>
                  <caption>Cenários internos · dossiê versão {resultado.dossie.versao}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Instituição</th>
                      <th scope="col">Primeira parcela</th>
                      <th scope="col">Última parcela</th>
                      <th scope="col">Total estimado</th>
                      <th scope="col">Folga mensal interna</th>
                      <th scope="col">CET / decisão</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.cenarios.map((c) => (
                      <tr key={c.cnpjBase}>
                        <th scope="row">{c.instituicao}</th>
                        <td>{moeda(c.primeiraParcelaCentavos)}</td>
                        <td>{moeda(c.ultimaParcelaCentavos)}</td>
                        <td>{moeda(c.totalEstimadoCentavos)}</td>
                        <td>
                          {moeda(c.folgaCentavos)} · {c.cabeNaPremissa ? "Cabe na premissa" : "Rever capacidade"}
                        </td>
                        <td>Não informado / sem aprovação bancária</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Diferença matemática entre os extremos desta amostra: {moeda(resultado.diferencaEntreExtremosCentavos)}.
                Não representa economia garantida ou preferência por instituição.
              </p>
              <a href={resultado.fonte} target="_blank" rel="noreferrer">
                Conferir a fonte e o período dos dados
              </a>
            </div>
          )}
        </>
      )}
    </section>
  );
}
