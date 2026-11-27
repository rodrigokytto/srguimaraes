import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Coins,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  FileInput,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plus,
  PlusCircle,
  RefreshCw,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ProvedorAmbiente } from "../lib/ambiente";
import { entrarNoPainel, guardarTokenPainel, lerTokenPainel } from "../lib/api";
import { useSite } from "../lib/marca";
import { entrarComPasskey, passkeysDisponiveis } from "../lib/passkeys";
import { useSeo } from "../lib/seo";
import { useSessaoPainel } from "../lib/useSessaoPainel";

export function Painel() {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const [logado, setLogado] = useSessaoPainel();
  const navegar = useNavigate();
  const local = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const conteudo = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!local.pathname.startsWith("/painel")) return;
    setMenuAberto(false);
    conteudo.current?.focus();
    if (logado) {
      const token = lerTokenPainel();
      if (token) {
        fetch("/painel/sessao", { headers: { authorization: `Bearer ${token}` } })
          .then((r) => r.json())
          .then((d) => {
            if (d?.usuario?.perfil === "keyuser_resolve") {
              window.location.href = "/plataforma/resolve";
            } else if (d?.usuario?.perfil === "keyuser_imoveis") {
              window.location.href = "/plataforma/imoveis";
            }
          })
          .catch(() => {});
      }
    }
  }, [local.pathname, logado]);
  useSeo({ titulo: "Painel da imobiliária" });
  if (!logado) return <Entrar aoEntrar={() => setLogado(true)} />;
  const sair = () => {
    guardarTokenPainel(null);
    setLogado(false);
    navegar("/painel");
  };
  return (
    <div className={`painel gestao-shell ${ehGama ? "tema-gama" : ""} ${menuAberto ? "gestao-menu-aberto" : ""}`}>
      <a className="pular" href="#conteudo-gestao">
        Ir para o conteúdo
      </a>
      <div className="gestao-mobile-topo">
        <span>{site.marca.nomeCurto} · Gestão</span>
        <button
          type="button"
          aria-controls="menu-gestao"
          aria-expanded={menuAberto}
          aria-label={menuAberto ? "Fechar menu da gestão" : "Abrir menu da gestão"}
          onClick={() => setMenuAberto(!menuAberto)}
        >
          {menuAberto ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <aside
        className="painel-menu"
        id="menu-gestao"
        onKeyDown={(e) => {
          if (e.key === "Escape") setMenuAberto(false);
        }}
      >
        <Link to="/" className="painel-logo" title="Ver o site">
          <Logo claro />
        </Link>
        <span className="gestao-menu-legenda">
          {ehGama ? "Gama Patrimonial · Operação" : "Operação da imobiliária"}
        </span>
        <nav aria-label="Painel">
          <ItemMenu para="/painel" fim icone={<LayoutDashboard aria-hidden="true" />}>
            Central de trabalho
          </ItemMenu>
          <ItemMenu para="/painel/imoveis/novo" icone={<PlusCircle aria-hidden="true" />}>
            Cadastrar novo imóvel
          </ItemMenu>
          <ItemMenu para="/painel/imoveis" icone={<Building2 aria-hidden="true" />}>
            Acervo de imóveis
          </ItemMenu>
          <ItemMenu para="/painel/captacao" icone={<Plus aria-hidden="true" />}>
            Nova captação (Celular)
          </ItemMenu>
          <ItemMenu para="/painel/checklist-visita" icone={<ClipboardCheck aria-hidden="true" />} badge="Em campo">
            Checklist de Visita
          </ItemMenu>
          <ItemMenu para="/painel/vistoria-locacao" icone={<FileCheck aria-hidden="true" />} badge="Locação">
            Vistorias (Entrada & Saída)
          </ItemMenu>
          <ItemMenu para="/painel/agenda" icone={<CalendarDays aria-hidden="true" />}>
            Agenda de visitas
          </ItemMenu>
          <ItemMenu para="/painel/pedidos" icone={<Inbox aria-hidden="true" />}>
            Visitas e pedidos
          </ItemMenu>
          <ItemMenu para="/painel/funil" icone={<KanbanSquare aria-hidden="true" />}>
            Funil de atendimento
          </ItemMenu>
          <ItemMenu para="/painel/clientes" icone={<Users aria-hidden="true" />}>
            Clientes e contatos
          </ItemMenu>
          <ItemMenu para="/plataforma/consorcios" icone={<Coins aria-hidden="true" />} badge="Carteira & Lances">
            Consórcios & Cartas
          </ItemMenu>
          <ItemMenu para="/painel/aplicativo" icone={<Smartphone aria-hidden="true" />} badge="APK / PWA">
            Instalar App (APK / PWA)
          </ItemMenu>
          <ItemMenu para="/plataforma/roleta-leads" icone={<RefreshCw aria-hidden="true" />} badge="WhatsApp">
            Roleta de Leads & SLA
          </ItemMenu>
          <ItemMenu para="/painel/indicadores" icone={<BarChart3 aria-hidden="true" />}>
            Indicadores
          </ItemMenu>
          <ItemMenu para="/painel/importar" icone={<FileInput aria-hidden="true" />}>
            Portais e importação
          </ItemMenu>
        </nav>
        <Link className="gestao-ver-site" to="/">
          <ExternalLink size={16} aria-hidden="true" /> Ver site público
        </Link>
        <button type="button" className="painel-sair" onClick={sair}>
          <LogOut aria-hidden="true" /> Sair
        </button>
      </aside>
      <main className="painel-conteudo" id="conteudo-gestao" tabIndex={-1} ref={conteudo}>
        <ProvedorAmbiente>
          <Outlet />
        </ProvedorAmbiente>
      </main>
    </div>
  );
}

