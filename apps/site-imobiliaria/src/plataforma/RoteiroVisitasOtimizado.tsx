import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Roteiro de visitas: os imóveis vêm do acervo com a localização da ficha; o servidor ordena pelo menor
 * percurso a partir do ponto de partida e grava roteiro, andamento, checklist e opinião do cliente.
 */

interface Imovel {
  id: string;
  codigo: string;
  titulo: string;
  bairro: string;
  valorVenda?: number;
  temCoordenada: boolean;
}
interface Checklist {
  chavesRetiradas: boolean;
  proprietarioNotificado: boolean;
  arCondicionadoLuzes: boolean;
  fichaVisitaPronta: boolean;
}
interface Trecho {
  sequencia: number;
  imovelCodigo: string;
  titulo: string;
  bairro: string;
  distanciaKmTrecho: number;
  tempoEstimadoMinutos: number;
  horarioPrevisto: string;
  valorVenda?: number;
  statusTrecho: "aguardando" | "a_caminho" | "no_imovel" | "concluido";
  checklist: Checklist;
}
interface Roteiro {
  id: string;
  clienteNome: string;
  dataVisita: string;
  pontoPartida: { descricao: string };
  imoveisOrdemOtimizada: Trecho[];
  distanciaTotalKm: number;
  tempoTotalDeslocamentoMinutos: number;
  opiniaoCliente: { imovelCodigo: string; estrelas: number; decisao: string; observacoes: string }[];
  criadoEm: string;
}

const STATUS_TRECHO: Record<Trecho["statusTrecho"], string> = {
  aguardando: "Aguardando",
  a_caminho: "A caminho",
  no_imovel: "No imóvel",
  concluido: "Concluído",
};
const ITENS_CHECKLIST: [keyof Checklist, string][] = [
  ["chavesRetiradas", "Chaves retiradas"],
  ["proprietarioNotificado", "Proprietário avisado"],
  ["arCondicionadoLuzes", "Luzes/ar ligados"],
  ["fichaVisitaPronta", "Ficha de visita pronta"],
];

