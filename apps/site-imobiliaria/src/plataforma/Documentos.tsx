import { AlertTriangle, Download, FileSearch, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { type FormEvent, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api } from "../lib/api";
import type { ColetaDocumento as DadosColeta } from "../lib/coleta-documento";
import { useCarregar } from "../lib/marca";
import CertificadoIcp from "./CertificadoIcp";
import ColetaDocumento from "./ColetaDocumento";
import { Carregando, Erro } from "./comum";
import { Abas, data, dataHora, pessoa, useAcao, Vazio } from "./credito-comum";
import Dossies from "./Dossies";
import "./grupo.css";
import "./analise-credito.css";

type Resumo = Awaited<ReturnType<typeof api.documentos.resumo.query>>;
type Item = Awaited<ReturnType<typeof api.documentos.listar.query>>[number];
type Detalhe = Awaited<ReturnType<typeof api.documentos.detalhar.query>>;
type Aba = "dossies" | "revisao" | "enviar" | "todos" | "retencao" | "certificado";

const ESTADO: Record<Item["estado"], [string, "ok" | "atencao" | "ruim" | ""]> = {
  recebido: ["Recebido", "atencao"],
  verificado: ["Verificado (antivírus)", "atencao"],
  extraido: ["Extraído · aguardando revisão", "atencao"],
  aprovado: ["Aprovado na revisão", "ok"],
  rejeitado: ["Rejeitado", "ruim"],
  descartado: ["Descartado (retenção)", ""],
};
const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";

function SeloEstado({ estado }: { estado: Item["estado"] }) {
  const [rotulo, classe] = ESTADO[estado];
  return <span className={`cred-selo ${classe}`}>{rotulo}</span>;
}
function SeloAntivirus({ situacao }: { situacao: Item["antivirus"] }) {
  if (situacao === "limpo")
    return (
      <span className="cred-selo ok">
        <ShieldCheck aria-hidden="true" /> Antivírus: limpo
      </span>
    );
  if (situacao === "infectado")
    return (
      <span className="cred-selo ruim">
        <ShieldAlert aria-hidden="true" /> Antivírus: ameaça
      </span>
    );
  return (
    <span className="cred-selo atencao">
      <ShieldQuestion aria-hidden="true" /> {situacao === "erro" ? "Antivírus: falhou" : "Não verificado"}
    </span>
  );
}

export default function Documentos() {
  const r = useCarregar(async () => api.documentos.resumo.query(), []);
  const [aba, setAba] = useState<Aba>("dossies");
  const [documentoDireto, setDocumentoDireto] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get("documento");
    return id && new RegExp(`^${UUID}$`).test(id) ? id : null;
  });
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando a central de documentos…" />;
  const resumo = r.dados;
  const p = resumo.permissoes;
  const abas: [Aba, string][] = [
    ["dossies", "Dossiês"],
    ...(p.revisar ? ([["revisao", "Fila de revisão"]] as [Aba, string][]) : []),
    ...(p.enviar ? ([["enviar", "Enviar documento"]] as [Aba, string][]) : []),
    ["todos", "Todos os documentos"],
    ["certificado", "Certificado ICP"],
    ...(p.administrar ? ([["retencao", "Retenção e acessos"]] as [Aba, string][]) : []),
  ];
  const atual = abas.some(([v]) => v === aba) ? aba : (abas[0]?.[0] ?? "todos");
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Cérebro e documentos</span>
          <h1>Central de documentos</h1>
          <p>
            Dossiês da imobiliária e da construtora com validação em camadas, upload privado, extração com fonte e
            confiança, revisão humana, versões e retenção.
          </p>
        </div>
      </header>
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, a
          central mostra documentos fictícios, guardados só até o servidor reiniciar.
        </p>
      )}
      {!resumo.antivirus && (
        <p className="grupo-aviso" role="note">
          <ShieldQuestion size={16} aria-hidden="true" /> <strong>Antivírus não configurado.</strong> Os arquivos ficam
          "não verificados" e nenhum pode ser aprovado para uso decisivo (crédito, contrato) até o ClamAV ser ligado.
        </p>
      )}
      {!resumo.extrator && (
        <p className="grupo-aviso" role="note">
          <FileSearch size={16} aria-hidden="true" /> Extração no servidor ainda não configurada. Na captação pelo
          celular, a leitura de fotos/PDF ocorre no aparelho e exige conferência; na central, preencha os campos
          revisados.
        </p>
      )}
      {documentoDireto && p.revisar && (
        <div className="grupo-cartao">
          <button type="button" className="plat-botao sec peq" onClick={() => setDocumentoDireto(null)}>
            Fechar documento do processo
          </button>
          <Revisao
            key={documentoDireto}
            id={documentoDireto}
            resumo={resumo}
            aoConcluir={() => setDocumentoDireto(null)}
          />
        </div>
      )}
      {!(documentoDireto && p.revisar) && (
        <>
          <Abas id="doc" rotulo="Seções da central de documentos" abas={abas} atual={atual} mudar={setAba} />
          <section
            role="tabpanel"
            id={`painel-doc-${atual}`}
            aria-labelledby={`aba-doc-${atual}`}
            className="cred-painel"
          >
            {atual === "dossies" && (
              <Dossies podeEditar={p.enviar} podeDecidir={p.revisar} podeAdministrar={p.administrar} />
            )}
            {atual === "revisao" && <FilaRevisao resumo={resumo} />}
            {atual === "enviar" && <Enviar resumo={resumo} />}
            {atual === "todos" && <Todos resumo={resumo} />}
            {atual === "retencao" && <Retencao />}
            {atual === "certificado" && <CertificadoIcp podeAdministrar={p.administrar} />}
          </section>
        </>
      )}
    </div>
  );
}

