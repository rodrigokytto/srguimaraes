import type { AppRouter } from "@plataforma/api/catalogo";
import type { inferRouterOutputs } from "@trpc/server";
import { type FormEvent, type ReactNode, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { quando } from "./comum";
import { PerfilEntorno } from "./PerfilTerritorial";

type Saidas = inferRouterOutputs<AppRouter>["integracoes"]["consultasPublicas"];
type Dossie = Saidas["dossieEmpresa"];
type Processo = Saidas["processo"];
type Leitura = Saidas["decodificar"];
type Fontes = Saidas["verificarFontes"];
type Aba = "empresa" | "processo" | "leitor" | "fontes" | "historico";

const reais = (centavos: number | null | undefined) =>
  centavos == null ? "—" : (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "—";
const simNao = (v: boolean | null | undefined) => (v == null ? "—" : v ? "Sim" : "Não");
const cnpjFormatado = (c: string) =>
  c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c;

const ROTULO_ESTADO: Record<string, string> = {
  ok: "Consultado",
  sem_chave: "Sem chave — não consultado",
  falha: "Falhou — não consultado",
  nao_configurada: "Não configurado",
  nao_encontrado: "Não encontrado",
};
const ROTULO_RISCO: Record<string, string> = {
  alto: "Risco alto: sanção vigente",
  atencao: "Atenção: há pontos a conferir",
  sem_apontamentos: "Sem apontamentos nas fontes consultadas",
};

function Selo({ estado }: { estado: string }) {
  const cor =
    estado === "ok" || estado === "sem_apontamentos"
      ? "ok"
      : estado === "alto" || estado === "falha"
        ? "erro"
        : "atencao";
  return (
    <span className={`consulta-selo consulta-selo-${cor}`}>
      {ROTULO_ESTADO[estado] ?? ROTULO_RISCO[estado] ?? estado}
    </span>
  );
}

function Evidencia({ e }: { e?: { fonteOficial: string; consultadoEmUtc: string; hashSha256: string } }) {
  if (!e) return null;
  return (
    <p className="grupo-ajuda consulta-evidencia">
      Fonte: <strong>{e.fonteOficial}</strong> · consultado em {new Date(e.consultadoEmUtc).toLocaleString("pt-BR")} ·
      hash <code title={e.hashSha256}>{e.hashSha256.slice(0, 16)}…</code>
    </p>
  );
}

function Linhas({ itens }: { itens: Array<[string, ReactNode]> }) {
  return (
    <dl className="consulta-campos">
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt>{rotulo}</dt>
          <dd>{valor ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ResultadoEmpresa({ d }: { d: Dossie }) {
  const e = d.cadastro.empresa;
  return (
    <div className="consulta-resultado">
      <div className="consulta-cabecalho">
        <h3>{e?.razaoSocial ?? cnpjFormatado(d.cnpj)}</h3>
        <Selo estado={d.risco} />
      </div>
      {d.alertas.length > 0 && (
        <ul className="grupo-aviso consulta-alertas">
          {d.alertas.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}

      <h4>Cadastro na Receita Federal</h4>
      {e ? (
        <>
          <Linhas
            itens={[
              ["CNPJ", cnpjFormatado(e.cnpj)],
              ["Nome fantasia", e.nomeFantasia ?? "—"],
              ["Situação cadastral", e.situacao ?? "—"],
              ["Data da situação", data(e.dataSituacao)],
              ["Abertura", data(e.abertura)],
              ["Natureza jurídica", e.naturezaJuridica ?? "—"],
              ["Porte", e.porte ?? "—"],
              ["Atividade principal (CNAE)", e.cnaePrincipal ?? "—"],
              ["Município / UF", [e.municipio, e.uf].filter(Boolean).join(" / ") || "—"],
              ["Optante do Simples", simNao(e.simplesNacional)],
              ["MEI", simNao(e.mei)],
              ["Capital social", reais(e.capitalSocialCentavos)],
              ["Quantidade de sócios", e.quantidadeSocios ?? "—"],
            ]}
          />
          <p className="grupo-ajuda">
            Os nomes dos sócios não são lidos nem guardados (LGPD). Só a quantidade aparece.
          </p>
          <PerfilEntorno cidade={e.municipio} uf={e.uf} titulo="Perfil do município da empresa (Censo 2022)" />
        </>
      ) : (
        <p className="grupo-erro">Cadastro não confirmado pelas fontes abertas.</p>
      )}
      <details>
        <summary>Fontes tentadas ({d.cadastro.tentativas.length})</summary>
        <ul>
          {d.cadastro.tentativas.map((t, i) => (
            <li key={`${t.fonte}-${i}`}>
              {t.fonte}: {t.resultado}
            </li>
          ))}
        </ul>
      </details>
      <Evidencia e={d.cadastro.evidencia} />

      <h4>
        Sanções da CGU (CEIS, CNEP, CEPIM, leniência) <Selo estado={d.sancoes.estado} />
      </h4>
      {d.sancoes.mensagem && <p className="grupo-ajuda">{d.sancoes.mensagem}</p>}
      {d.sancoes.estado === "ok" && d.sancoes.sancoes.length === 0 && <p>Nada consta nos quatro cadastros.</p>}
      {d.sancoes.sancoes.length > 0 && (
        <table className="consulta-tabela">
          <thead>
            <tr>
              <th>Cadastro</th>
              <th>Tipo</th>
              <th>Órgão</th>
              <th>Início</th>
              <th>Fim</th>
              <th>Fundamentação</th>
            </tr>
          </thead>
          <tbody>
            {d.sancoes.sancoes.map((s, i) => (
              <tr key={`${s.cadastro}-${i}`}>
                <td>{s.cadastro}</td>
                <td>{s.tipo}</td>
                <td>{s.orgao || "—"}</td>
                <td>{data(s.inicio)}</td>
                <td>{data(s.fim)}</td>
                <td>{s.fundamentacao || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Evidencia e={d.sancoes.evidencia} />

      <h4>
        Diários oficiais municipais (Querido Diário) <Selo estado={d.diarios.estado} />
      </h4>
      {d.diarios.mensagem && <p className="grupo-ajuda">{d.diarios.mensagem}</p>}
      {d.diarios.estado === "ok" && (
        <p>
          {d.diarios.total} publicação(ões) encontrada(s)
          {d.diarios.total > d.diarios.mencoes.length ? `; mostrando ${d.diarios.mencoes.length}` : ""}.
        </p>
      )}
      {d.diarios.mencoes.map((m, i) => (
        <article key={`${m.url}-${i}`} className="consulta-mencao">
          <strong>
            {m.municipio}/{m.uf} · {data(m.data)}
          </strong>
          {m.trechos.map((t) => (
            <p key={t}>“{t}”</p>
          ))}
          {m.url && (
            <a className="grupo-link" href={m.url} target="_blank" rel="noreferrer noopener">
              Abrir o diário oficial
            </a>
          )}
        </article>
      ))}
      <Evidencia e={d.diarios.evidencia} />
      <Evidencia e={d.evidencia} />
    </div>
  );
}

function ResultadoProcesso({ r }: { r: Processo }) {
  return (
    <div className="consulta-resultado">
      <div className="consulta-cabecalho">
        <h3>{r.processo ? `Processo ${r.processo.numero}` : "Processo"}</h3>
        <Selo estado={r.estado} />
      </div>
      {r.mensagem && <p className="grupo-ajuda">{r.mensagem}</p>}
      {r.processo && (
        <>
          <Linhas
            itens={[
              ["Tribunal", r.processo.tribunal],
              ["Grau", r.processo.grau ?? "—"],
              ["Classe", r.processo.classe ?? "—"],
              ["Órgão julgador", r.processo.orgaoJulgador ?? "—"],
              ["Ajuizamento", data(r.processo.ajuizamento)],
              ["Assuntos", r.processo.assuntos.join("; ") || "—"],
              ["Última atualização no CNJ", r.processo.ultimaAtualizacao ? quando(r.processo.ultimaAtualizacao) : "—"],
            ]}
          />
          <h4>Movimentos ({r.processo.movimentos.length}, mais recentes primeiro)</h4>
          <table className="consulta-tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Movimento</th>
              </tr>
            </thead>
            <tbody>
              {r.processo.movimentos.map((m, i) => (
                <tr key={`${m.data}-${i}`}>
                  <td>{m.data ? new Date(m.data).toLocaleString("pt-BR") : "—"}</td>
                  <td>{m.nome}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="grupo-ajuda">A API pública do CNJ não traz nomes das partes nem processos sigilosos.</p>
        </>
      )}
      <Evidencia e={r.evidencia} />
    </div>
  );
}

function ResultadoLeitura({ r }: { r: Leitura }) {
  if (r.erro) return <p className="grupo-erro">{r.erro}</p>;
  return (
    <div className="consulta-resultado">
      {r.codigos.map((c, i) => {
        if (c.tipo === "boleto" && c.boleto.tipo === "bancario")
          return (
            <section key={i}>
              <h4>Boleto bancário ✔ dígitos conferidos</h4>
              <Linhas
                itens={[
                  ["Banco (código COMPE)", c.boleto.banco],
                  ["Valor", reais(c.boleto.valorCentavos)],
                  ["Vencimento", c.boleto.vencimento ? data(c.boleto.vencimento) : "Sem vencimento"],
                  ["Fator de vencimento", c.boleto.fatorVencimento],
                  ["Código de barras", <code key="cb">{c.boleto.codigoBarras}</code>],
                  ["Campo livre", <code key="cl">{c.boleto.campoLivre}</code>],
                ]}
              />
            </section>
          );
        if (c.tipo === "boleto" && c.boleto.tipo === "arrecadacao")
          return (
            <section key={i}>
              <h4>Conta / tributo (arrecadação) ✔ dígitos conferidos</h4>
              <Linhas
                itens={[
                  ["Segmento", c.boleto.segmentoDescricao],
                  [
                    "Valor",
                    c.boleto.valorCentavos == null
                      ? "Valor de referência (não em reais)"
                      : reais(c.boleto.valorCentavos),
                  ],
                  ["Identificação da empresa/órgão", c.boleto.identificacaoEmpresa],
                  ["Código de barras", <code key="cb">{c.boleto.codigoBarras}</code>],
                ]}
              />
            </section>
          );
        if (c.tipo === "chave_dfe")
          return (
            <section key={i}>
              <h4>{c.chave.modeloDescricao} ✔ chave de acesso conferida</h4>
              <Linhas
                itens={[
                  ["UF", c.chave.uf ?? c.chave.codigoUf],
                  ["Emissão (ano-mês)", c.chave.anoMesEmissao],
                  ["CNPJ/CPF do emitente", c.chave.documentoEmitente],
                  ["Série", c.chave.serie],
                  ["Número", c.chave.numero],
                  ["Tipo de emissão", c.chave.tipoEmissao],
                  ["Chave", <code key="ch">{c.chave.chave}</code>],
                ]}
              />
            </section>
          );
        if (c.tipo === "pix")
          return (
            <section key={i}>
              <h4>PIX Copia e Cola ✔ CRC conferido</h4>
              <Linhas
                itens={[
                  ["Recebedor", c.pix.nomeRecebedor],
                  ["Cidade", c.pix.cidadeRecebedor],
                  ["Chave", c.pix.chave ?? "—"],
                  ["QR dinâmico", simNao(c.pix.dinamico)],
                  ["Endereço do QR dinâmico", c.pix.url ?? "—"],
                  [
                    "Valor",
                    c.pix.valorCentavos == null ? "Livre (definido por quem paga)" : reais(c.pix.valorCentavos),
                  ],
                  ["Identificador (txid)", c.pix.txid ?? "—"],
                  ["Descrição", c.pix.descricao ?? "—"],
                ]}
              />
            </section>
          );
        return null;
      })}
      <p className="grupo-ajuda">
        Leitura matemática, sem IA e sem internet: o que aparece aqui passou no dígito verificador ou no CRC do próprio
        código.
      </p>
    </div>
  );
}

function ResultadoFontes({ f }: { f: Fontes }) {
  return (
    <div className="consulta-resultado">
      <table className="consulta-tabela">
        <thead>
          <tr>
            <th>Fonte</th>
            <th>Situação</th>
            <th>Latência</th>
            <th>Detalhe</th>
            <th>Verificado</th>
          </tr>
        </thead>
        <tbody>
          {f.fontes.map((x) => (
            <tr key={x.id}>
              <td>{x.nome}</td>
              <td>
                <Selo estado={x.estado} />
              </td>
              <td>{x.latenciaMs == null ? "—" : `${x.latenciaMs} ms`}</td>
              <td>{x.detalhe}</td>
              <td>{quando(x.verificadoEm)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {f.suspensas.length > 0 && (
        <p className="grupo-aviso">
          Suspensas por falhas seguidas (voltam sozinhas em até 2 min): {f.suspensas.join(", ")}
        </p>
      )}
      <p className="grupo-ajuda">
        Chaves configuradas: CGU {f.chaves.cgu ? "sim" : "não (PORTAL_TRANSPARENCIA_CHAVE)"} · DataJud{" "}
        {f.chaves.datajud ? "sim" : "não (DATAJUD_API_KEY)"}. Latência medida agora, com chamada leve a cada fonte.
      </p>
    </div>
  );
}

function Historico() {
  const r = useCarregar(() => api.integracoes.consultasPublicas.historico.query({ site: SITE }), []);
  if (r.erro) return <p className="grupo-erro">{r.erro}</p>;
  if (!r.dados) return <p>Carregando a trilha…</p>;
  if (!r.dados.length) return <p>Nenhuma consulta registrada ainda.</p>;
  return (
    <table className="consulta-tabela">
      <thead>
        <tr>
          <th>Quando</th>
          <th>Quem</th>
          <th>Consulta</th>
          <th>Alvo</th>
          <th>Resultado</th>
          <th>Fonte oficial</th>
          <th>Hash</th>
        </tr>
      </thead>
      <tbody>
        {r.dados.map((h) => (
          <tr key={`${h.em}-${h.alvo}-${h.tipo}`}>
            <td>{new Date(h.em).toLocaleString("pt-BR")}</td>
            <td>{h.ator}</td>
            <td>{h.tipo}</td>
            <td>{h.tipo === "processo" ? h.alvo : cnpjFormatado(h.alvo)}</td>
            <td>{ROTULO_RISCO[h.estado] ?? ROTULO_ESTADO[h.estado] ?? h.estado}</td>
            <td>{h.fonteOficial ?? "—"}</td>
            <td>
              <code title={h.hashSha256 ?? ""}>{h.hashSha256 ? `${h.hashSha256.slice(0, 12)}…` : "—"}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Consultas públicas gratuitas: dossiê de empresa, processo no CNJ, leitor de boleto/PIX/NF-e e saúde das fontes. */
export default function PainelConsultasPublicas() {
  const ambiente = useAmbiente();
  const podeLer = temPermissao(ambiente, "integracoes.ler");
  const podeVerificar = temPermissao(ambiente, "integracoes.verificar");
  const [aba, setAba] = useState<Aba>("empresa");
  const [cnpj, setCnpj] = useState(""),
    [territorio, setTerritorio] = useState(""),
    [numero, setNumero] = useState(""),
    [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const [dossie, setDossie] = useState<Dossie | null>(null),
    [processo, setProcesso] = useState<Processo | null>(null),
    [leitura, setLeitura] = useState<Leitura | null>(null),
    [fontes, setFontes] = useState<Fontes | null>(null);

  const executar = async (acao: () => Promise<void>) => {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const enviar = (ev: FormEvent, acao: () => Promise<void>) => {
    ev.preventDefault();
    void executar(acao);
  };

  if (!podeLer) return null;
  const abas: Array<[Aba, string]> = [
    ["empresa", "Dossiê de empresa (CNPJ)"],
    ["processo", "Processo (CNJ)"],
    ["leitor", "Boleto, PIX e NF-e"],
    ["fontes", "Situação das fontes"],
    ["historico", "Trilha de consultas"],
  ];

  return (
    <section id="consultas-publicas" className="grupo-cartao consulta-painel" aria-labelledby="titulo-consultas">
      <h2 id="titulo-consultas">Consultas públicas gratuitas</h2>
      <p>
        Dados oficiais e abertos, consultados na hora: Receita Federal, CGU, CNJ e diários oficiais. Só empresas (CNPJ)
        e números de processo: pessoa física continua só na ficha de crédito, com consentimento.
      </p>
      <div className="consulta-abas" role="tablist">
        {abas.map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={aba === id}
            className={`plat-botao${aba === id ? " consulta-aba-ativa" : ""}`}
            onClick={() => setAba(id)}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {erro && <p className="grupo-erro">{erro}</p>}

      {aba === "empresa" && (
        <>
          <form
            className="grupo-form"
            onSubmit={(ev) =>
              enviar(ev, async () =>
                setDossie(
                  await api.integracoes.consultasPublicas.dossieEmpresa.query({
                    site: SITE,
                    cnpj,
                    territorioIbge: /^\d{7}$/.test(territorio) ? territorio : undefined,
                  }),
                ),
              )
            }
          >
            <label>
              CNPJ
              <input
                value={cnpj}
                maxLength={20}
                placeholder="00.000.000/0000-00"
                onChange={(e) => setCnpj(e.target.value)}
              />
            </label>
            <label>
              Município (código IBGE, opcional)
              <input
                value={territorio}
                maxLength={7}
                placeholder="5107958 = Tangará da Serra"
                onChange={(e) => setTerritorio(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <button
              type="submit"
              className="plat-botao"
              disabled={ocupado || cnpj.replace(/[^0-9A-Z]/gi, "").length !== 14}
            >
              {ocupado ? "Consultando…" : "Gerar dossiê"}
            </button>
          </form>
          {dossie && <ResultadoEmpresa d={dossie} />}
        </>
      )}

      {aba === "processo" && (
        <>
          <form
            className="grupo-form"
            onSubmit={(ev) =>
              enviar(ev, async () =>
                setProcesso(await api.integracoes.consultasPublicas.processo.query({ site: SITE, numero })),
              )
            }
          >
            <label>
              Número do processo (padrão CNJ)
              <input
                value={numero}
                maxLength={30}
                placeholder="0000000-00.0000.0.00.0000"
                onChange={(e) => setNumero(e.target.value)}
              />
            </label>
            <button type="submit" className="plat-botao" disabled={ocupado || numero.replace(/\D/g, "").length !== 20}>
              {ocupado ? "Consultando…" : "Consultar no DataJud"}
            </button>
          </form>
          {processo && <ResultadoProcesso r={processo} />}
        </>
      )}

      {aba === "leitor" && (
        <>
          <form
            className="grupo-form"
            onSubmit={(ev) =>
              enviar(ev, async () =>
                setLeitura(await api.integracoes.consultasPublicas.decodificar.query({ site: SITE, texto })),
              )
            }
          >
            <label>
              Cole a linha digitável, o código de barras, a chave da nota ou o PIX Copia e Cola (pode ser o texto
              inteiro de um documento)
              <textarea value={texto} rows={4} maxLength={20_000} onChange={(e) => setTexto(e.target.value)} />
            </label>
            <button type="submit" className="plat-botao" disabled={ocupado || texto.trim().length < 10}>
              {ocupado ? "Lendo…" : "Ler e conferir"}
            </button>
          </form>
          {leitura && <ResultadoLeitura r={leitura} />}
        </>
      )}

      {aba === "fontes" && (
        <>
          <div className="grupo-acoes">
            <button
              type="button"
              className="plat-botao"
              disabled={!podeVerificar || ocupado}
              onClick={() =>
                executar(async () =>
                  setFontes(await api.integracoes.consultasPublicas.verificarFontes.mutate({ site: SITE })),
                )
              }
            >
              {ocupado ? "Testando…" : "Testar todas as fontes agora"}
            </button>
          </div>
          {fontes ? <ResultadoFontes f={fontes} /> : <p className="grupo-ajuda">Clique para medir cada fonte agora.</p>}
        </>
      )}

      {aba === "historico" && <Historico />}
    </section>
  );
}
