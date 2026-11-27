/**
 * Dossiê de due diligence do imóvel: matrícula e certidões do vendedor, checklist de validade, semáforo de risco
 * e relatório versionado com SHA-256. Sem leitor de documentos ou sem armazenamento, a tela diz isso; nada de
 * exemplo inventado.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "./operacao/api";
import "./operacao/operacao.css";

type Cor = "verde" | "amarelo" | "vermelho";
type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;
interface Configuracao {
  leitorDocumentos: string | null;
  armazenamento: "cloud_storage" | "memoria" | "somente_metadados";
}
interface ImovelLista {
  codigo: string;
  titulo: string;
  bairro: string;
  status: string;
  temDossie: boolean;
  documentos: number;
  semaforo: Cor | null;
  ultimoRelatorio: string | null;
}
interface Onus {
  tipo: string;
  descricao: string;
  ativo: boolean;
  quitado: boolean;
}
interface Matricula {
  numero: string | null;
  cartorio: string | null;
  areaM2: number | null;
  onus: Onus[];
  proprietarioConfere: boolean | null;
  origem: "manual" | "leitor";
}
interface ItemCertidao {
  tipo: string;
  rotulo: string;
  situacao: "pendente" | "vencida" | "vence_em_breve" | "ok";
  validaAte: string | null;
  diasRestantes: number | null;
  resultado: string | null;
  origem: "manual" | "leitor" | null;
}
interface Documento {
  id: string;
  categoria: "matricula" | "certidao";
  tipoCertidao: string | null;
  nomeArquivo: string;
  bytes: number;
  sha256: string;
  guardado: string;
  enviadoEm: string;
}
interface Dossie {
  imovel: { codigo: string; titulo: string; bairro: string; cidade: string };
  semaforo: { cor: Cor; motivos: string[] };
  matricula: Matricula | null;
  checklist: ItemCertidao[];
  documentos: Documento[];
  relatorios: { versao: number; sha256: string; geradoEm: string; cor: Cor }[];
}

const TIPOS_ONUS: [string, string][] = [
  ["hipoteca", "Hipoteca"],
  ["alienacao_fiduciaria", "Alienação fiduciária"],
  ["penhora", "Penhora"],
  ["usufruto", "Usufruto"],
  ["indisponibilidade", "Indisponibilidade"],
  ["clausula", "Cláusula restritiva"],
  ["outro", "Outro"],
];
const SELO: Record<Cor, string> = { verde: "bom", amarelo: "alerta", vermelho: "ruim" };
const SITUACAO: Record<ItemCertidao["situacao"], { rotulo: string; selo: string }> = {
  pendente: { rotulo: "pendente", selo: "alerta" },
  vencida: { rotulo: "vencida", selo: "ruim" },
  vence_em_breve: { rotulo: "vence em breve", selo: "alerta" },
  ok: { rotulo: "válida", selo: "bom" },
};
const dataBr = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
const diaBr = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");

function base64(arquivo: File): Promise<string> {
  return new Promise((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
    r.readAsDataURL(arquivo);
  });
}

/**
 * Abre o relatório numa janela nova dentro de um iframe com `sandbox` sem scripts: mesmo que algum texto escape
 * do tratamento no servidor, nada roda nem acessa a sessão da plataforma.
 */
function abrirImpressao(html: string) {
  const janela = window.open("", "_blank");
  if (!janela) return false;
  const doc = janela.document;
  doc.title = "Dossiê do imóvel";
  doc.body.style.margin = "0";
  const quadro = doc.createElement("iframe");
  quadro.setAttribute("sandbox", "allow-modals");
  quadro.setAttribute("title", "Relatório do dossiê");
  quadro.style.cssText = "border:0;width:100%;height:100vh";
  quadro.srcdoc = html;
  doc.body.appendChild(quadro);
  return true;
}

