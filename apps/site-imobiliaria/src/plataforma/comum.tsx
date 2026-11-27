import { AlertTriangle, Check, ChevronDown, ChevronUp, Copy, MessageCircle, Pencil, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { useAmbiente } from "../lib/ambiente";
import { api, guardarTokenPainel, mensagemErro, type Saidas, SITE } from "../lib/api";

export type Plataforma = Saidas["admin"]["plataforma"];
export type Sugestao = Plataforma["sugestoes"]["listar"][number];

export const dinheiro = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const milhoes = (v: number) =>
  v >= 1_000_000 ? `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : dinheiro(v);
export const numero = (v: number) => v.toLocaleString("pt-BR");

/** Datas chegam do servidor como texto (JSON). */
export function quando(valor: string | Date | null | undefined): string {
  if (!valor) return "—";
  const d = new Date(valor);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "agora";
  if (diff < 3_600_000) return `há ${Math.round(diff / 60_000)} min`;
  if (diff < 86_400_000) return `há ${Math.round(diff / 3_600_000)} h`;
  return (
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
    " " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  );
}

function lerGuardado(chave: string): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** Painéis recolhíveis de uma tela; a escolha fica guardada neste navegador. */
export function usePaineis(tela: string, ids: string[], fechadosIniciais: string[] = []) {
  const chave = `plataforma-paineis-${tela}`;
  const [fechados, setFechados] = useState<Record<string, boolean>>(() => ({
    ...Object.fromEntries(fechadosIniciais.map((id) => [id, true])),
    ...lerGuardado(chave),
  }));
  const gravar = (novo: Record<string, boolean>) => {
    setFechados(novo);
    try {
      localStorage.setItem(chave, JSON.stringify(novo));
    } catch {
      /* navegação privada: vale só nesta visita */
    }
  };
  const todosFechados = ids.every((id) => fechados[id]);
  return {
    aberto: (id: string) => !fechados[id],
    alternar: (id: string) => gravar({ ...fechados, [id]: !fechados[id] }),
    todosFechados,
    alternarTodos: () => gravar(Object.fromEntries(ids.map((id) => [id, !todosFechados]))),
  };
}

export function BotaoTodos({ paineis }: { paineis: ReturnType<typeof usePaineis> }) {
  return (
    <button type="button" className="plat-botao sec" onClick={paineis.alternarTodos}>
      {paineis.todosFechados ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
      {paineis.todosFechados ? "Expandir todos" : "Recolher todos"}
    </button>
  );
}

export function Painel(props: {
  id: string;
  titulo: string;
  sub?: ReactNode;
  paineis: ReturnType<typeof usePaineis>;
  acoes?: ReactNode;
  children: ReactNode;
}) {
  const aberto = props.paineis.aberto(props.id);
  const corpo = `painel-${props.id}`;
  return (
    <section className="plat-painel" aria-labelledby={`${corpo}-titulo`}>
      <div className="plat-painel-topo">
        <div>
          <h2 id={`${corpo}-titulo`}>{props.titulo}</h2>
          {props.sub && <p>{props.sub}</p>}
        </div>
        <div className="plat-acoes">
          {aberto && props.acoes}
          <button
            type="button"
            className="plat-botao sec peq"
            aria-expanded={aberto}
            aria-controls={corpo}
            onClick={() => props.paineis.alternar(props.id)}
          >
            {aberto ? "Recolher" : "Expandir"}
          </button>
        </div>
      </div>
      {aberto && (
        <div className="plat-painel-corpo" id={corpo}>
          {props.children}
        </div>
      )}
    </section>
  );
}

export function Carregando({ texto = "Carregando…" }: { texto?: string }) {
  return (
    <div className="plat-carregando" aria-busy="true">
      <span className="girando" aria-hidden="true" />
      {texto}
    </div>
  );
}

export function Erro({ mensagem, tentar }: { mensagem: string; tentar?: () => void }) {
  const ehSessaoExpirada =
    /sess[aã]o\s*(expirou|encerrada|inv[aá]lida)|entre\s*novamente|token\s*inv[aá]lido|n[aã]o\s*autenticado/i.test(
      mensagem,
    ) || /^UNAUTHORIZED$/i.test(mensagem.trim());
  const ehPermissao = /permiss[aã]o|acesso\s*negado|n[aã]o\s*autorizado|FORBIDDEN/i.test(mensagem);
  const ehTenant = /tenant/i.test(mensagem) && !ehSessaoExpirada;

  let textoExibicao = mensagem;
  if (ehSessaoExpirada) {
    textoExibicao = "Sua sessão expirou. Entre novamente para continuar.";
  } else if (ehPermissao) {
    textoExibicao = `Acesso restrito: seu perfil de usuário não tem permissão para esta operação (${mensagem}).`;
  } else if (ehTenant) {
    textoExibicao = "Tenant da organização não identificado. Verifique os dados e tente novamente.";
  }

  return (
    <div className="plat-erro" role="alert">
      {textoExibicao}{" "}
      {ehSessaoExpirada ? (
        <button
          type="button"
          className="plat-botao sec peq"
          onClick={() => {
            guardarTokenPainel(null);
            window.location.reload();
          }}
        >
          Entrar novamente
        </button>
      ) : (
        tentar && (
          <button type="button" className="plat-botao sec peq" onClick={tentar}>
            Tentar de novo
          </button>
        )
      )}
    </div>
  );
}

const NOME_AGENTE: Record<string, string> = {
  atendente: "Atendente do site",
  redator: "Redator de anúncios",
  avaliador: "Avaliador de preço",
  encomendas: "Corretor de encomendas",
  revisor: "Revisor do acervo",
  compliance: "Guardião PLD/COAF",
  captador: "Captador",
  reativador: "Reativador de clientes",
  posvisita: "Pós-visita",
  confirmador: "Confirmador de visitas",
};

/** Uma sugestão de agente com as ações de aprovar, editar e recusar. */
export function CartaoSugestao({ s, aoDecidir }: { s: Sugestao; aoDecidir: () => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(s.proposta.descricao ?? "");
  const [preco, setPreco] = useState(s.proposta.precoVenda ?? 0);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const decidir = async (decisao: "aprovar" | "recusar") => {
    setEnviando(true);
    setErro(null);
    try {
      await api.imobiliaria.admin.plataforma.sugestoes.decidir.mutate({
        site: SITE,
        id: s.id,
        decisao,
        descricao:
          decisao === "aprovar" && s.tipo === "descricao" && texto !== s.proposta.descricao ? texto : undefined,
        precoVenda: decisao === "aprovar" && s.tipo === "preco" && preco !== s.proposta.precoVenda ? preco : undefined,
      });
      aoDecidir();
    } catch (e) {
      setErro(mensagemErro(e));
      setEnviando(false);
    }
  };

  const abrirWhatsApp = () => {
    if (s.proposta.whatsapp) window.open(s.proposta.whatsapp, "_blank", "noopener");
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(s.proposta.mensagem ?? "");
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <article className="plat-sugestao">
      <div className="plat-sugestao-topo">
        <div>
          <h3>{s.titulo}</h3>
          <p>
            {NOME_AGENTE[s.agente]} · {quando(s.criadoEm)}
            {s.imovelId && (
              <>
                {" · "}
                <Link to={`/plataforma/imoveis/${s.imovelId}`}>abrir {s.imovelCodigo}</Link>
              </>
            )}
          </p>
        </div>
        <span className={`plat-etiqueta ${s.tipo === "alerta" ? "alerta" : s.origem === "ia" ? "" : "neutra"}`}>
          {s.tipo === "alerta" ? "Compliance" : s.origem === "ia" ? "Escrito com IA" : "Regra do sistema"}
        </span>
      </div>
      <p>{s.detalhe}</p>

      {s.tipo === "descricao" && (
        <details>
          <summary>Comparar com o texto usado na análise</summary>
          <p>A aprovação confere a versão atual do imóvel e bloqueia sugestões desatualizadas.</p>
          <h4>Texto na análise</h4>
          <div className="texto-proposto">
            {s.proposta.anterior ??
              "Esta sugestão antiga não tem o texto de origem registrado. Gere uma nova análise para comparar."}
          </div>
          <h4>Texto proposto</h4>
          <div className="texto-proposto">{texto}</div>
        </details>
      )}
      {s.tipo === "descricao" &&
        (editando ? (
          <textarea
            aria-label="Descrição do anúncio"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={6000}
          />
        ) : (
          <div className="texto-proposto">{texto}</div>
        ))}
      {s.tipo === "preco" && (
        <div className="acoes">
          <span>
            Preço atual <strong className="num">{dinheiro(s.proposta.precoAtual ?? 0)}</strong> → sugerido
          </span>
          <label className="so-leitor" htmlFor={`preco-${s.id}`}>
            Novo preço
          </label>
          <input
            id={`preco-${s.id}`}
            type="number"
            min={1000}
            step={5000}
            value={preco}
            onChange={(e) => setPreco(Number(e.target.value))}
          />
          <strong className="num">{dinheiro(preco || 0)}</strong>
        </div>
      )}
      {(s.tipo === "responder" || s.tipo === "encomenda" || s.tipo === "tarefa" || s.tipo === "alerta") &&
        s.proposta.mensagem && <pre>{s.proposta.mensagem}</pre>}
      {s.proposta.fundamento && (
        <p>
          <strong>Base legal:</strong> {s.proposta.fundamento}
        </p>
      )}

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <div className="acoes">
        {(s.tipo === "responder" || s.tipo === "encomenda") && (
          <button type="button" className="plat-botao peq" disabled={enviando} onClick={abrirWhatsApp}>
            <MessageCircle aria-hidden="true" /> Abrir texto no WhatsApp
          </button>
        )}
        {(s.tipo === "responder" || s.tipo === "encomenda" || s.tipo === "tarefa") && (
          <button type="button" className="plat-botao sec peq" disabled={enviando} onClick={() => decidir("aprovar")}>
            {s.tipo === "tarefa" ? "Concluir revisão da lista" : "Aprovar somente o texto"}
          </button>
        )}
        {s.tipo === "tarefa" && (
          <button type="button" className="plat-botao peq" disabled={enviando} onClick={copiar}>
            <Copy aria-hidden="true" /> {copiado ? "Lista copiada" : "Copiar lista"}
          </button>
        )}
        {(s.tipo === "descricao" || s.tipo === "preco") && (
          <button type="button" className="plat-botao peq" disabled={enviando} onClick={() => decidir("aprovar")}>
            <Check aria-hidden="true" /> {s.tipo === "descricao" ? "Aprovar texto no site" : "Aprovar novo preço"}
          </button>
        )}
        {s.tipo === "descricao" && (
          <button
            type="button"
            className="plat-botao sec peq"
            disabled={enviando}
            onClick={() => setEditando(!editando)}
          >
            <Pencil aria-hidden="true" /> {editando ? "Ver texto" : "Editar"}
          </button>
        )}
        {s.tipo === "alerta" && (
          <button type="button" className="plat-botao peq" disabled={enviando} onClick={() => decidir("aprovar")}>
            <Check aria-hidden="true" /> {s.leadId ? "Registrar: vou comunicar ao COAF" : "Feito"}
          </button>
        )}
        <button type="button" className="plat-botao sec peq" disabled={enviando} onClick={() => decidir("recusar")}>
          <X aria-hidden="true" />{" "}
          {s.tipo === "alerta" ? (s.leadId ? "Analisado: sem indício" : "Não se aplica") : "Recusar"}
        </button>
      </div>
    </article>
  );
}

export function AvisoTeste() {
  const ambiente = useAmbiente();
  // Em produção com banco Postgres, não exibe aviso amarelo de teste
  if (!ambiente || ambiente.armazenamento.imobiliaria === "postgres") {
    return null;
  }
  return (
    <div className="plat-aviso-topo" role="note">
      <AlertTriangle aria-hidden="true" />
      <span>
        {ambiente.armazenamento.imobiliaria === "arquivo"
          ? "Piloto com estado salvo em arquivo. A recuperação depende da última gravação bem-sucedida."
          : "Piloto temporário: os registros da imobiliária se perdem ao reiniciar. Não use para operação definitiva."}
      </span>
    </div>
  );
}
