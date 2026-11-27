/**
 * Peças do menu lateral modular: seletor de módulo, domínios recolhíveis, Início (Hoje, busca e favoritos),
 * Recentes e card do usuário. Tudo é desenhado a partir de navigation.config.ts, via navegacao.ts.
 */
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  KeyRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Star,
  X,
} from "lucide-react";
import {
  type KeyboardEvent as EventoTeclado,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { type Perfil, ROTULO_PERFIL } from "../lib/perfis";
import {
  buscarTelas,
  caminhoCompleto,
  DOMINIO_OUTROS,
  type DominioMontado,
  dominioDaSecao,
  type MenuMontado,
  type ModuloMontado,
  moduloDoDominio,
} from "./navegacao";
import type { NavSection } from "./navigation.config";

export type Selos = Partial<Record<NonNullable<NavSection["selo"]>, number>>;

/** Leitura e gravação no navegador sem quebrar quando o armazenamento estiver bloqueado. */
export function lerGuardado<T>(chave: string, padrao: T): T {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto === null ? padrao : (JSON.parse(bruto) as T);
  } catch {
    return padrao;
  }
}
export function gravarGuardado(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem armazenamento: vale nesta visita */
  }
}

const somaSelos = (secoes: NavSection[], selos: Selos) =>
  secoes.reduce((t, s) => t + ((s.selo && selos[s.selo]) || 0), 0);
const secoesDo = (m: ModuloMontado) => m.dominios.flatMap((d) => d.secoes);

export function ItemMenu({
  secao,
  recolhido,
  selos,
  atual,
}: {
  secao: NavSection;
  recolhido: boolean;
  selos: Selos;
  /** Seção que o endereço atual acende (inclui sub-rotas e caminhos antigos, como /leiloes). */
  atual: string | undefined;
}) {
  const Icone = secao.icon;
  const selo = secao.selo ? selos[secao.selo] : undefined;
  const ativo = atual === secao.label;
  return (
    <Link
      to={caminhoCompleto(secao)}
      className={ativo ? "ativo" : ""}
      aria-current={ativo ? "page" : undefined}
      title={recolhido ? secao.label : undefined}
    >
      <Icone aria-hidden="true" />
      <span className="rotulo">{secao.label}</span>
      {!!selo && (
        <span className={`plat-selo ${secao.selo === "pedidos" ? "verde" : ""}`}>
          <span className="so-leitor">, </span>
          {selo}
          <span className="so-leitor">{secao.selo === "pedidos" ? " novos" : " pendentes"}</span>
        </span>
      )}
    </Link>
  );
}