function FormMatricula({ atual, salvar }: { atual: Matricula | null; salvar: (m: Omit<Matricula, "origem">) => void }) {
  const [m, setM] = useState<Omit<Matricula, "origem">>({
    numero: atual?.numero ?? null,
    cartorio: atual?.cartorio ?? null,
    areaM2: atual?.areaM2 ?? null,
    onus: atual?.onus ?? [],
    proprietarioConfere: atual?.proprietarioConfere ?? null,
  });
  return (
    <div className="op-cartao">
      <h3>
        Matrícula {atual?.origem === "leitor" && <span className="op-selo alerta">lida do documento: revise</span>}
      </h3>
      <div className="op-form">
        <label>
          Número da matrícula
          <input value={m.numero ?? ""} onChange={(e) => setM({ ...m, numero: e.target.value || null })} />
        </label>
        <label>
          Cartório
          <input value={m.cartorio ?? ""} onChange={(e) => setM({ ...m, cartorio: e.target.value || null })} />
        </label>
        <label>
          Área (m²)
          <input
            inputMode="decimal"
            value={m.areaM2 ?? ""}
            onChange={(e) => {
              const n = Number(e.target.value.replace(",", "."));
              setM({ ...m, areaM2: e.target.value && n > 0 ? n : null });
            }}
          />
        </label>
        <label>
          Proprietário confere com o vendedor?
          <select
            value={m.proprietarioConfere === null ? "" : m.proprietarioConfere ? "sim" : "nao"}
            onChange={(e) =>
              setM({ ...m, proprietarioConfere: e.target.value === "" ? null : e.target.value === "sim" })
            }
          >
            <option value="">Não conferido</option>
            <option value="sim">Sim</option>
            <option value="nao">Não</option>
          </select>
        </label>
      </div>
      <h4>Ônus e gravames</h4>
      {m.onus.length === 0 && <div className="op-vazio">Nenhum ônus registrado.</div>}
      {m.onus.map((o, n) => (
        <div key={`${o.tipo}-${n}`} className="op-form">
          <label>
            Tipo
            <select
              value={o.tipo}
              onChange={(e) =>
                setM({ ...m, onus: m.onus.map((x, i) => (i === n ? { ...x, tipo: e.target.value } : x)) })
              }
            >
              {TIPOS_ONUS.map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label>
            Descrição (ex.: R-5)
            <input
              value={o.descricao}
              onChange={(e) =>
                setM({ ...m, onus: m.onus.map((x, i) => (i === n ? { ...x, descricao: e.target.value } : x)) })
              }
            />
          </label>
          <label>
            <span>
              <input
                type="checkbox"
                checked={o.ativo}
                onChange={(e) =>
                  setM({ ...m, onus: m.onus.map((x, i) => (i === n ? { ...x, ativo: e.target.checked } : x)) })
                }
              />{" "}
              Ativo (sem baixa)
            </span>
          </label>
          <label>
            <span>
              <input
                type="checkbox"
                checked={o.quitado}
                onChange={(e) =>
                  setM({ ...m, onus: m.onus.map((x, i) => (i === n ? { ...x, quitado: e.target.checked } : x)) })
                }
              />{" "}
              Dívida quitada
            </span>
          </label>
          <button
            type="button"
            className="op-botao sec"
            onClick={() => setM({ ...m, onus: m.onus.filter((_, i) => i !== n) })}
          >
            Remover
          </button>
        </div>
      ))}
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao sec"
          onClick={() =>
            setM({ ...m, onus: [...m.onus, { tipo: "hipoteca", descricao: "", ativo: true, quitado: false }] })
          }
        >
          Adicionar ônus
        </button>
        <button type="button" className="op-botao" onClick={() => salvar(m)}>
          Salvar matrícula
        </button>
      </div>
    </div>
  );
}

function Detalhe({ codigo, voltar }: { codigo: string; voltar: () => void }) {
  const [d, setD] = useState<Dossie | null>(null);
  const [cfg, setCfg] = useState<Configuracao | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [envio, setEnvio] = useState({ categoria: "matricula", tipoCertidao: "federal" });
  const [enviando, setEnviando] = useState(false);
  const base = `/api/imobiliaria/dossies/${encodeURIComponent(codigo)}`;
  const carregar = useCallback(async () => {
    const r = await chamar<{ configuracao: Configuracao; dossie: Dossie }>(base);
    if (r.ok) {
      setD(r.dados.dossie);
      setCfg(r.dados.configuracao);
    } else setAviso({ tipo: "erro", texto: r.erro });
  }, [base]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const enviar = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setEnviando(true);
    if (arquivo.size > 8 * 1024 * 1024 || !["application/pdf", "image/jpeg", "image/png"].includes(arquivo.type)) {
      setAviso({ tipo: "erro", texto: "Envie PDF, JPG ou PNG de até 8 MB." });
      return;
    }
    try {
      const r = await chamar<{ dossie: Dossie; leitura: { origem: string; aviso: string | null } }>(
        `${base}/documentos`,
        {
          corpo: {
            categoria: envio.categoria,
            tipoCertidao: envio.categoria === "certidao" ? envio.tipoCertidao : undefined,
            nomeArquivo: arquivo.name,
            mime: arquivo.type,
            arquivoBase64: await base64(arquivo),
          },
        },
      );
      if (r.ok) {
        setD(r.dados.dossie);
        setAviso({
          tipo: r.dados.leitura.origem === "leitor" ? "ok" : "info",
          texto: r.dados.leitura.aviso ?? "Documento registrado.",
        });
      } else setAviso({ tipo: "erro", texto: r.erro });
    } catch (e) {
      setAviso({ tipo: "erro", texto: (e as Error).message });
    } finally {
      setEnviando(false);
    }
  };
  const salvarCertidao = async (tipo: string, atual: ItemCertidao) => {
    const validaAte = window.prompt("Validade da certidão (AAAA-MM-DD):", atual.validaAte ?? "");
    if (validaAte === null) return;
    const resultado = window.prompt(
      "Resultado (negativa, positiva ou positiva_efeito_negativa; vazio se não souber):",
      atual.resultado ?? "negativa",
    );
    if (resultado === null) return;
    const r = await chamar<{ dossie: Dossie }>(`${base}/certidoes/${encodeURIComponent(tipo)}`, {
      metodo: "PUT",
      corpo: { validaAte: validaAte.trim() || null, resultado: resultado.trim() || null },
    });
    if (r.ok) setD(r.dados.dossie);
    setAviso(r.ok ? { tipo: "ok", texto: "Certidão atualizada." } : { tipo: "erro", texto: r.erro });
  };
  const salvarMatricula = async (m: Omit<Matricula, "origem">) => {
    const r = await chamar<{ dossie: Dossie }>(`${base}/matricula`, { metodo: "PUT", corpo: m });
    if (r.ok) setD(r.dados.dossie);
    setAviso(r.ok ? { tipo: "ok", texto: "Matrícula salva (preenchimento manual)." } : { tipo: "erro", texto: r.erro });
  };
  const gerar = async () => {
    const r = await chamar<{ relatorio: { versao: number; sha256: string; html: string } }>(`${base}/relatorio`, {
      corpo: {},
    });
    if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
    setAviso({
      tipo: "ok",
      texto: `Relatório v${r.dados.relatorio.versao} gerado · SHA-256 ${r.dados.relatorio.sha256}`,
    });
    abrirImpressao(r.dados.relatorio.html);
    carregar();
  };
  const abrirVersao = async (versao: number) => {
    const r = await chamar<{ relatorio: { html: string } }>(`${base}/relatorios/${versao}`);
    if (r.ok) abrirImpressao(r.dados.relatorio.html);
    else setAviso({ tipo: "erro", texto: r.erro });
  };

  return (
    <section className="op-cartao">
      <div className="op-acoes">
        <button type="button" className="op-botao sec" onClick={voltar}>
          ← Imóveis
        </button>
      </div>
      {aviso && <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div>}
      {d && cfg && (
        <>
          <h2>
            {d.imovel.codigo} · {d.imovel.titulo} · {d.imovel.bairro}{" "}
            <span className={`op-selo ${SELO[d.semaforo.cor]}`}>{d.semaforo.cor}</span>
          </h2>
          <ul>
            {d.semaforo.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          {!cfg.leitorDocumentos && (
            <div className="op-aviso info">
              Leitor de documentos não configurado (DOCUMENTOS_LEITOR): preencha matrícula e certidões à mão.
            </div>
          )}
          {cfg.armazenamento === "somente_metadados" && (
            <div className="op-aviso info">
              Armazenamento de documentos não configurado (DOCUMENTOS_GCS): o servidor guarda só o nome, o tamanho e o
              SHA-256 de cada arquivo, sem o conteúdo.
            </div>
          )}

          <div className="op-cartao">
            <h3>Enviar documento</h3>
            <div className="op-form">
              <label>
                Documento
                <select value={envio.categoria} onChange={(e) => setEnvio({ ...envio, categoria: e.target.value })}>
                  <option value="matricula">Matrícula</option>
                  <option value="certidao">Certidão</option>
                </select>
              </label>
              {envio.categoria === "certidao" && (
                <label>
                  Certidão
                  <select
                    value={envio.tipoCertidao}
                    onChange={(e) => setEnvio({ ...envio, tipoCertidao: e.target.value })}
                  >
                    {d.checklist.map((c) => (
                      <option key={c.tipo} value={c.tipo}>
                        {c.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Arquivo (PDF, JPG ou PNG até 8 MB)
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  disabled={enviando}
                  onChange={(e) => {
                    enviar(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="op-cartao">
            <h3>Certidões do vendedor</h3>
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Certidão</th>
                    <th>Validade</th>
                    <th>Situação</th>
                    <th>Resultado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {d.checklist.map((c) => (
                    <tr key={c.tipo}>
                      <td>
                        {c.rotulo}
                        {c.origem === "leitor" && <small> (lida do documento)</small>}
                      </td>
                      <td>{diaBr(c.validaAte)}</td>
                      <td>
                        <span className={`op-selo ${SITUACAO[c.situacao].selo}`}>
                          {SITUACAO[c.situacao].rotulo}
                          {c.situacao === "vence_em_breve" && ` (${c.diasRestantes} d)`}
                        </span>
                      </td>
                      <td>{c.resultado?.replace(/_/g, " ") ?? "—"}</td>
                      <td>
                        <button type="button" className="op-botao sec" onClick={() => salvarCertidao(c.tipo, c)}>
                          Atualizar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <FormMatricula key={JSON.stringify(d.matricula)} atual={d.matricula} salvar={salvarMatricula} />

          <div className="op-cartao">
            <h3>Documentos enviados</h3>
            {d.documentos.length === 0 ? (
              <div className="op-vazio">Nenhum documento enviado.</div>
            ) : (
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Arquivo</th>
                      <th>Tipo</th>
                      <th>Enviado</th>
                      <th>SHA-256</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.documentos.map((x) => (
                      <tr key={x.id}>
                        <td>
                          {x.nomeArquivo}
                          {x.guardado === "somente_metadados" && <small> (só metadados)</small>}
                        </td>
                        <td>{x.categoria === "matricula" ? "Matrícula" : (x.tipoCertidao ?? "Certidão")}</td>
                        <td>{dataBr(x.enviadoEm)}</td>
                        <td>
                          <small>{x.sha256.slice(0, 16)}…</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="op-cartao">
            <h3>Relatório do dossiê</h3>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={gerar}>
                Gerar relatório
              </button>
            </div>
            {d.relatorios.length === 0 && <div className="op-vazio">Nenhum relatório gerado.</div>}
            <ul>
              {d.relatorios.map((r) => (
                <li key={r.versao}>
                  <button type="button" className="op-botao sec" onClick={() => abrirVersao(r.versao)}>
                    v{r.versao}
                  </button>{" "}
                  {dataBr(r.geradoEm)} · <span className={`op-selo ${SELO[r.cor]}`}>{r.cor}</span> ·{" "}
                  <small>SHA-256 {r.sha256}</small>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

export default function DossieImovel() {
  const [lista, setLista] = useState<ImovelLista[] | null>(null);
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    const r = await chamar<{ imoveis: ImovelLista[] }>("/api/imobiliaria/dossies");
    if (r.ok) setLista(r.dados.imoveis);
    else setErro(r.erro);
  }, []);
  useEffect(() => {
    if (!aberto) carregar();
  }, [aberto, carregar]);
  const termo = filtro.trim().toLowerCase();
  const visiveis = (lista ?? []).filter(
    (i) => !termo || `${i.codigo} ${i.titulo} ${i.bairro}`.toLowerCase().includes(termo),
  );
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Dossiê do imóvel</h1>
          <p>Matrícula, ônus e certidões do vendedor com validade, semáforo de risco e relatório com SHA-256.</p>
        </div>
      </div>
      {aberto ? (
        <Detalhe codigo={aberto} voltar={() => setAberto(null)} />
      ) : (
        <section className="op-cartao">
          {erro && <div className="op-aviso erro">{erro}</div>}
          <div className="op-form">
            <label>
              Buscar no acervo
              <input
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="código, título ou bairro"
              />
            </label>
          </div>
          {lista && lista.length === 0 && <div className="op-vazio">Nenhum imóvel no acervo desta empresa.</div>}
          {visiveis.length > 0 && (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Imóvel</th>
                    <th>Bairro</th>
                    <th>Situação</th>
                    <th className="op-num">Documentos</th>
                    <th>Semáforo</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map((i) => (
                    <tr key={i.codigo}>
                      <td>
                        {i.codigo} · {i.titulo}
                      </td>
                      <td>{i.bairro}</td>
                      <td>{i.status}</td>
                      <td className="op-num">{i.documentos}</td>
                      <td>
                        {i.semaforo ? (
                          <span className={`op-selo ${SELO[i.semaforo]}`}>{i.semaforo}</span>
                        ) : (
                          <small>sem dossiê</small>
                        )}
                      </td>
                      <td>
                        <button type="button" className="op-botao sec" onClick={() => setAberto(i.codigo)}>
                          Abrir dossiê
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
    </div>
  );
}
