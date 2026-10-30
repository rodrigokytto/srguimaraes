import { useId, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  abrirRascunho,
  apagarRascunhos,
  cifrarRascunho,
  guardarRascunho,
  listarRascunhos,
  type Rascunho,
} from "./rascunhos";
import "./pwa.css";

const rotulo = (k: string) =>
  ({
    nome: "Nome do cliente",
    telefone: "Telefone do cliente",
    email: "E-mail do cliente",
    objetivo: "Objetivo (comprar, alugar, vender ou locar)",
    proximaAcao: "Próxima ação",
    prazoAcao: "Prazo da ação (data e horário)",
    observacoes: "Observações",
    captacao: "Imóvel e proprietário",
    orcamentoMax: "Orçamento máximo",
    responsavelId: "Responsável (identificação interna)",
    cidade: "Cidade",
  })[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
function Campos({ dados, mudar }: { dados: Record<string, unknown>; mudar: (d: Record<string, unknown>) => void }) {
  const id = useId();
  return (
    <>
      {Object.entries(dados).map(([k, v]) => {
        if (k.endsWith("Id") || k.startsWith("_")) return null; // Vínculos internos não podem ser alterados offline.
        if (v && typeof v === "object" && !Array.isArray(v))
          return (
            <fieldset key={k}>
              <legend>{rotulo(k)}</legend>
              <Campos dados={v as Record<string, unknown>} mudar={(d) => mudar({ ...dados, [k]: d })} />
            </fieldset>
          );
        if (typeof v === "boolean")
          return (
            <label key={k}>
              <input type="checkbox" checked={v} onChange={(e) => mudar({ ...dados, [k]: e.target.checked })} />
              {rotulo(k)}
            </label>
          );
        return (
          <label key={k} htmlFor={`${id}-${k}`}>
            {rotulo(k)}
            {Array.isArray(v) ? (
              <textarea
                id={`${id}-${k}`}
                maxLength={2000}
                value={v.join("\n")}
                onChange={(e) => mudar({ ...dados, [k]: e.target.value.split("\n").filter(Boolean) })}
              />
            ) : (
              <input
                id={`${id}-${k}`}
                type={typeof v === "number" ? "number" : "text"}
                maxLength={2000}
                value={String(v ?? "")}
                onChange={(e) =>
                  mudar({ ...dados, [k]: typeof v === "number" ? Number(e.target.value) : e.target.value })
                }
              />
            )}
          </label>
        );
      })}
    </>
  );
}
function CampoOffline() {
  const [lista, setLista] = useState(() => {
    try {
      return listarRascunhos();
    } catch {
      return [];
    }
  });
  const [atual, setAtual] = useState<Rascunho | null>(null),
    [dados, setDados] = useState<Record<string, unknown> | null>(null),
    [senha, setSenha] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const bloquear = () => {
    setDados(null);
    setAtual(null);
    setSenha("");
  };
  async function abrir(r: Rascunho) {
    setOcupado(true);
    setAviso("");
    try {
      const d = await abrirRascunho(r, senha, r.contexto);
      if (!d || typeof d !== "object" || Array.isArray(d)) throw Error("Rascunho inválido.");
      setDados(d as Record<string, unknown>);
      setAtual(r);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível abrir.");
    } finally {
      setOcupado(false);
    }
  }
  async function salvar() {
    if (!atual || !dados) return;
    setOcupado(true);
    try {
      guardarRascunho(await cifrarRascunho(atual.contexto, dados, senha));
      setLista(listarRascunhos());
      bloquear();
      setAviso(
        "Alterações protegidas guardadas. Quando houver internet, entre com o mesmo usuário, abra o mesmo formulário e recupere o rascunho para revisar e salvar no CRM.",
      );
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível guardar.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <main className="pwa-offline">
      <h1>Casa Nova · campo sem internet</h1>
      <p>
        Rascunhos preparados neste aparelho. Nenhum dado desta tela é enviado ao servidor. Eles expiram em 24 horas; o
        navegador pode apagar dados locais. Retorne à plataforma assim que tiver conexão.
      </p>
      <a href="/plataforma/captacao">Voltar à captação e conferir conexão</a>
      <section className="pwa-painel">
        <h2>Rascunhos protegidos</h2>
        {!dados ? (
          <>
            <label>
              Senha do rascunho
              <input
                type="password"
                minLength={12}
                autoComplete="off"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
            {lista.length ? (
              lista.map((r, i) => (
                <p key={r.contexto}>
                  <button type="button" disabled={ocupado || senha.length < 12} onClick={() => void abrir(r)}>
                    Abrir rascunho {i + 1} · {new Date(r.criado).toLocaleString("pt-BR")}
                  </button>
                </p>
              ))
            ) : (
              <p>Nenhum rascunho disponível. Prepare-o no formulário enquanto estiver conectado.</p>
            )}
          </>
        ) : (
          <>
            <p>Edite os dados já preparados. Documentos e autorizações serão conferidos online.</p>
            <Campos dados={dados} mudar={setDados} />
            <div className="pwa-acoes">
              <button type="button" disabled={ocupado} onClick={() => void salvar()}>
                Guardar alterações protegidas
              </button>
              <button type="button" disabled={ocupado} onClick={bloquear}>
                Bloquear sem guardar alterações
              </button>
            </div>
          </>
        )}
        <details>
          <summary>Limpar este aparelho</summary>
          <p>Esta ação apaga todos os rascunhos locais, sem alterar fichas salvas no CRM.</p>
          <button
            type="button"
            onClick={() => {
              apagarRascunhos();
              bloquear();
              setLista([]);
              setAviso("Todos os rascunhos locais foram apagados.");
            }}
          >
            Apagar todos os rascunhos deste aparelho
          </button>
        </details>
        <p role="status">{aviso}</p>
      </section>
    </main>
  );
}
createRoot(document.getElementById("campo")!).render(<CampoOffline />);
