import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { arquivoParaBase64, chamar } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Vistoria por aplicativo (equipe): abre a vistoria do imóvel, registra cômodos, fotos pela câmera do
 * aparelho (hash SHA-256 calculado no servidor, arquivo no bucket privado), conclui (abre 48 h de
 * contestação), colhe as assinaturas e emite o laudo. Vistoria de saída mostra o comparativo com a entrada.
 */

type Estado = "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado";
interface Foto {
  id: string;
  url: string;
  legenda: string;
  hashSha256: string;
  dataHora: string;
}
interface Comodo {
  nome: string;
  estadoGeral: Estado;
  observacoes: string;
  fotos: Foto[];
}
interface Vistoria {
  id: string;
  protocolo: string;
  contratoId: string | null;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: "entrada" | "saida" | "periodica" | "constatacao";
  dataHora: string;
  vistoriadorNome: string;
  locatarioNome: string;
  locadorNome: string;
  status: "em_andamento" | "concluida" | "contestada" | "assinada";
  prazoContestacaoLimite: string | null;
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string; hashConteudo: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string }[];
}

const ESTADOS: Estado[] = ["Novo", "Bom", "Regular", "Reparos Necessários", "Danificado"];
const STATUS: Record<Vistoria["status"], string> = {
  em_andamento: "Em andamento",
  concluida: "Concluída (prazo de contestação)",
  contestada: "Contestada",
  assinada: "Assinada",
};