const rotuloTipo = (resumo: Resumo, tipo: string) => resumo.tipos.find((t) => t.tipo === tipo)?.rotulo ?? tipo;

function TabelaDocumentos(props: {
  resumo: Resumo;
  itens: Item[];
  abrir?: (id: string) => void;
  aberto?: string | null;
}) {
  return (
    <div className="cred-rolagem">
      <table className="cred-tabela">
        <caption className="so-leitor">Documentos</caption>
        <thead>
          <tr>
            <th scope="col">Documento</th>
            <th scope="col">Pessoa</th>
            <th scope="col">Situação</th>
            <th scope="col">Arquivo</th>
            <th scope="col">Uso decisivo</th>
            <th scope="col">Recebido</th>
            {props.abrir && <th scope="col">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {props.itens.map((d) => (
            <tr key={d.id} className={d.camposBaixaConfianca ? "cred-marcado" : undefined}>
              <td>
                <strong>{rotuloTipo(props.resumo, d.tipo)}</strong>
                <div className="grupo-ajuda">
                  {d.nomeArquivo} · versão {d.versao}
                  {d.exemplo ? " · exemplo" : ""}
                </div>
              </td>
              <td title={d.pessoaId}>{pessoa(d.pessoaId)}</td>
              <td>
                <SeloEstado estado={d.estado} />
                {d.camposBaixaConfianca > 0 && (
                  <div className="grupo-ajuda">{d.camposBaixaConfianca} campo(s) para conferir</div>
                )}
              </td>
              <td>
                <SeloAntivirus situacao={d.antivirus} />
              </td>
              <td>
                {d.aptoUsoDecisivo ? (
                  <span className="cred-selo ok">Liberado</span>
                ) : (
                  <span className="cred-selo">Bloqueado</span>
                )}
              </td>
              <td className="num">{dataHora(d.criadoEm)}</td>
              {props.abrir && (
                <td>
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    aria-expanded={props.aberto === d.id}
                    onClick={() => props.abrir?.(d.id)}
                  >
                    {props.aberto === d.id ? "Fechar" : "Abrir"}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Fila de revisão ----------

function FilaRevisao({ resumo }: { resumo: Resumo }) {
  const fila = useCarregar(async () => api.documentos.listar.query({ revisao: true }), []);
  const [aberto, setAberto] = useState<string | null>(null);
  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Fila de revisão</h2>
          <button type="button" className="plat-botao sec peq" onClick={fila.recarregar}>
            Atualizar
          </button>
        </div>
        <p className="grupo-ajuda">
          Nada é usado em decisão antes da revisão humana. Campos marcados (confiança baixa ou valor inválido) precisam
          ser conferidos no arquivo.
        </p>
        {fila.erro ? (
          <Erro mensagem={fila.erro} tentar={fila.recarregar} />
        ) : !fila.dados ? (
          <Carregando texto="Carregando a fila…" />
        ) : fila.dados.length === 0 ? (
          <Vazio>Nenhum documento aguardando revisão.</Vazio>
        ) : (
          <TabelaDocumentos
            resumo={resumo}
            itens={fila.dados}
            aberto={aberto}
            abrir={(id) => setAberto(aberto === id ? null : id)}
          />
        )}
      </div>
      {aberto && (
        <Revisao
          key={aberto}
          id={aberto}
          resumo={resumo}
          aoConcluir={() => {
            setAberto(null);
            fila.recarregar();
          }}
        />
      )}
    </div>
  );
}

async function baixar(id: string) {
  const a = await api.documentos.baixar.mutate({ id });
  const bytes = Uint8Array.from(atob(a.conteudoBase64), (c) => c.charCodeAt(0));
  // Endereço local do navegador (blob), válido só nesta aba: nada fica público.
  const url = URL.createObjectURL(new Blob([bytes], { type: a.mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = a.nomeArquivo;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Revisao({ id, resumo, aoConcluir }: { id: string; resumo: Resumo; aoConcluir: () => void }) {
  const det = useCarregar(async () => api.documentos.detalhar.query({ id }), [id]);
  const acao = useAcao();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<string[]>([]);
  const [motivo, setMotivo] = useState("");
  if (det.erro) return <Erro mensagem={det.erro} tentar={det.recarregar} />;
  if (!det.dados) return <Carregando texto="Abrindo documento…" />;
  const d: Detalhe = det.dados;
  const extraidos = d.extracao?.campos ?? [];
  const esperados = resumo.tipos.find((t) => t.tipo === d.tipo)?.campos ?? [];
  const nomes = [...new Set([...extraidos.map((c) => c.nome), ...(extraidos.length ? [] : esperados), ...extras])];
  const valor = (nome: string) => valores[nome] ?? extraidos.find((c) => c.nome === nome)?.valor ?? "";
  const versao = d.versoes[d.versoes.length - 1];
  const emRevisao = d.estado === "recebido" || d.estado === "verificado" || d.estado === "extraido";
  const reverificar =
    resumo.antivirus &&
    resumo.permissoes.revisar &&
    emRevisao &&
    (versao?.antivirus.situacao === "nao_verificado" || versao?.antivirus.situacao === "erro");
  const ocupado = acao.ocupado || det.carregando;
  const decidir = (decisao: "aprovado" | "rejeitado") =>
    void acao
      .executar(
        () =>
          api.documentos.revisar.mutate({
            id: d.id,
            versaoRegistro: d.versaoRegistro,
            decisao,
            motivo: motivo || undefined,
            campos:
              decisao === "rejeitado"
                ? []
                : nomes.filter((n) => valor(n).trim()).map((n) => ({ nome: n, valor: valor(n) })),
          }),
        decisao === "aprovado" ? "Documento aprovado na revisão." : "Documento rejeitado.",
      )
      .then((ok) => ok && aoConcluir());
  const novoCampo = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nome = String(new FormData(e.currentTarget).get("campo") ?? "")
      .trim()
      .toLowerCase();
    if (/^[a-z][a-z0-9_]{1,59}$/.test(nome) && !nomes.includes(nome)) setExtras([...extras, nome]);
    e.currentTarget.reset();
  };
  return (
    <section className="grupo-cartao" aria-labelledby="titulo-revisao">
      <div className="grupo-topo">
        <h2 id="titulo-revisao">
          Revisar: {rotuloTipo(resumo, d.tipo)} · {pessoa(d.pessoaId)}
        </h2>
        <div className="grupo-acoes">
          {reverificar && (
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={ocupado}
              onClick={() =>
                void acao
                  .executar(
                    () => api.documentos.reverificar.mutate({ id: d.id, versaoRegistro: d.versaoRegistro }),
                    "Verificação concluída. Confira o estado do arquivo.",
                  )
                  .then((ok) => ok && det.recarregar())
              }
            >
              <ShieldCheck aria-hidden="true" /> Verificar antivírus
            </button>
          )}
          {resumo.extrator && emRevisao && versao?.arquivoDisponivel && (
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={ocupado}
              onClick={() =>
                void acao
                  .executar(() => api.documentos.extrair.mutate({ id: d.id }), "Campos extraídos.")
                  .then((ok) => ok && det.recarregar())
              }
            >
              <FileSearch aria-hidden="true" /> Extrair campos
            </button>
          )}
          <button
            type="button"
            className="plat-botao sec peq"
            disabled={ocupado || !versao?.arquivoDisponivel}
            onClick={() => void acao.executar(() => baixar(d.id), "Download iniciado (acesso registrado na trilha).")}
          >
            <Download aria-hidden="true" /> Baixar arquivo
          </button>
        </div>
      </div>
      {acao.avisos}
      <div className="cred-revisao">
        <div>
          <h3>Campos {extraidos.length ? `extraídos por ${d.extracao?.extrator}` : "(digitação manual)"}</h3>
          <div className="cred-rolagem">
            <table className="cred-tabela">
              <caption className="so-leitor">Campos do documento com fonte e confiança</caption>
              <thead>
                <tr>
                  <th scope="col">Campo</th>
                  <th scope="col">Valor conferido</th>
                  <th scope="col">Confiança</th>
                  <th scope="col">Fonte (página e trecho)</th>
                </tr>
              </thead>
              <tbody>
                {nomes.map((nome) => {
                  const c = extraidos.find((x) => x.nome === nome);
                  return (
                    <tr
                      key={nome}
                      className={c?.problema ? "cred-problema" : c?.baixaConfianca ? "cred-marcado" : undefined}
                    >
                      <th scope="row">{nome}</th>
                      <td>
                        <input
                          aria-label={`Valor de ${nome}`}
                          value={valor(nome)}
                          onChange={(e) => setValores({ ...valores, [nome]: e.target.value })}
                        />
                        {c?.problema && <div className="grupo-ajuda">{c.problema}</div>}
                      </td>
                      <td className="num">
                        {c ? (
                          <span className={`cred-selo ${c.baixaConfianca ? "atencao" : "ok"}`}>
                            {Math.round(c.confianca * 100)}%{c.baixaConfianca ? " · conferir" : ""}
                          </span>
                        ) : (
                          "manual"
                        )}
                      </td>
                      <td>
                        {c ? (
                          <>
                            <span className="grupo-ajuda">pág. {c.fonte.pagina ?? "?"}</span>{" "}
                            <span className="cred-fonte">{c.fonte.trecho || "sem trecho"}</span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <form className="grupo-acoes" onSubmit={novoCampo} style={{ marginTop: 12 }}>
            <label>
              <span className="so-leitor">Nome do novo campo</span>
              <input name="campo" placeholder="novo_campo" pattern="[a-z][a-z0-9_]{1,59}" />
            </label>
            <button type="submit" className="plat-botao sec peq">
              Adicionar campo
            </button>
          </form>
          <label className="grupo-form" style={{ gridTemplateColumns: "1fr" }}>
            Motivo (obrigatório para rejeitar)
            <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} />
          </label>
          <div className="grupo-acoes" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="plat-botao"
              disabled={ocupado || !emRevisao || versao?.antivirus.situacao !== "limpo"}
              onClick={() => decidir("aprovado")}
            >
              Aprovar para uso
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={ocupado || !emRevisao}
              onClick={() => decidir("rejeitado")}
            >
              Rejeitar
            </button>
          </div>
          {versao?.antivirus.situacao !== "limpo" && (
            <p className="grupo-ajuda" role="status">
              {d.motivoEstado ?? "Aguardando verificação antivírus."}
            </p>
          )}
        </div>
        <div>
          <h3>Arquivo e versões</h3>
          <ul className="cred-lista-simples">
            {[...d.versoes].reverse().map((v) => (
              <li key={v.numero}>
                Versão {v.numero} · {v.nomeArquivo} ·{" "}
                {(v.tamanhoBytes / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} KB ·{" "}
                <SeloAntivirus situacao={v.antivirus.situacao} />
                <div className="grupo-ajuda">
                  SHA-256 {v.sha256.slice(0, 16)}… · {dataHora(v.recebidoEm)}
                </div>
                {v.coleta ? (
                  <div>
                    <p>
                      Coleta: {v.coleta.origem} · {dataHora(v.coleta.localizacao.obtidaEm)} · precisão aproximada{" "}
                      {Math.ceil(v.coleta.localizacao.precisaoMetros)} m.
                    </p>
                    <details>
                      <summary>Localização privada informada pelo aparelho</summary>
                      <p>
                        Latitude {v.coleta.localizacao.latitude.toFixed(6)} · longitude{" "}
                        {v.coleta.localizacao.longitude.toFixed(6)}. Não comprova presença física nem autenticidade.
                      </p>
                    </details>
                  </div>
                ) : (
                  <p>Versão histórica sem localização de coleta registrada.</p>
                )}
                <p>
                  Autenticidade externa: não verificada. Tipo, integridade, antivírus e conferência são verificações
                  distintas.
                </p>
              </li>
            ))}
          </ul>
          <h3>Retenção</h3>
          <p className="grupo-ajuda">
            Guarda de {d.retencao.anos} ano(s): descarte em {data(d.retencao.descartarEm)}
            {d.retencao.suspensa ? ` · suspenso (${d.retencao.motivoSuspensao})` : ""}.
          </p>
          <h3>Trilha</h3>
          <ol className="cred-lista-simples">
            {d.trilha.map((t) => (
              <li key={`${t.em}-${t.acao}-${t.detalhe ?? ""}-${t.autor}`}>
                {dataHora(t.em)} · {t.autor} · {t.acao.replace(/_/g, " ")}
                {t.detalhe ? ` (${t.detalhe})` : ""}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// ---------- Envio ----------

function lerBase64(arquivo: File): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(String(leitor.result).split(",")[1] ?? "");
    leitor.onerror = () => rejeitar(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });
}

function Enviar({ resumo }: { resumo: Resumo }) {
  const [selecionado, setSelecionado] = useState<{ arquivo: File; coleta: DadosColeta } | null>(null);
  const acao = useAcao();
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const arquivo = selecionado?.arquivo;
    await acao.executar(async () => {
      if (!(arquivo instanceof File) || !arquivo.size) throw new Error("Escolha o arquivo.");
      if (arquivo.size > resumo.limiteBytes) throw new Error("Arquivo acima de 8 MB.");
      const mime = arquivo.type === "image/jpg" ? "image/jpeg" : arquivo.type;
      if (!["application/pdf", "image/jpeg", "image/png"].includes(mime)) throw new Error("Envie PDF, JPG ou PNG.");
      const processoId = String(f.get("processoId") ?? "").trim();
      if (!selecionado) throw Error("Confirme a localização e selecione o documento.");
      const r = await api.documentos.enviar.mutate({
        coleta: selecionado.coleta,
        pessoaId: String(f.get("pessoaId") ?? "").trim(),
        tipo: f.get("tipo") as Resumo["tipos"][number]["tipo"],
        descricao: String(f.get("descricao") ?? "").trim() || undefined,
        processo: processoId ? { tipo: f.get("processoTipo") as Resumo["processos"][number], id: processoId } : null,
        nomeArquivo: arquivo.name,
        mime: mime as "application/pdf",
        conteudoBase64: await lerBase64(arquivo),
      });
      if (r.duplicado) throw new Error("Este arquivo já foi enviado antes (mesmo conteúdo): nada foi duplicado.");
      form.reset();
      setSelecionado(null);
    }, "Documento recebido. Ele aparece na fila de revisão.");
  };
  return (
    <div className="grupo-cartao">
      <h2>Enviar documento</h2>
      <p className="grupo-ajuda">
        PDF, JPG ou PNG até 8 MB. O arquivo fica em armazenamento privado (
        {resumo.armazenamento === "memoria" ? "memória, nesta instalação" : "Cloud Storage sem acesso público"}).
        Receita, laudo ou exame não entram aqui: receita oftalmológica é registrada na Ótica.
      </p>
      {acao.avisos}
      <form className="grupo-form" onSubmit={(e) => void enviar(e)}>
        <BuscaPessoa nome="pessoaId" rotulo="Pessoa do documento" obrigatorio />
        <label>
          Tipo
          <select name="tipo" required>
            {resumo.tipos.map((t) => (
              <option key={t.tipo} value={t.tipo}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Processo (opcional)
          <select name="processoTipo" defaultValue="credito">
            {resumo.processos.map((p) => (
              <option key={p} value={p}>
                {{ credito: "Crédito", locacao: "Locação", venda: "Venda", obra: "Obra" }[p]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Número do processo (opcional)
          <input name="processoId" maxLength={80} placeholder="ex.: CR-2026-000001" />
        </label>
        <label className="inteiro">
          Descrição (opcional)
          <input name="descricao" maxLength={200} />
        </label>
        <div className="inteiro">
          <ColetaDocumento
            ocupado={acao.ocupado}
            rotuloArquivo="Arquivo"
            rotuloCamera="Fotografar documento na central"
            aoSelecionar={(arquivo, coleta) => setSelecionado({ arquivo, coleta })}
          />
        </div>
        <div className="inteiro">
          <button type="submit" className="plat-botao" disabled={acao.ocupado}>
            {acao.ocupado ? "Enviando…" : "Enviar"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------- Todos ----------

function Todos({ resumo }: { resumo: Resumo }) {
  const [estado, setEstado] = useState<Item["estado"] | "">("");
  const lista = useCarregar(async () => api.documentos.listar.query({ estado: estado || undefined }), [estado]);
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Documentos</h2>
        <label className="grupo-acoes">
          Situação
          <select value={estado} onChange={(e) => setEstado(e.target.value as Item["estado"] | "")}>
            <option value="">Todas</option>
            {resumo.estados.map((s) => (
              <option key={s} value={s}>
                {ESTADO[s][0]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {lista.erro ? (
        <Erro mensagem={lista.erro} tentar={lista.recarregar} />
      ) : !lista.dados ? (
        <Carregando texto="Carregando documentos…" />
      ) : lista.dados.length === 0 ? (
        <Vazio>Nenhum documento {estado ? "nesta situação" : "recebido ainda"}.</Vazio>
      ) : (
        <TabelaDocumentos resumo={resumo} itens={lista.dados} />
      )}
    </div>
  );
}

// ---------- Retenção ----------

function Retencao() {
  const vencidos = useCarregar(async () => api.documentos.retencao.vencidos.query(), []);
  const acessos = useCarregar(async () => api.documentos.acessos.query({}), []);
  const acao = useAcao();
  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <h2>Prazo de guarda vencido</h2>
        <p className="grupo-ajuda">
          Descartar apaga o arquivo e os valores extraídos; ficam só o tipo, as datas, o hash e a trilha.
        </p>
        {acao.avisos}
        {vencidos.erro ? (
          <Erro mensagem={vencidos.erro} tentar={vencidos.recarregar} />
        ) : !vencidos.dados ? (
          <Carregando />
        ) : vencidos.dados.length === 0 ? (
          <Vazio>Nenhum documento com prazo de guarda vencido.</Vazio>
        ) : (
          <ul className="cred-lista-simples">
            {vencidos.dados.map((d) => (
              <li key={d.id}>
                {d.tipo} · {pessoa(d.pessoaId)} · descarte desde {data(d.retencao.descartarEm)}{" "}
                <button
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  onClick={() => {
                    if (!window.confirm("Descartar o arquivo deste documento? Não dá para desfazer.")) return;
                    void acao
                      .executar(() => api.documentos.retencao.descartar.mutate({ id: d.id }), "Arquivo descartado.")
                      .then((ok) => ok && vencidos.recarregar());
                  }}
                >
                  Descartar
                </button>{" "}
                <button
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  onClick={() => {
                    const motivo = window.prompt("Motivo da suspensão do descarte (ex.: processo judicial)");
                    if (!motivo) return;
                    void acao
                      .executar(
                        () => api.documentos.retencao.suspender.mutate({ id: d.id, suspensa: true, motivo }),
                        "Descarte suspenso.",
                      )
                      .then((ok) => ok && vencidos.recarregar());
                  }}
                >
                  Suspender descarte
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grupo-cartao">
        <h2>Trilha de acesso aos arquivos</h2>
        {acessos.erro ? (
          <Erro mensagem={acessos.erro} tentar={acessos.recarregar} />
        ) : !acessos.dados ? (
          <Carregando />
        ) : acessos.dados.length === 0 ? (
          <Vazio>Nenhum acesso registrado.</Vazio>
        ) : (
          <div className="cred-rolagem">
            <table className="cred-tabela">
              <caption className="so-leitor">Acessos a documentos</caption>
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem</th>
                  <th scope="col">Ação</th>
                  <th scope="col">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {acessos.dados.slice(0, 100).map((a) => (
                  <tr key={a.id}>
                    <td className="num">{dataHora(a.em)}</td>
                    <td>{a.autor}</td>
                    <td>{a.acao === "baixar" ? "Baixou o arquivo" : "Abriu o documento"}</td>
                    <td>
                      {a.permitido ? (
                        <span className="cred-selo ok">Permitido</span>
                      ) : (
                        <span className="cred-selo ruim">Negado{a.motivo ? ` · ${a.motivo}` : ""}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
