import { useState } from "react";
import { chamar, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Busca por semelhança e conferência de minuta.
 * - Busca: vetores do modelo de embeddings da plataforma (bge-m3) comparados por cosseno; sem o serviço,
 *   a tela informa que usou filtros ampliados.
 * - Minuta: guardrails jurídicos (garantia única, outorga conjugal, multa) e situação da verificação PLD.
 */

interface Item {
  codigo: string;
  titulo: string;
  bairro: string;
  tipo: string;
  quartos: number;
  valorVenda?: number;
  similaridadeCosine?: number;
}
interface Alerta {
  codigo: string;
  severidade: "bloqueio" | "alerta" | "conformidade";
  mensagem: string;
}

export function BuscaSemelhancaEmbeddings() {
  const [busca, setBusca] = useState({ textoLivre: "", bairro: "", tipo: "", orcamentoMax: "", quartosMin: "" });
  const [res, setRes] = useState<{ embeddingsAtivo: boolean; motor: string; itens: Item[] } | null>(null);
  const [minuta, setMinuta] = useState({
    tipoMinuta: "locacao_residencial",
    locadorOuVendedor: "",
    locatarioOuComprador: "",
    imovelCodigo: "",
    valorPrincipal: "",
    garantias: [] as string[],
    estadoCivilVendedor: "",
    regimeSeparacaoAbsoluta: false,
    outorgaConjugalPresente: false,
    multaRescisoriaMeses: "",
    leadId: "",
  });
  const [conferencia, setConferencia] = useState<{
    aprovadoGuardrails: boolean;
    verificacaoPld: string;
    alertasGuardrails: Alerta[];
  } | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const buscar = async () => {
    const r = await chamar<{ embeddingsAtivo: boolean; motor: string; itens: Item[] }>(
      "/api/imoveis/busca-semelhanca",
      {
        corpo: {
          textoLivre: busca.textoLivre,
          ...(busca.bairro ? { bairro: busca.bairro } : {}),
          ...(busca.tipo ? { tipo: busca.tipo } : {}),
          ...(busca.orcamentoMax ? { orcamentoMax: Number(busca.orcamentoMax) } : {}),
          ...(busca.quartosMin ? { quartosMin: Number(busca.quartosMin) } : {}),
        },
      },
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setRes(r.dados);
  };

  const conferir = async () => {
    const r = await chamar<{ aprovadoGuardrails: boolean; verificacaoPld: string; alertasGuardrails: Alerta[] }>(
      "/api/contratos/minutas-ia/validar-guardrails",
      {
        corpo: {
          tipoMinuta: minuta.tipoMinuta,
          locadorOuVendedor: minuta.locadorOuVendedor,
          locatarioOuComprador: minuta.locatarioOuComprador,
          imovelCodigo: minuta.imovelCodigo,
          valorPrincipal: Number(minuta.valorPrincipal),
          garantiasLocaticias: minuta.garantias,
          ...(minuta.estadoCivilVendedor ? { estadoCivilVendedor: minuta.estadoCivilVendedor } : {}),
          regimeSeparacaoAbsoluta: minuta.regimeSeparacaoAbsoluta,
          outorgaConjugalPresente: minuta.outorgaConjugalPresente,
          ...(minuta.multaRescisoriaMeses ? { multaRescisoriaMeses: Number(minuta.multaRescisoriaMeses) } : {}),
        },
      },
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setConferencia(r.dados);
  };

  const locacao = minuta.tipoMinuta.startsWith("locacao");

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Busca por semelhança e conferência de minuta</h1>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}

      <section className="op-cartao">
        <h2>Quando o filtro acha pouco</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void buscar();
          }}
        >
          <label className="op-inteiro">
            O que o cliente procura
            <input
              required
              value={busca.textoLivre}
              placeholder="Ex.: casa térrea com quintal grande e piscina perto de escola"
              onChange={(e) => setBusca({ ...busca, textoLivre: e.target.value })}
            />
          </label>
          <label>
            Bairro
            <input value={busca.bairro} onChange={(e) => setBusca({ ...busca, bairro: e.target.value })} />
          </label>
          <label>
            Tipo
            <select value={busca.tipo} onChange={(e) => setBusca({ ...busca, tipo: e.target.value })}>
              <option value="">Qualquer</option>
              {["casa", "apartamento", "sobrado", "terreno", "chacara", "sala_comercial"].map((t) => (
                <option key={t} value={t}>
                  {t.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Orçamento máximo (R$)
            <input
              inputMode="numeric"
              value={busca.orcamentoMax}
              onChange={(e) => setBusca({ ...busca, orcamentoMax: e.target.value })}
            />
          </label>
          <label>
            Quartos (mínimo)
            <input
              type="number"
              min={0}
              value={busca.quartosMin}
              onChange={(e) => setBusca({ ...busca, quartosMin: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Buscar
            </button>
          </div>
        </form>
        {res && (
          <>
            <div className={`op-aviso ${res.embeddingsAtivo ? "ok" : "info"}`}>Motor: {res.motor}</div>
            {res.itens.length === 0 ? (
              <div className="op-vazio">Nenhum imóvel encontrado.</div>
            ) : (
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Imóvel</th>
                    <th>Bairro</th>
                    <th className="op-num">Quartos</th>
                    <th className="op-num">Valor</th>
                    {res.embeddingsAtivo && <th className="op-num">Semelhança</th>}
                  </tr>
                </thead>
                <tbody>
                  {res.itens.map((i) => (
                    <tr key={i.codigo}>
                      <td>
                        {i.codigo} — {i.titulo}
                      </td>
                      <td>{i.bairro}</td>
                      <td className="op-num">{i.quartos}</td>
                      <td className="op-num">{moeda(i.valorVenda)}</td>
                      {res.embeddingsAtivo && <td className="op-num">{i.similaridadeCosine?.toFixed(3)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>

      <section className="op-cartao">
        <h2>Conferência da minuta</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void conferir();
          }}
        >
          <label>
            Tipo
            <select value={minuta.tipoMinuta} onChange={(e) => setMinuta({ ...minuta, tipoMinuta: e.target.value })}>
              <option value="locacao_residencial">Locação residencial</option>
              <option value="locacao_comercial">Locação comercial</option>
              <option value="compra_venda">Compra e venda</option>
              <option value="administracao">Administração</option>
              <option value="exclusividade">Exclusividade</option>
            </select>
          </label>
          <label>
            {locacao ? "Locador" : "Vendedor/contratante"}
            <input
              required
              value={minuta.locadorOuVendedor}
              onChange={(e) => setMinuta({ ...minuta, locadorOuVendedor: e.target.value })}
            />
          </label>
          <label>
            {locacao ? "Locatário" : "Comprador/contratado"}
            <input
              required
              value={minuta.locatarioOuComprador}
              onChange={(e) => setMinuta({ ...minuta, locatarioOuComprador: e.target.value })}
            />
          </label>
          <label>
            Imóvel
            <input
              required
              value={minuta.imovelCodigo}
              onChange={(e) => setMinuta({ ...minuta, imovelCodigo: e.target.value })}
            />
          </label>
          <label>
            Pedido do funil (id, para a verificação PLD)
            <input value={minuta.leadId} onChange={(e) => setMinuta({ ...minuta, leadId: e.target.value.trim() })} />
          </label>
          <label>
            Valor (R$)
            <input
              required
              inputMode="decimal"
              value={minuta.valorPrincipal}
              onChange={(e) => setMinuta({ ...minuta, valorPrincipal: e.target.value })}
            />
          </label>
          {locacao ? (
            <>
              <label>
                Garantias
                <select
                  multiple
                  value={minuta.garantias}
                  onChange={(e) =>
                    setMinuta({ ...minuta, garantias: Array.from(e.target.selectedOptions).map((o) => o.value) })
                  }
                >
                  <option value="fiador">Fiador</option>
                  <option value="caucao">Caução</option>
                  <option value="seguro_fianca">Seguro-fiança</option>
                  <option value="titulo_capitalizacao">Título de capitalização</option>
                </select>
              </label>
              <label>
                Multa rescisória (aluguéis)
                <input
                  inputMode="decimal"
                  value={minuta.multaRescisoriaMeses}
                  onChange={(e) => setMinuta({ ...minuta, multaRescisoriaMeses: e.target.value })}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Estado civil do vendedor
                <input
                  value={minuta.estadoCivilVendedor}
                  onChange={(e) => setMinuta({ ...minuta, estadoCivilVendedor: e.target.value })}
                />
              </label>
              <label>
                <span>
                  <input
                    type="checkbox"
                    checked={minuta.regimeSeparacaoAbsoluta}
                    onChange={(e) => setMinuta({ ...minuta, regimeSeparacaoAbsoluta: e.target.checked })}
                  />{" "}
                  Separação absoluta de bens
                </span>
              </label>
              <label>
                <span>
                  <input
                    type="checkbox"
                    checked={minuta.outorgaConjugalPresente}
                    onChange={(e) => setMinuta({ ...minuta, outorgaConjugalPresente: e.target.checked })}
                  />{" "}
                  Outorga do cônjuge presente
                </span>
              </label>
            </>
          )}
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Conferir
            </button>
          </div>
        </form>
        {conferencia && (
          <div className={`op-aviso ${conferencia.aprovadoGuardrails ? "ok" : "erro"}`}>
            {conferencia.aprovadoGuardrails ? "Sem bloqueios." : "Há bloqueios a resolver."}
            <ul>
              {conferencia.alertasGuardrails.map((a) => (
                <li key={a.codigo}>
                  <span
                    className={`op-selo ${a.severidade === "bloqueio" ? "ruim" : a.severidade === "alerta" ? "alerta" : "bom"}`}
                  >
                    {a.severidade}
                  </span>{" "}
                  {a.mensagem}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

export default BuscaSemelhancaEmbeddings;
