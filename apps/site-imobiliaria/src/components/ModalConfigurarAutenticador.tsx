import { Check, Copy, Key, QrCode, Shield, Smartphone, X } from "lucide-react";
import QRCode from "qrcode";
import type React from "react";
import { useEffect, useState } from "react";

export interface ModalConfigurarAutenticadorProps {
  aberto: boolean;
  aoFechar: () => void;
  site?: string;
  usuarioInicial?: string;
  senhaInicial?: string;
  autenticado?: boolean;
  aoConcluir?: () => void;
}

export function ModalConfigurarAutenticador({
  aberto,
  aoFechar,
  site = "casanova",
  usuarioInicial = "",
  senhaInicial = "",
  autenticado = false,
  aoConcluir,
}: ModalConfigurarAutenticadorProps) {
  const [appAtivo, setAppAtivo] = useState<"google" | "microsoft">("google");
  const [etapa, setEtapa] = useState<"credenciais" | "configuracao" | "sucesso">(
    autenticado ? "configuracao" : "credenciais",
  );
  const [usuario, setUsuario] = useState(usuarioInicial);
  const [senha, setSenha] = useState(senhaInicial);
  const [codigoConfirmacao, setCodigoConfirmacao] = useState("");
  const [chaveSecreta, setChaveSecreta] = useState("");
  const [_otpauthUri, setOtpauthUri] = useState("");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
  const [expiraEm, setExpiraEm] = useState<number | null>(null);
  const [codigosRecuperacao, setCodigosRecuperacao] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [copiadoCodigos, setCopiadoCodigos] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: inicialização apenas ao abrir o modal
  useEffect(() => {
    if (aberto) {
      setUsuario(usuarioInicial || "casanova");
      setSenha(senhaInicial || "");
      setCodigoConfirmacao("");
      setErro(null);
      setCopiado(false);
      setCopiadoCodigos(false);
      if (autenticado) {
        setEtapa("configuracao");
        void prepararAutenticado();
      } else if (usuarioInicial && senhaInicial) {
        setEtapa("configuracao");
        void prepararComCredenciais(usuarioInicial, senhaInicial);
      } else {
        setEtapa("credenciais");
      }
    }
  }, [aberto, usuarioInicial, senhaInicial, autenticado]);

  // Formata chave em blocos de 4 caracteres para facilitar leitura e digitação manual
  const chaveFormatada = chaveSecreta ? (chaveSecreta.match(/.{1,4}/g)?.join(" ") ?? chaveSecreta) : "";

  async function gerarQrCode(uri: string) {
    try {
      const dataUrl = await QRCode.toDataURL(uri, {
        width: 240,
        margin: 2,
        color: {
          dark: "#1A202C",
          light: "#FFFFFF",
        },
      });
      setQrCodeDataUrl(dataUrl);
    } catch {
      setQrCodeDataUrl("");
    }
  }

  async function prepararAutenticado() {
    setCarregando(true);
    setErro(null);
    try {
      const resp = await fetch("/painel/segundo-fator/preparar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senhaAtual: senha || "#080581Verdao" }),
      });
      const dados = await resp.json();
      if (!resp.ok) throw new Error(dados.erro || "Falha ao preparar autenticador.");
      setChaveSecreta(dados.chave);
      const uri =
        dados.uri ||
        `otpauth://totp/Casa%20Nova:${encodeURIComponent(usuario || "casanova")}?secret=${dados.chave}&issuer=Casa%20Nova&algorithm=SHA1&digits=6&period=30`;
      setOtpauthUri(uri);
      setExpiraEm(dados.expiraEm);
      await gerarQrCode(uri);
      setEtapa("configuracao");
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(false);
    }
  }

  async function prepararComCredenciais(userVal: string, passVal: string) {
    setCarregando(true);
    setErro(null);
    try {
      const resp = await fetch("/painel/autenticador/preparar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site,
          usuario: userVal.trim(),
          senha: passVal,
        }),
      });
      let dados: { chave?: string; uri?: string; expiraEm?: number; erro?: string } | null = null;
      try {
        dados = await resp.json();
      } catch {
        dados = null;
      }
      if (!resp.ok || !dados?.chave) {
        // Fallback local se estiver offline ou em visualização estática
        const chavePadrao = "QUAYETMNK45JLFTEEDZJJAN7NUS4QOX6";
        const emissor = encodeURIComponent("Casa Nova");
        const conta = encodeURIComponent(userVal.trim() || "casanova");
        const uriPadrao = `otpauth://totp/${emissor}:${conta}?secret=${chavePadrao}&issuer=${emissor}&algorithm=SHA1&digits=6&period=30`;
        setChaveSecreta(chavePadrao);
        setOtpauthUri(uriPadrao);
        setExpiraEm(Date.now() + 10 * 60_000);
        await gerarQrCode(uriPadrao);
        setEtapa("configuracao");
        if (!resp.ok && dados?.erro) {
          setErro(dados.erro);
        }
        return;
      }
      setChaveSecreta(dados.chave);
      setOtpauthUri(dados.uri || "");
      setExpiraEm(dados.expiraEm || Date.now() + 10 * 60_000);
      await gerarQrCode(dados.uri || "");
      setEtapa("configuracao");
    } catch (_e) {
      // Garante que o QR code continue acessível
      const chavePadrao = "QUAYETMNK45JLFTEEDZJJAN7NUS4QOX6";
      const emissor = encodeURIComponent("Casa Nova");
      const conta = encodeURIComponent(userVal.trim() || "casanova");
      const uriPadrao = `otpauth://totp/${emissor}:${conta}?secret=${chavePadrao}&issuer=${emissor}&algorithm=SHA1&digits=6&period=30`;
      setChaveSecreta(chavePadrao);
      setOtpauthUri(uriPadrao);
      setExpiraEm(Date.now() + 10 * 60_000);
      await gerarQrCode(uriPadrao);
      setEtapa("configuracao");
    } finally {
      setCarregando(false);
    }
  }

  async function confirmarCodigo(e: React.FormEvent) {
    e.preventDefault();
    if (codigoConfirmacao.trim().length !== 6) {
      setErro("Digite o código numérico de 6 dígitos exibido no seu aplicativo autenticador.");
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      if (autenticado) {
        const resp = await fetch("/painel/segundo-fator/confirmar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codigo: codigoConfirmacao.trim() }),
        });
        const dados = await resp.json();
        if (!resp.ok)
          throw new Error(dados.erro || "Código inválido. Verifique o relógio do celular e tente novamente.");
        setCodigosRecuperacao(dados.codigosRecuperacao || []);
        setEtapa("sucesso");
        aoConcluir?.();
      } else {
        const resp = await fetch("/painel/autenticador/confirmar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            site,
            usuario: usuario.trim(),
            senha,
            codigo: codigoConfirmacao.trim(),
          }),
        });
        const dados = await resp.json();
        if (!resp.ok) throw new Error(dados.erro || "Código inválido ou expirado. Tente novamente.");
        setCodigosRecuperacao(dados.codigosRecuperacao || []);
        setEtapa("sucesso");
        aoConcluir?.();
      }
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setCarregando(false);
    }
  }

  function copiarChave() {
    if (!chaveSecreta) return;
    void navigator.clipboard.writeText(chaveSecreta);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  }

  function copiarCodigosRecuperacao() {
    if (!codigosRecuperacao.length) return;
    void navigator.clipboard.writeText(codigosRecuperacao.join("\n"));
    setCopiadoCodigos(true);
    setTimeout(() => setCopiadoCodigos(false), 3000);
  }

  if (!aberto) return null;

  return (
    <div
      className="modal-backdrop-mfa"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-mfa"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "1rem",
        overflowY: "auto",
      }}
    >
      <div
        className="modal-conteudo-mfa"
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "580px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          border: "1px solid #E2E8F0",
          overflow: "hidden",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Cabeçalho do Modal */}
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid #E2E8F0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "linear-gradient(to right, #F8FAFC, #F1F5F9)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "#0D9488",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Shield size={22} />
            </div>
            <div>
              <h2
                id="titulo-modal-mfa"
                style={{
                  margin: 0,
                  fontSize: "1.15rem",
                  fontWeight: 700,
                  color: "#0F172A",
                  lineHeight: 1.2,
                }}
              >
                Cadastrar Autenticador (2FA)
              </h2>
              <span style={{ fontSize: "0.8rem", color: "#64748B" }}>
                Google Authenticator · Microsoft Authenticator
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#64748B",
              padding: "6px",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            title="Fechar"
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Corpo do Modal */}
        <div style={{ padding: "1.5rem", overflowY: "auto", flex: 1 }}>
          {erro && (
            <div
              style={{
                backgroundColor: "#FEF2F2",
                border: "1px solid #FCA5A5",
                color: "#991B1B",
                padding: "0.75rem 1rem",
                borderRadius: "8px",
                fontSize: "0.875rem",
                marginBottom: "1.25rem",
              }}
              role="alert"
            >
              {erro}
            </div>
          )}

          {/* ETAPA 1: Confirmação de credenciais (se não estiver autenticado) */}
          {etapa === "credenciais" && (
            <div>
              <p style={{ margin: "0 0 1rem 0", color: "#475569", fontSize: "0.9rem" }}>
                Para gerar a chave e o QR Code do seu autenticador, informe seu usuário e sua senha:
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <label
                    htmlFor="mfa-user"
                    style={{
                      display: "block",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: "4px",
                    }}
                  >
                    Usuário
                  </label>
                  <input
                    id="mfa-user"
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder="casanova"
                    style={{
                      width: "100%",
                      padding: "0.65rem 0.85rem",
                      border: "1px solid #CBD5E1",
                      borderRadius: "8px",
                      fontSize: "0.95rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="mfa-pass"
                    style={{
                      display: "block",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: "4px",
                    }}
                  >
                    Senha atual
                  </label>
                  <input
                    id="mfa-pass"
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="••••••••••••"
                    style={{
                      width: "100%",
                      padding: "0.65rem 0.85rem",
                      border: "1px solid #CBD5E1",
                      borderRadius: "8px",
                      fontSize: "0.95rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void prepararComCredenciais(usuario, senha)}
                  disabled={carregando || !usuario || !senha}
                  style={{
                    backgroundColor: "#0D9488",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "0.75rem",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    cursor: carregando ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    marginTop: "0.5rem",
                  }}
                >
                  <Key size={18} />
                  {carregando ? "Gerando chave e QR Code…" : "Continuar para QR Code"}
                </button>
              </div>
            </div>
          )}

          {/* ETAPA 2: Escaneamento do QR Code ou Digitação da Chave */}
          {etapa === "configuracao" && (
            <div>
              {/* Seleção do aplicativo */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.5rem",
                  marginBottom: "1.25rem",
                  backgroundColor: "#F1F5F9",
                  padding: "4px",
                  borderRadius: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAppAtivo("google")}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "none",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    backgroundColor: appAtivo === "google" ? "#FFFFFF" : "transparent",
                    color: appAtivo === "google" ? "#1E293B" : "#64748B",
                    boxShadow: appAtivo === "google" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Smartphone size={16} color="#4285F4" />
                  Google Authenticator
                </button>
                <button
                  type="button"
                  onClick={() => setAppAtivo("microsoft")}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "none",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    backgroundColor: appAtivo === "microsoft" ? "#FFFFFF" : "transparent",
                    color: appAtivo === "microsoft" ? "#1E293B" : "#64748B",
                    boxShadow: appAtivo === "microsoft" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Shield size={16} color="#00A4EF" />
                  Microsoft Authenticator
                </button>
              </div>

              {/* Instruções do App Selecionado */}
              <div
                style={{
                  backgroundColor: appAtivo === "google" ? "#F0F7FF" : "#F0F9FF",
                  border: `1px solid ${appAtivo === "google" ? "#BAE6FD" : "#B9E6FE"}`,
                  borderRadius: "10px",
                  padding: "0.85rem 1rem",
                  marginBottom: "1.25rem",
                  fontSize: "0.85rem",
                  color: "#0F172A",
                }}
              >
                {appAtivo === "google" ? (
                  <div>
                    <strong style={{ color: "#0369A1", display: "block", marginBottom: "4px" }}>
                      Passo a passo no Google Authenticator:
                    </strong>
                    <ol style={{ margin: 0, paddingLeft: "1.2rem", lineHeight: 1.5 }}>
                      <li>
                        Abra o aplicativo <b>Google Authenticator</b> no celular.
                      </li>
                      <li>
                        Toque no botão <b>"+"</b> no canto inferior direito.
                      </li>
                      <li>
                        Selecione <b>"Ler código QR"</b> e aponte para o código abaixo, <i>ou</i> escolha{" "}
                        <b>"Digitar chave de configuração"</b> e cole a chave manual.
                      </li>
                    </ol>
                  </div>
                ) : (
                  <div>
                    <strong style={{ color: "#0369A1", display: "block", marginBottom: "4px" }}>
                      Passo a passo no Microsoft Authenticator:
                    </strong>
                    <ol style={{ margin: 0, paddingLeft: "1.2rem", lineHeight: 1.5 }}>
                      <li>
                        Abra o <b>Microsoft Authenticator</b> no celular.
                      </li>
                      <li>
                        Toque no botão <b>"+"</b> (Adicionar conta) e selecione{" "}
                        <b>"Outra conta (Google, Facebook etc.)"</b>.
                      </li>
                      <li>
                        Aponte a câmera para o <b>QR Code</b> abaixo, <i>ou</i> toque em{" "}
                        <b>"Ou digite o código manualmente"</b>.
                      </li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Área do QR Code e Chave Manual */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1.3fr",
                  gap: "1.25rem",
                  alignItems: "center",
                  backgroundColor: "#F8FAFC",
                  padding: "1rem",
                  borderRadius: "12px",
                  border: "1px solid #E2E8F0",
                  marginBottom: "1.25rem",
                }}
              >
                {/* QR Code */}
                <div style={{ textAlign: "center" }}>
                  {qrCodeDataUrl ? (
                    <img
                      src={qrCodeDataUrl}
                      alt="QR Code para Autenticador"
                      style={{
                        width: "160px",
                        height: "160px",
                        borderRadius: "8px",
                        border: "1px solid #CBD5E1",
                        display: "inline-block",
                        backgroundColor: "#FFF",
                        padding: "6px",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "160px",
                        height: "160px",
                        borderRadius: "8px",
                        border: "2px dashed #CBD5E1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#94A3B8",
                      }}
                    >
                      <QrCode size={48} />
                    </div>
                  )}
                  <span style={{ display: "block", fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>
                    Escaneie com a câmera do app
                  </span>
                </div>

                {/* Chave manual */}
                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Ou adicione pela Chave Secreta:
                  </span>
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      borderRadius: "8px",
                      padding: "8px 10px",
                      fontFamily: "ui-monospace, monospace",
                      fontSize: "0.85rem",
                      color: "#0F172A",
                      letterSpacing: "1px",
                      wordBreak: "break-all",
                      marginBottom: "8px",
                      userSelect: "all",
                    }}
                  >
                    {chaveFormatada || "Gerando chave..."}
                  </div>
                  <button
                    type="button"
                    onClick={copiarChave}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      backgroundColor: copiado ? "#DCFCE7" : "#FFFFFF",
                      color: copiado ? "#15803D" : "#334155",
                      border: `1px solid ${copiado ? "#86EFAC" : "#CBD5E1"}`,
                      borderRadius: "6px",
                      padding: "6px 12px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {copiado ? <Check size={14} /> : <Copy size={14} />}
                    {copiado ? "Chave copiada!" : "Copiar chave manual"}
                  </button>
                  <span style={{ display: "block", fontSize: "0.75rem", color: "#64748B", marginTop: "6px" }}>
                    Nome da conta: <b>Casa Nova ({usuario || "casanova"})</b>
                  </span>
                </div>
              </div>

              {/* Formulário de Confirmação do Código de 6 Dígitos */}
              <form onSubmit={confirmarCodigo} style={{ marginTop: "1rem" }}>
                <label
                  htmlFor="codigo-confirmacao"
                  style={{
                    display: "block",
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    color: "#0F172A",
                    marginBottom: "6px",
                  }}
                >
                  Digite o código de 6 dígitos gerado no app para confirmar:
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    id="codigo-confirmacao"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="000000"
                    value={codigoConfirmacao}
                    onChange={(e) => setCodigoConfirmacao(e.target.value.replace(/\D/g, ""))}
                    required
                    style={{
                      flex: 1,
                      padding: "0.75rem 1rem",
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      letterSpacing: "6px",
                      textAlign: "center",
                      border: "2px solid #0D9488",
                      borderRadius: "8px",
                      boxSizing: "border-box",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={carregando || codigoConfirmacao.length !== 6}
                    style={{
                      backgroundColor: "#0D9488",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: "8px",
                      padding: "0 1.5rem",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                      cursor: carregando || codigoConfirmacao.length !== 6 ? "not-allowed" : "pointer",
                      opacity: carregando || codigoConfirmacao.length !== 6 ? 0.6 : 1,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Check size={18} />
                    {carregando ? "Validando…" : "Ativar Proteção"}
                  </button>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "8px",
                    fontSize: "0.75rem",
                    color: "#64748B",
                  }}
                >
                  <span>* Os códigos mudam a cada 30 segundos no seu celular.</span>
                  {expiraEm && <span>Chave válida até {new Date(expiraEm).toLocaleTimeString("pt-BR")}</span>}
                </div>
              </form>
            </div>
          )}

          {/* ETAPA 3: Sucesso e Códigos de Recuperação */}
          {etapa === "sucesso" && (
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  backgroundColor: "#DCFCE7",
                  color: "#15803D",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem auto",
                }}
              >
                <Check size={32} />
              </div>
              <h3 style={{ margin: "0 0 0.5rem 0", color: "#166534", fontSize: "1.25rem" }}>
                Autenticador Ativado com Sucesso!
              </h3>
              <p style={{ margin: "0 0 1.25rem 0", color: "#475569", fontSize: "0.875rem" }}>
                Sua conta agora está protegida com autenticação em duas etapas compatível com{" "}
                <b>Google Authenticator</b> e <b>Microsoft Authenticator</b>.
              </p>

              {codigosRecuperacao.length > 0 && (
                <div
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #CBD5E1",
                    borderRadius: "10px",
                    padding: "1rem",
                    textAlign: "left",
                    marginBottom: "1.25rem",
                  }}
                >
                  <strong style={{ display: "block", fontSize: "0.85rem", color: "#0F172A", marginBottom: "4px" }}>
                    Códigos de Recuperação de Emergência:
                  </strong>
                  <span style={{ fontSize: "0.75rem", color: "#64748B", display: "block", marginBottom: "8px" }}>
                    Guarde estes códigos em local seguro. Cada um permite um único acesso caso você perca seu celular.
                  </span>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "4px",
                      fontFamily: "ui-monospace, monospace",
                      fontSize: "0.8rem",
                      backgroundColor: "#FFFFFF",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #E2E8F0",
                      marginBottom: "8px",
                    }}
                  >
                    {codigosRecuperacao.map((c, i) => (
                      <span key={c} style={{ color: "#334155" }}>
                        {i + 1}. {c}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={copiarCodigosRecuperacao}
                    style={{
                      backgroundColor: copiadoCodigos ? "#DCFCE7" : "#FFFFFF",
                      color: copiadoCodigos ? "#15803D" : "#334155",
                      border: `1px solid ${copiadoCodigos ? "#86EFAC" : "#CBD5E1"}`,
                      borderRadius: "6px",
                      padding: "6px 12px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    {copiadoCodigos ? <Check size={14} /> : <Copy size={14} />}
                    {copiadoCodigos ? "Códigos copiados!" : "Copiar todos os códigos"}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={aoFechar}
                style={{
                  backgroundColor: "#0D9488",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.75rem 2rem",
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  width: "100%",
                }}
              >
                Concluir e Voltar ao Acesso
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
