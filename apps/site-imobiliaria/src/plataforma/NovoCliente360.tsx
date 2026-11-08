import { type FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import type { ColetaDocumento as DadosColeta, DocumentoParaFicha } from "../lib/coleta-documento";
import { extrairCadastroDocumento, lerArquivoFicha } from "../lib/importar-ficha";
import { useCarregar } from "../lib/marca";
import { useArquivoPendente } from "../lib/use-arquivo-pendente";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import RascunhoProtegido from "../pwa/RascunhoProtegido";
import ColetaDocumento from "./ColetaDocumento";
import { Carregando, Erro } from "./comum";
import "./cliente360.css";
export default function NovoCliente360({
  destinoCaptacao = false,
  aoClienteCriado,
  empresaInicial,
  modo = "completo",
}: {
  destinoCaptacao?: boolean;
  empresaInicial?: string;
  modo?: "essencial" | "completo";
  aoClienteCriado?: (pessoaId: string, documento: DocumentoParaFicha | null) => void;
} = {}) {
  const [abrir, setAbrir] = useState(false);
  const [inicio, setInicio] = useState<"dados" | "documento">("dados");
  const [pendente, setPendente] = useState(false);
  return (
    <section className="grupo-cartao c360-novo-cliente">
      <button
        type="button"
        className="plat-botao"
        aria-expanded={abrir}
        onClick={() => {
          if (!abrir || !pendente || window.confirm("Fechar cadastro sem guardar as alterações?")) {
            setInicio("dados");
            setAbrir(!abrir);
            setPendente(false);
          }
        }}
      >
        {abrir ? "Fechar cadastro" : "Cadastrar cliente / interessado"}
      </button>
      {!abrir && (
        <button
          type="button"
          className="plat-botao"
          onClick={() => {
            setInicio("documento");
            setAbrir(true);
          }}
        >
          Começar digitalizando documento
        </button>
      )}
      {abrir && (
        <Formulario
          destinoCaptacao={destinoCaptacao}
          aoClienteCriado={aoClienteCriado}
          aoMudarPendencia={setPendente}
          empresaInicial={empresaInicial}
          modo={modo}
          inicio={inicio}
        />
      )}
    </section>
  );
}
function Formulario({
  destinoCaptacao,
  aoMudarPendencia,
  aoClienteCriado,
  empresaInicial,
  modo,
  inicio,
}: {
  inicio: "dados" | "documento";
  destinoCaptacao: boolean;
  aoMudarPendencia: (pendente: boolean) => void;
  empresaInicial?: string;
  modo: "essencial" | "completo";
  aoClienteCriado?: (pessoaId: string, documento: DocumentoParaFicha | null) => void;
}) {
  const salvo = useRef(false);
  const documento = useRef<HTMLDetailsElement>(null);
  const nome = useRef<HTMLInputElement>(null);
  const [documentoAberto, setDocumentoAberto] = useState(inicio === "documento" || modo === "completo");
  function irParaDocumento() {
    setDocumentoAberto(true);
    if (documento.current) documento.current.open = true;
    documento.current?.scrollIntoView({ block: "start" });
    documento.current?.querySelector("summary")?.focus({ preventScroll: true });
  }
  function irParaDados() {
    nome.current?.focus();
    nome.current?.scrollIntoView({ block: "center" });
  }
  const [documentoLido, setDocumentoLido] = useState<DocumentoParaFicha | null>(null);
  useArquivoPendente(!!documentoLido);
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []),
    ir = useNavigate();
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const [chave, setChave] = useState<string>(() => crypto.randomUUID());
  const [contato, setContato] = useState(false);
  const [cadastro, setCadastro] = useState({ nome: "", telefone: "", email: "" }),
    [sugerido, setSugerido] = useState<ReturnType<typeof extrairCadastroDocumento> | null>(null),
    [leitura, setLeitura] = useState("");
  const paginas = useRef(new Map<File, { texto: string; documento: DocumentoParaFicha }>());
  const controleLeitura = useRef<AbortController | null>(null);
  async function digitalizar(arquivo: File, coleta: DadosColeta, leitura?: File, adicionar = false) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      controleLeitura.current = new AbortController();
      const trecho = await lerArquivoFicha(leitura ?? arquivo, setLeitura, controleLeitura.current.signal);
      if (!adicionar && !leitura) paginas.current.clear();
      paginas.current.set(arquivo, { texto: trecho, documento: { arquivo, coleta } });
      const texto = Array.from(paginas.current.values(), (p) => p.texto).join("\n\n");
      const originais = Array.from(paginas.current.values(), (p) => p.documento);
      setSugerido(extrairCadastroDocumento(texto));
      setDocumentoLido({ ...originais[0]!, adicionais: originais.slice(1) });
      setLeitura("Leitura concluída. Confira os dados antes de aplicar.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ler o documento.");
      if (controleLeitura.current?.signal.aborted) throw e;
    } finally {
      controleLeitura.current = null;
      setOcupado(false);
    }
  }

  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const empresas = r.dados;
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const f = new FormData(e.currentTarget);
    const empresa = empresas.find((e) => e.id === f.get("empresa"));
    if (!empresa) return;
    setOcupado(true);
    setErro("");
    try {
      const telefone = String(f.get("telefone") ?? "").trim(),
        email = String(f.get("email") ?? "").trim();
      const c = await api.pessoas.clientes.identificar.mutate({
        empresaId: empresa.id,
        empresaTipo:
          empresa.origem === "imobiliaria" ? "imobiliaria" : empresa.origem === "construtora" ? "construtora" : "otica",
        empresaNome: empresa.nome,
        sistema: "crm_casanova",
        idExterno: chave,
        nome: String(f.get("nome") ?? ""),
        telefones: telefone ? [telefone] : [],
        emails: email ? [email] : [],
        vinculos: ["cliente"],
        consentimentos: f.get("contato")
          ? [{ finalidade: "atendimento", situacao: "concedido", canal: "cadastro_equipe", baseLegal: "consentimento" }]
          : [],
      });
      salvo.current = true;
      aoClienteCriado?.(c.pessoaId, documentoLido);
      ir(destinoCaptacao ? `/plataforma/captacao?cliente=${c.pessoaId}` : `/plataforma/cliente-360/${c.pessoaId}`);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <form className="c360-ficha-editor" onSubmit={salvar}>
      <h3>Novo cliente ou interessado</h3>
      <p>Comece pelo documento ou pelos dados. Você pode alternar sem apagar o que já preencheu.</p>
      <nav className="c360-fluxo-livre" aria-label="Atalhos do cadastro">
        <button type="button" onClick={irParaDocumento}>
          Digitalizar documento
        </button>
        <button type="button" onClick={irParaDados} disabled={ocupado}>
          Revisar dados do cliente
        </button>
      </nav>
      <ProtecaoSaida pendente={!!documentoLido} salvo={salvo} />
      <RascunhoProtegido
        identificador="novo-cliente"
        salvo={salvo}
        aoMudarPendencia={(p) => aoMudarPendencia(p || !!documentoLido)}
        dados={{ ...cadastro, _chave: chave }}
        aoRecuperar={(d) => {
          const r = d as Record<string, unknown>;
          if (documentoLido && r._chave !== chave) {
            if (
              !window.confirm(
                "Este rascunho é de outro atendimento. Remover os originais atuais da memória antes de recuperar? Eles não estão guardados no cofre.",
              )
            )
              throw Error("Recuperação cancelada. Os originais atuais foram mantidos na tela.");
            setDocumentoLido(null);
            paginas.current.clear();
            setSugerido(null);
          }
          setContato(false);
          if (typeof r._chave === "string" && /^[a-f0-9-]{36}$/i.test(r._chave)) setChave(r._chave);
          setCadastro({
            nome: typeof r.nome === "string" ? r.nome.slice(0, 200) : "",
            telefone: typeof r.telefone === "string" ? r.telefone.slice(0, 30) : "",
            email: typeof r.email === "string" ? r.email.slice(0, 254) : "",
          });
        }}
      />
      {ocupado && controleLeitura.current && (
        <button type="button" onClick={() => controleLeitura.current?.abort()}>
          Cancelar leitura
        </button>
      )}
      {documentoLido && (
        <p>
          {1 + (documentoLido.adicionais?.length ?? 0)} original(is) preparado(s) na memória. Serão oferecidos para
          anexar à ficha após o cadastro.
        </p>
      )}
      <details ref={documento} open={documentoAberto} onToggle={(e) => setDocumentoAberto(e.currentTarget.open)}>
        <summary>Preencher com documento (opcional)</summary>
        <fieldset disabled={ocupado}>
          <legend>Digitalizar dados do cliente</legend>
          <ColetaDocumento
            key={chave}
            ocupado={ocupado}
            leituraEmLote
            rotuloCamera="Fotografar identificação do cliente"
            rotuloArquivo="Importar documento do cliente"
            aoSelecionar={digitalizar}
          />
          <p role="status">{leitura}</p>
          {sugerido && (
            <section aria-label="Cadastro sugerido pelo documento">
              <h4>Conferir dados reconhecidos</h4>
              <dl>
                {Object.entries(sugerido).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {Object.keys(sugerido).length ? (
                <button
                  type="button"
                  onClick={() => {
                    setCadastro((c) => ({ ...c, ...sugerido }));
                    setSugerido(null);
                    irParaDados();
                  }}
                >
                  Aplicar dados conferidos do cliente
                </button>
              ) : (
                <p>Não foram encontrados rótulos suficientes. Digite os dados abaixo.</p>
              )}
            </section>
          )}
          <p>
            O documento é lido no aparelho. A leitura não confirma identidade nem autorização de contato e não arquiva o
            original neste passo.
          </p>
        </fieldset>
      </details>
      <fieldset disabled={ocupado}>
        <legend>Dados para começar o atendimento</legend>
        <label>
          Empresa
          <select name="empresa" required defaultValue={empresaInicial}>
            {empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nome do cliente
          <input
            ref={nome}
            name="nome"
            minLength={2}
            maxLength={200}
            required
            autoComplete="name"
            value={cadastro.nome}
            onChange={(e) => setCadastro((c) => ({ ...c, nome: e.target.value }))}
          />
        </label>
        <label>
          Telefone do cliente
          <input
            name="telefone"
            maxLength={30}
            type="tel"
            autoComplete="tel"
            value={cadastro.telefone}
            onChange={(e) => setCadastro((c) => ({ ...c, telefone: e.target.value }))}
          />
        </label>
        <label>
          E-mail do cliente
          <input
            name="email"
            maxLength={254}
            type="email"
            autoComplete="email"
            value={cadastro.email}
            onChange={(e) => setCadastro((c) => ({ ...c, email: e.target.value }))}
          />
        </label>
        <label>
          <input type="checkbox" name="contato" checked={contato} onChange={(e) => setContato(e.target.checked)} />
          Cliente autorizou contato para este atendimento, confirmado pela equipe
        </label>
      </fieldset>
      <p>
        Dados iguais podem indicar duplicidade e passam pelas regras de revisão do Cliente 360. Este cadastro não
        autoriza ofertas entre empresas.
      </p>
      {erro && <p role="alert">{erro}</p>}
      <button className="plat-botao" type="submit" disabled={ocupado}>
        {ocupado ? "Salvando…" : "Salvar cliente e abrir ficha 360"}
      </button>
    </form>
  );
}
