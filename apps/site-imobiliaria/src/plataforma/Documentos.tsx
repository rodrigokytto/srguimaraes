import { AlertTriangle, Download, FileSearch, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, lerTokenPainel } from "../lib/api";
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
type Aba = "dossies" | "assinaturas" | "revisao" | "enviar" | "todos" | "retencao" | "certificado";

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
    ["assinaturas", "Assinaturas Eletrônicas"],
    ...(p.revisar ? ([["revisao", "Fila de revisão"]] as [Aba, string][]) : []),
    ...(p.enviar ? ([["enviar", "Enviar documento"]] as [Aba, string][]) : []),
    ["todos", "Todos os documentos"],
    ["certificado", "Certificado ICP"],
    ...(p.administrar ? ([["retencao", "Retenção e acessos"]] as [Aba, string][]) : []),
  ];
  const atual = abas.some(([v]) => v === aba) ? aba : (abas[0]?.[0] ?? "todos");
  return (
    <div className="grupo-pagina documentos-central">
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
            {atual === "assinaturas" && <AbaAssinaturasEletronicas resumo={resumo} />}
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

// ---------- Assinaturas Eletrônicas ----------

function baixarPdfBase64(nomeArquivo: string, conteudoBase64: string) {
  const bin = atob(conteudoBase64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function extrairMensagemErro(ex: unknown): string {
  return ex instanceof Error ? ex.message : "Não foi possível concluir a operação.";
}

function AbaAssinaturasEletronicas({ resumo }: { resumo: Resumo }) {
  const situacao = useCarregar(() => api.documentos.envelopes.situacao.query(), []);
  const lista = useCarregar(() => api.documentos.envelopes.listar.query({}), []);

  const [titulo, setTitulo] = useState("Contrato de Fornecimento e Empreitada - Construtora Nossa Casa");
  const [empresaNome, setEmpresaNome] = useState("Construtora Nossa Casa");
  const [ordem, setOrdem] = useState<"paralela" | "sequencial">("paralela");
  const [prazoDias, setPrazoDias] = useState(15);
  const [textoContrato, setTextoContrato] = useState(
    "INSTRUMENTO PARTICULAR DE FORNECIMENTO E EMPREITADA\n\nCLÁUSULA PRIMEIRA - DO OBJETO\nConstitui objeto do presente instrumento o fornecimento de materiais certificados ABNT/SINAPI-MT e execução técnica para obras da Construtora Nossa Casa em Tangará da Serra - MT.\n\nCLÁUSULA SEGUNDA - DA GARANTIA LEGAL (ART. 618 DO CÓDIGO CIVIL)\nA CONTRATADA responde irredutivelmente pelo prazo de 5 (cinco) anos pela solidez e segurança do fornecimento e aplicação, com retenção técnica caucionária de 5% (cinco por cento).\n\nCLÁUSULA TERCEIRA - DO FORO E ASSINATURA ELETRÔNICA\nAs partes reconhecem a plena validade jurídica da Assinatura Eletrônica Própria da plataforma Nossa Casa, nos termos da Lei nº 14.063/2020 e MP 2.200-2/2001, elegendo o Foro da Comarca de Tangará da Serra - MT.",
  );
  const [signatarios, setSignatarios] = useState<
    Array<{ id: string; nome: string; cpf: string; papel: string; canal: "presencial" | "email"; email: string }>
  >([
    {
      id: "sig-1",
      nome: "Rodrigo Gonçalves",
      cpf: "529.982.247-25",
      papel: "Contratante / Diretoria",
      canal: "presencial",
      email: "rodrigo.goncalves@kytto.com.br",
    },
    {
      id: "sig-2",
      nome: "Lucas Fernandes de Souza",
      cpf: "842.193.001-04",
      papel: "Contratada / Representante Legal",
      canal: "presencial",
      email: "fornecedor@parceirotga.com.br",
    },
    {
      id: "sig-3",
      nome: "Beatriz Nogueira Duarte",
      cpf: "390.533.447-05",
      papel: "Testemunha 1",
      canal: "presencial",
      email: "",
    },
  ]);

  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [linksGerados, setLinksGerados] = useState<Record<string, string>>({});
  const [codigosGerados, setCodigosGerados] = useState<Record<string, { codigo: string; validoPorMinutos: number }>>(
    {},
  );

  useEffect(() => {
    let ativo = true;
    void (async () => {
      try {
        const tk = lerTokenPainel();
        const r = await fetch("/painel/sessao", {
          headers: tk ? { authorization: `Bearer ${tk}` } : {},
        });
        if (r.ok && ativo) {
          const d = (await r.json()) as { nome?: string; email?: string; perfil?: string };
          if (d?.nome) {
            setSignatarios((ant) =>
              ant.map((s, idx) =>
                idx === 0
                  ? {
                      ...s,
                      nome: d.nome ?? s.nome,
                      email: d.email ?? s.email,
                      papel: d.perfil ? `Signatário Logado (${d.perfil})` : s.papel,
                    }
                  : s,
              ),
            );
          }
        }
      } catch {
        // Mantém valor inicial se offline
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const criarEnvelope = async (assinarDireto: boolean) => {
    setErro(null);
    setAviso(null);
    setProcessando(true);
    try {
      const payload = {
        titulo: titulo.trim(),
        empresaNome: empresaNome.trim(),
        texto: textoContrato.trim(),
        ordem,
        prazoDias,
        signatarios: signatarios.map((s) => ({
          nome: s.nome.trim(),
          cpf: s.cpf.trim(),
          papel: s.papel.trim(),
          canal: s.canal,
          email: s.canal === "email" ? s.email.trim() : null,
        })),
      };
      if (assinarDireto) {
        const res = await api.documentos.envelopes.criarEAssinar.mutate(payload);
        const novosLinks: Record<string, string> = {};
        for (const l of res.links) novosLinks[l.signatarioId] = l.link;
        setLinksGerados((ant) => ({ ...ant, ...novosLinks }));
        setAviso(
          `Envelope ${res.envelope.codigo} criado e assinado digitalmente com PDF Final e Manifesto! SHA-256 Final: ${res.envelope.sha256Final?.slice(0, 16)}…`,
        );
      } else {
        const res = await api.documentos.envelopes.criar.mutate(payload);
        const novosLinks: Record<string, string> = {};
        for (const l of res.links) novosLinks[l.signatarioId] = l.link;
        setLinksGerados((ant) => ({ ...ant, ...novosLinks }));
        setAviso(
          `Envelope ${res.envelope.codigo} criado e aberto para coleta de assinaturas (${res.links.length} links gerados).`,
        );
      }
      lista.recarregar();
    } catch (ex) {
      setErro(extrairMensagemErro(ex));
    } finally {
      setProcessando(false);
    }
  };

  const envelopes = lista.dados ?? [];
  const concluidos = envelopes.filter((e) => e.estado === "concluido").length;
  const aguardando = envelopes.filter((e) => e.estado === "enviado").length;

  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <div className="dossie-barra">
          <div>
            <h2>Motor Nativo de Assinatura Eletrônica (Lei 14.063/2020 & ICP-Brasil)</h2>
            <p className="grupo-ajuda">
              Emissão de envelopes criptográficos com trilha encadeada SHA-256, links individuais (/assinar/:token), OTP
              de 6 dígitos, Manifesto de Assinaturas no PDF final e conferência pública (/verificar-assinatura).
            </p>
          </div>
          <a
            href="/verificar-assinatura"
            target="_blank"
            rel="noreferrer"
            className="plat-botao sec"
            style={{ textDecoration: "none" }}
          >
            Abrir Portal de Verificação Pública ↗
          </a>
        </div>

        <div className="cred-resumo" style={{ marginTop: 12 }}>
          <div>
            <span>Envelopes Emitidos</span>
            <strong className="num">{envelopes.length}</strong>
          </div>
          <div>
            <span>Assinados (PDF Final Pronto)</span>
            <strong className="num">{concluidos}</strong>
          </div>
          <div>
            <span>Aguardando Coleta</span>
            <strong className="num">{aguardando}</strong>
          </div>
          <div>
            <span>Selo / Certificado</span>
            <strong>
              {situacao.dados?.certificado
                ? `ICP-Brasil (${situacao.dados.certificado.titular})`
                : "SHA-256 + Manifesto Lei 14.063"}
            </strong>
          </div>
        </div>

        {erro && <p className="plat-aviso erro">{erro}</p>}
        {aviso && <p className="plat-aviso ok">{aviso}</p>}

        {resumo.permissoes.enviar && (
          <div className="dossie-bloco" style={{ marginTop: 16 }}>
            <h3>Emitir Novo Envelope de Assinatura Eletrônica</h3>
            <div className="grupo-form">
              <label>
                Título do Contrato ou Instrumento
                <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={160} required />
              </label>
              <label>
                Unidade Emissora (Cabeçalho e Chancela PDF)
                <select value={empresaNome} onChange={(e) => setEmpresaNome(e.target.value)}>
                  <option value="Construtora Nossa Casa">Construtora Nossa Casa</option>
                  <option value="Casa Nova Imóveis">Casa Nova Imóveis (CRECI J 6949)</option>
                </select>
              </label>
              <label>
                Ordem de Assinatura
                <select value={ordem} onChange={(e) => setOrdem(e.target.value as "paralela" | "sequencial")}>
                  <option value="paralela">Paralela (todos assinam a qualquer momento)</option>
                  <option value="sequencial">Sequencial (na ordem da lista)</option>
                </select>
              </label>
              <label>
                Prazo de Validade (dias)
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={prazoDias}
                  onChange={(e) => setPrazoDias(Number(e.target.value) || 15)}
                />
              </label>
              <label className="inteiro">
                Texto Integral do Instrumento (convertido em PDF paginado com logotipo e manifesto)
                <textarea
                  rows={6}
                  value={textoContrato}
                  onChange={(e) => setTextoContrato(e.target.value)}
                  style={{ fontFamily: "monospace", fontSize: 12 }}
                />
              </label>
            </div>

            <h4 style={{ marginTop: 14, marginBottom: 8 }}>Signatários do Envelope ({signatarios.length})</h4>
            {signatarios.map((s, idx) => (
              <div key={s.id} className="grupo-form" style={{ marginBottom: 8 }}>
                <label>
                  Nome Completo
                  <input
                    value={s.nome}
                    onChange={(e) =>
                      setSignatarios((atuais) =>
                        atuais.map((item, i) => (i === idx ? { ...item, nome: e.target.value } : item)),
                      )
                    }
                  />
                </label>
                <label>
                  CPF (validação mod-11)
                  <input
                    value={s.cpf}
                    onChange={(e) =>
                      setSignatarios((atuais) =>
                        atuais.map((item, i) => (i === idx ? { ...item, cpf: e.target.value } : item)),
                      )
                    }
                  />
                </label>
                <label>
                  Papel no Instrumento
                  <input
                    value={s.papel}
                    onChange={(e) =>
                      setSignatarios((atuais) =>
                        atuais.map((item, i) => (i === idx ? { ...item, papel: e.target.value } : item)),
                      )
                    }
                  />
                </label>
              </div>
            ))}

            <div className="dossie-acoes" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="plat-botao"
                disabled={processando}
                onClick={() => void criarEnvelope(true)}
              >
                {processando
                  ? "Processando PDF e Assinaturas…"
                  : "Criar & Assinar Digitalmente Agora (Gerar PDF Final)"}
              </button>
              <button
                type="button"
                className="plat-botao sec"
                disabled={processando}
                onClick={() => void criarEnvelope(false)}
              >
                Enviar para Coleta de Assinaturas (Gerar Links /assinar/:token)
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grupo-cartao">
        <div className="dossie-barra">
          <h2>Envelopes de Assinatura Registrados ({envelopes.length})</h2>
          <button type="button" className="plat-botao sec" onClick={lista.recarregar}>
            Atualizar Lista
          </button>
        </div>

        {lista.erro ? (
          <Erro mensagem={lista.erro} tentar={lista.recarregar} />
        ) : !lista.dados ? (
          <Carregando />
        ) : envelopes.length === 0 ? (
          <Vazio>Nenhum envelope emitido até o momento. Utilize o formulário acima para emitir um contrato.</Vazio>
        ) : (
          <ul className="dossie-envelopes">
            {envelopes.map((e) => (
              <li key={e.id} className="dossie-envelope">
                <div className="dossie-barra">
                  <div>
                    <strong>{e.titulo}</strong>
                    <p className="grupo-ajuda">
                      Código de Verificação: <code>{e.codigo}</code> · {e.paginas} pág. · Criado em{" "}
                      {dataHora(e.criadoEm)}
                      <br />
                      SHA-256 Original: <code>{e.sha256Original.slice(0, 20)}…</code>
                      {e.sha256Final && (
                        <>
                          {" "}
                          · SHA-256 Final Assinado: <code>{e.sha256Final.slice(0, 20)}…</code>
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={`cred-selo ${e.estado === "concluido" ? "ok" : e.estado === "enviado" ? "atencao" : "ruim"}`}
                  >
                    {e.estado === "concluido"
                      ? "Assinado por todos"
                      : e.estado === "enviado"
                        ? "Aguardando assinaturas"
                        : e.estado}
                  </span>
                </div>

                <div className="cred-rolagem">
                  <table className="cred-tabela">
                    <thead>
                      <tr>
                        <th scope="col">Signatário</th>
                        <th scope="col">Papel</th>
                        <th scope="col">CPF</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Ações de Coleta / Assinatura</th>
                      </tr>
                    </thead>
                    <tbody>
                      {e.signatarios.map((s) => {
                        const linkSalvo = linksGerados[s.id];
                        const codSalvo = codigosGerados[s.id];
                        return (
                          <tr key={s.id}>
                            <td>{s.nome}</td>
                            <td>{s.papel}</td>
                            <td className="num">{s.cpfMascarado}</td>
                            <td>
                              <span className={`cred-selo ${s.estado === "assinado" ? "ok" : "atencao"}`}>
                                {s.estado === "assinado" && s.assinadoEm
                                  ? `Assinado em ${dataHora(s.assinadoEm)}`
                                  : s.estado}
                              </span>
                            </td>
                            <td>
                              {e.estado === "enviado" && s.estado !== "assinado" && resumo.permissoes.enviar && (
                                <div className="dossie-acoes">
                                  <button
                                    type="button"
                                    className="plat-botao"
                                    onClick={async () => {
                                      setErro(null);
                                      try {
                                        await api.documentos.envelopes.assinarInterno.mutate({
                                          id: e.id,
                                          signatarioId: s.id,
                                        });
                                        setAviso(`Assinatura registrada para ${s.nome}.`);
                                        lista.recarregar();
                                      } catch (ex) {
                                        setErro(extrairMensagemErro(ex));
                                      }
                                    }}
                                  >
                                    Assinar Agora
                                  </button>
                                  <button
                                    type="button"
                                    className="plat-botao sec"
                                    onClick={async () => {
                                      setErro(null);
                                      try {
                                        const r = await api.documentos.envelopes.codigoPresencial.mutate({
                                          id: e.id,
                                          signatarioId: s.id,
                                        });
                                        setCodigosGerados((ant) => ({ ...ant, [s.id]: r }));
                                      } catch (ex) {
                                        setErro(extrairMensagemErro(ex));
                                      }
                                    }}
                                  >
                                    Código 6 Dígitos
                                  </button>
                                  <button
                                    type="button"
                                    className="plat-botao sec"
                                    onClick={async () => {
                                      setErro(null);
                                      try {
                                        const r = await api.documentos.envelopes.novoLink.mutate({
                                          id: e.id,
                                          signatarioId: s.id,
                                        });
                                        setLinksGerados((ant) => ({ ...ant, [s.id]: r.link }));
                                      } catch (ex) {
                                        setErro(extrairMensagemErro(ex));
                                      }
                                    }}
                                  >
                                    Gerar Link /assinar
                                  </button>
                                </div>
                              )}
                              {codSalvo && (
                                <div className="grupo-ajuda" style={{ marginTop: 4 }}>
                                  Código OTP: <strong>{codSalvo.codigo}</strong> (válido por {codSalvo.validoPorMinutos}{" "}
                                  min)
                                </div>
                              )}
                              {linkSalvo && (
                                <div className="grupo-ajuda" style={{ marginTop: 4 }}>
                                  <a href={linkSalvo} target="_blank" rel="noreferrer">
                                    Abrir Página Pública do Signatário ({linkSalvo.slice(0, 38)}…) ↗
                                  </a>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="dossie-acoes" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="plat-botao sec"
                    onClick={async () => {
                      try {
                        const arq = await api.documentos.envelopes.baixar.mutate({ id: e.id, qual: "original" });
                        baixarPdfBase64(arq.nomeArquivo, arq.conteudoBase64);
                      } catch (ex) {
                        setErro(extrairMensagemErro(ex));
                      }
                    }}
                  >
                    Baixar PDF Original
                  </button>
                  {e.pdfPronto && (
                    <button
                      type="button"
                      className="plat-botao"
                      onClick={async () => {
                        try {
                          const arq = await api.documentos.envelopes.baixar.mutate({ id: e.id, qual: "final" });
                          baixarPdfBase64(arq.nomeArquivo, arq.conteudoBase64);
                        } catch (ex) {
                          setErro(extrairMensagemErro(ex));
                        }
                      }}
                    >
                      Baixar PDF Assinado com Manifesto
                    </button>
                  )}
                  {e.estado === "enviado" && resumo.permissoes.enviar && (
                    <button
                      type="button"
                      className="plat-botao"
                      onClick={async () => {
                        setErro(null);
                        try {
                          await api.documentos.envelopes.assinarInterno.mutate({ id: e.id });
                          setAviso(`Todos os signatários de ${e.codigo} foram assinados e o PDF Final foi gerado!`);
                          lista.recarregar();
                        } catch (ex) {
                          setErro(extrairMensagemErro(ex));
                        }
                      }}
                    >
                      Concluir Todas as Assinaturas & Gerar PDF Final
                    </button>
                  )}
                  <a
                    href={`/verificar-assinatura/${e.codigo}`}
                    target="_blank"
                    rel="noreferrer"
                    className="plat-botao sec"
                    style={{ textDecoration: "none" }}
                  >
                    Verificar Autenticidade ({e.codigo}) ↗
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