export function SeletorModulo({
  menu,
  ativo,
  selos,
  aoEscolher,
}: {
  menu: MenuMontado;
  ativo: ModuloMontado | undefined;
  selos: Selos;
  aoEscolher: (m: ModuloMontado) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const idLista = useId();
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    caixa.current?.querySelector<HTMLButtonElement>('[aria-current="true"], li button')?.focus();
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);
  if (!ativo) return null;
  const Icone = ativo.icon;
  const avisoFora = menu.modulos.some((m) => m.label !== ativo.label && somaSelos(secoesDo(m), selos) > 0);
  const teclado = (e: EventoTeclado<HTMLDivElement>) => {
    if (e.key === "Escape" && aberto) {
      e.stopPropagation();
      setAberto(false);
      botao.current?.focus();
    }
    if (!aberto || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const itens = [...(caixa.current?.querySelectorAll<HTMLButtonElement>("li button") ?? [])];
    const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = e.key === "ArrowDown" ? (atual + 1) % itens.length : (atual - 1 + itens.length) % itens.length;
    itens[proximo]?.focus();
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: o teclado é tratado no contêiner do seletor
    <div className="plat-modulo" ref={caixa} onKeyDown={teclado}>
      <button
        type="button"
        ref={botao}
        className="plat-modulo-cartao"
        aria-expanded={aberto}
        aria-controls={idLista}
        aria-label={`Módulo: ${ativo.label}. Trocar de módulo`}
        title={ativo.label}
        onClick={() => setAberto(!aberto)}
      >
        <span className="plat-modulo-icone">
          <Icone aria-hidden="true" />
        </span>
        <span className="plat-modulo-texto">
          <small>Módulo</small>
          <strong>{ativo.label}</strong>
        </span>
        {avisoFora && <span className="plat-modulo-aviso" title="Há avisos em outro módulo" />}
        <ChevronDown aria-hidden="true" className="plat-modulo-seta" />
      </button>
      {aberto && (
        <ul id={idLista} className="plat-modulo-lista" aria-label="Módulos">
          {menu.modulos.map((m) => {
            const I = m.icon;
            const total = somaSelos(secoesDo(m), selos);
            const atual = m.label === ativo.label;
            return (
              <li key={m.label}>
                <button
                  type="button"
                  aria-label={m.label}
                  aria-current={atual ? "true" : undefined}
                  onClick={() => {
                    setAberto(false);
                    aoEscolher(m);
                  }}
                >
                  <I aria-hidden="true" />
                  <span className="rotulo">{m.label}</span>
                  {!!total && (
                    <span className="plat-selo">
                      <span className="so-leitor">, </span>
                      {total}
                      <span className="so-leitor"> avisos</span>
                    </span>
                  )}
                  {atual && <Check aria-hidden="true" className="plat-modulo-marca" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Dominio({
  dominio,
  fechado,
  aoAlternar,
  recolhido,
  selos,
  atual,
}: {
  dominio: DominioMontado;
  fechado: boolean;
  aoAlternar: () => void;
  recolhido: boolean;
  selos: Selos;
  atual: string | undefined;
}) {
  const id = useId();
  // Com o menu recolhido só os ícones aparecem, sempre todos.
  const mostrar = recolhido || !fechado;
  return (
    <div className={`plat-dominio ${dominio.label === DOMINIO_OUTROS ? "outros" : ""}`}>
      <button
        type="button"
        className="plat-dominio-titulo"
        aria-expanded={!fechado}
        aria-controls={id}
        onClick={aoAlternar}
      >
        <span>{dominio.label}</span>
        {fechado ? <ChevronRight aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </button>
      {mostrar && (
        <div id={id} className="plat-dominio-itens">
          {dominio.secoes.map((s) => (
            <ItemMenu key={s.label} secao={s} recolhido={recolhido} selos={selos} atual={atual} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Recentes({
  secoes,
  recolhido,
  selos,
  atual,
}: {
  secoes: NavSection[];
  recolhido: boolean;
  selos: Selos;
  atual: string | undefined;
}) {
  if (!secoes.length || recolhido) return null;
  return (
    <div className="plat-recentes">
      <div className="plat-bloco-titulo">Recentes</div>
      {secoes.map((s) => (
        <ItemMenu key={s.label} secao={s} recolhido={recolhido} selos={selos} atual={atual} />
      ))}
    </div>
  );
}

export type SessaoUsuario = { nome: string; perfil: Perfil } | null;

export function CartaoUsuario({
  usuario,
  recolhido,
  sobreposto = false,
  rodape,
  aoAlternarMenu,
  aoSair,
}: {
  usuario: SessaoUsuario;
  recolhido: boolean;
  sobreposto?: boolean;
  rodape?: ReactNode;
  aoAlternarMenu: () => void;
  aoSair: () => void;
}) {
  const iniciais = (usuario?.nome ?? "Equipe")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div className="plat-usuario">
      <div className="plat-usuario-cartao" title={recolhido ? usuario?.nome : undefined}>
        <span className="plat-usuario-avatar" aria-hidden="true">
          {iniciais}
        </span>
        <span className="plat-usuario-texto">
          <strong>{usuario?.nome ?? "Equipe"}</strong>
          <small>{usuario ? ROTULO_PERFIL[usuario.perfil] : "Sessão da plataforma"}</small>
        </span>
      </div>
      {usuario &&
        (usuario.nome.toLowerCase().includes("gamas") ||
          ["gerente", "corretor", "vendedor", "cliente"].includes(usuario.perfil)) &&
        !recolhido && (
          <div
            style={{
              padding: "6px 10px",
              background: "rgba(198, 161, 91, 0.12)",
              border: "1px solid rgba(198, 161, 91, 0.3)",
              borderRadius: "6px",
              margin: "4px 8px 8px 8px",
              fontSize: "11px",
              color: "#C6A15B",
            }}
          >
            <div style={{ fontWeight: "700", marginBottom: "4px" }}>Perfis Concedidos (4 em 1):</div>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {(["gerente", "corretor", "vendedor", "cliente"] as const).map((p) => {
                const ativo = usuario.perfil === p;
                return (
                  <span
                    key={p}
                    style={{
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: ativo ? "#C6A15B" : "rgba(255,255,255,0.1)",
                      color: ativo ? "#121212" : "#ffffff",
                      fontWeight: ativo ? "800" : "500",
                      fontSize: "10px",
                    }}
                  >
                    {ROTULO_PERFIL[p]}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      <Link to="/plataforma/usuarios#minha-senha" title={recolhido ? "Alterar minha senha" : undefined}>
        <KeyRound aria-hidden="true" />
        <span className="rotulo">Alterar minha senha</span>
      </Link>
      <a href="/" target="_blank" rel="noreferrer" title={recolhido ? "Ver o site" : undefined}>
        <ExternalLink aria-hidden="true" />
        <span className="rotulo">Ver o site</span>
      </a>
      <button
        type="button"
        className="plat-item"
        onClick={aoAlternarMenu}
        aria-label={sobreposto ? "Fechar menu" : recolhido ? "Expandir menu" : "Recolher menu"}
      >
        {recolhido ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        <span className="rotulo">{sobreposto ? "Fechar menu" : "Recolher menu"}</span>
      </button>
      <button type="button" className="plat-item" onClick={aoSair} aria-label="Sair">
        <LogOut aria-hidden="true" />
        <span className="rotulo">Sair</span>
      </button>
      {rodape}
    </div>
  );
}

export function BotaoBusca({ recolhido, aoAbrir }: { recolhido: boolean; aoAbrir: () => void }) {
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button
      type="button"
      className="plat-item plat-busca-botao"
      aria-label="Buscar telas"
      onClick={aoAbrir}
      aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
      title={recolhido ? "Buscar telas" : undefined}
    >
      <Search aria-hidden="true" />
      <span className="rotulo">Buscar telas</span>
      <kbd className="rotulo-atalho">{mac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  );
}

/** Busca global (⌘K / Ctrl+K): procura entre as telas que o usuário pode abrir, em qualquer módulo. */
export function BuscaTelas({
  menu,
  aberta,
  favoritos,
  aoFechar,
  aoIr,
  aoAlternarFavorito,
}: {
  menu: MenuMontado;
  aberta: boolean;
  favoritos: string[];
  aoFechar: () => void;
  aoIr: (s: NavSection) => void;
  aoAlternarFavorito: (label: string) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [termo, setTermo] = useState("");
  const [indice, setIndice] = useState(0);
  const idLista = useId();
  const resultado = useMemo(() => buscarTelas(menu, termo), [menu, termo]);
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberta && !d.open) {
      setTermo("");
      setIndice(0);
      d.showModal();
      campo.current?.focus();
    } else if (!aberta && d.open) d.close();
  }, [aberta]);
  const teclado = (e: EventoTeclado<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = resultado.length || 1;
      setIndice((i) => (e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const s = resultado[indice];
      if (s) aoIr(s);
    }
  };
  return (
    <dialog ref={dialogo} className="plat-busca" aria-label="Buscar telas" onClose={aoFechar}>
      <div className="plat-busca-campo">
        <Search aria-hidden="true" />
        <input
          ref={campo}
          type="search"
          aria-controls={idLista}
          aria-label="Nome da tela, domínio ou módulo"
          placeholder="Ir para… (nome da tela, domínio ou módulo)"
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value);
            setIndice(0);
          }}
          onKeyDown={teclado}
        />
        <button type="button" className="plat-busca-fechar" aria-label="Fechar busca de telas" onClick={aoFechar}>
          <X aria-hidden="true" />
          <span>Fechar</span>
        </button>
      </div>
      <ul id={idLista} aria-label="Telas encontradas" className="plat-busca-lista">
        {resultado.map((s, i) => {
          const Icone = s.icon;
          const d = dominioDaSecao(s.label);
          const fav = favoritos.includes(s.label);
          return (
            <li key={s.label} className={i === indice ? "selecionado" : ""} onMouseMove={() => setIndice(i)}>
              <button
                type="button"
                className="plat-busca-ir"
                aria-current={i === indice ? "true" : undefined}
                onClick={() => aoIr(s)}
              >
                <Icone aria-hidden="true" />
                <span className="rotulo">{s.label}</span>
                <small>{d ? `${moduloDoDominio(d)} › ${d}` : "Início"}</small>
              </button>
              <button
                type="button"
                className={`plat-busca-favorito ${fav ? "ligado" : ""}`}
                aria-pressed={fav}
                aria-label={fav ? `Tirar ${s.label} dos favoritos` : `Fixar ${s.label} nos favoritos`}
                onClick={() => {
                  aoAlternarFavorito(s.label);
                  // Volta para o campo: Enter continua abrindo a tela escolhida.
                  campo.current?.focus();
                }}
              >
                <Star aria-hidden="true" />
              </button>
            </li>
          );
        })}
        {!resultado.length && <li className="plat-busca-vazio">Nenhuma tela com esse nome.</li>}
      </ul>
      <p className="plat-busca-dica">
        Enter abre · ↑↓ escolhe · estrela fixa a tela nos favoritos, que aparecem em qualquer módulo
      </p>
    </dialog>
  );
}
