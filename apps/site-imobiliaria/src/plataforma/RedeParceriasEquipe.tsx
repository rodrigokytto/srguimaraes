import { useCallback, useEffect, useState } from "react";
import { TokenMascarado } from "../components/TokenMascarado";
import { chamar, dataBr, moeda } from "./operacao/api";

/**
 * Rede de parcerias (item 38), lado da equipe: convida imobiliária parceira (link com token que aparece uma vez),
 * marca imóveis do acervo como disponíveis para parceria, vê o catálogo que a parceira recebe, as indicações
 * (pedidos com origem "parceria") e registra o fechamento com rateio. Tudo vem das rotas gravadas por empresa;
 * sem registro, a tela diz que não há registro.
 */

interface Convite {
  id: string;
  nomeImobiliaria: string;
  creci: string;
  cidade: string;
  percentualComissaoPadrao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
  status: "pendente" | "aceito" | "cancelado";
  validoAte: string;
  criadoEm: string;
}
interface Parceira {
  id: string;
  nomeImobiliaria: string;
  creci: string;
  status: "ativa" | "inativa";
  splitCaptadorPct: number;
  splitParceiraPct: number;
  percentualComissaoPadrao: number;
  aceite: { aceitoPorNome: string; aceitoEm: string; hashTermoSha256: string; tipoAssinatura: string };
}
interface Indicacao {
  id: string;
  parceiroId: string;
  nomeParceira: string;
  imovelCodigo: string | null;
  protocolo: string;
  splitCaptadorPct: number;
  splitParceiraPct: number;
  percentualComissao: number;
  status: string;
  criadoEm: string;
}
interface Fechamento {
  id: string;
  nomeParceira: string;
  imovelCodigo: string;
  imovelTitulo: string;
  valorTransacaoCentavos: number;
  comissaoTotalCentavos: number;
  valorSplitParceiraCentavos: number;
  statusRepasse: string;
  dataFechamento: string;
  hashReciboSha256: string;
}
export interface PainelRede {
  metricas: {
    parceirasAtivas: number;
    convitesPendentes: number;
    totalIndicacoes: number;
    totalFechadas: number;
    taxaConversaoPct: number | null;
    totalRepassesPendentesCentavos: number;
  };
  parceiras: Parceira[];
  ultimasIndicacoes: Indicacao[];
  ultimosFechamentos: Fechamento[];
}
interface ImovelCompartilhado {
  codigo: string;
  titulo: string;
  bairro: string;
  precoVenda: number | null;
  percentualComissao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
}

const centavos = (c: number) => moeda(c / 100);
const caixa = { border: "1px solid #e2e8f0", borderRadius: 8, padding: 16, marginBottom: 16, background: "#fff" };

/** Métricas da rede (puro, para teste): nada inventado, conversão só com indicação registrada. */
export function MetricasRede({ m }: { m: PainelRede["metricas"] }) {
  return (
    <ul
      aria-label="Números da rede"
      style={{ display: "flex", flexWrap: "wrap", gap: 16, listStyle: "none", padding: 0 }}
    >
      <li>
        <strong>{m.parceirasAtivas}</strong> parceiras ativas
      </li>
      <li>
        <strong>{m.convitesPendentes}</strong> convites pendentes
      </li>
      <li>
        <strong>{m.totalIndicacoes}</strong> indicações
      </li>
      <li>
        <strong>{m.totalFechadas}</strong> fechamentos
      </li>
      <li>
        Conversão: <strong>{m.taxaConversaoPct === null ? "sem indicações" : `${m.taxaConversaoPct}%`}</strong>
      </li>
      <li>
        Repasses pendentes: <strong>{centavos(m.totalRepassesPendentesCentavos)}</strong>
      </li>
    </ul>
  );
}

