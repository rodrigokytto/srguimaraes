import { type FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import type { ColetaDocumento as DadosColeta, DocumentoParaFicha } from "../lib/coleta-documento";
import { extrairPreviaCadastro, lerArquivoFicha } from "../lib/importar-ficha";
import { useCarregar } from "../lib/marca";
import { useArquivoPendente } from "../lib/use-arquivo-pendente";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import RascunhoProtegido from "../pwa/RascunhoProtegido";
import RevisaoImportacao from "../pwa/RevisaoImportacao";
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
  const [pendente, setPendente] = useState(false);
  return (
    <section className="grupo-cartao">
      <button
        type="button"
        className="plat-botao"
        aria-expanded={abrir}
        onClick={() => {
          if (!abrir || !pendente || window.confirm("Fechar cadastro sem guardar as alterações?")) {
            setAbrir(!abrir);
            setPendente(false);
          }
        }}
      >
        {abrir ? "Fechar cadastro" : "Cadastrar cliente / interessado"}
      </button>
      {abrir && (
        <Formulario
          destinoCaptacao={destinoCaptacao}
          aoClienteCriado={aoClienteCriado}
          aoMudarPendencia={setPendente}
          empresaInicial={empresaInicial}
          modo={modo}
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
}: {
  destinoCaptacao: boolean;
  aoMudarPendencia: (pendente: boolean) => void;
  empresaInicial?: string;
  modo: "essencial" | "completo";
  aoClienteCriado?: (pessoaId: string, documento: DocumentoParaFicha | null) => void;
}) {
  const salvo = useRef(false);
  const [documentoLido, setDocumentoLido] = useState<DocumentoParaFicha | null>(null);
  useArquivoPendente(!!documentoLido);
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []),
    ir = useNavigate();
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const [chave, setChave] = useState<string>(() => crypto.randomUUID());
  const [empresaRascunho, setEmpresaRascunho] = useState<string | null>(null);
  const [contato, setContato] = useState(false);
  const [cadastro, setCadastro] = useState({ nome: "", telefone: "", email: "" }),
    [sugerido, setSugerido] = useState<ReturnType<typeof extrairPreviaCadastro> | null>(null),
    [leitura, setLeitura] = useState("");
  const paginas = useRef(new Map<File, { texto: string; documento: DocumentoParaFicha }>());
  const controleLeitura = useRef<AbortController | null>(null);
  useEffect(() => () => controleLeitura.current?.abort(), []);
  async function digitalizar(arquivo: File, coleta: DadosColeta, leitura?: File, adicionar = false) {
    if (ocupado || controleLeitura.current) return;
    const controle = new AbortController();
    controleLeitura.current = controle;
    setOcupado(true);
    setErro("");
    setLeitura("Preparando documento…");
    try {
      const trecho = await lerArquivoFicha(leitura ?? arquivo, setLeitura, controle.signal);
      if (controle.signal.aborted) return;
      const novasPaginas = new Map(adicionar || leitura ? paginas.current : []);
      novasPaginas.set(arquivo, { texto: trecho, documento: { arquivo, coleta } });
      const texto = Array.from(novasPaginas.values(), (p) => p.texto).join("\n\n");
      const originais = Array.from(novasPaginas.values(), (p) => p.documento);
      setSugerido(extrairPreviaCadastro(texto));
      paginas.current = novasPaginas;
      setDocumentoLido({ ...originais[0]!, adicionais: originais.slice(1) });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ler o documento.");
      setLeitura("");
      if (controle.signal.aborted) throw e;
    } finally {
      controleLeitura.current = null;
      setOcupado(false);
    }
  }

  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const empresas = r.dados;
  const empresaPadrao = empresas.find((e) => e.id === empresaInicial)?.id ?? empresas[0]?.id ?? "";
  const empresaSelecionada = empresaRascunho ?? empresaPadrao;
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
        sistema: "crm_guimaraes",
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
      <ProtecaoSaida pendente={!!documentoLido} salvo={salvo} />
      <RascunhoProtegido
        identificador="novo-cliente"
        salvo={salvo}
        aoMudarPendencia={(p) => aoMudarPendencia(p || !!documentoLido)}
        dados={{ ...cadastro, empresaId: empresaSelecionada, _chave: chave }}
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
          setEmpresaRascunho(empresas.find((e) => e.id === r.empresaId)?.id ?? "");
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
      <details open={modo === "completo"}>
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
            <RevisaoImportacao
              previa={sugerido}
              atual={cadastro}
              rotulo="Cadastro sugerido pelo documento"
              acao="Aplicar dados conferidos do cliente"
              aplicar={({ nome, telefone, email }) => {
                setCadastro((c) => ({
                  nome: nome ?? c.nome,
                  telefone: telefone ?? c.telefone,
                  email: email ?? c.email,
                }));
                setSugerido(null);
              }}
              descartar={() => setSugerido(null)}
            />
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
          <select
            name="empresa"
            required
            value={empresaSelecionada}
            onChange={(e) => setEmpresaRascunho(e.target.value)}
          >
            <option value="" disabled>
              Selecione a empresa
            </option>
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
