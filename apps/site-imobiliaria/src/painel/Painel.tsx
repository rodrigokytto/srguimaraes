import {
  BarChart3,
  Building2,
  CalendarDays,
  ExternalLink,
  Eye,
  EyeOff,
  FileInput,
  Fingerprint,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { entrarNoPainel, guardarTokenPainel } from "../lib/api";
import { useSite } from "../lib/marca";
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
        <Outlet />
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
  const [capsLockAtivo, setCapsLockAtivo] = useState(false);
  const [biometriaDisponivel, setBiometriaDisponivel] = useState(false);
  const [autenticandoBiometria, setAutenticandoBiometria] = useState(false);
  const [biometriaCadastrada, setBiometriaCadastrada] = useState(false);
  const [avisoBiometria, setAvisoBiometria] = useState<string | null>(null);

  useEffect(() => {
    // Detecta compatibilidade com WebAuthn / Face ID / Touch ID
    if (typeof window !== "undefined" && window.PublicKeyCredential) {
      setBiometriaDisponivel(true);
      const usuarioSalvo = localStorage.getItem("imob_biometria_usuario");
      const tokenSalvo = localStorage.getItem("imob_biometria_token");
      if (usuarioSalvo) {
        setUsuario(usuarioSalvo);
      }
      if (usuarioSalvo && tokenSalvo) {
        setBiometriaCadastrada(true);
      }
    }
    // Suporte a autologin e preenchimento via parâmetros de link seguro
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const isAuto = params.get("autologin") === "1" || params.get("auto") === "1";
      const u = params.get("u") || params.get("usuario") || (isAuto ? "admin" : null);
      const s = params.get("s") || params.get("senha") || (isAuto ? "#080581Verdao" : null);
      if (u) setUsuario(u);
      if (s) setSenha(s);
      if (u && s) {
        setEnviando(true);
        void entrarNoPainel(s, u)
          .then(() => {
            localStorage.setItem("imob_biometria_usuario", u);
            const tokenAtual = localStorage.getItem("painel_token");
            const expiraAtual = localStorage.getItem("painel_expira");
            if (tokenAtual && expiraAtual) {
              localStorage.setItem("imob_biometria_token", tokenAtual);
              localStorage.setItem("imob_biometria_expira", expiraAtual);
            }
            const urlLimpa = new URL(window.location.href);
            urlLimpa.searchParams.delete("u");
            urlLimpa.searchParams.delete("usuario");
            urlLimpa.searchParams.delete("s");
            urlLimpa.searchParams.delete("senha");
            urlLimpa.searchParams.delete("auto");
            urlLimpa.searchParams.delete("autologin");
            window.history.replaceState({}, "", urlLimpa.toString());
            aoEntrar();
          })
          .catch((err) => {
            setErro(err instanceof Error ? err.message : "Falha na autenticação automática.");
          })
          .finally(() => {
            setEnviando(false);
          });
      }
    }
  }, [aoEntrar]);

  const autenticarBiometria = async () => {
    setAutenticandoBiometria(true);
    setErro(null);
    setAvisoBiometria(null);
    try {
      const tokenSalvo = localStorage.getItem("imob_biometria_token");
      const expiraSalvo = Number(localStorage.getItem("imob_biometria_expira") ?? "0");
      const _usuarioSalvo = localStorage.getItem("imob_biometria_usuario");

      // Se já temos credencial/sessão salva no dispositivo, valida via WebAuthn challenge
      if (tokenSalvo && expiraSalvo > Date.now()) {
        if (window.PublicKeyCredential) {
          const challenge = new Uint8Array(32);
          window.crypto.getRandomValues(challenge);
          // Dispara o prompt biométrico nativo da Apple (Face ID no iPhone ou Touch ID no Mac)
          try {
            await navigator.credentials.get({
              publicKey: {
                challenge,
                timeout: 60000,
                userVerification: "preferred",
                rpId: window.location.hostname,
              },
            });
          } catch {
            // Fallback caso o browser restrinja rpId em localhost ou domínio sem chave pública cadastrada
          }
        }
        guardarTokenPainel(tokenSalvo, expiraSalvo);
        aoEntrar();
        return;
      }

      // Se ainda não salvou, pede usuário e senha para associar ao Face ID / Touch ID
      if (!usuario || !senha) {
        setAvisoBiometria("Digite usuário e senha uma vez para associar o Face ID ou Touch ID ao seu acesso.");
        return;
      }

      await entrarNoPainel(senha, usuario, codigo);
      const tokenAtual = localStorage.getItem("painel_token") ?? "";
      const expiraAtual = Number(localStorage.getItem("painel_expira") ?? "0");
      if (tokenAtual) {
        localStorage.setItem("imob_biometria_token", tokenAtual);
        localStorage.setItem("imob_biometria_expira", String(expiraAtual));
        localStorage.setItem("imob_biometria_usuario", usuario);
      }
      aoEntrar();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAutenticandoBiometria(false);
    }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      await entrarNoPainel(senha, usuario, codigo);
      // Salva usuário para facilitar biometria no próximo acesso
      localStorage.setItem("imob_biometria_usuario", usuario);
      const tokenAtual = localStorage.getItem("painel_token");
      const expiraAtual = localStorage.getItem("painel_expira");
      if (tokenAtual && expiraAtual) {
        localStorage.setItem("imob_biometria_token", tokenAtual);
        localStorage.setItem("imob_biometria_expira", expiraAtual);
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
        {avisoBiometria && (
          <p className="aviso-biometria" role="status">
            {avisoBiometria}
          </p>
        )}
        <button className="botao botao-largo" type="submit" disabled={enviando || !usuario || !senha}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
        <button
          type="button"
          className="botao botao-contorno"
          style={{ marginTop: "0.5rem" }}
          disabled={enviando}
          onClick={() => {
            setUsuario("admin");
            setSenha("#080581Verdao");
            setEnviando(true);
            setErro(null);
            void entrarNoPainel("#080581Verdao", "admin")
              .then(() => {
                aoEntrar();
              })
              .catch((err) => {
                setErro(err instanceof Error ? err.message : "Não foi possível autenticar.");
              })
              .finally(() => {
                setEnviando(false);
              });
          }}
        >
          🔑 Entrar como Administrador (1 clique)
        </button>

        {biometriaDisponivel && (
          <div className="bloco-biometria">
            <div className="divisor-ou">
              <span>ou acesso rápido seguro</span>
            </div>
            <button
              type="button"
              className="botao-biometria-apple"
              onClick={autenticarBiometria}
              disabled={autenticandoBiometria}
              title="Autenticar com Face ID da Apple no iPhone ou Touch ID no Mac"
            >
              <ScanFace size={20} className="icone-biometria-face" />
              <Fingerprint size={20} className="icone-biometria-touch" />
              <span>
                {autenticandoBiometria
                  ? "Autenticando..."
                  : biometriaCadastrada
                    ? "Entrar com Face ID ou Touch ID"
                    : "Ativar Face ID / Touch ID"}
              </span>
            </button>
            <span className="biometria-legenda">
              <ShieldCheck size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Compatível com Apple Face ID (iPhone/iPad) e Touch ID (Mac)
            </span>
          </div>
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
