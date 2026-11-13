import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import type { ColetaDocumento as DadosColeta, DocumentoParaFicha } from "../lib/coleta-documento";
import { type CamposImportados, extrairPreviaFicha, lerArquivoFicha } from "../lib/importar-ficha";
import { useCarregar } from "../lib/marca";
import { campoDaPendencia } from "../lib/pendencias-captacao";
import { useArquivoPendente } from "../lib/use-arquivo-pendente";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import RascunhoProtegido from "../pwa/RascunhoProtegido";
import RevisaoImportacao from "../pwa/RevisaoImportacao";
import AnexosFichaCliente, { arquivoEmBase64 } from "./AnexosFichaCliente";
import AssistenteCliente360 from "./AssistenteCliente360";
import AtendimentoCrmCliente from "./AtendimentoCrmCliente";
import CampoComSugestoes from "./CampoComSugestoes";
import CamposCaptacao from "./CamposCaptacao";
import CamposCaptacaoCompleta from "./CamposCaptacaoCompleta";
import ColetaDocumento from "./ColetaDocumento";
import { Carregando, Erro } from "./comum";
import DocumentosCaptacao from "./DocumentosCaptacao";
import EtapasFicha from "./EtapasFicha";

type Painel = Awaited<ReturnType<typeof api.crm.fichas.painel.query>>;
type Ficha = Painel["fichas"][number];
type Dados = Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"];
const dinheiro = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const objetivos = {
  comprar: "Comprar",
  alugar: "Alugar",
  vender: "Vender imóvel",
  locar: "Disponibilizar para locação",
};
const etapas = {
  qualificar: "A qualificar",
  busca: "Em busca / captação",
  opcoes: "Opções apresentadas",
  visita: "Visita",
  proposta: "Proposta",
  concluido: "Concluído",
  suspenso: "Suspenso",
};
export default function FichaCliente360({
  pessoaId,
  empresas,
  cadastro,
  documentoInicial,
  consumirDocumento,
  secao = "ficha",
  atualizarCadastro,
}: {
  atualizarCadastro?: () => void;
  secao?: "ficha" | "historico" | "anexos";
  pessoaId: string;
  documentoInicial?: DocumentoParaFicha;
  consumirDocumento?: () => void;
  cadastro: { nome: string; documento: string | null };
  empresas: { empresaId: string; empresaNome: string; empresaTipo: string }[];
}) {
  const [parametros, setParametros] = useSearchParams();
  const areas = useCarregar(() => api.crm.fichas.empresasAtendimento.query({ pessoaId }), [pessoaId, empresas]);
  if (areas.erro) return <Erro mensagem={areas.erro} tentar={areas.recarregar} />;
  if (!areas.dados) return <Carregando texto="Consultando áreas de atendimento…" />;
  const empresasComerciais = areas.dados
    .filter((e) => e.vinculada)
    .map((e) => ({
      empresaId: e.id,
      empresaNome: e.origem === "imobiliaria" ? "Imobiliária" : "Construtora",
      empresaTipo: e.origem,
    }));
  const empresa =
    empresasComerciais.find((e) => e.empresaId === parametros.get("empresa"))?.empresaId ??
    empresasComerciais[0]?.empresaId ??
    "";
  const setEmpresa = (id: string) =>
    setParametros((anteriores) => {
      const novos = new URLSearchParams(anteriores);
      novos.set("empresa", id);
      return novos;
    });
  return (
    <section>
      <h2>
        {secao === "ficha"
          ? "Ficha e oportunidades do cliente"
          : secao === "anexos"
            ? "Anexos do cliente"
            : "Histórico de atendimentos e fichas"}
      </h2>
      <p>
        {secao === "ficha"
          ? "Demandas, captações, próximos passos e opções do acervo próprio. Cada demanda tem seu acompanhamento."
          : "Selecione a empresa para consultar os registros deste cliente com as permissões do atendimento."}
      </p>
      {empresasComerciais.length > 0 && (
        <label>
          Empresa do atendimento
          <select value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
            {empresasComerciais.map((e) => (
              <option key={e.empresaId} value={e.empresaId}>
                {e.empresaNome}
              </option>
            ))}
          </select>
        </label>
      )}
      {empresa ? (
        secao !== "ficha" ? (
          <SecaoRegistros
            key={`${pessoaId}:${empresa}:${secao}`}
            pessoaId={pessoaId}
            empresaId={empresa}
            secao={secao}
          />
        ) : (
          <PainelFicha
            key={`${pessoaId}:${empresa}`}
            empresaId={empresa}
            pessoaId={pessoaId}
            cadastro={cadastro}
            documentoInicial={documentoInicial}
            consumirDocumento={consumirDocumento}
          />
        )
      ) : (
        <div className="c360-estado-vazio">
          <h3>
            {empresasComerciais.length
              ? "Escolha a empresa do atendimento"
              : "Este cadastro ainda não tem atendimento imobiliário"}
          </h3>
          <p>
            {empresasComerciais.length
              ? "Selecione acima uma empresa vinculada para consultar as fichas, o histórico e os documentos."
              : "O cadastro veio de outra origem. Fichas e documentos comerciais ficam disponíveis depois que a equipe registra e confirma o vínculo com a imobiliária ou a construtora."}
          </p>
          <p>
            Os dados de origem continuam disponíveis na visão geral e na linha do tempo. A importação não autoriza
            contato nem cria um atendimento automaticamente.
          </p>
          <AtendimentoCrmCliente
            pessoa={pessoaId}
            atualizado={() => {
              atualizarCadastro?.();
              setParametros({ aba: "geral" });
            }}
          />
          <Link className="plat-botao" to={`?aba=geral`}>
            Conferir cadastro e autorizações
          </Link>
        </div>
      )}
    </section>
  );
}
function SecaoRegistros({
  empresaId,
  pessoaId,
  secao,
}: {
  empresaId: string;
  pessoaId: string;
  secao: "historico" | "anexos";
}) {
  const r = useCarregar(() => api.crm.fichas.painel.query({ empresaId, pessoaId }), [empresaId, pessoaId]);
  const [selecionada, selecionar] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando registros do cliente…" />;
  const p = r.dados;
  const ficha = p.fichas.find((f) => f.id === selecionada) ?? p.fichas[0];
  if (secao === "historico")
    return (
      <>
        <InteracoesCliente painel={p} recarregar={r.recarregar} />
        <h3>Revisões das demandas e captações</h3>
        {!p.fichas.length && <p>Nenhuma ficha registrada nesta empresa.</p>}
        {p.fichas.map((f) => (
          <HistoricoFicha
            key={f.id}
            empresaId={empresaId}
            pessoaId={pessoaId}
            id={f.id}
            titulo={`Revisões da ficha · ${objetivos[f.dados.objetivo]} · ${f.dados.cidade || "Cidade a confirmar"}`}
          />
        ))}
      </>
    );
  return (
    <>
      <p>Os anexos ficam vinculados à demanda ou captação e são privados da equipe autorizada.</p>
      {!ficha ? (
        <p>Crie uma demanda ou captação em Ficha e oportunidades para vincular os documentos ao atendimento correto.</p>
      ) : (
        <>
          <label>
            Ficha dos anexos
            <select value={ficha.id} onChange={(e) => selecionar(e.target.value)}>
              {p.fichas.map((f) => (
                <option value={f.id} key={f.id}>
                  {objetivos[f.dados.objetivo]} · {f.dados.cidade || "Cidade a confirmar"} · {f.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <AnexosFichaCliente key={ficha.id} empresaId={empresaId} pessoaId={pessoaId} fichaId={ficha.id} expandido />
        </>
      )}
    </>
  );
}
function PainelFicha({
  empresaId,
  pessoaId,
  cadastro,
  documentoInicial,
  consumirDocumento,
}: {
  documentoInicial?: DocumentoParaFicha;
  consumirDocumento?: () => void;
  empresaId: string;
  pessoaId: string;
  cadastro: { nome: string; documento: string | null };
}) {
  const r = useCarregar(() => api.crm.fichas.painel.query({ empresaId, pessoaId }), [empresaId, pessoaId]);
  const [editor, setEditor] = useState<Ficha | "novo" | null>(null);
  const edicaoPendente = useRef(false);
  const sequenciaFoco = useRef(0);
  const [focoEdicao, setFocoEdicao] = useState<{ rotulo: string; sequencia: number } | null>(null);
  const abrirEditor = (proximo: Ficha | "novo", pendencia?: string) => {
    if (!editor || !edicaoPendente.current || window.confirm("Trocar a edição sem guardar as alterações?")) {
      edicaoPendente.current = false;
      setEditor(proximo);
      setFocoEdicao(pendencia ? { rotulo: campoDaPendencia(pendencia), sequencia: ++sequenciaFoco.current } : null);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo ficha e oportunidades…" />;
  const p = r.dados;
  return (
    <fieldset
      className="c360-atualizacao"
      disabled={r.carregando}
      aria-busy={r.carregando}
      aria-label="Dados e ações da ficha"
    >
      {r.carregando && <p role="status">Atualizando a ficha salva. Aguarde para continuar.</p>}
      <AssistenteCliente360 key={`${p.pessoaId}:${p.empresa.id}`} painel={p} atualizar={r.recarregar} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          padding: "10px 14px",
          borderRadius: 8,
          margin: "12px 0",
        }}
      >
        <div>
          <strong style={{ fontSize: 13, color: "#166534" }}>
            Consulta Cadastral e Inteligência de CPF (Receita & Bureau)
          </strong>
          <p style={{ margin: "2px 0 0", fontSize: 12, color: "#15803d" }}>
            {cadastro.documento
              ? `Documento: ${cadastro.documento}`
              : "Consulte o CPF para verificar situação RFB, renda presumida e poder de compra."}
          </p>
        </div>
        <Link
          to={`/plataforma/consulta-cpf${cadastro.documento ? `?cpf=${encodeURIComponent(cadastro.documento)}` : ""}`}
          style={{
            background: "#059669",
            color: "#ffffff",
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 700,
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          🔍 Consultar CPF 360
        </Link>
      </div>
      <p>As opções são recalculadas ao abrir ou atualizar esta ficha. Nenhuma mensagem é enviada por esta tela.</p>
      {p.podeGravar && (
        <button className="plat-botao" type="button" onClick={() => abrirEditor("novo")}>
          Nova demanda ou captação
        </button>
      )}
      {editor && (
        <EditorFicha
          key={typeof editor === "string" ? "novo" : `${editor.id}:${editor.versao}`}
          ficha={editor === "novo" ? undefined : editor}
          painel={p}
          cadastro={cadastro}
          foco={focoEdicao}
          documentoInicial={editor === "novo" ? documentoInicial : undefined}
          consumirDocumento={consumirDocumento}
          aoSalvar={() => {
            setEditor(null);
            r.recarregar();
          }}
          cancelar={() => {
            if (!edicaoPendente.current || window.confirm("Cancelar edição sem guardar as alterações?")) {
              edicaoPendente.current = false;
              setEditor(null);
            }
          }}
          aoMudarPendencia={(p) => {
            edicaoPendente.current = p;
          }}
        />
      )}
      <details>
        <summary>Registrar ou consultar atendimentos ({p.interacoes.length})</summary>
        <InteracoesCliente painel={p} recarregar={r.recarregar} />
      </details>
      {!p.fichas.length && (
        <p>Nenhuma ficha registrada. Cadastre o que este cliente procura ou o imóvel que deseja oferecer.</p>
      )}
      {p.fichas.map((f) => (
        <article className="grupo-cartao" key={f.id}>
          <h3>
            {objetivos[f.dados.objetivo]} · {etapas[f.dados.etapa ?? "qualificar"]}
          </h3>
          {p.podeGravar && p.podeAbrirDossie && f.analise.captacao && (
            <DossieDaFicha empresaId={empresaId} pessoaId={pessoaId} ficha={f} />
          )}
          <p>
            {f.dados.cidade || "Cidade a confirmar"} · {f.dados.bairros?.join(", ") || "Bairros a confirmar"} ·{" "}
            {f.analise.captacao
              ? f.dados.captacao?.valorPretendido !== undefined
                ? `Valor pretendido ${dinheiro(f.dados.captacao.valorPretendido)}`
                : "Valor pretendido a confirmar"
              : f.dados.orcamentoMax
                ? `Limite ${dinheiro(f.dados.orcamentoMax)}`
                : "Orçamento a confirmar"}
          </p>
          <p>
            <strong>Próxima ação:</strong> {f.dados.proximaAcao} · {new Date(f.dados.prazoAcao).toLocaleString("pt-BR")}{" "}
            {f.analise.acaoVencida && <strong> · Vencida</strong>}
          </p>
          <p>
            Responsável: {p.responsaveis.find((u) => u.id === f.dados.responsavelId)?.nome ?? "Revisar responsável"}
          </p>
          <p>
            <strong>O que fazer:</strong> {f.analise.proximaAcao}
          </p>
          <p>
            <strong>Quando abordar:</strong> {f.momentoContato}
          </p>
          {f.analise.perguntas.length > 0 && (
            <ul>
              {f.analise.perguntas.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          )}
          {f.analise.captacao && f.dados.captacao && (
            <dl>
              {(
                [
                  ["proprietarioNome", "Proprietário"],
                  ["proprietarioTelefone", "Telefone do proprietário"],
                  ["enderecoPrivado", "Endereço privado"],
                  ["energiaUc", "UC Energisa"],
                  ["samaeUc", "UC SAMAE"],
                  ["chaves", "Chaves"],
                  ["situacaoImovel", "Situação interna"],
                  ["negociacaoInterna", "Negociação interna"],
                ] as const
              ).map(([campo, rotulo]) => (
                <div key={campo}>
                  <dt>{rotulo}</dt>
                  <dd>{f.dados.captacao?.[campo] || "A confirmar"}</dd>
                </div>
              ))}
            </dl>
          )}
          {f.analise.captacao && (
            <p>
              Matrícula: {f.dados.captacao?.matricula ?? "pendente"} · Autorização:{" "}
              {f.dados.captacao?.autorizacao ?? "pendente"}. Documento recebido exige conferência.
            </p>
          )}
          {!f.analise.captacao && (
            <>
              <h4>Opções para conferir ({f.analise.totalCompativeis})</h4>
              {f.analise.opcoes.length ? (
                <ul>
                  {f.analise.opcoes.map((o) => (
                    <li key={o.id}>
                      <Link to={`/plataforma/imoveis/${o.id}`}>
                        {o.codigo} · {o.bairro}
                      </Link>{" "}
                      · {dinheiro(o.valorComparado)}
                      <ul>
                        {o.motivos.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Nenhuma opção confirmada para estes critérios. Revise as pendências e a necessidade de captação.</p>
              )}
              <p>
                {f.analise.pendentes} imóveis com informação pendente · {f.analise.incompativeis} fora dos critérios.
                Exigências não são ampliadas automaticamente.
              </p>
            </>
          )}
          {p.podeGravar && (
            <button type="button" className="plat-botao sec" onClick={() => abrirEditor(f)}>
              Editar ficha e próxima ação
            </button>
          )}
          {f.checklistCaptacao.aplicavel && (
            <DocumentosCaptacao
              key={`${f.id}:${f.versao}:${p.podeFinanceiro}`}
              ficha={f}
              empresaId={empresaId}
              pessoaId={pessoaId}
              podeGravar={p.podeGravar}
              editarPendencia={(rotulo) => abrirEditor(f, rotulo)}
            />
          )}
          <AnexosFichaCliente empresaId={empresaId} pessoaId={pessoaId} fichaId={f.id} />
          <HistoricoFicha empresaId={empresaId} pessoaId={pessoaId} id={f.id} />
          <small>
            Revisão {f.versao} · {new Date(f.atualizadoEm).toLocaleString("pt-BR")}
          </small>
        </article>
      ))}
      <p>
        Use “Documentos privados desta ficha” para anexar e consultar os originais. Receber um arquivo não o torna
        validado.
      </p>
    </fieldset>
  );
}
function InteracoesCliente({ painel: p, recarregar }: { painel: Painel; recarregar: () => void }) {
  const [fichaId, setFichaId] = useState("");
  const [tipo, setTipo] = useState<"ligacao" | "conversa" | "visita" | "email" | "anotacao">("ligacao"),
    [direcao, setDirecao] = useState<"recebido" | "realizado" | "interno">("recebido"),
    [texto, setTexto] = useState(""),
    [erro, setErro] = useState(""),
    [sucesso, setSucesso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const [chave, setChave] = useState(() => crypto.randomUUID()),
    [quando, setQuando] = useState(() => new Date().toISOString());
  async function registrar(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    setSucesso("");
    try {
      await api.crm.fichas.registrarInteracao.mutate({
        empresaId: p.empresa.id,
        pessoaId: p.pessoaId,
        dados: { chave, tipo, direcao, resumo: texto, ocorridoEm: quando, fichaId: fichaId || undefined },
      });
      setTexto("");
      setSucesso("Atendimento registrado no histórico.");
      setChave(crypto.randomUUID());
      setQuando(new Date().toISOString());
      recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao">
      <ProtecaoSaida pendente={texto.trim().length > 0 || ocupado} />
      <h3>Conversas e ligações</h3>
      {sucesso && <p role="status">{sucesso}</p>}
      <p>Registre o atendimento realizado ou recebido. O registro é interno e não envia mensagens.</p>
      {p.podeGravar && (
        <form className="c360-ficha-editor" onSubmit={registrar}>
          <fieldset disabled={ocupado}>
            <legend>Novo registro de atendimento</legend>
            <label>
              Demanda ou captação deste atendimento
              <select value={fichaId} onChange={(e) => setFichaId(e.target.value)}>
                <option value="">Atendimento geral do cliente</option>
                {p.fichas.map((f) => (
                  <option key={f.id} value={f.id}>
                    {objetivos[f.dados.objetivo]} ·{" "}
                    {f.dados.captacao?.codigoImovel || f.dados.cidade || f.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipo de interação
              <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
                {["ligacao", "conversa", "visita", "email", "anotacao"].map((t) => (
                  <option key={t} value={t}>
                    {
                      {
                        ligacao: "Ligação",
                        conversa: "Conversa",
                        visita: "Visita",
                        email: "E-mail",
                        anotacao: "Anotação",
                      }[t]
                    }
                  </option>
                ))}
              </select>
            </label>
            <label>
              Direção do atendimento
              <select value={direcao} onChange={(e) => setDirecao(e.target.value as typeof direcao)}>
                <option value="recebido">Recebido do cliente</option>
                <option value="realizado">Contato realizado pela equipe</option>
                <option value="interno">Anotação interna</option>
              </select>
            </label>
            <label>
              Data e hora do atendimento
              <input
                type="datetime-local"
                required
                value={new Date(new Date(quando).getTime() - new Date(quando).getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)}
                onChange={(e) => {
                  if (e.target.value) setQuando(new Date(e.target.value).toISOString());
                }}
              />
            </label>
            <label>
              Resumo da conversa
              <textarea
                required
                minLength={3}
                maxLength={2000}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
          </fieldset>
          {erro && <p role="alert">{erro}</p>}
          <button className="plat-botao" type="submit" disabled={ocupado}>
            {ocupado ? "Registrando…" : "Registrar atendimento"}
          </button>
        </form>
      )}
      <ol>
        {p.interacoes.map((i) => (
          <li key={i.chave}>
            <strong>
              {i.tipo} · {i.direcao}
            </strong>{" "}
            · {new Date(i.ocorridoEm).toLocaleString("pt-BR")}
            <p>{i.resumo}</p>
            {i.fichaId && (
              <p>
                Demanda vinculada: {(() => {
                  const f = p.fichas.find((f) => f.id === i.fichaId);
                  return f
                    ? `${objetivos[f.dados.objetivo]} · ${f.dados.captacao?.codigoImovel || f.dados.cidade || f.id.slice(0, 8)}`
                    : "Registro histórico";
                })()}
              </p>
            )}
          </li>
        ))}
      </ol>
      {p.interacoesParciais && (
        <p role="note">
          Exibindo os 200 atendimentos mais recentes de {p.totalInteracoes}. Os registros anteriores continuam
          preservados.
        </p>
      )}
      {p.interacoes.length === 0 && <p>Nenhuma interação registrada para este cliente nesta empresa.</p>}
    </section>
  );
}
function HistoricoFicha(props: { empresaId: string; pessoaId: string; id: string; titulo?: string }) {
  const [abrir, setAbrir] = useState(false);
  return (
    <details onToggle={(e) => setAbrir(e.currentTarget.open)}>
      <summary>{props.titulo ?? "Histórico da ficha"}</summary>
      {abrir && <HistoricoDados {...props} />}
    </details>
  );
}
function HistoricoDados(props: { empresaId: string; pessoaId: string; id: string }) {
  const r = useCarregar(() => api.crm.fichas.historico.query(props), [props.id, props.empresaId, props.pessoaId]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando revisões…" />;
  if (!r.dados.length) return <p>Nenhuma revisão registrada.</p>;
  return (
    <ol>
      {r.dados.map((f) => (
        <li key={f.versao}>
          Revisão {f.versao} · {new Date(f.atualizadoEm).toLocaleString("pt-BR")} · {f.dados.proximaAcao} · origem{" "}
          {f.dados.origem} · responsável pela alteração {f.autor}
        </li>
      ))}
    </ol>
  );
}
function EditorFicha({
  foco,
  aoMudarPendencia,
  ficha,
  painel,
  cadastro,
  documentoInicial,
  consumirDocumento,
  aoSalvar,
  cancelar,
}: {
  documentoInicial?: DocumentoParaFicha;
  consumirDocumento?: () => void;
  foco?: { rotulo: string; sequencia: number } | null;
  ficha?: Ficha;
  painel: Painel;
  cadastro: { nome: string; documento: string | null };
  aoSalvar: () => void;
  cancelar: () => void;
  aoMudarPendencia: (pendente: boolean) => void;
}) {
  const [chave, setChave] = useState(() => ficha?.id ?? crypto.randomUUID());
  const [versaoEdicao, setVersaoEdicao] = useState(ficha?.versao ?? 0);
  const [coletaOriginal, setColetaOriginal] = useState<DadosColeta | null>(documentoInicial?.coleta ?? null);
  const [original, setOriginal] = useState<File | null>(documentoInicial?.arquivo ?? null),
    [anexarOriginal, setAnexarOriginal] = useState(!!documentoInicial && painel.podeAnexar);
  useArquivoPendente(!!original && anexarOriginal);
  const [textoReconhecido, setTextoReconhecido] = useState("");
  const [d, setD] = useState<Dados>(
    () =>
      ficha?.dados ?? {
        objetivo: "comprar",
        cidade: "Tangará da Serra",
        responsavelId:
          painel.responsaveis.find((u) => u.id === painel.usuarioId)?.id ?? painel.responsaveis[0]?.id ?? "",
        proximaAcao: "Confirmar critérios com o cliente",
        prazoAcao: new Date(Date.now() + 86400000).toISOString(),
        etapa: "qualificar",
        bairros: [],
        tipos: [],
        caracteristicas: [],
        consentimentoContato: false,
      },
  );
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [previa, setPrevia] = useState<ReturnType<typeof extrairPreviaFicha> | null>(null),
    [nomeArquivo, setNomeArquivo] = useState("");
  const [origem, setOrigem] = useState<"pdf" | "imagem" | "texto" | "json">("texto");
  const mudar = <K extends keyof Dados>(k: K, v: Dados[K]) =>
    setD((atual) => {
      const novo = { ...atual, [k]: v };
      if (atual.captacao?.autorizacaoModeloRevisado && ["captacao", "objetivo", "cidade"].includes(k)) {
        novo.captacao = { ...novo.captacao, autorizacaoModeloRevisado: false };
      }
      return novo;
    });
  const numero = (k: "orcamentoMin" | "orcamentoMax" | "quartosMin" | "vagasMin" | "areaMin", rotulo: string) => (
    <label>
      {rotulo}
      <input
        type="number"
        min="0"
        step={k.includes("Min") && ["quartosMin", "vagasMin"].includes(k) ? "1" : "0.01"}
        value={d[k] ?? ""}
        onChange={(e) => mudar(k, e.target.value === "" ? undefined : Number(e.target.value))}
      />
    </label>
  );
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      const salva = await api.crm.fichas.salvar.mutate({
        empresaId: painel.empresa.id,
        pessoaId: painel.pessoaId,
        chave,
        versao: versaoEdicao,
        dados: d,
      });
      setVersaoEdicao(salva.versao);
      if (anexarOriginal && original) {
        if (!coletaOriginal) throw Error("Confirme a localização e selecione o original antes de anexar.");
        try {
          const candidatos: DocumentoParaFicha[] = [
            ...(documentoInicial ? [documentoInicial, ...(documentoInicial.adicionais ?? [])] : []),
            ...(paginas.current.size
              ? Array.from(paginas.current.values(), (p) => p.documento)
              : [{ arquivo: original, coleta: coletaOriginal }]),
          ];
          const originais = candidatos.filter((p, i) => candidatos.findIndex((a) => a.arquivo === p.arquivo) === i);
          for (const item of originais)
            await api.crm.fichas.anexarDocumento.mutate({
              empresaId: painel.empresa.id,
              pessoaId: painel.pessoaId,
              fichaId: salva.id,
              coleta: item.coleta,
              nomeArquivo: item.arquivo.name,
              mime: item.arquivo.type as "image/jpeg",
              tipo: "outros",
              conteudoBase64: await arquivoEmBase64(item.arquivo),
            });
          consumirDocumento?.();
        } catch {
          throw new Error(
            "Ficha salva. Um ou mais originais ficaram pendentes. Confira os arquivos e tente novamente; os arquivos já recebidos não serão duplicados.",
          );
        }
      }
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const [progresso, setProgresso] = useState("");
  const leituraAtual = useRef<AbortController | null>(null);
  useEffect(() => () => leituraAtual.current?.abort(), []);
  const paginas = useRef(new Map<File, { texto: string; documento: DocumentoParaFicha }>());
  async function importar(arquivo: File, coleta: DadosColeta, leitura?: File, adicionar = false) {
    if (ocupado || leituraAtual.current) return;
    const controle = new AbortController();
    leituraAtual.current = controle;
    setOcupado(true);
    setErro("");
    setProgresso("Preparando documento…");
    try {
      const trecho = await lerArquivoFicha(leitura ?? arquivo, setProgresso, controle.signal);
      if (controle.signal.aborted) return;
      const novasPaginas = new Map(adicionar || leitura ? paginas.current : []);
      novasPaginas.set(arquivo, { texto: trecho, documento: { arquivo, coleta } });
      const texto = Array.from(novasPaginas.values(), (p) => p.texto).join("\n\n");
      const novaPrevia = extrairPreviaFicha(texto);
      paginas.current = novasPaginas;
      setColetaOriginal(coleta);
      setTextoReconhecido(texto);
      setOriginal(
        ["application/pdf", "image/jpeg", "image/png"].includes(arquivo.type) && arquivo.size <= 8 * 1024 * 1024
          ? arquivo
          : null,
      );
      setPrevia(novaPrevia);
      setNomeArquivo(arquivo.name.slice(0, 160));
      setOrigem(
        arquivo.type.startsWith("image/")
          ? "imagem"
          : /\.pdf$/i.test(arquivo.name)
            ? "pdf"
            : /\.json$/i.test(arquivo.name)
              ? "json"
              : "texto",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ler a ficha.");
      setProgresso("");
      if (controle.signal.aborted) throw e;
    } finally {
      leituraAtual.current = null;
      setOcupado(false);
    }
  }
  const [objetivoEditado, setObjetivoEditado] = useState(false);
  const aplicar = (c: CamposImportados) => {
    if (c.objetivo) setObjetivoEditado(true);
    setD((atual) => ({
      ...atual,
      ...c,
      origem,
      referenciaOrigem: nomeArquivo,
      captacao:
        c.captacao || atual.captacao
          ? { ...atual.captacao, ...c.captacao, autorizacaoModeloRevisado: false }
          : undefined,
    }));
    setPrevia(null);
  };
  return (
    <form className="grupo-cartao c360-ficha-editor" onSubmit={salvar}>
      <h3>{ficha ? "Revisar ficha" : "Nova ficha"}</h3>
      <ProtecaoSaida pendente={!!original && anexarOriginal} />
      <RascunhoProtegido
        aoMudarPendencia={(p) => aoMudarPendencia(p || (!!original && anexarOriginal))}
        identificador={`ficha:${painel.empresa.id}:${painel.pessoaId}:${ficha?.id ?? "nova"}:${versaoEdicao}`}
        dados={{ ...d, _chave: chave }}
        aoRecuperar={(r) => {
          const { _chave, ...campos } = r as Partial<Dados> & { _chave?: string };
          const recuperado = campos as Partial<Dados>;
          if (recuperado.objetivo) setObjetivoEditado(true);
          if (!ficha && typeof _chave === "string" && /^[a-f0-9-]{36}$/i.test(_chave)) setChave(_chave);
          setD((atual) => ({
            ...atual,
            ...recuperado,
            responsavelId: atual.responsavelId,
            consentimentoContato: false,
            captacao: recuperado.captacao
              ? { ...atual.captacao, ...recuperado.captacao, autorizacaoModeloRevisado: false }
              : atual.captacao,
          }));
        }}
      />
      {documentoInicial && (
        <p>
          Original da leitura disponível: {documentoInicial.arquivo.name}. Confira a opção de guardar o original privado
          ao salvar; sua localização de coleta será preservada.
        </p>
      )}
      {ocupado && leituraAtual.current && (
        <button type="button" onClick={() => leituraAtual.current?.abort()}>
          Cancelar leitura
        </button>
      )}
      <EtapasFicha
        foco={foco}
        resumo={[
          `Objetivo: ${objetivos[d.objetivo]}`,
          `Cidade: ${d.cidade || "A confirmar"}`,
          ["vender", "locar"].includes(d.objetivo)
            ? `Valor pretendido: ${d.captacao?.valorPretendido !== undefined ? dinheiro(d.captacao.valorPretendido) : "A confirmar"}`
            : `Orçamento: ${d.orcamentoMax ? dinheiro(d.orcamentoMax) : "A confirmar"}`,
          `Próxima ação: ${d.proximaAcao || "A confirmar"}`,
        ]}
      >
        <fieldset disabled={ocupado}>
          <legend>Digitação ou importação assistida</legend>
          <ColetaDocumento
            ocupado={ocupado}
            aceitarTexto
            leituraEmLote
            rotuloArquivo="Importar ficha ou documento (PDF, foto, TXT ou JSON; até 10 MB)"
            rotuloCamera="Fotografar documento"
            aoSelecionar={importar}
          />
          <p role="status">{progresso}</p>

          {textoReconhecido && (
            <details>
              <summary>Conferir e corrigir o texto reconhecido</summary>
              <textarea
                rows={8}
                maxLength={100000}
                value={textoReconhecido}
                onChange={(e) => setTextoReconhecido(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  try {
                    setPrevia(extrairPreviaFicha(textoReconhecido));
                  } catch (e) {
                    setErro(e instanceof Error ? e.message : "Texto inválido.");
                  }
                }}
              >
                Recalcular campos após correção
              </button>
            </details>
          )}
          {original && painel.podeAnexar && (
            <label>
              <input type="checkbox" checked={anexarOriginal} onChange={(e) => setAnexarOriginal(e.target.checked)} />
              Guardar também o original privado ao salvar a ficha
            </label>
          )}
          <p>
            A leitura ocorre no navegador. O arquivo não é anexado automaticamente. Confira os campos antes de aplicar e
            salvar.
          </p>
          {previa && (
            <RevisaoImportacao
              previa={previa}
              atual={d}
              aplicar={aplicar}
              descartar={() => setPrevia(null)}
              sugerirObjetivo={!ficha && !objetivoEditado}
            />
          )}
        </fieldset>
        <fieldset disabled={ocupado}>
          <legend>Necessidade e acompanhamento</legend>
          <label>
            Objetivo
            <select
              value={d.objetivo}
              onChange={(e) => {
                setObjetivoEditado(true);
                mudar("objetivo", e.target.value as Dados["objetivo"]);
              }}
            >
              {Object.entries(objetivos).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Etapa
            <select value={d.etapa} onChange={(e) => mudar("etapa", e.target.value as Dados["etapa"])}>
              {Object.entries(etapas).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <CampoComSugestoes
            rotulo="Cidade"
            valor={d.cidade ?? ""}
            opcoes={painel.sugestoesTerritorio.map((t) => t.cidade)}
            aoMudar={(v) => mudar("cidade", v)}
          />
          <CampoComSugestoes
            rotulo="Bairros aceitos (separados por vírgula)"
            valor={d.bairros?.join(", ") ?? ""}
            multiple
            maxLength={2000}
            opcoes={
              painel.sugestoesTerritorio.find(
                (t) => t.cidade.localeCompare(d.cidade ?? "", "pt-BR", { sensitivity: "base" }) === 0,
              )?.bairros ?? []
            }
            aoMudar={(v) =>
              mudar(
                "bairros",
                v
                  .split(",")
                  .map((b) => b.trim())
                  .filter(Boolean),
              )
            }
          />
          <label>
            Tipo principal
            <select
              value={d.tipos?.[0] ?? ""}
              onChange={(e) =>
                mudar("tipos", e.target.value ? [e.target.value as NonNullable<Dados["tipos"]>[number]] : [])
              }
            >
              <option value="">A confirmar</option>
              {[
                "casa",
                "apartamento",
                "terreno",
                "sitio",
                "chacara",
                "fazenda",
                "sala_comercial",
                "casa_condominio",
                "predio_comercial",
                "outro",
                "barracao",
                "sobrado",
                "kitnet",
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          {!["vender", "locar"].includes(d.objetivo) && (
            <>
              {numero(
                "orcamentoMax",
                d.objetivo === "alugar" ? "Teto mensal com condomínio e IPTU (R$)" : "Orçamento máximo (R$)",
              )}
              {numero("orcamentoMin", "Orçamento mínimo opcional (R$)")}
              {numero("quartosMin", "Quartos mínimos")}
              {numero("vagasMin", "Vagas mínimas")}
              {numero("areaMin", "Área construída mínima (m²)")}
              <label>
                Características obrigatórias (separadas por vírgula)
                <input
                  value={d.caracteristicas?.join(", ") ?? ""}
                  onChange={(e) =>
                    mudar(
                      "caracteristicas",
                      e.target.value
                        .split(",")
                        .map((v) => v.trim())
                        .filter(Boolean),
                    )
                  }
                />
              </label>
              <label>
                Preferências negociáveis
                <textarea
                  maxLength={1000}
                  value={d.preferencias ?? ""}
                  onChange={(e) => mudar("preferencias", e.target.value)}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={d.necessitaFinanciamento ?? false}
                  onChange={(e) => mudar("necessitaFinanciamento", e.target.checked)}
                />
                Precisa de financiamento (sujeito à análise, sem aprovação presumida)
              </label>
              <label>
                Data pretendida
                <input
                  type="date"
                  value={d.prazoPretendido ?? ""}
                  onChange={(e) => mudar("prazoPretendido", e.target.value || undefined)}
                />
              </label>
            </>
          )}
        </fieldset>
        {["vender", "locar"].includes(d.objetivo) && (
          <fieldset disabled={ocupado}>
            <legend>Captação do imóvel — uso interno da equipe</legend>
            <button
              type="button"
              className="plat-botao sec"
              onClick={() =>
                mudar("captacao", {
                  ...d.captacao,
                  proprietarioNome: d.captacao?.proprietarioNome || cadastro.nome,
                  cpf:
                    d.captacao?.cpf || (cadastro.documento?.replace(/\D/g, "").length === 11 ? cadastro.documento : ""),
                  dataCaptacao:
                    d.captacao?.dataCaptacao ||
                    new Intl.DateTimeFormat("en-CA", {
                      timeZone: "America/Cuiaba",
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    }).format(new Date()),
                  captadorId:
                    d.captacao?.captadorId || painel.responsaveis.find((r) => r.id === d.responsavelId)?.nome || "",
                })
              }
            >
              Preencher dados disponíveis do cadastro 360
            </button>
            <p>
              Preenche apenas campos vazios. Confira se o cliente é o proprietário; nenhum dado é considerado validado
              por esta ação.
            </p>
            <CamposCaptacao empresa={painel.empresa.nome} dados={d} mudar={(c) => mudar("captacao", c)} />
            {(
              [
                ["proprietarioNome", "Nome do proprietário"],
                ["proprietarioTelefone", "Telefone do proprietário"],
                ["enderecoPrivado", "Endereço privado do imóvel"],
                ["energiaUc", "UC Energisa"],
                ["samaeUc", "UC SAMAE"],
                ["chaves", "Chaves e acesso para visita"],
                ["situacaoImovel", "Situação interna do imóvel"],
                ["negociacaoInterna", "Observações privadas da negociação"],
                ["pintura", "Condições de pintura"],
              ] as const
            ).map(([campo, rotulo]) => (
              <label key={campo}>
                {rotulo}
                <input
                  maxLength={
                    campo === "situacaoImovel" || campo === "negociacaoInterna"
                      ? 1000
                      : campo === "enderecoPrivado" || campo === "pintura"
                        ? 500
                        : 200
                  }
                  value={d.captacao?.[campo] ?? ""}
                  onChange={(e) => mudar("captacao", { ...d.captacao, [campo]: e.target.value })}
                />
              </label>
            ))}
            {(
              [
                ["valorPretendido", "Valor pretendido (R$)"],
                ["condominio", "Condomínio (R$)"],
                ["iptuAnual", "IPTU anual (R$)"],
                ["areaTerreno", "Área do terreno (m²)"],
                ["areaConstruida", "Área construída (m²)"],
              ] as const
            ).map(([campo, rotulo]) => (
              <label key={campo}>
                {rotulo}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={d.captacao?.[campo] ?? ""}
                  onChange={(e) =>
                    mudar("captacao", {
                      ...d.captacao,
                      [campo]: e.target.value === "" ? undefined : Number(e.target.value),
                    })
                  }
                />
              </label>
            ))}
            <label>
              Referência do imóvel (código)
              <input
                value={d.captacao?.codigoImovel ?? ""}
                onChange={(e) => mudar("captacao", { ...d.captacao, codigoImovel: e.target.value })}
              />
            </label>
            <label>
              Situação da matrícula
              <select
                value={d.captacao?.matricula ?? "pendente"}
                onChange={(e) =>
                  mudar("captacao", {
                    ...d.captacao,
                    matricula: e.target.value as "pendente" | "recebida" | "conferida" | "nao_aplicavel",
                  })
                }
              >
                {["pendente", "recebida", "conferida", "nao_aplicavel"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Autorização do proprietário
              <select
                value={d.captacao?.autorizacao ?? "pendente"}
                onChange={(e) =>
                  mudar("captacao", {
                    ...d.captacao,
                    autorizacao: e.target.value as "pendente" | "recebida" | "conferida",
                  })
                }
              >
                {["pendente", "recebida", "conferida"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        )}
        {["vender", "locar"].includes(d.objetivo) && (
          <fieldset disabled={ocupado}>
            <legend>Qualificação e condições do modelo de captação</legend>
            <CamposCaptacaoCompleta
              dados={d.captacao ?? {}}
              aoMudar={(c) => mudar("captacao", c)}
              ocupado={ocupado}
              financeiro={painel.podeFinanceiro}
              objetivo={d.objetivo === "vender" ? "vender" : "locar"}
              responsaveis={painel.responsaveis.map((r) => r.nome)}
            />
          </fieldset>
        )}
        <fieldset disabled={ocupado}>
          <legend>Quem atende e quando</legend>
          <label>
            Responsável
            <select required value={d.responsavelId} onChange={(e) => mudar("responsavelId", e.target.value)}>
              <option value="">{painel.responsaveis.length ? "Selecione" : "Nenhum responsável cadastrado"}</option>
              {painel.responsaveis.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
          </label>
          {!painel.responsaveis.length && (
            <p role="status">
              Nenhum responsável ativo disponível para esta empresa. Solicite o cadastro ou a vinculação de um
              responsável à equipe antes de salvar.
            </p>
          )}
          <CampoComSugestoes
            rotulo="Próxima ação"
            valor={d.proximaAcao}
            required
            minLength={3}
            maxLength={300}
            opcoes={[
              "Confirmar necessidades do cliente",
              "Conferir documentos",
              "Apresentar opções de imóveis",
              "Agendar visita",
              "Retornar proposta",
              "Revisar condições de negociação",
            ]}
            aoMudar={(v) => mudar("proximaAcao", v)}
          />
          <label>
            Prazo da ação
            <input
              type="datetime-local"
              required
              value={new Date(new Date(d.prazoAcao).getTime() - new Date(d.prazoAcao).getTimezoneOffset() * 60000)
                .toISOString()
                .slice(0, 16)}
              onChange={(e) => {
                if (e.target.value) mudar("prazoAcao", new Date(e.target.value).toISOString());
              }}
            />
          </label>
          <label>
            Canal preferido
            <select value={d.canal ?? "whatsapp"} onChange={(e) => mudar("canal", e.target.value as Dados["canal"])}>
              {["whatsapp", "email", "telefone", "presencial"].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Não contatar antes de
            <input
              type="datetime-local"
              value={
                d.naoContatarAntes
                  ? new Date(
                      new Date(d.naoContatarAntes).getTime() - new Date(d.naoContatarAntes).getTimezoneOffset() * 60000,
                    )
                      .toISOString()
                      .slice(0, 16)
                  : ""
              }
              onChange={(e) =>
                mudar("naoContatarAntes", e.target.value ? new Date(e.target.value).toISOString() : undefined)
              }
            />
          </label>
          <label>
            Horário combinado
            <input
              maxLength={200}
              value={d.horarioContato ?? ""}
              onChange={(e) => mudar("horarioContato", e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={d.consentimentoContato ?? false}
              onChange={(e) => mudar("consentimentoContato", e.target.checked)}
            />
            Cliente autorizou contato sobre esta demanda (confirmado pela equipe)
          </label>
          <label>
            Observações do atendimento
            <textarea
              aria-label="Observações do atendimento"
              maxLength={2000}
              value={d.observacoes ?? ""}
              onChange={(e) => mudar("observacoes", e.target.value)}
            />
          </label>
          <p>
            Use Documentos para CPF, RG, comprovantes e dados financeiros privados. Esta ficha não autoriza ofertas de
            outras empresas.
          </p>
        </fieldset>
      </EtapasFicha>
      {erro && <p role="alert">{erro}</p>}
      <button className="plat-botao" disabled={ocupado} type="submit">
        {ocupado ? "Processando…" : "Salvar ficha revisada"}
      </button>
      <button className="plat-botao sec" type="button" disabled={ocupado} onClick={cancelar}>
        Cancelar edição
      </button>
    </form>
  );
}

function DossieDaFicha({ empresaId, pessoaId, ficha }: { empresaId: string; pessoaId: string; ficha: Ficha }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof api.crm.fichas.abrirDossie.mutate>> | null>(
    null,
  );
  async function preparar() {
    setOcupado(true);
    setErro("");
    setResultado(null);
    try {
      setResultado(
        await api.crm.fichas.abrirDossie.mutate({ empresaId, pessoaId, id: ficha.id, versao: ficha.versao }),
      );
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="grupo-ajuda">
      <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => void preparar()}>
        {ocupado ? "Conferindo vínculo…" : "Continuar captação no dossiê"}
      </button>
      <p>
        Reutiliza esta ficha e seus arquivos na central de documentos, sem outra leitura por IA. Campos bancários e
        decisões não são copiados.
      </p>
      {erro && <p role="alert">{erro}</p>}
      {resultado && (
        <p role="status">
          {resultado.versaoOrigemDivergente
            ? "A ficha do CRM mudou desde a criação do dossiê. Compare os dados; suas edições não foram sobrescritas. "
            : resultado.criado
              ? "Dossiê criado com dados declarados, aguardando conferência. "
              : "Dossiê existente localizado. "}
          <Link to={`/plataforma/documentos?dossie=${resultado.id}`}>Abrir dossiê documental</Link>
        </p>
      )}
    </div>
  );
}