export function VistoriaImoveisApp() {
  const [lista, setLista] = useState<Vistoria[]>([]);
  const [imoveis, setImoveis] = useState<{ codigo: string; titulo: string }[]>([]);
  const [aberta, setAberta] = useState<
    | (Vistoria & {
        comparativo?: { comodo: string; entrada: string | null; saida: string | null; piorou: boolean }[] | null;
      })
    | null
  >(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [nova, setNova] = useState({
    imovelCodigo: "",
    contratoId: "",
    tipoVistoria: "entrada" as Vistoria["tipoVistoria"],
    vistoriaEntradaId: "",
    locatarioNome: "",
    locadorNome: "",
    comodos: "Sala, Cozinha, Quarto 1, Banheiro, Área de serviço",
  });

  const carregar = useCallback(async () => {
    const [v, c] = await Promise.all([
      chamar<{ vistorias: Vistoria[] }>("/api/locacao/vistorias"),
      chamar<{ imoveis: { codigo: string; titulo: string }[] }>(
        "/api/crm/visitas-roteiro/imoveis-catalogo?status=todos",
      ),
    ]);
    if (!v.ok) return setErro(v.erro);
    setLista(v.dados.vistorias);
    if (c.ok) setImoveis(c.dados.imoveis);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const abrir = async (id: string) => {
    const r = await chamar<{ vistoria: Vistoria; comparativoEntrada: NonNullable<typeof aberta>["comparativo"] }>(
      `/api/locacao/vistorias/${id}`,
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAberta({ ...r.dados.vistoria, comparativo: r.dados.comparativoEntrada });
  };

  const acao = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
      return false;
    }
    setErro(null);
    setAviso(msg);
    await carregar();
    if (aberta) await abrir(aberta.id);
    return true;
  };

  const enviarFoto = async (comodo: string, arquivo: File | undefined) => {
    if (!aberta || !arquivo) return;
    setEnviando(true);
    const gps = await new Promise<string | undefined>((resolve) =>
      navigator.geolocation
        ? navigator.geolocation.getCurrentPosition(
            (p) => resolve(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
            () => resolve(undefined),
            { timeout: 5000 },
          )
        : resolve(undefined),
    );
    await acao(
      chamar(`/api/locacao/vistorias/${aberta.id}/fotos`, {
        corpo: {
          comodoNome: comodo,
          imagemBase64: await arquivoParaBase64(arquivo),
          mime: arquivo.type || "image/jpeg",
          legenda: arquivo.name.slice(0, 200),
          ...(gps ? { gps } : {}),
        },
      }),
      `Foto anexada em ${comodo}.`,
    );
    setEnviando(false);
  };

  const abrirLaudo = async () => {
    if (!aberta) return;
    const r = await fetch(`/api/locacao/vistorias/${aberta.id}/laudo-a4`, {
      headers: { Authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!r.ok) return setErro("Não foi possível gerar o laudo.");
    const janela = window.open("", "_blank");
    janela?.document.write(await r.text());
    janela?.document.close();
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Vistorias</h1>
          <p>
            Fotos com hash calculado no servidor, prazo de 48 h para contestação e assinatura eletrônica simples (Lei
            14.063/2020).
          </p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      {!aberta && (
        <section className="op-cartao">
          <h2>Nova vistoria</h2>
          <form
            className="op-form"
            onSubmit={(e) => {
              e.preventDefault();
              void acao(
                chamar("/api/locacao/vistorias", {
                  corpo: {
                    imovelCodigo: nova.imovelCodigo,
                    tipoVistoria: nova.tipoVistoria,
                    locatarioNome: nova.locatarioNome,
                    locadorNome: nova.locadorNome,
                    ...(nova.contratoId ? { contratoId: nova.contratoId } : {}),
                    ...(nova.vistoriaEntradaId ? { vistoriaEntradaId: nova.vistoriaEntradaId } : {}),
                    comodos: nova.comodos
                      .split(",")
                      .map((n) => n.trim())
                      .filter((n) => n.length >= 2)
                      .map((nome) => ({ nome, estadoGeral: "Bom" })),
                  },
                }),
                "Vistoria aberta.",
              );
            }}
          >
            <label>
              Imóvel
              <select
                required
                value={nova.imovelCodigo}
                onChange={(e) => setNova({ ...nova, imovelCodigo: e.target.value })}
              >
                <option value="">Selecione</option>
                {imoveis.map((i) => (
                  <option key={i.codigo} value={i.codigo}>
                    {i.codigo} — {i.titulo}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipo
              <select
                value={nova.tipoVistoria}
                onChange={(e) => setNova({ ...nova, tipoVistoria: e.target.value as Vistoria["tipoVistoria"] })}
              >
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
                <option value="periodica">Periódica</option>
                <option value="constatacao">Constatação</option>
              </select>
            </label>
            {nova.tipoVistoria === "saida" && (
              <label>
                Vistoria de entrada
                <select
                  required
                  value={nova.vistoriaEntradaId}
                  onChange={(e) => setNova({ ...nova, vistoriaEntradaId: e.target.value })}
                >
                  <option value="">Selecione</option>
                  {lista
                    .filter((v) => v.tipoVistoria === "entrada" && v.imovelCodigo === nova.imovelCodigo)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.protocolo} · {new Date(v.dataHora).toLocaleDateString("pt-BR")}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label>
              Locatário
              <input
                required
                value={nova.locatarioNome}
                onChange={(e) => setNova({ ...nova, locatarioNome: e.target.value })}
              />
            </label>
            <label>
              Locador
              <input
                required
                value={nova.locadorNome}
                onChange={(e) => setNova({ ...nova, locadorNome: e.target.value })}
              />
            </label>
            <label>
              Contrato do Portal (id, para o cliente ver na Área do cliente)
              <input value={nova.contratoId} onChange={(e) => setNova({ ...nova, contratoId: e.target.value })} />
            </label>
            <label className="op-inteiro">
              Cômodos (separados por vírgula)
              <input required value={nova.comodos} onChange={(e) => setNova({ ...nova, comodos: e.target.value })} />
            </label>
            <div className="op-acoes">
              <button type="submit" className="op-botao">
                Abrir vistoria
              </button>
            </div>
          </form>
        </section>
      )}

      {!aberta && (
        <section className="op-cartao">
          <h2>Vistorias</h2>
          {lista.length === 0 ? (
            <div className="op-vazio">Nenhuma vistoria registrada.</div>
          ) : (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Protocolo</th>
                    <th>Imóvel</th>
                    <th>Tipo</th>
                    <th>Data</th>
                    <th>Situação</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lista.map((v) => (
                    <tr key={v.id}>
                      <td>{v.protocolo}</td>
                      <td>
                        {v.imovelCodigo} — {v.imovelTitulo}
                      </td>
                      <td>{v.tipoVistoria}</td>
                      <td>{new Date(v.dataHora).toLocaleString("pt-BR")}</td>
                      <td>
                        <span className="op-selo">{STATUS[v.status]}</span>
                      </td>
                      <td>
                        <button type="button" className="op-botao sec" onClick={() => void abrir(v.id)}>
                          Abrir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {aberta && (
        <section className="op-cartao">
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => setAberta(null)}>
              Voltar
            </button>
            <button type="button" className="op-botao sec" onClick={() => void abrirLaudo()}>
              Laudo A4
            </button>
            {aberta.status === "em_andamento" && (
              <button
                type="button"
                className="op-botao"
                onClick={() =>
                  void acao(
                    chamar(`/api/locacao/vistorias/${aberta.id}/concluir`, { corpo: {} }),
                    "Vistoria concluída.",
                  )
                }
              >
                Concluir vistoria
              </button>
            )}
          </div>
          <h2>
            {aberta.protocolo} · {aberta.imovelCodigo} — {aberta.imovelTitulo}
          </h2>
          <div>
            {aberta.tipoVistoria} · vistoriador {aberta.vistoriadorNome} · locatário {aberta.locatarioNome} · locador{" "}
            {aberta.locadorNome} · <span className="op-selo">{STATUS[aberta.status]}</span>
          </div>
          {aberta.prazoContestacaoLimite && aberta.status !== "assinada" && (
            <div className="op-aviso info">
              Contestação aberta até {new Date(aberta.prazoContestacaoLimite).toLocaleString("pt-BR")}.
            </div>
          )}
          {aberta.comparativo && (
            <div className="op-aviso info">
              Comparativo com a entrada:{" "}
              {aberta.comparativo.filter((c) => c.piorou).length === 0
                ? "nenhum cômodo piorou."
                : aberta.comparativo
                    .filter((c) => c.piorou)
                    .map((c) => `${c.comodo} (${c.entrada} → ${c.saida})`)
                    .join("; ")}
            </div>
          )}
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Cômodo</th>
                  <th>Estado</th>
                  <th>Fotos</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {aberta.comodos.map((c) => (
                  <tr key={c.nome}>
                    <td>{c.nome}</td>
                    <td>
                      {aberta.status === "em_andamento" ? (
                        <>
                          <select
                            value={c.estadoGeral}
                            onChange={(e) =>
                              void acao(
                                chamar(`/api/locacao/vistorias/${aberta.id}/comodos`, {
                                  metodo: "PUT",
                                  corpo: { nome: c.nome, estadoGeral: e.target.value, observacoes: c.observacoes },
                                }),
                                `${c.nome} atualizado.`,
                              )
                            }
                          >
                            {ESTADOS.map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                          <input
                            defaultValue={c.observacoes}
                            placeholder="Observações"
                            onBlur={(e) =>
                              e.target.value !== c.observacoes &&
                              void acao(
                                chamar(`/api/locacao/vistorias/${aberta.id}/comodos`, {
                                  metodo: "PUT",
                                  corpo: { nome: c.nome, estadoGeral: c.estadoGeral, observacoes: e.target.value },
                                }),
                                `${c.nome} atualizado.`,
                              )
                            }
                          />
                        </>
                      ) : (
                        <>
                          {c.estadoGeral}
                          {c.observacoes && <div className="op-vazio">{c.observacoes}</div>}
                        </>
                      )}
                    </td>
                    <td>
                      {c.fotos.length === 0
                        ? "—"
                        : c.fotos.map((f) => (
                            <div key={f.id} title={f.hashSha256}>
                              {f.legenda || "foto"} · {f.hashSha256.slice(0, 10)}…
                            </div>
                          ))}
                    </td>
                    <td>
                      {aberta.status === "em_andamento" && (
                        <label className="op-botao sec" style={{ display: "inline-block" }}>
                          {enviando ? "Enviando…" : "Foto"}
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            hidden
                            disabled={enviando}
                            onChange={(e) => void enviarFoto(c.nome, e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {aberta.contestacoes.length > 0 && (
            <div>
              <strong>Contestações</strong>
              {aberta.contestacoes.map((c) => (
                <div key={c.id} className="op-acoes">
                  <span>
                    {c.comodoNome}: {c.relato} — {c.status}
                  </span>
                  {c.status === "em_analise" &&
                    (["deferida", "indeferida"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className="op-botao sec"
                        onClick={() => {
                          const parecer = window.prompt(`Parecer (${d === "deferida" ? "aceitar" : "recusar"}):`);
                          if (parecer && parecer.length >= 10)
                            void acao(
                              chamar(`/api/locacao/vistorias/${aberta.id}/contestacoes/${c.id}/julgar`, {
                                corpo: { decisao: d, parecerImobiliaria: parecer },
                              }),
                              "Contestação julgada.",
                            );
                        }}
                      >
                        {d === "deferida" ? "Aceitar" : "Recusar"}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}
          <div>
            <strong>Assinaturas</strong>
            {(["locatario", "locador", "vistoriador"] as const).map((papel) => {
              const a = aberta.assinaturas.find((x) => x.papel === papel);
              return (
                <div key={papel} className="op-acoes">
                  <span>
                    {papel}: {a ? `${a.nome} em ${new Date(a.dataHora).toLocaleString("pt-BR")}` : "pendente"}
                  </span>
                  {!a && aberta.status === "concluida" && (
                    <button
                      type="button"
                      className="op-botao sec"
                      onClick={() =>
                        void acao(
                          chamar(`/api/locacao/vistorias/${aberta.id}/assinar`, {
                            corpo: {
                              tipoSignatario: papel,
                              meio: papel === "vistoriador" ? "sessao_equipe" : "presencial_no_aparelho",
                            },
                          }),
                          "Assinatura registrada.",
                        )
                      }
                    >
                      Assinar aqui ({papel === "vistoriador" ? "eu" : "no aparelho"})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default VistoriaImoveisApp;