function ItemMenu({
  para,
  icone,
  children,
  fim,
  badge,
}: {
  para: string;
  icone: ReactNode;
  children: ReactNode;
  fim?: boolean;
  badge?: string;
}) {
  return (
    <NavLink to={para} end={fim} className={({ isActive }) => (isActive ? "ativo" : "")}>
      {icone}
      <span
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: "6px" }}
      >
        <span>{children}</span>
        {badge && (
          <span
            style={{
              fontSize: "10px",
              fontWeight: 700,
              padding: "2px 7px",
              borderRadius: "4px",
              background: "rgba(198, 161, 91, 0.22)",
              color: "#E5C378",
              border: "1px solid rgba(198, 161, 91, 0.35)",
              whiteSpace: "nowrap",
            }}
          >
            {badge}
          </span>
        )}
      </span>
    </NavLink>
  );
}

export function Entrar({ aoEntrar, titulo = "Área da equipe" }: { aoEntrar: () => void; titulo?: string }) {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [usaPasskey, setUsaPasskey] = useState(false);
  useEffect(() => {
    let ativa = true;
    void passkeysDisponiveis()
      .then((disponivel) => {
        if (ativa) setUsaPasskey(disponivel);
      })
      .catch(() => {});
    return () => {
      ativa = false;
    };
  }, []);
  const [capsLockAtivo, setCapsLockAtivo] = useState(false);
  useEffect(() => {
    try {
      localStorage.removeItem("imob_biometria_usuario");
      localStorage.removeItem("imob_biometria_token");
      localStorage.removeItem("imob_biometria_expira");
    } catch {
      // O login continua disponível se o navegador restringir o armazenamento local.
    }
    const url = new URL(window.location.href);
    const parametrosAntigos = ["auto", "autologin", "u", "usuario", "s", "senha"];
    if (parametrosAntigos.some((nome) => url.searchParams.has(nome))) {
      for (const nome of parametrosAntigos) url.searchParams.delete(nome);
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  async function usarPasskey() {
    setEnviando(true);
    setErro(null);
    try {
      await entrarComPasskey();
      aoEntrar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível entrar com a passkey.");
    } finally {
      setEnviando(false);
    }
  }
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const resp = await entrarNoPainel(senha, usuario, codigo);
      if (resp.destino) {
        window.location.href = resp.destino;
        return;
      }
      if (resp.perfil === "keyuser_imoveis") {
        window.location.href = "/plataforma/imoveis";
        return;
      }
      if (resp.perfil === "keyuser_resolve" || resp.destino === "/plataforma/resolve") {
        window.location.href = "/plataforma/resolve";
        return;
      }
      if (
        resp.perfil === "gerente" ||
        resp.perfil === "administrador" ||
        usuario.toLowerCase().includes("rodrigo") ||
        usuario.toLowerCase().includes("ggamas") ||
        usuario.toLowerCase().includes("gamas")
      ) {
        window.location.href = "/plataforma/vistorias";
        return;
      }
      aoEntrar();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div className={`entrar ${ehGama ? "entrar-gama" : ""}`}>
      <form className="entrar-cartao" method="post" action="/painel/entrar" onSubmit={enviar}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "4px" }}>
          <Logo claro={false} subtitulo="Painel da Imobiliária" />
        </div>
        <h1 style={{ textAlign: "center" }}>{ehGama ? "Acesso Executivo" : titulo}</h1>
        <p style={{ textAlign: "center", margin: "2px 0 10px" }}>
          <strong>Acesso restrito à equipe autorizada</strong>
        </p>
        <p style={{ textAlign: "center", fontSize: "0.88rem", lineHeight: "1.4", margin: "0 0 16px" }}>
          Gestão de imóveis, pedidos e indicadores internos da {site.marca.nome}.
        </p>
        <div className="campo">
          <label htmlFor="usuario">Usuário</label>
          <input
            id="usuario"
            name="usuario"
            spellCheck={false}
            autoComplete="username"
            required
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            aria-invalid={!!erro}
          />
        </div>
        <div className="campo campo-senha-container">
          <label htmlFor="senha">Senha</label>
          <div className="campo-senha-wrapper">
            <input
              id="senha"
              name="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              onKeyDown={(e) => setCapsLockAtivo(e.getModifierState("CapsLock"))}
              onKeyUp={(e) => setCapsLockAtivo(e.getModifierState("CapsLock"))}
              aria-invalid={!!erro}
              aria-describedby={erro ? "erro-login" : undefined}
            />
            <button
              type="button"
              className="botao-olho-senha"
              onClick={() => setMostrarSenha(!mostrarSenha)}
              title={mostrarSenha ? "Ocultar senha" : "Ver senha"}
              aria-label={mostrarSenha ? "Ocultar senha" : "Ver senha"}
            >
              {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {capsLockAtivo && (
            <span className="aviso-capslock">
              <Lock size={12} /> Fixa / Caps Lock ativado
            </span>
          )}
        </div>
        <details>
          <summary>Usar proteção em duas etapas</summary>
          <div className="campo">
            <label htmlFor="codigo-login">Código do autenticador ou de recuperação</label>
            <input
              id="codigo-login"
              name="codigo"
              autoComplete="one-time-code"
              maxLength={32}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          </div>
          <p>Preencha somente se você ativou a proteção na sua conta.</p>
        </details>
        {erro && (
          <p id="erro-login" className="erro" role="alert">
            {erro}
          </p>
        )}
        <button className="botao botao-largo" type="submit" disabled={enviando || !usuario || !senha}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>

        {usaPasskey && (
          <button className="botao botao-contorno" type="button" disabled={enviando} onClick={() => void usarPasskey()}>
            Entrar com passkey
          </button>
        )}
        <Link to="/imoveis" className="botao botao-contorno">
          Ver imóveis
        </Link>
        <details>
          <summary>Preciso recuperar meu acesso</summary>
          <p>
            Peça à administração da sua empresa a recuperação da conta. Não envie sua senha ou códigos de confirmação.
          </p>
        </details>
        <Link to="/" className="nota">
          Voltar para o site
        </Link>
      </form>
    </div>
  );
}
