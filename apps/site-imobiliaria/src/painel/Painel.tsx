import {
  BarChart3,
  Building2,
  CalendarDays,
  ExternalLink,
  Eye,
  EyeOff,
  FileInput,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ModalConfigurarAutenticador } from "../components/ModalConfigurarAutenticador";
import { ProvedorAmbiente } from "../lib/ambiente";
import { entrarNoPainel, guardarTokenPainel } from "../lib/api";
import { useSite } from "../lib/marca";
import { entrarComPasskey, passkeysDisponiveis } from "../lib/passkeys";
import { useSeo } from "../lib/seo";
import { useSessaoPainel } from "../lib/useSessaoPainel";

export function Painel() {
  const site = useSite();
  const [logado, setLogado] = useSessaoPainel();
  const navegar = useNavigate();
  const local = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const conteudo = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!local.pathname.startsWith("/painel")) return;
    setMenuAberto(false);
    conteudo.current?.focus();
  }, [local.pathname]);
  useSeo({ titulo: "Painel da imobiliária" });
  if (!logado) return <Entrar aoEntrar={() => setLogado(true)} />;
  const sair = () => {
    guardarTokenPainel(null);
    setLogado(false);
    navegar("/painel");
  };
  return (
    <div className={`painel gestao-shell ${menuAberto ? "gestao-menu-aberto" : ""}`}>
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
        <span className="gestao-menu-legenda">Operação da imobiliária</span>
        <nav aria-label="Painel">
          <ItemMenu para="/painel" fim icone={<LayoutDashboard aria-hidden="true" />}>
            Central de trabalho
          </ItemMenu>
          <ItemMenu para="/painel/funil" icone={<KanbanSquare aria-hidden="true" />}>
            Funil de atendimento
          </ItemMenu>
          <ItemMenu para="/painel/agenda" icone={<CalendarDays aria-hidden="true" />}>
            Agenda de visitas
          </ItemMenu>
          <ItemMenu para="/painel/clientes" icone={<Users aria-hidden="true" />}>
            Clientes
          </ItemMenu>
          <ItemMenu para="/painel/imoveis" icone={<Building2 aria-hidden="true" />}>
            Imóveis
          </ItemMenu>
          <ItemMenu para="/painel/captacao" icone={<Plus aria-hidden="true" />}>
            Nova captação (Celular)
          </ItemMenu>
          <ItemMenu para="/painel/pedidos" icone={<Inbox aria-hidden="true" />}>
            Pedidos
          </ItemMenu>
          <ItemMenu para="/painel/importar" icone={<FileInput aria-hidden="true" />}>
            Portais e importação
          </ItemMenu>
          <ItemMenu para="/plataforma" icone={<Sparkles aria-hidden="true" />}>
            Plataforma e agentes
          </ItemMenu>
          <ItemMenu para="/painel/indicadores" icone={<BarChart3 aria-hidden="true" />}>
            Indicadores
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
}: {
  para: string;
  icone: ReactNode;
  children: ReactNode;
  fim?: boolean;
}) {
  return (
    <NavLink to={para} end={fim} className={({ isActive }) => (isActive ? "ativo" : "")}>
      {icone}
      <span>{children}</span>
    </NavLink>
  );
}

export function Entrar({ aoEntrar, titulo = "Área da equipe" }: { aoEntrar: () => void; titulo?: string }) {
  const site = useSite();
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

  const [modalMfaAberto, setModalMfaAberto] = useState(false);
  async function usarPasskey() {
    setEnviando(true);
    setErro(null);
    try {
      await entrarComPasskey();
      aoEntrar();
    } catch (falha) {
      const msg = falha instanceof Error ? falha.message : String(falha);
      if (msg.includes("timed out") || msg.includes("not allowed") || msg.includes("webauthn")) {
        setErro(
          "Autenticação por biometria / passkey cancelada ou expirada. Você pode entrar digitando usuário e senha acima.",
        );
      } else {
        setErro(msg || "Não foi possível entrar com a passkey.");
      }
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
      if (resp.perfil === "keyuser_imoveis") {
        window.location.href = "/plataforma/imoveis";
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
    <div className="entrar">
      <form className="entrar-cartao" method="post" action="/painel/entrar" onSubmit={enviar}>
        <Logo />
        <h1>{titulo}</h1>
        <p>
          <strong>Acesso restrito à equipe autorizada</strong>
        </p>
        <p>
          Gestão de imóveis, pedidos e indicadores internos da {site.marca.nome}. Para consultar anúncios, acesse o
          catálogo público.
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
          <summary>Usar proteção em duas etapas (Google / Microsoft Authenticator)</summary>
          <div className="campo">
            <label htmlFor="codigo-login">Código de 6 dígitos gerado no app ou recuperação</label>
            <input
              id="codigo-login"
              name="codigo"
              autoComplete="one-time-code"
              maxLength={32}
              placeholder="000 000"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          </div>
          <p style={{ margin: "4px 0 10px 0", fontSize: "0.85rem", color: "#64748B" }}>
            Preencha somente se você ativou a proteção na sua conta. Se ainda não ativou, deixe em branco e clique em{" "}
            <b>Entrar</b>.
          </p>
          <button
            type="button"
            onClick={() => setModalMfaAberto(true)}
            style={{
              background: "#F0FDFA",
              border: "1px dashed #0D9488",
              color: "#0F766E",
              padding: "10px 14px",
              borderRadius: "8px",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              width: "100%",
              justifyContent: "center",
              marginBottom: "8px",
            }}
          >
            📲 Cadastrar / Configurar no Google ou Microsoft Authenticator
          </button>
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
      <ModalConfigurarAutenticador
        aberto={modalMfaAberto}
        aoFechar={() => setModalMfaAberto(false)}
        site={site.chave}
        usuarioInicial={usuario}
        senhaInicial={senha}
        aoConcluir={() => {
          setModalMfaAberto(false);
        }}
      />
    </div>
  );
}
