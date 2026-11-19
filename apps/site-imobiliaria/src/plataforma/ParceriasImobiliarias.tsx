import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/** Rede de parcerias (co-corretagem): parceiros cadastrados pela gestão e imóveis liberados, gravados no servidor. */

interface Parceiro {
  id: string;
  nome: string;
  creci: string;
  cidade: string;
  telefone: string | null;
  email: string | null;
  taxaSplitPadrao: number;
  status: string;
  imoveisEmParceria: number;
  vendasFechadas: number;
}
interface Parceria {
  id: string;
  imovelCodigo: string;
  titulo: string;
  valor: number;
  percentualComissao: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  corretorCaptador: string;
  corretorParceiroVendedor: string | null;
  status: string;
  dataLiberacao: string;
  validoAte: string | null;
}

const STATUS: Record<string, string> = {
  disponivel: "Disponível",
  proposta_em_analise: "Proposta em análise",
  vendido_em_parceria: "Vendido em parceria",
};

export function ParceriasImobiliarias() {
  const [parceiros, setParceiros] = useState<Parceiro[]>([]);
  const [parcerias, setParcerias] = useState<Parceria[]>([]);
  const [imoveis, setImoveis] = useState<{ codigo: string; titulo: string; valorVenda?: number }[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [novo, setNovo] = useState({ nome: "", creci: "", cidade: "", telefone: "", email: "", taxaSplitPadrao: "50" });
  const [libera, setLibera] = useState({
    imovelCodigo: "",
    percentualComissao: "",
    splitCaptadorPct: "50",
    parceiroId: "",
    validoAte: "",
  });

  const carregar = useCallback(async () => {
    const [p, c] = await Promise.all([
      chamar<{ corretores: Parceiro[]; imoveisCompartilhados: Parceria[] }>("/api/mercado/parcerias"),
      chamar<{ imoveis: { codigo: string; titulo: string; valorVenda?: number }[] }>(
        "/api/crm/visitas-roteiro/imoveis-catalogo",
      ),
    ]);
    if (!p.ok) return setErro(p.erro);
    setParceiros(p.dados.corretores);
    setParcerias(p.dados.imoveisCompartilhados);
    if (c.ok) setImoveis(c.dados.imoveis);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const resultado = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string, limpar?: () => void) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
      return;
    }
    setErro(null);
    setAviso(msg);
    limpar?.();
    await carregar();
  };
  const num = (v: string) => Number(v.replace(",", "."));

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Parcerias entre corretores</h1>
          <p>
            Parceiros com CRECI e imóveis liberados para co-corretagem. A venda em parceria entra no rateio de
            comissões.
          </p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <h2>Liberar imóvel para parceria</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/mercado/parcerias/compartilhar-imovel", {
                corpo: {
                  imovelCodigo: libera.imovelCodigo,
                  percentualComissao: num(libera.percentualComissao),
                  splitCaptadorPct: num(libera.splitCaptadorPct),
                  ...(libera.parceiroId ? { parceiroId: libera.parceiroId } : {}),
                  ...(libera.validoAte ? { validoAte: libera.validoAte } : {}),
                },
              }),
              "Imóvel liberado.",
              () => setLibera({ ...libera, imovelCodigo: "", parceiroId: "" }),
            );
          }}
        >
          <label>
            Imóvel
            <select
              required
              value={libera.imovelCodigo}
              onChange={(e) => setLibera({ ...libera, imovelCodigo: e.target.value })}
            >
              <option value="">Selecione</option>
              {imoveis.map((i) => (
                <option key={i.codigo} value={i.codigo}>
                  {i.codigo} — {i.titulo} ({moeda(i.valorVenda)})
                </option>
              ))}
            </select>
          </label>
          <label>
            Comissão total (%)
            <input
              required
              inputMode="decimal"
              value={libera.percentualComissao}
              onChange={(e) => setLibera({ ...libera, percentualComissao: e.target.value })}
            />
          </label>
          <label>
            Parte do captador (%)
            <input
              required
              inputMode="decimal"
              value={libera.splitCaptadorPct}
              onChange={(e) => setLibera({ ...libera, splitCaptadorPct: e.target.value })}
            />
          </label>
          <label>
            Parceiro (opcional)
            <select value={libera.parceiroId} onChange={(e) => setLibera({ ...libera, parceiroId: e.target.value })}>
              <option value="">Aberto a todos os parceiros</option>
              {parceiros.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.creci})
                </option>
              ))}
            </select>
          </label>
          <label>
            Válido até
            <input
              type="date"
              value={libera.validoAte}
              onChange={(e) => setLibera({ ...libera, validoAte: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao">
              Liberar
            </button>
          </div>
        </form>
      </section>

      <section className="op-cartao">
        <h2>Imóveis em parceria</h2>
        {parcerias.length === 0 ? (
          <div className="op-vazio">Nenhum imóvel liberado.</div>
        ) : (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Imóvel</th>
                  <th className="op-num">Valor</th>
                  <th className="op-num">Comissão</th>
                  <th>Divisão</th>
                  <th>Captador</th>
                  <th>Parceiro</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {parcerias.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.imovelCodigo} — {p.titulo}
                      <div className="op-vazio">
                        Liberado em {dataBr(p.dataLiberacao)}
                        {p.validoAte ? ` · até ${dataBr(p.validoAte)}` : ""}
                      </div>
                    </td>
                    <td className="op-num">{moeda(p.valor)}</td>
                    <td className="op-num">
                      {p.percentualComissao}% · {moeda(p.comissaoTotal)}
                    </td>
                    <td>
                      {p.splitCaptadorPct}% / {p.splitVendedorPct}%
                    </td>
                    <td>{p.corretorCaptador}</td>
                    <td>{p.corretorParceiroVendedor ?? "Aberto"}</td>
                    <td>
                      <span className={`op-selo ${p.status === "vendido_em_parceria" ? "bom" : ""}`}>
                        {STATUS[p.status] ?? p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Parceiros</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/mercado/parcerias/corretores", {
                corpo: {
                  nome: novo.nome,
                  creci: novo.creci,
                  cidade: novo.cidade,
                  taxaSplitPadrao: num(novo.taxaSplitPadrao),
                  ...(novo.telefone ? { telefone: novo.telefone } : {}),
                  ...(novo.email ? { email: novo.email } : {}),
                },
              }),
              "Parceiro cadastrado.",
              () => setNovo({ nome: "", creci: "", cidade: "", telefone: "", email: "", taxaSplitPadrao: "50" }),
            );
          }}
        >
          <label>
            Nome
            <input required value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
          </label>
          <label>
            CRECI
            <input
              required
              placeholder="CRECI-MT 12345"
              value={novo.creci}
              onChange={(e) => setNovo({ ...novo, creci: e.target.value })}
            />
          </label>
          <label>
            Cidade
            <input required value={novo.cidade} onChange={(e) => setNovo({ ...novo, cidade: e.target.value })} />
          </label>
          <label>
            Telefone
            <input value={novo.telefone} onChange={(e) => setNovo({ ...novo, telefone: e.target.value })} />
          </label>
          <label>
            E-mail
            <input type="email" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} />
          </label>
          <label>
            Divisão padrão (%)
            <input
              required
              inputMode="decimal"
              value={novo.taxaSplitPadrao}
              onChange={(e) => setNovo({ ...novo, taxaSplitPadrao: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="submit" className="op-botao sec">
              Cadastrar parceiro
            </button>
          </div>
        </form>
        {parceiros.length === 0 ? (
          <div className="op-vazio">Nenhum parceiro cadastrado.</div>
        ) : (
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Parceiro</th>
                  <th>CRECI</th>
                  <th>Cidade</th>
                  <th className="op-num">Divisão padrão</th>
                  <th className="op-num">Imóveis</th>
                  <th className="op-num">Vendas</th>
                </tr>
              </thead>
              <tbody>
                {parceiros.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nome}</td>
                    <td>{p.creci}</td>
                    <td>{p.cidade}</td>
                    <td className="op-num">{p.taxaSplitPadrao}%</td>
                    <td className="op-num">{p.imoveisEmParceria}</td>
                    <td className="op-num">{p.vendasFechadas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default ParceriasImobiliarias;