export function RedeParceriasEquipe() {
  const [painel, setPainel] = useState<PainelRede | null>(null);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [catalogo, setCatalogo] = useState<ImovelCompartilhado[]>([]);
  const [acervo, setAcervo] = useState<{ codigo: string; titulo: string }[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [convite, setConvite] = useState({
    nomeImobiliaria: "",
    creci: "",
    cidade: "",
    email: "",
    telefone: "",
    percentual: "6",
    split: "50",
    validade: "15",
  });
  const [marcar, setMarcar] = useState({ codigo: "", percentual: "6", split: "50", validoAte: "" });
  const [fechar, setFechar] = useState({
    indicacaoId: "",
    parceiroId: "",
    codigo: "",
    titulo: "",
    valor: "",
    pct: "6",
    split: "50",
  });

  const carregar = useCallback(async () => {
    setErro(null);
    const [p, c, cat, ac] = await Promise.all([
      chamar<PainelRede>("/api/mercado/parcerias/painel"),
      chamar<{ convites: Convite[] }>("/api/mercado/parcerias/convites"),
      chamar<{ imoveis: ImovelCompartilhado[] }>("/api/mercado/parcerias/catalogo-compartilhado"),
      chamar<{ imoveis: { codigo: string; titulo: string }[] }>("/api/crm/visitas-roteiro/imoveis-catalogo"),
    ]);
    if (p.ok) setPainel(p.dados);
    else setErro(p.erro);
    if (c.ok) setConvites(c.dados.convites);
    if (cat.ok) setCatalogo(cat.dados.imoveis);
    if (ac.ok) setAcervo(ac.dados.imoveis);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const num = (v: string) => Number(v.replace(",", "."));

  const convidar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setLink(null);
    const r = await chamar<{ linkAceite: string; aviso: string }>("/api/mercado/parcerias/convites", {
      corpo: {
        nomeImobiliaria: convite.nomeImobiliaria,
        creci: convite.creci,
        cidade: convite.cidade,
        ...(convite.email.trim() ? { emailContato: convite.email.trim() } : {}),
        ...(convite.telefone.trim() ? { telefoneContato: convite.telefone.trim() } : {}),
        percentualComissaoPadrao: num(convite.percentual),
        splitCaptadorPct: num(convite.split),
        validadeDias: Math.round(num(convite.validade)),
      },
    });
    if (!r.ok) return setErro(r.erro);
    setLink(r.dados.linkAceite);
    setAviso(r.dados.aviso);
    await carregar();
  };

  const liberar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    const r = await chamar<{ mensagem: string }>("/api/mercado/parcerias/compartilhar-imovel", {
      corpo: {
        imovelCodigo: marcar.codigo,
        percentualComissao: num(marcar.percentual),
        splitCaptadorPct: num(marcar.split),
        ...(marcar.validoAte ? { validoAte: marcar.validoAte } : {}),
      },
    });
    if (!r.ok) return setErro(r.erro);
    setAviso(r.dados.mensagem);
    setMarcar({ ...marcar, codigo: "" });
    await carregar();
  };

  const registrarFechamento = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    // "500.000,00", "500.000" e "500000.00" valem o mesmo; "500.5" segue como decimal.
    const bruto = fechar.valor.trim();
    const soMilhar = /^\d{1,3}(\.\d{3})+$/.test(bruto); // "500.000" = quinhentos mil
    const valor = Math.round(num(bruto.includes(",") || soMilhar ? bruto.replace(/\./g, "") : bruto) * 100);
    if (!Number.isFinite(valor) || valor <= 0) {
      setErro("Informe o valor da transação em reais, por exemplo 500.000,00.");
      return;
    }
    const r = await chamar<{ fechamento: Fechamento }>("/api/mercado/parcerias/fechar-negocio", {
      corpo: {
        ...(fechar.indicacaoId ? { indicacaoId: fechar.indicacaoId } : {}),
        parceiroId: fechar.parceiroId,
        imovelCodigo: fechar.codigo,
        imovelTitulo: fechar.titulo,
        valorTransacaoCentavos: valor,
        percentualComissaoTotal: num(fechar.pct),
        splitCaptadorPct: num(fechar.split),
      },
    });
    if (!r.ok) return setErro(r.erro);
    setAviso(`Fechamento registrado. Recibo SHA-256 ${r.dados.fechamento.hashReciboSha256}.`);
    await carregar();
  };

  return (
    <section aria-label="Rede de parcerias entre imobiliárias">
      {erro && (
        <p role="alert" className="erro-texto">
          {erro}
        </p>
      )}
      {aviso && <p className="nota">{aviso}</p>}
      {link && (
        <p style={{ ...caixa, background: "#f0fdf4" }}>
          Link de aceite (aparece só agora): <TokenMascarado valor={link} rotulo="link" />
        </p>
      )}

      <section style={caixa}>
        <h3>Situação da rede</h3>
        {painel ? <MetricasRede m={painel.metricas} /> : !erro && <p role="status">Carregando…</p>}
      </section>

      <section style={caixa}>
        <h3>Convidar imobiliária parceira</h3>
        <form
          onSubmit={convidar}
          style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}
        >
          <label>
            Imobiliária
            <input
              required
              value={convite.nomeImobiliaria}
              onChange={(e) => setConvite({ ...convite, nomeImobiliaria: e.target.value })}
            />
          </label>
          <label>
            CRECI
            <input required value={convite.creci} onChange={(e) => setConvite({ ...convite, creci: e.target.value })} />
          </label>
          <label>
            Cidade
            <input
              required
              value={convite.cidade}
              onChange={(e) => setConvite({ ...convite, cidade: e.target.value })}
            />
          </label>
          <label>
            E-mail do contato
            <input
              type="email"
              value={convite.email}
              onChange={(e) => setConvite({ ...convite, email: e.target.value })}
            />
          </label>
          <label>
            Telefone do contato
            <input
              inputMode="tel"
              value={convite.telefone}
              onChange={(e) => setConvite({ ...convite, telefone: e.target.value })}
            />
          </label>
          <label>
            Comissão padrão (%)
            <input
              inputMode="decimal"
              value={convite.percentual}
              onChange={(e) => setConvite({ ...convite, percentual: e.target.value })}
            />
          </label>
          <label>
            Parte da captadora (%)
            <input
              inputMode="numeric"
              value={convite.split}
              onChange={(e) => setConvite({ ...convite, split: e.target.value })}
            />
          </label>
          <label>
            Validade do link (dias)
            <input
              inputMode="numeric"
              value={convite.validade}
              onChange={(e) => setConvite({ ...convite, validade: e.target.value })}
            />
          </label>
          <button type="submit">Gerar convite</button>
        </form>
        {convites.length === 0 ? (
          <p className="nota">Nenhum convite registrado.</p>
        ) : (
          <ul>
            {convites.map((c) => (
              <li key={c.id}>
                {c.nomeImobiliaria} (CRECI {c.creci}) · {c.status} · split {c.splitCaptadorPct}/{c.splitParceiraPct}{" "}
                sobre {c.percentualComissaoPadrao}% · válido até {dataBr(c.validoAte)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={caixa}>
        <h3>Parceiras com termo aceito</h3>
        {!painel?.parceiras.length ? (
          <p className="nota">Nenhuma parceira aceitou o termo ainda.</p>
        ) : (
          <ul>
            {painel.parceiras.map((p) => (
              <li key={p.id}>
                {p.nomeImobiliaria} (CRECI {p.creci}) · {p.status} · aceito por {p.aceite.aceitoPorNome} em{" "}
                {dataBr(p.aceite.aceitoEm)} (assinatura eletrônica simples, termo SHA-256{" "}
                {p.aceite.hashTermoSha256.slice(0, 12)}…)
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={caixa}>
        <h3>Marcar imóvel para parceria</h3>
        <form
          onSubmit={liberar}
          style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}
        >
          <label>
            Imóvel do acervo
            <select required value={marcar.codigo} onChange={(e) => setMarcar({ ...marcar, codigo: e.target.value })}>
              <option value="">Escolha…</option>
              {acervo.map((i) => (
                <option key={i.codigo} value={i.codigo}>
                  {i.codigo} · {i.titulo}
                </option>
              ))}
            </select>
          </label>
          <label>
            Comissão (%)
            <input
              inputMode="decimal"
              value={marcar.percentual}
              onChange={(e) => setMarcar({ ...marcar, percentual: e.target.value })}
            />
          </label>
          <label>
            Parte da captadora (%)
            <input
              inputMode="numeric"
              value={marcar.split}
              onChange={(e) => setMarcar({ ...marcar, split: e.target.value })}
            />
          </label>
          <label>
            Válido até
            <input
              type="date"
              value={marcar.validoAte}
              onChange={(e) => setMarcar({ ...marcar, validoAte: e.target.value })}
            />
          </label>
          <button type="submit">Liberar para parceiras</button>
        </form>
        <h4>O que a parceira vê (sem proprietário nem endereço)</h4>
        {catalogo.length === 0 ? (
          <p className="nota">Nenhum imóvel publicado liberado para parceria.</p>
        ) : (
          <ul>
            {catalogo.map((i) => (
              <li key={i.codigo}>
                {i.codigo} · {i.titulo} · {i.bairro} · {moeda(i.precoVenda)} · {i.percentualComissao}% (
                {i.splitCaptadorPct}/{i.splitParceiraPct})
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={caixa}>
        <h3>Indicações das parceiras</h3>
        {!painel?.ultimasIndicacoes.length ? (
          <p className="nota">Nenhuma indicação registrada.</p>
        ) : (
          <ul>
            {painel.ultimasIndicacoes.map((i) => (
              <li key={i.id}>
                {dataBr(i.criadoEm)} · {i.protocolo} · {i.nomeParceira} · {i.imovelCodigo ?? "sem imóvel"} · {i.status}{" "}
                · split {i.splitCaptadorPct}/{i.splitParceiraPct}{" "}
                {i.status !== "fechado" && (
                  <button
                    type="button"
                    onClick={() =>
                      setFechar({
                        ...fechar,
                        indicacaoId: i.id,
                        parceiroId: i.parceiroId,
                        codigo: i.imovelCodigo ?? "",
                        pct: String(i.percentualComissao),
                        split: String(i.splitCaptadorPct),
                      })
                    }
                  >
                    Registrar fechamento
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={caixa}>
        <h3>Fechamento com rateio</h3>
        <form
          onSubmit={registrarFechamento}
          style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}
        >
          <label>
            Parceira
            <select
              required
              value={fechar.parceiroId}
              onChange={(e) => setFechar({ ...fechar, parceiroId: e.target.value })}
            >
              <option value="">Escolha…</option>
              {(painel?.parceiras ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nomeImobiliaria}
                </option>
              ))}
            </select>
          </label>
          <label>
            Código do imóvel
            <input required value={fechar.codigo} onChange={(e) => setFechar({ ...fechar, codigo: e.target.value })} />
          </label>
          <label>
            Título do imóvel
            <input required value={fechar.titulo} onChange={(e) => setFechar({ ...fechar, titulo: e.target.value })} />
          </label>
          <label>
            Valor da transação (R$)
            <input
              required
              inputMode="decimal"
              value={fechar.valor}
              onChange={(e) => setFechar({ ...fechar, valor: e.target.value })}
            />
          </label>
          <label>
            Comissão total (%)
            <input
              inputMode="decimal"
              value={fechar.pct}
              onChange={(e) => setFechar({ ...fechar, pct: e.target.value })}
            />
          </label>
          <label>
            Parte da captadora (%)
            <input
              inputMode="numeric"
              value={fechar.split}
              onChange={(e) => setFechar({ ...fechar, split: e.target.value })}
            />
          </label>
          <button type="submit">Registrar fechamento</button>
        </form>
        {!painel?.ultimosFechamentos.length ? (
          <p className="nota">Nenhum fechamento em parceria registrado.</p>
        ) : (
          <ul>
            {painel.ultimosFechamentos.map((f) => (
              <li key={f.id}>
                {dataBr(f.dataFechamento)} · {f.imovelCodigo} {f.imovelTitulo} · {f.nomeParceira} · transação{" "}
                {centavos(f.valorTransacaoCentavos)} · comissão {centavos(f.comissaoTotalCentavos)} · parceira{" "}
                {centavos(f.valorSplitParceiraCentavos)} · repasse {f.statusRepasse}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