export function RoteiroVisitasOtimizado() {
  const [imoveis, setImoveis] = useState<Imovel[]>([]);
  const [roteiros, setRoteiros] = useState<Roteiro[]>([]);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [form, setForm] = useState({
    clienteNome: "",
    dataVisita: new Date().toISOString().slice(0, 10),
    horaInicio: "09:00",
    partida: "",
    lat: "",
    lng: "",
  });
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const [c, r] = await Promise.all([
      chamar<{ imoveis: Imovel[] }>("/api/crm/visitas-roteiro/imoveis-catalogo"),
      chamar<{ roteiros: Roteiro[] }>("/api/crm/visitas-roteiro"),
    ]);
    if (!c.ok) return setErro(c.erro);
    setImoveis(c.dados.imoveis);
    if (r.ok) setRoteiros(r.dados.roteiros);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const resultado = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
      return false;
    }
    setErro(null);
    setAviso(msg);
    await carregar();
    return true;
  };

  const usarMinhaPosicao = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) =>
        setForm((f) => ({
          ...f,
          lat: p.coords.latitude.toFixed(6),
          lng: p.coords.longitude.toFixed(6),
          partida: f.partida || "Minha localização",
        })),
      () => setErro("Não foi possível obter a localização do aparelho."),
    );

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Roteiro de visitas</h1>
          <p>Ordem pelo menor percurso (linha reta × 1,3 a 25 km/h), com a localização cadastrada em cada ficha.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <h2>Novo roteiro</h2>
        <form
          className="op-form"
          onSubmit={(e) => {
            e.preventDefault();
            void resultado(
              chamar("/api/crm/visitas-roteiro/otimizar", {
                corpo: {
                  clienteNome: form.clienteNome,
                  dataVisita: form.dataVisita,
                  horaInicio: form.horaInicio,
                  pontoPartida: { descricao: form.partida, latitude: Number(form.lat), longitude: Number(form.lng) },
                  imoveisCodigos: selecionados,
                },
              }),
              "Roteiro criado.",
            ).then((ok) => ok && setSelecionados([]));
          }}
        >
          <label>
            Cliente
            <input
              required
              value={form.clienteNome}
              onChange={(e) => setForm({ ...form, clienteNome: e.target.value })}
            />
          </label>
          <label>
            Data
            <input
              type="date"
              required
              value={form.dataVisita}
              onChange={(e) => setForm({ ...form, dataVisita: e.target.value })}
            />
          </label>
          <label>
            Início
            <input
              type="time"
              required
              value={form.horaInicio}
              onChange={(e) => setForm({ ...form, horaInicio: e.target.value })}
            />
          </label>
          <label>
            Ponto de partida
            <input
              required
              value={form.partida}
              placeholder="Ex.: sede da imobiliária"
              onChange={(e) => setForm({ ...form, partida: e.target.value })}
            />
          </label>
          <label>
            Latitude
            <input
              required
              inputMode="decimal"
              value={form.lat}
              onChange={(e) => setForm({ ...form, lat: e.target.value })}
            />
          </label>
          <label>
            Longitude
            <input
              required
              inputMode="decimal"
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: e.target.value })}
            />
          </label>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={usarMinhaPosicao}>
              Usar minha localização
            </button>
          </div>
          <div className="op-inteiro">
            <strong>Imóveis ({selecionados.length} selecionados, até 15)</strong>
            {imoveis.length === 0 ? (
              <div className="op-vazio">Nenhum imóvel publicado no acervo.</div>
            ) : (
              <div className="op-grade">
                {imoveis.map((i) => (
                  <label key={i.codigo} title={i.temCoordenada ? "" : "Cadastre a localização na ficha do imóvel"}>
                    <span>
                      <input
                        type="checkbox"
                        disabled={!i.temCoordenada}
                        checked={selecionados.includes(i.codigo)}
                        onChange={(e) =>
                          setSelecionados((s) =>
                            e.target.checked ? [...s, i.codigo].slice(0, 15) : s.filter((x) => x !== i.codigo),
                          )
                        }
                      />{" "}
                      {i.codigo} — {i.titulo} ({i.bairro}) {moeda(i.valorVenda)}
                      {!i.temCoordenada && <span className="op-selo alerta"> sem localização</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="op-acoes">
            <button type="submit" className="op-botao" disabled={selecionados.length === 0}>
              Montar roteiro
            </button>
          </div>
        </form>
      </section>

      {roteiros.length === 0 ? (
        <div className="op-vazio">Nenhum roteiro criado.</div>
      ) : (
        roteiros.map((r) => (
          <section key={r.id} className="op-cartao">
            <h2>
              {r.clienteNome} · {dataBr(r.dataVisita)}
            </h2>
            <div>
              Saída: {r.pontoPartida.descricao} · {r.distanciaTotalKm} km · {r.tempoTotalDeslocamentoMinutos} min de
              deslocamento
            </div>
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Horário</th>
                    <th>Imóvel</th>
                    <th className="op-num">Trecho</th>
                    <th>Andamento</th>
                    <th>Checklist</th>
                    <th>Opinião do cliente</th>
                  </tr>
                </thead>
                <tbody>
                  {r.imoveisOrdemOtimizada.map((t) => {
                    const opiniao = r.opiniaoCliente.find((o) => o.imovelCodigo === t.imovelCodigo);
                    return (
                      <tr key={t.sequencia}>
                        <td>{t.sequencia}</td>
                        <td>{t.horarioPrevisto}</td>
                        <td>
                          {t.imovelCodigo} — {t.titulo}
                          <div className="op-vazio">{t.bairro}</div>
                        </td>
                        <td className="op-num">
                          {t.distanciaKmTrecho} km · {t.tempoEstimadoMinutos} min
                        </td>
                        <td>
                          <select
                            value={t.statusTrecho}
                            onChange={(e) =>
                              void resultado(
                                chamar(`/api/crm/visitas-roteiro/${r.id}/status-trecho`, {
                                  corpo: { sequencia: t.sequencia, statusTrecho: e.target.value },
                                }),
                                "Andamento atualizado.",
                              )
                            }
                          >
                            {Object.entries(STATUS_TRECHO).map(([v, n]) => (
                              <option key={v} value={v}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {ITENS_CHECKLIST.map(([campo, rotulo]) => (
                            <label key={campo} style={{ display: "block" }}>
                              <input
                                type="checkbox"
                                checked={t.checklist[campo]}
                                onChange={(e) =>
                                  void resultado(
                                    chamar(`/api/crm/visitas-roteiro/${r.id}/checklist`, {
                                      corpo: {
                                        sequencia: t.sequencia,
                                        checklist: { ...t.checklist, [campo]: e.target.checked },
                                      },
                                    }),
                                    "Checklist salvo.",
                                  )
                                }
                              />{" "}
                              {rotulo}
                            </label>
                          ))}
                        </td>
                        <td>
                          {opiniao ? (
                            <span>
                              {"★".repeat(opiniao.estrelas)} · {opiniao.decisao}
                            </span>
                          ) : (
                            <FormOpiniao
                              aoEnviar={(o) =>
                                resultado(
                                  chamar(`/api/crm/visitas-roteiro/${r.id}/opiniao`, {
                                    corpo: { ...o, imovelCodigo: t.imovelCodigo },
                                  }),
                                  "Opinião registrada.",
                                )
                              }
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function FormOpiniao({ aoEnviar }: { aoEnviar: (o: Record<string, unknown>) => Promise<boolean> }) {
  const [o, setO] = useState({
    estrelas: 3,
    avaliacaoPreco: "Preço justo",
    avaliacaoConservacao: "Boa",
    decisao: "Gostou mas quer ver mais opções",
    observacoes: "",
  });
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <select value={o.estrelas} onChange={(e) => setO({ ...o, estrelas: Number(e.target.value) })} aria-label="Nota">
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n} estrela{n > 1 ? "s" : ""}
          </option>
        ))}
      </select>
      <select
        value={o.avaliacaoPreco}
        onChange={(e) => setO({ ...o, avaliacaoPreco: e.target.value })}
        aria-label="Preço"
      >
        {["Abaixo do mercado", "Preço justo", "Acima do mercado"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <select
        value={o.avaliacaoConservacao}
        onChange={(e) => setO({ ...o, avaliacaoConservacao: e.target.value })}
        aria-label="Conservação"
      >
        {["Excelente", "Boa", "Precisa reformas"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <select value={o.decisao} onChange={(e) => setO({ ...o, decisao: e.target.value })} aria-label="Decisão">
        {["Gostou e vai enviar proposta", "Gostou mas quer ver mais opções", "Descartou o imóvel"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <input
        placeholder="Observações"
        value={o.observacoes}
        onChange={(e) => setO({ ...o, observacoes: e.target.value })}
      />
      <button type="button" className="op-botao sec" onClick={() => void aoEnviar(o)}>
        Registrar opinião
      </button>
    </div>
  );
}

export default RoteiroVisitasOtimizado;
