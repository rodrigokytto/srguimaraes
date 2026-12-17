import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { guardarTokenPainel, lerTokenPainel } from "../lib/api";
import { type Perfil, ROTULO_PERFIL } from "../lib/perfis";
import "./grupo.css";
import "./usuarios.css";
import { Passkeys } from "./Passkeys";
import { SegundoFator } from "./SegundoFator";

export type Usuario = {
  id: string;
  nome: string;
  login: string;
  perfil: Perfil;
  ativo: boolean;
};

const perfis = ROTULO_PERFIL;

async function requisitar<T>(url: string, method = "GET", dados?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${lerTokenPainel() ?? ""}`,
    },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  });
  const corpo = await r.json();
  if (!r.ok) throw new Error(corpo.erro ?? "Não foi possível concluir a operação.");
  return corpo as T;
}

function gerarSenhaForte(): string {
  const maiusculas = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const minusculas = "abcdefghijkmnpqrstuvwxyz";
  const numeros = "23456789";
  const simbolos = "!@#$%&*";
  const todos = maiusculas + minusculas + numeros + simbolos;
  // Senha temporária com gerador criptográfico (crypto.getRandomValues), sem viés de módulo.
  const sortear = (limite: number): number => {
    const teto = Math.floor(0x1_0000_0000 / limite) * limite;
    const buf = new Uint32Array(1);
    for (;;) {
      crypto.getRandomValues(buf);
      const v = buf[0] ?? 0;
      if (v < teto) return v % limite;
    }
  };
  const escolher = (conjunto: string): string => conjunto.charAt(sortear(conjunto.length));
  const caracteres = [escolher(maiusculas), escolher(minusculas), escolher(numeros), escolher(simbolos)];
  for (let i = 0; i < 12; i++) caracteres.push(escolher(todos));
  // Embaralhamento de Fisher-Yates.
  for (let i = caracteres.length - 1; i > 0; i--) {
    const k = sortear(i + 1);
    [caracteres[i], caracteres[k]] = [caracteres[k] as string, caracteres[i] as string];
  }
  return caracteres.join("");
}

export default function Usuarios() {
  const [sessao, setSessao] = useState<{ usuario: Usuario; gerenciar: boolean; persistente: boolean } | null>(null);
  const [lista, setLista] = useState<Usuario[]>([]);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  // Estados de Busca e Filtro
  const [busca, setBusca] = useState("");
  const [filtroPerfil, setFiltroPerfil] = useState<string>("todos");
  const [filtroSituacao, setFiltroSituacao] = useState<string>("todos");

  // Modais de Criação, Edição e Exclusão
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState<Usuario | null>(null);
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState<Usuario | null>(null);

  // Campos de Senha e Auxiliares
  const [senhaNova, setSenhaNova] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [copiadoFeedback, setCopiadoFeedback] = useState(false);
  const [copias, setCopias] = useState<Record<string, boolean>>({});
  const [mostrarSenhaApple, setMostrarSenhaApple] = useState<Record<string, boolean>>({});

  const carregar = useCallback(async () => {
    try {
      const s = await requisitar<NonNullable<typeof sessao>>("/painel/sessao");
      setSessao(s);
      if (s.gerenciar) {
        const usuarios = await requisitar<Usuario[]>("/painel/usuarios");
        setLista(usuarios);
      }
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    carregar().catch((e) => setErro(e.message));
  }, [carregar]);

  // Atalho #minha-senha
  useEffect(() => {
    if (!sessao || window.location.hash !== "#minha-senha") return;
    const alvo = document.getElementById("minha-senha");
    alvo?.scrollIntoView({ behavior: "smooth", block: "start" });
    alvo?.querySelector<HTMLInputElement>("input")?.focus();
  }, [sessao]);

  // Lista Filtrada
  const listaFiltrada = useMemo(() => {
    return lista.filter((u) => {
      const termo = busca.trim().toLowerCase();
      const matchBusca = !termo || u.nome.toLowerCase().includes(termo) || u.login.toLowerCase().includes(termo);
      const matchPerfil = filtroPerfil === "todos" || u.perfil === filtroPerfil;
      const matchSituacao =
        filtroSituacao === "todos" ||
        (filtroSituacao === "ativo" && u.ativo) ||
        (filtroSituacao === "bloqueado" && !u.ativo);
      return matchBusca && matchPerfil && matchSituacao;
    });
  }, [lista, busca, filtroPerfil, filtroSituacao]);

  // Métricas / KPIs
  const metricas = useMemo(() => {
    const total = lista.length;
    const ativos = lista.filter((u) => u.ativo).length;
    const bloqueados = total - ativos;
    const admins = lista.filter((u) => u.perfil === "administrador" || u.perfil === "gerente").length;
    return { total, ativos, bloqueados, admins };
  }, [lista]);

  function abrirNovoUsuario() {
    setUsuarioEmEdicao(null);
    const senhaSugerida = gerarSenhaForte();
    setSenhaNova(senhaSugerida);
    setMostrarSenha(true);
    setModalNovoAberto(true);
    setErro("");
  }

  function abrirEdicao(u: Usuario) {
    setUsuarioEmEdicao(u);
    setSenhaNova("");
    setMostrarSenha(false);
    setModalNovoAberto(true);
    setErro("");
  }

  function fecharModal() {
    setModalNovoAberto(false);
    setUsuarioEmEdicao(null);
    setSenhaNova("");
    setMostrarSenha(false);
  }

  async function copiarSenha() {
    if (!senhaNova) return;
    await navigator.clipboard.writeText(senhaNova);
    setCopiadoFeedback(true);
    setTimeout(() => setCopiadoFeedback(false), 2000);
  }

  async function salvarUsuario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    setOcupado(true);
    setErro("");
    setAviso("");

    try {
      const nome = String(d.get("nome") ?? "").trim();
      const perfil = String(d.get("perfil") ?? "");
      const senha = senhaNova.trim();

      if (usuarioEmEdicao) {
        // Alteração
        const dadosUpdate: { nome: string; perfil: string; senha?: string } = { nome, perfil };
        if (senha) {
          if (senha.length < 12) throw new Error("A nova senha deve ter no mínimo 12 caracteres.");
          dadosUpdate.senha = senha;
        }

        await requisitar(`/painel/usuarios/${usuarioEmEdicao.id}`, "PATCH", dadosUpdate);

        if (usuarioEmEdicao.id === sessao?.usuario.id) {
          guardarTokenPainel(null);
          window.location.reload();
          return;
        }
        setAviso(`Usuário "${nome}" atualizado com sucesso.`);
      } else {
        // Criação
        const login = String(d.get("login") ?? "")
          .trim()
          .toLowerCase();
        if (!login) throw new Error("O campo login é obrigatório.");
        if (senha.length < 12) throw new Error("A senha inicial deve ter no mínimo 12 caracteres.");

        await requisitar("/painel/usuarios", "POST", { login, nome, perfil, senha });
        setAviso(`Usuário "${login}" criado com sucesso! Compartilhe a senha com segurança.`);
      }

      fecharModal();
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function alternarStatus(u: Usuario) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await requisitar(`/painel/usuarios/${u.id}`, "PATCH", { ativo: !u.ativo });
      await carregar();
      setAviso(u.ativo ? `Usuário "${u.nome}" bloqueado.` : `Usuário "${u.nome}" reativado.`);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarExclusao() {
    if (!usuarioParaExcluir) return;
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await requisitar(`/painel/usuarios/${usuarioParaExcluir.id}`, "DELETE");
      setAviso(`Usuário "${usuarioParaExcluir.nome}" (${usuarioParaExcluir.login}) foi excluído definitivamente.`);
      setUsuarioParaExcluir(null);
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function copiarTexto(id: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopias((ant) => ({ ...ant, [id]: true }));
      setTimeout(() => {
        setCopias((ant) => ({ ...ant, [id]: false }));
      }, 2000);
    } catch {}
  }

  async function sincronizarContasApple() {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await requisitar("/painel/usuarios/sincronizar-apple", "POST");
      setAviso("Credenciais de homologação Apple sincronizadas e ativas no banco de dados.");
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function copiarFichaApple() {
    const texto = `INFORMAÇÕES DE INÍCIO DE SESSÃO / DEMO ACCOUNT (APPLE APP STORE)

1. APLICATIVO CORRETOR (Guimarães Construtora Corretor):
- URL do Painel: https://guimaraes.kytto.com.br/plataforma/imoveis
- Login / Usuário: corretor.apple@guimaraes.com.br
- Senha: Guimaraes@Corretor2026!
- Perfil: Corretor Credenciado
- Recursos: Gestão de catálogo de imóveis, fotos e tour virtual, captações, leads e agendamentos.

2. APLICATIVO CLIENTE (Guimarães Construtora Cliente):
- URL do Portal: https://guimaraes.kytto.com.br/cliente?aba=vistorias
- Login / Usuário: cliente.apple@guimaraes.com.br
- Senha: Guimaraes@Cliente2026!
- Perfil: Cliente / Locatário
- Recursos: Vistorias fotográficas de imóveis com laudos periciais, contratos assinados e boletos.

Notas Adicionais:
Ambas as contas são operacionais e mantidas ativas de forma permanente para homologação contínua da equipe de revisão da Apple.`;

    await copiarTexto("ficha-completa", texto);
    setAviso("Ficha de homologação copiada! Cole no campo 'Informações de início de sessão' no App Store Connect.");
  }

  async function alterarMinhaSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setOcupado(true);
    setErro("");
    setAviso("");

    const atual = String(d.get("atual") ?? "");
    const nova = String(d.get("nova") ?? "");
    const confirmar = String(d.get("confirmar") ?? "");

    if (nova !== confirmar) {
      setErro("A confirmação da senha não coincide com a nova senha.");
      setOcupado(false);
      return;
    }
    if (nova.length < 12) {
      setErro("A nova senha precisa ter no mínimo 12 caracteres.");
      setOcupado(false);
      return;
    }

    try {
      await requisitar("/painel/minha-senha", "POST", { atual, nova });
      guardarTokenPainel(null);
      window.location.reload();
    } catch (e) {
      setErro((e as Error).message);
      setOcupado(false);
    }
  }

  function getBadgeClass(perfil: Perfil): string {
    if (perfil === "administrador") return "administrador";
    if (perfil === "gerente") return "gerente";
    if (perfil === "corretor") return "corretor";
    if (perfil === "operacao") return "operacao";
    if (perfil === "financeiro") return "financeiro";
    return "padrao";
  }

  function getIniciais(nome: string): string {
    const limpo = nome.trim();
    if (!limpo) return "CN";
    const partes = limpo.split(/\s+/).filter(Boolean);
    const primeira = partes[0] ?? "";
    const ultima = partes[partes.length - 1] ?? primeira;
    if (partes.length === 1) return primeira.slice(0, 2).toUpperCase();
    return ((primeira[0] ?? "") + (ultima[0] ?? "")).toUpperCase() || "CN";
  }

  return (
    <div className="usuarios-container">
      {/* Cabeçalho Oficial Guimarães Construtora */}
      <header className="usuarios-header">
        <div className="usuarios-header-info">
          <div className="usuarios-tag">
            <span style={{ fontSize: "14px" }}>🏢</span> Guimarães Construtora · Gestão de Equipe & Acessos
          </div>
          <h1>Usuários e Permissões</h1>
          <p>
            Gerencie os colaboradores, corretores e parceiros da plataforma. Controle perfis de acesso, senhas e
            segurança em duas etapas de forma centralizada.
          </p>
        </div>
        {sessao?.gerenciar && (
          <div className="usuarios-header-actions">
            <button type="button" className="btn-guimaraes-primary" onClick={abrirNovoUsuario} disabled={ocupado}>
              <span style={{ fontSize: "18px", fontWeight: "bold" }}>+</span> Novo Usuário
            </button>
          </div>
        )}
      </header>

      {/* Alertas */}
      {erro && (
        <div className="alerta-erro" role="alert">
          <span style={{ fontSize: "18px" }}>⚠️</span>
          <span>{erro}</span>
        </div>
      )}
      {aviso && (
        <div className="alerta-sucesso" role="status">
          <span style={{ fontSize: "18px" }}>✅</span>
          <span>{aviso}</span>
        </div>
      )}

      {sessao && (
        <>
          {/* Métricas e Indicadores da Equipe */}
          {sessao.gerenciar && (
            <div className="usuarios-kpis">
              <div className="kpi-card">
                <div className="kpi-icone azul">👥</div>
                <div className="kpi-detalhes">
                  <span className="kpi-valor">{metricas.total}</span>
                  <span className="kpi-rotulo">Total de Usuários</span>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icone verde">✓</div>
                <div className="kpi-detalhes">
                  <span className="kpi-valor">{metricas.ativos}</span>
                  <span className="kpi-rotulo">Usuários Ativos</span>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icone ambar">🔒</div>
                <div className="kpi-detalhes">
                  <span className="kpi-valor">{metricas.bloqueados}</span>
                  <span className="kpi-rotulo">Bloqueados</span>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icone roxo">🛡️</div>
                <div className="kpi-detalhes">
                  <span className="kpi-valor">{metricas.admins}</span>
                  <span className="kpi-rotulo">Gestores / Admins</span>
                </div>
              </div>
            </div>
          )}

          {/* Card de Credenciais Oficiais para Homologação Apple App Store */}
          {sessao.gerenciar && (
            <section className="usuarios-apple-card">
              <div className="usuarios-apple-topo">
                <div className="usuarios-apple-titulo-box">
                  <div className="usuarios-apple-tag">
                    <span>🍎</span> Homologação Apple App Store
                  </div>
                  <h2 className="usuarios-apple-titulo">Contas Oficiais de Demonstração & Revisão</h2>
                  <p className="usuarios-apple-subtitulo">
                    Credenciais reais e operacionais configuradas para os aplicativos nativos{" "}
                    <strong>Guimarães Construtora Corretor</strong> e <strong>Guimarães Construtora Cliente</strong>.
                    Senhas válidas (12+ caracteres com maiúsculas, números e símbolos) prontas para aprovação pela
                    equipe da Apple.
                  </p>
                </div>
                <div className="usuarios-apple-acoes">
                  <button
                    type="button"
                    className="btn-guimaraes-primary"
                    onClick={sincronizarContasApple}
                    disabled={ocupado}
                  >
                    <span>🔄</span> Sincronizar Credenciais Apple
                  </button>
                  <button type="button" className="btn-guimaraes-secondary" onClick={copiarFichaApple}>
                    <span>📋</span> {copias["ficha-completa"] ? "✓ Ficha Copiada!" : "Copiar Dados para Apple"}
                  </button>
                </div>
              </div>

              <div className="usuarios-apple-grid">
                {/* Card Corretor */}
                <div className="apple-app-card">
                  <div className="apple-app-header">
                    <span className="apple-app-nome">
                      <span>📱</span> Guimarães Construtora Corretor
                    </span>
                    <span className="apple-badge-ok">✓ Homologado</span>
                  </div>
                  <div className="apple-cred-lista">
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Perfil:</span>
                      <strong>Corretor Credenciado</strong>
                    </div>
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Usuário:</span>
                      <div className="apple-cred-valor-box">
                        <code className="apple-cred-codigo">corretor.apple@guimaraes.com.br</code>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => copiarTexto("user-corretor", "corretor.apple@guimaraes.com.br")}
                        >
                          {copias["user-corretor"] ? "✓" : "Copiar"}
                        </button>
                      </div>
                    </div>
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Senha:</span>
                      <div className="apple-cred-valor-box">
                        <code className="apple-cred-codigo">
                          {mostrarSenhaApple["corretor"] ? "Guimaraes@Corretor2026!" : "••••••••••••••••••••"}
                        </code>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => setMostrarSenhaApple((ant) => ({ ...ant, corretor: !ant["corretor"] }))}
                        >
                          {mostrarSenhaApple["corretor"] ? "Ocultar" : "Ver"}
                        </button>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => copiarTexto("pass-corretor", "Guimaraes@Corretor2026!")}
                        >
                          {copias["pass-corretor"] ? "✓" : "Copiar"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="apple-app-detalhe">
                    📍 <strong>Destino no App:</strong> <code>/plataforma/imoveis</code> — Acesso completo ao showroom,
                    acervo de imóveis, tour virtual e captações.
                  </p>
                </div>

                {/* Card Cliente */}
                <div className="apple-app-card">
                  <div className="apple-app-header">
                    <span className="apple-app-nome">
                      <span>🏠</span> Guimarães Construtora Cliente
                    </span>
                    <span className="apple-badge-ok">✓ Homologado</span>
                  </div>
                  <div className="apple-cred-lista">
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Perfil:</span>
                      <strong>Cliente / Locatário</strong>
                    </div>
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Usuário:</span>
                      <div className="apple-cred-valor-box">
                        <code className="apple-cred-codigo">cliente.apple@guimaraes.com.br</code>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => copiarTexto("user-cliente", "cliente.apple@guimaraes.com.br")}
                        >
                          {copias["user-cliente"] ? "✓" : "Copiar"}
                        </button>
                      </div>
                    </div>
                    <div className="apple-cred-item">
                      <span className="apple-cred-rotulo">Senha:</span>
                      <div className="apple-cred-valor-box">
                        <code className="apple-cred-codigo">
                          {mostrarSenhaApple["cliente"] ? "Guimaraes@Cliente2026!" : "••••••••••••••••••••"}
                        </code>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => setMostrarSenhaApple((ant) => ({ ...ant, cliente: !ant["cliente"] }))}
                        >
                          {mostrarSenhaApple["cliente"] ? "Ocultar" : "Ver"}
                        </button>
                        <button
                          type="button"
                          className="btn-copiar-mini"
                          onClick={() => copiarTexto("pass-cliente", "Guimaraes@Cliente2026!")}
                        >
                          {copias["pass-cliente"] ? "✓" : "Copiar"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="apple-app-detalhe">
                    📍 <strong>Destino no App:</strong> <code>/cliente?aba=vistorias</code> — Vistorias fotográficas de
                    imóveis, laudos periciais e contratos de locação.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Listagem de Usuários (Visível para quem tem acesso.gerenciar) */}
          {sessao.gerenciar ? (
            <section className="usuarios-card-tabela">
              <div className="usuarios-filtros-bar">
                {/* Barra de Busca */}
                <div className="usuarios-busca-wrapper">
                  <span className="usuarios-busca-icone">🔍</span>
                  <input
                    type="text"
                    className="usuarios-busca-input"
                    placeholder="Buscar por nome ou usuário..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                </div>

                {/* Filtros de Seleção */}
                <div className="usuarios-filtros-selects">
                  <select
                    className="usuarios-select"
                    value={filtroPerfil}
                    onChange={(e) => setFiltroPerfil(e.target.value)}
                  >
                    <option value="todos">Todos os perfis</option>
                    {Object.entries(perfis).map(([val, rotulo]) => (
                      <option key={val} value={val}>
                        {rotulo}
                      </option>
                    ))}
                  </select>

                  <select
                    className="usuarios-select"
                    value={filtroSituacao}
                    onChange={(e) => setFiltroSituacao(e.target.value)}
                  >
                    <option value="todos">Todas as situações</option>
                    <option value="ativo">Apenas Ativos</option>
                    <option value="bloqueado">Apenas Bloqueados</option>
                  </select>

                  <button
                    type="button"
                    className="btn-guimaraes-secondary"
                    onClick={() => {
                      setBusca("apple");
                      setFiltroPerfil("todos");
                      setFiltroSituacao("todos");
                    }}
                    style={{ background: "#f0fdf4", borderColor: "#86efac", color: "#166534" }}
                  >
                    🍎 Contas Apple
                  </button>

                  {(busca || filtroPerfil !== "todos" || filtroSituacao !== "todos") && (
                    <button
                      type="button"
                      className="btn-guimaraes-secondary"
                      onClick={() => {
                        setBusca("");
                        setFiltroPerfil("todos");
                        setFiltroSituacao("todos");
                      }}
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              </div>

              {/* Tabela de Usuários */}
              <div className="usuarios-tabela-scroll">
                <table className="usuarios-tabela">
                  <thead>
                    <tr>
                      <th>Usuário / Colaborador</th>
                      <th>Perfil de Acesso</th>
                      <th>Situação</th>
                      <th style={{ textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listaFiltrada.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                          Nenhum usuário encontrado com os filtros aplicados.
                        </td>
                      </tr>
                    ) : (
                      listaFiltrada.map((u) => {
                        const ehProprio = u.id === sessao.usuario.id;
                        return (
                          <tr key={u.id}>
                            <td>
                              <div className="user-cell">
                                <div className="user-avatar">{getIniciais(u.nome)}</div>
                                <div className="user-info">
                                  <span className="user-nome">
                                    {u.nome} {ehProprio && <strong style={{ color: "#E0531A" }}>(Você)</strong>}
                                    {u.login.includes("apple") && (
                                      <span
                                        style={{
                                          marginLeft: "8px",
                                          background: "#dcfce7",
                                          color: "#15803d",
                                          fontSize: "11px",
                                          fontWeight: "700",
                                          padding: "2px 6px",
                                          borderRadius: "4px",
                                          border: "1px solid #86efac",
                                        }}
                                      >
                                        🍎 App Store Review
                                      </span>
                                    )}
                                  </span>
                                  <span className="user-login">@{u.login}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`badge-perfil ${getBadgeClass(u.perfil)}`}>
                                {perfis[u.perfil] ?? u.perfil}
                              </span>
                            </td>
                            <td>
                              <span className={`badge-status ${u.ativo ? "ativo" : "bloqueado"}`}>
                                <span className="status-dot" />
                                {u.ativo ? "Ativo" : "Bloqueado"}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <div className="usuarios-acoes-linha" style={{ justifyContent: "flex-end" }}>
                                <button
                                  type="button"
                                  className="btn-acao editar"
                                  title="Editar Usuário"
                                  onClick={() => abrirEdicao(u)}
                                  disabled={ocupado}
                                >
                                  ✏️ Editar
                                </button>
                                <button
                                  type="button"
                                  className={`btn-acao ${u.ativo ? "bloquear" : "reativar"}`}
                                  title={u.ativo ? "Bloquear acesso" : "Reativar acesso"}
                                  onClick={() => alternarStatus(u)}
                                  disabled={ocupado || ehProprio}
                                >
                                  {u.ativo ? "🔒 Bloquear" : "🔓 Reativar"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-acao excluir"
                                  title="Excluir Definitivamente"
                                  onClick={() => setUsuarioParaExcluir(u)}
                                  disabled={ocupado || ehProprio}
                                >
                                  🗑️ Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <div className="alerta-sucesso">
              Você está autenticado como <strong>{sessao.usuario.nome}</strong> ({perfis[sessao.usuario.perfil]}). Para
              gerenciar outros usuários, solicite acesso de administrador.
            </div>
          )}

          {/* Segurança da Minha Conta e Chaves de Acesso */}
          <div className="usuarios-minha-conta-grid">
            {/* Alterar Minha Senha */}
            <section className="usuarios-card-secundario" id="minha-senha">
              <h2>🔑 Alterar Minha Senha</h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: "0" }}>
                Mantenha sua conta protegida utilizando uma senha forte com no mínimo 12 caracteres.
              </p>
              <form onSubmit={alterarMinhaSenha} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="form-grupo">
                  <label>Senha Atual</label>
                  <input
                    name="atual"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="form-input"
                    placeholder="Digite sua senha atual"
                  />
                </div>
                <div className="form-grupo">
                  <label>Nova Senha (mínimo 12 caracteres)</label>
                  <input
                    name="nova"
                    type="password"
                    required
                    autoComplete="new-password"
                    minLength={12}
                    className="form-input"
                    placeholder="Digite a nova senha segura"
                  />
                </div>
                <div className="form-grupo">
                  <label>Confirme a Nova Senha</label>
                  <input
                    name="confirmar"
                    type="password"
                    required
                    autoComplete="new-password"
                    minLength={12}
                    className="form-input"
                    placeholder="Repita a nova senha"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-guimaraes-primary"
                  style={{ alignSelf: "flex-start", marginTop: "6px" }}
                  disabled={ocupado}
                >
                  Salvar Nova Senha
                </button>
              </form>
            </section>

            {/* Segundo Fator e Passkeys */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <SegundoFator key={sessao.usuario.id} />
              <Passkeys key={`passkeys-${sessao.usuario.id}`} />
            </div>
          </div>
        </>
      )}

      {/* Modal de Criação / Edição de Usuário */}
      {modalNovoAberto && (
        <div className="modal-overlay" onClick={fecharModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{usuarioEmEdicao ? `Editar Usuário: ${usuarioEmEdicao.nome}` : "Cadastrar Novo Usuário"}</h3>
              <button type="button" className="modal-fechar" onClick={fecharModal}>
                ×
              </button>
            </div>
            <form onSubmit={salvarUsuario}>
              <div className="modal-corpo">
                <div className="form-grupo">
                  <label>Nome Completo *</label>
                  <input
                    name="nome"
                    required
                    minLength={2}
                    maxLength={100}
                    defaultValue={usuarioEmEdicao?.nome ?? ""}
                    className="form-input"
                    placeholder="Ex: João da Silva"
                  />
                </div>

                {!usuarioEmEdicao ? (
                  <div className="form-grupo">
                    <label>Login / Usuário de Acesso *</label>
                    <input
                      name="login"
                      required
                      pattern="[a-zA-Z0-9._@-]{3,100}"
                      autoComplete="off"
                      className="form-input"
                      placeholder="Ex: joao.silva ou joao@empresa.com.br"
                    />
                    <small style={{ color: "#64748b", fontSize: "12px" }}>
                      Apenas letras, números, pontos e traços. Não poderá ser alterado depois.
                    </small>
                  </div>
                ) : (
                  <div className="form-grupo">
                    <label>Login (Identificador único)</label>
                    <input
                      value={`@${usuarioEmEdicao.login}`}
                      disabled
                      className="form-input"
                      style={{ background: "#f8fafc", color: "#64748b" }}
                    />
                  </div>
                )}

                <div className="form-grupo">
                  <label>Perfil de Acesso *</label>
                  <select name="perfil" defaultValue={usuarioEmEdicao?.perfil ?? "corretor"} className="form-input">
                    {Object.entries(perfis).map(([val, rotulo]) => (
                      <option key={val} value={val}>
                        {rotulo}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grupo">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label>{usuarioEmEdicao ? "Nova Senha (deixe em branco para manter)" : "Senha Inicial *"}</label>
                    <button
                      type="button"
                      className="btn-mini-acao"
                      onClick={() => {
                        const nova = gerarSenhaForte();
                        setSenhaNova(nova);
                        setMostrarSenha(true);
                      }}
                    >
                      🎲 Gerar Senha Forte
                    </button>
                  </div>
                  <div className="senha-input-wrapper">
                    <input
                      type={mostrarSenha ? "text" : "password"}
                      value={senhaNova}
                      onChange={(e) => setSenhaNova(e.target.value)}
                      required={!usuarioEmEdicao}
                      minLength={12}
                      maxLength={200}
                      autoComplete="new-password"
                      className="form-input"
                      placeholder={usuarioEmEdicao ? "Manter senha atual" : "Mínimo 12 caracteres"}
                    />
                    <div className="senha-acoes-inline">
                      <button
                        type="button"
                        className="btn-mini-acao"
                        title={mostrarSenha ? "Ocultar" : "Mostrar"}
                        onClick={() => setMostrarSenha(!mostrarSenha)}
                      >
                        {mostrarSenha ? "👁️" : "🔒"}
                      </button>
                      {senhaNova && (
                        <button type="button" className="btn-mini-acao" title="Copiar" onClick={copiarSenha}>
                          {copiadoFeedback ? "✓ Copiado" : "📋"}
                        </button>
                      )}
                    </div>
                  </div>
                  <small style={{ color: "#64748b", fontSize: "12px" }}>
                    {usuarioEmEdicao
                      ? "Se você definir uma nova senha, o usuário precisará fazer login novamente."
                      : "A senha inicial deve conter pelo menos 12 caracteres."}
                  </small>
                </div>
              </div>
              <div className="modal-rodape">
                <button type="button" className="btn-guimaraes-secondary" onClick={fecharModal} disabled={ocupado}>
                  Cancelar
                </button>
                <button type="submit" className="btn-guimaraes-primary" disabled={ocupado}>
                  {ocupado ? "Salvando..." : usuarioEmEdicao ? "Atualizar Usuário" : "Criar Usuário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {usuarioParaExcluir && (
        <div className="modal-overlay" onClick={() => setUsuarioParaExcluir(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ background: "#fef2f2", borderBottomColor: "#fecaca" }}>
              <h3 style={{ color: "#991b1b" }}>Confirmar Exclusão de Usuário</h3>
              <button type="button" className="modal-fechar" onClick={() => setUsuarioParaExcluir(null)}>
                ×
              </button>
            </div>
            <div className="modal-corpo">
              <p style={{ margin: 0, fontSize: "15px", color: "#334155" }}>
                Tem certeza de que deseja excluir permanentemente o usuário <strong>{usuarioParaExcluir.nome}</strong> (
                <code>@{usuarioParaExcluir.login}</code>)?
              </p>
              <div
                style={{
                  background: "#fff1f2",
                  border: "1px solid #fecdd3",
                  borderRadius: "8px",
                  padding: "12px 16px",
                  color: "#be123c",
                  fontSize: "13px",
                }}
              >
                ⚠️ <strong>Atenção:</strong> Esta ação é irreversível. O acesso do usuário será revogado de imediato e
                seus dados de autenticação serão excluídos da base de dados.
              </div>
            </div>
            <div className="modal-rodape">
              <button
                type="button"
                className="btn-guimaraes-secondary"
                onClick={() => setUsuarioParaExcluir(null)}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button type="button" className="btn-danger-solid" onClick={confirmarExclusao} disabled={ocupado}>
                {ocupado ? "Excluindo..." : "Confirmar Exclusão"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
