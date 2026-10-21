import { Building2, FileInput, Inbox, LayoutDashboard, LogOut, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { entrarNoPainel, guardarTokenPainel, lerTokenPainel } from "../lib/api";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Painel() {
  const [logado, setLogado] = useState(!!lerTokenPainel());
  const navegar = useNavigate();
  useSeo({ titulo: "Painel da imobiliária" });
  if (!logado) return <Entrar aoEntrar={() => setLogado(true)} />;
  const sair = () => {
    guardarTokenPainel(null);
    setLogado(false);
    navegar("/painel");
  };
  return (
    <div className="painel">
      <aside className="painel-menu">
        <Link to="/" className="painel-logo" title="Ver o site"><Logo claro /></Link>
        <nav aria-label="Painel">
          <ItemMenu para="/painel" fim icone={<LayoutDashboard aria-hidden="true" />}>Resumo</ItemMenu>
          <ItemMenu para="/painel/imoveis" icone={<Building2 aria-hidden="true" />}>Imóveis</ItemMenu>
          <ItemMenu para="/painel/pedidos" icone={<Inbox aria-hidden="true" />}>Pedidos</ItemMenu>
          <ItemMenu para="/painel/importar" icone={<FileInput aria-hidden="true" />}>Portais e importação</ItemMenu>
          <ItemMenu para="/plataforma" icone={<Sparkles aria-hidden="true" />}>Plataforma e agentes</ItemMenu>
        </nav>
        <button type="button" className="painel-sair" onClick={sair}><LogOut aria-hidden="true" /> Sair</button>
      </aside>
      <main className="painel-conteudo">
        <Outlet />
      </main>
    </div>
  );
}

function ItemMenu({ para, icone, children, fim }: { para: string; icone: ReactNode; children: ReactNode; fim?: boolean }) {
  return (
    <NavLink to={para} end={fim} className={({ isActive }) => (isActive ? "ativo" : "")}>
      {icone}
      <span>{children}</span>
    </NavLink>
  );
}

export function Entrar({ aoEntrar, titulo = "Área da equipe" }: { aoEntrar: () => void; titulo?: string }) {
  const site = useSite();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      await entrarNoPainel(senha);
      aoEntrar();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div className="entrar">
      <form className="entrar-cartao" onSubmit={enviar}>
        <Logo />
        <h1>{titulo}</h1>
        <p>Imóveis, pedidos e anúncios da {site.marca.nome}.</p>
        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" autoComplete="current-password" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="botao botao-largo" type="submit" disabled={enviando || !senha}>{enviando ? "Entrando…" : "Entrar"}</button>
        <Link to="/" className="nota">Voltar para o site</Link>
      </form>
    </div>
  );
}
