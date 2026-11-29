import { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { CamposImportados } from "../lib/importar-ficha";
import DigitalizacaoOffline from "./DigitalizacaoOffline";
import FvsObraOffline from "./FvsObraOffline";
import { useAvisoSaida } from "./ProtecaoSaida";
import {
  abrirRascunho,
  apagarRascunhos,
  cifrarRascunho,
  guardarRascunho,
  lerContextoCadastroOffline,
  listarRascunhos,
  type Rascunho,
} from "./rascunhos";
import "./pwa.css";

const camposComuns = {
  proprietarioNome: "Nome do proprietário",
  cpf: "CPF informado",
  rg: "RG informado",
  estadoCivil: "Estado civil",
  profissao: "Profissão",
  proprietarioTelefone: "Contato do proprietário",
  enderecoProprietario: "Endereço do proprietário",
  bairroProprietario: "Bairro do proprietário",
  referenciaProprietario: "Referência da residência",
  conjugeNome: "Nome do cônjuge",
  conjugeCpf: "CPF do cônjuge",
  conjugeRg: "RG do cônjuge",
  conjugeProfissao: "Profissão do cônjuge",
  conjugeTelefone: "Contato do cônjuge",
  conjugeResidencia: "Residência do cônjuge",
  enderecoPrivado: "Endereço do imóvel",
  bairroImovel: "Bairro do imóvel",
  referenciaImovel: "Referência do imóvel",
  codigoImovel: "Código do imóvel",
  chaves: "Local das chaves",
  dataCaptacao: "Data da captação",
  valorPretendido: "Valor pretendido",
  areaTerreno: "Área do terreno (m²)",
  areaConstruida: "Área construída (m²)",
  descricaoImovel: "Descrição do imóvel",
  propostaTexto: "Proposta e condições",
};
const camposLocacao = {
  energiaUc: "Unidade consumidora Energisa",
  samaeUc: "Unidade consumidora SAMAE",
  condominio: "Valor do condomínio",
  condominioForma: "Forma de cobrança do condomínio",
  iptuAnual: "IPTU anual",
  iptuForma: "Forma de cobrança do IPTU",
  pintura: "Condições de pintura",
  primeiroAluguelPct: "Remuneração do primeiro aluguel (%)",
  administracaoPct: "Administração mensal (%)",
  renovacaoPct: "Renovação contratual (%)",
};
const camposVenda = { comissaoVendaPct: "Comissão de venda (%)" };
const numericos = /^(?:valorPretendido|areaTerreno|areaConstruida|condominio|iptuAnual)$|Pct$/;
const somenteOnline =
  /^(?:matricula|comprovanteResidencia|encargosConfirmados|qualificacaoIntermediadora|textoPrivacidade|financeiro)$|autoriza|consent|assinatura/i;

const rotulo = (k: string) =>
  ({
    nome: "Nome do cliente",
    telefone: "Telefone do cliente",
    email: "E-mail do cliente",
    objetivo: "Objetivo",
    proximaAcao: "Próxima ação",
    prazoAcao: "Prazo da ação",
    observacoes: "Observações",
    captacao: "Imóvel e proprietário",
    orcamentoMax: "Orçamento máximo",
    cidade: "Cidade",
  })[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
function Campos({
  dados,
  mudar,
  modelo,
}: {
  dados: Record<string, unknown>;
  mudar: (d: Record<string, unknown>) => void;
  modelo?: Record<string, string>;
}) {
  const id = useId();
  const nomes = new Set([...Object.keys(modelo ?? {}), ...Object.keys(dados)]);
  if (!modelo && (dados.objetivo === "vender" || dados.objetivo === "locar")) nomes.add("captacao");
  return (
    <div className="pwa-grade-campos">
      {Array.from(nomes, (k) => {
        if (k.endsWith("Id") || k.startsWith("_") || somenteOnline.test(k)) return null;
        const v = dados[k];
        if (k === "captacao")
          return (
            <fieldset key={k} className="pwa-campo-largo">
              <legend>{rotulo(k)}</legend>
              <Campos
                dados={(v ?? {}) as Record<string, unknown>}
                modelo={{ ...camposComuns, ...(dados.objetivo === "locar" ? camposLocacao : camposVenda) }}
                mudar={(d) => mudar({ ...dados, [k]: d })}
              />
            </fieldset>
          );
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
        const numero = typeof v === "number" || (!!modelo && numericos.test(k));
        const opcoes =
          k === "objetivo"
            ? ["comprar", "alugar", "vender", "locar"]
            : k === "etapa"
              ? ["qualificar", "busca", "opcoes", "visita", "proposta", "concluido", "suspenso"]
              : null;
        return (
          <label key={k} htmlFor={`${id}-${k}`}>
            {modelo?.[k] ?? rotulo(k)}
            {opcoes ? (
              <select
                id={`${id}-${k}`}
                value={String(v ?? "")}
                onChange={(e) => mudar({ ...dados, [k]: e.target.value })}
              >
                {opcoes.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : Array.isArray(v) || k === "descricaoImovel" || k === "propostaTexto" ? (
              <textarea
                id={`${id}-${k}`}
                maxLength={k === "descricaoImovel" ? 4000 : 2000}
                value={Array.isArray(v) ? v.join("\n") : String(v ?? "")}
                onChange={(e) =>
                  mudar({
                    ...dados,
                    [k]: Array.isArray(v) ? e.target.value.split("\n").filter(Boolean) : e.target.value,
                  })
                }
              />
            ) : (
              <input
                id={`${id}-${k}`}
                name={k}
                type={
                  numero
                    ? "number"
                    : k === "dataCaptacao"
                      ? "date"
                      : k === "email"
                        ? "email"
                        : /telefone/i.test(k)
                          ? "tel"
                          : "text"
                }
                inputMode={numero ? "decimal" : /cpf/i.test(k) ? "numeric" : undefined}
                min={numero ? 0 : undefined}
                max={numero ? (k.endsWith("Pct") ? 100 : 1e9) : undefined}
                step={numero ? "any" : undefined}
                maxLength={
                  modelo
                    ? /cpf/i.test(k)
                      ? 20
                      : /rg$/i.test(k)
                        ? 30
                        : /endereco|residencia|forma|pintura/i.test(k)
                          ? 500
                          : 200
                    : 2000
                }
                value={String(v ?? "")}
                onChange={(e) =>
                  mudar({
                    ...dados,
                    [k]: numero ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value,
                  })
                }
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
function CampoOffline() {
  const [lista, setLista] = useState<Rascunho[]>([]),
    [contextoNovo, setContextoNovo] = useState<string | null>(null),
    [atual, setAtual] = useState<Rascunho | null>(null),
    [dados, setDados] = useState<Record<string, unknown> | null>(null),
    [senha, setSenha] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [automatico, setAutomatico] = useState(false),
    [ultimo, setUltimo] = useState("");
  const ativo = useRef<Rascunho | null>(null),
    fila = useRef(Promise.resolve()),
    valorAtual = useRef(dados),
    segredo = useRef(senha);
  valorAtual.current = dados;
  segredo.current = senha;
  useEffect(() => {
    Promise.all([listarRascunhos(), lerContextoCadastroOffline()])
      .then(([l, c]) => {
        setLista(l);
        setContextoNovo(c);
      })
      .catch(() => setAviso("Não foi possível abrir o cofre local. Confira o armazenamento disponível no navegador."));
  }, []);
  const serializado = dados ? JSON.stringify(dados) : "",
    pendente = !!dados && serializado !== ultimo;
  useAvisoSaida(pendente);
  const bloquear = () => {
    setAutomatico(false);
    setDados(null);
    setAtual(null);
    ativo.current = null;
    setSenha("");
    setUltimo("");
  };
  async function abrir(r: Rascunho) {
    setOcupado(true);
    setAviso("");
    try {
      const d = await abrirRascunho(r, senha, r.contexto);
      if (!d || typeof d !== "object" || Array.isArray(d)) throw Error("Rascunho inválido.");
      setDados(d as Record<string, unknown>);
      setUltimo(JSON.stringify(d));
      setAtual(r);
      ativo.current = r;
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível abrir.");
    } finally {
      setOcupado(false);
    }
  }
  async function gravar(d: Record<string, unknown>, senha: string) {
    if (!ativo.current) return;
    const r = await cifrarRascunho(ativo.current.contexto, d, senha, ativo.current);
    await guardarRascunho(r);
    ativo.current = r;
    setAtual(r);
    setUltimo(JSON.stringify(d));
    setLista(await listarRascunhos());
    setAviso(
      `Alterações protegidas guardadas às ${new Date(r.criado).toLocaleTimeString("pt-BR")}. Pendente de revisão e gravação no CRM.`,
    );
  }
  const enfileirar = (d: Record<string, unknown>, s: string) => {
    const trabalho = fila.current.then(() => gravar(d, s));
    fila.current = trabalho.catch(() => {});
    return trabalho;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: dados serializados e referências garantem a última revisão na fila.
  useEffect(() => {
    if (!automatico || !pendente || !dados) return;
    const timer = setTimeout(() => {
      if (valorAtual.current)
        void enfileirar(valorAtual.current, segredo.current).catch((e: Error) => {
          setAutomatico(false);
          setAviso(e.message);
        });
    }, 900);
    return () => clearTimeout(timer);
  }, [serializado, automatico, pendente]);
  async function salvar() {
    if (!atual || !dados) return;
    setOcupado(true);
    try {
      await enfileirar(dados, senha);
      bloquear();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível guardar.");
    } finally {
      setOcupado(false);
    }
  }
  async function apagarTodos() {
    if (
      !window.confirm(
        "Apagar todos os rascunhos deste aparelho? Esta ação não altera fichas no CRM e não pode ser desfeita.",
      )
    )
      return;
    setAutomatico(false);
    setOcupado(true);
    try {
      await fila.current;
      await apagarRascunhos();
      bloquear();
      setLista([]);
      setAviso("Todos os rascunhos locais foram apagados.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível apagar.");
    } finally {
      setOcupado(false);
    }
  }
  function novo() {
    if (!contextoNovo) return;
    const d = { nome: "", telefone: "", email: "", _chave: crypto.randomUUID() },
      r: Rascunho = {
        v: 2,
        contexto: contextoNovo,
        id: crypto.randomUUID(),
        revisao: 0,
        criado: Date.now(),
        expira: Date.now() + 86400000,
        salt: "",
        iv: "",
        cifra: "",
      };
    ativo.current = r;
    setAtual(r);
    setDados(d);
    setUltimo("");
    setAviso(
      "Novo atendimento offline. Ele será recuperado pelo usuário que preparou o cadastro neste aplicativo. Revise a empresa e os dados online antes de gravar no CRM.",
    );
  }
  return (
    <main className="pwa-offline">
      <h1>Atendimento em Campo · Modo Offline</h1>
      <p>
        Cofre deste aparelho. Texto cifrado por senha, até 10 rascunhos e validade de 24 horas desde o último
        salvamento. A gravação no CRM ocorre após sua revisão online. Anexos originais e dados bancários são tratados na
        área conectada.
      </p>
      <a href="/plataforma/captacao">Voltar à captação e conferir conexão</a>
      <section className="pwa-painel">
        <h2>Rascunhos protegidos</h2>
        <DigitalizacaoOffline
          key={atual?.id ?? "bloqueado"}
          dados={dados as CamposImportados | null}
          bloqueado={ocupado}
          aplicar={(campos) =>
            setDados((atual) => {
              if (!atual) return atual;
              const { captacao, ...principais } = campos;
              return {
                ...atual,
                ...principais,
                ...(captacao ? { captacao: { ...(atual.captacao as object | undefined), ...captacao } } : {}),
              };
            })
          }
        />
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
            {contextoNovo && (
              <button type="button" disabled={ocupado || senha.length < 12} onClick={novo}>
                Novo interessado sem internet
              </button>
            )}
            {lista.length ? (
              lista.map((r, i) => (
                <p key={r.id}>
                  <button type="button" disabled={ocupado || senha.length < 12} onClick={() => void abrir(r)}>
                    Abrir rascunho {i + 1} · {new Date(r.criado).toLocaleString("pt-BR")}
                  </button>
                </p>
              ))
            ) : (
              <p>
                Nenhum rascunho disponível. Abra o formulário de novo cliente conectado uma vez para preparar novos
                atendimentos offline.
              </p>
            )}
          </>
        ) : (
          <>
            <p>Edite os dados. Autorizações e documentos serão conferidos online.</p>
            <Campos dados={dados} mudar={setDados} />
            <label>
              <input type="checkbox" checked={automatico} onChange={(e) => setAutomatico(e.target.checked)} />
              Ativar proteção automática neste rascunho enquanto esta tela estiver aberta
            </label>
            <div className="pwa-acoes">
              <button type="button" disabled={ocupado} onClick={() => void salvar()}>
                Guardar alterações protegidas
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => {
                  if (!pendente || window.confirm("Bloquear sem guardar as alterações recentes?")) bloquear();
                }}
              >
                Bloquear sem guardar alterações
              </button>
            </div>
          </>
        )}
        <details>
          <summary>Limpar este aparelho</summary>
          <p>Apaga somente os rascunhos locais, após confirmação.</p>
          <button type="button" disabled={ocupado} onClick={() => void apagarTodos()}>
            Apagar todos os rascunhos deste aparelho
          </button>
        </details>
        <p role="status">
          {automatico ? "Proteção automática ativa. " : ""}
          {aviso}
        </p>
      </section>
      <FvsObraOffline />
    </main>
  );
}
createRoot(document.getElementById("campo")!).render(<CampoOffline />);
