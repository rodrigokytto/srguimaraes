import { CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Privacidade() {
  const site = useSite();
  useSeo({ titulo: `Privacidade & Exclusão de Conta · ${site.marca.nomeCurto}` });

  const [identificador, setIdentificador] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const [protocoloExclusao, setProtocoloExclusao] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  /** O pedido vai para o Encarregado de Dados (DPO) na plataforma; o protocolo é o que a plataforma devolve. */
  const handleExcluirConta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identificador.trim() || !confirmado) return;
    setCarregando(true);
    setErroExclusao(null);
    try {
      const r = await fetch("/api/publico/privacidade/pedido-exclusao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identificador: identificador.trim(), confirmado: true }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; protocolo?: string; erro?: string };
      if (!r.ok || !j.ok || !j.protocolo) {
        setErroExclusao(j.erro ?? `Não foi possível registrar o pedido (erro ${r.status}). Tente de novo.`);
        return;
      }
      // Encerra a sessão neste aparelho; a exclusão dos dados é feita pelo Encarregado.
      try {
        sessionStorage.clear();
        localStorage.removeItem("painel-token");
        localStorage.removeItem("cliente-token");
        localStorage.removeItem("imoveis-favoritos");
      } catch {
        /* ignora falha de storage */
      }
      setProtocoloExclusao(j.protocolo);
    } catch {
      setErroExclusao("Sem conexão com a plataforma. O pedido não foi enviado; tente de novo.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div
      className="conteudo pagina texto-corrido"
      style={{ maxWidth: "800px", margin: "0 auto", padding: "24px 16px" }}
    >
      <h1>Como usamos seus dados</h1>
      <p>
        A <strong>{site.marca.nome}</strong> ({site.marca.creci}) usa os dados que você informa nos formulários (nome,
        telefone, e-mail e preferências imobiliárias) estritamente para responder ao seu pedido: agendar visitas, levar
        propostas ao proprietário, simular financiamento habitacional ou avisar sobre imóveis compatíveis com o seu
        perfil, em total conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 - LGPD).
      </p>

      <h2>O que guardamos neste aparelho</h2>
      <p>
        Seus imóveis favoritos e o aviso de privacidade ficam salvos exclusivamente na memória local do seu aparelho
        (navegador ou aplicativo). Não utilizamos cookies de propaganda nem compartilhamos rastreadores de terceiros com
        redes sociais ou plataformas de anúncios.
      </p>

      <h2>Ofertas das empresas do grupo</h2>
      <p>
        A imobiliária faz parte de um grupo empresarial integrado. Somente enviamos ofertas complementares caso você
        tenha autorizado expressamente essa opção no formulário de contato. Você pode revogar sua autorização a qualquer
        momento através dos canais de atendimento ou pelo formulário abaixo.
      </p>

      <h2>Seus Direitos como Titular (Art. 18 da LGPD)</h2>
      <p>
        Você tem o direito de confirmar a existência de tratamento, acessar seus dados, corrigir dados incompletos ou
        desatualizados, anonimizar, bloquear ou eliminar dados desnecessários ou tratados em desconformidade com a lei,
        além de revogar seu consentimento.
      </p>

      <div
        id="excluir-conta"
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "24px",
          marginTop: "32px",
          boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <Trash2 size={24} color="#e11d48" />
          <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#1e293b" }}>
            Exclusão de Conta e Eliminação de Dados Pessoais
          </h2>
        </div>
        <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 16px 0", lineHeight: 1.5 }}>
          <strong>Tem conta na Área do Cliente (site ou app)?</strong> Exclua na hora: entre, abra{" "}
          <Link to="/cliente?aba=acesso">Meu acesso</Link> e use <strong>Excluir minha conta</strong>. O login deixa de
          funcionar e as sessões abertas são encerradas. Contratos, recibos e cobranças ficam guardados só pelo prazo da
          lei.
        </p>
        <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 16px 0", lineHeight: 1.5 }}>
          Não tem conta, ou quer apagar dados de formulários e atendimentos? Use o pedido abaixo: ele vai para o
          Encarregado de Dados, que responde no prazo da LGPD (art. 18).
        </p>

        {protocoloExclusao ? (
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #86efac",
              borderRadius: "8px",
              padding: "16px",
              color: "#166534",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontWeight: "bold",
                fontSize: "15px",
                marginBottom: "6px",
              }}
            >
              <CheckCircle2 size={20} color="#16a34a" /> Pedido de exclusão registrado
            </div>
            <p style={{ fontSize: "13px", margin: "0 0 8px 0", lineHeight: 1.5 }}>
              O pedido para o contato <strong>{identificador}</strong> foi enviado ao Encarregado de Dados. Vamos
              confirmar a sua identidade por esse contato e responder em até 15 dias. Dados que a lei manda guardar
              (contratos, notas fiscais) ficam pelo prazo legal. A sessão neste aparelho foi encerrada.
            </p>
            <div
              style={{
                fontSize: "12px",
                background: "#dcfce7",
                padding: "6px 10px",
                borderRadius: "6px",
                display: "inline-block",
                fontWeight: "bold",
              }}
            >
              Protocolo: {protocoloExclusao}
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleExcluirConta(e)}
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            {erroExclusao && (
              <p role="alert" style={{ color: "#b91c1c", fontWeight: 600, margin: 0 }}>
                {erroExclusao}
              </p>
            )}
            <div>
              <label
                htmlFor="identificador-exclusao"
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: "bold",
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                E-mail ou Telefone com DDD cadastrado:
              </label>
              <input
                id="identificador-exclusao"
                type="text"
                placeholder="Ex: seuemail@exemplo.com ou (65) 99999-9999"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                cursor: "pointer",
                fontSize: "13px",
                color: "#475569",
              }}
            >
              <input
                type="checkbox"
                checked={confirmado}
                onChange={(e) => setConfirmado(e.target.checked)}
                style={{ marginTop: "2px" }}
                required
              />
              <span>
                Confirmo que desejo excluir minha conta de usuário, revogar todos os consentimentos de atendimento e
                solicitar a eliminação dos meus dados pessoais das bases da Guimarães Construtora.
              </span>
            </label>

            <button
              type="submit"
              disabled={carregando || !identificador.trim() || !confirmado}
              style={{
                alignSelf: "flex-start",
                background: "#e11d48",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                padding: "10px 18px",
                fontWeight: "bold",
                fontSize: "13px",
                cursor: carregando || !identificador.trim() || !confirmado ? "not-allowed" : "pointer",
                opacity: carregando || !identificador.trim() || !confirmado ? 0.6 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Trash2 size={16} />
              {carregando ? "Processando Exclusão..." : "Confirmar Exclusão de Conta e Dados"}
            </button>
          </form>
        )}
      </div>

      <div
        style={{
          marginTop: "24px",
          fontSize: "13px",
          color: "#64748b",
          borderTop: "1px solid #f1f5f9",
          paddingTop: "16px",
        }}
      >
        <p>
          Encarregado pelo Tratamento de Dados Pessoais (DPO): Rodrigo Ribeiro Gonçalves
          <br />
          Canal Direto de Privacidade:{" "}
          <a href="mailto:privacidade@casanovaimoveistga.com.br" style={{ color: "#E0531A" }}>
            privacidade@casanovaimoveistga.com.br
          </a>{" "}
          ou{" "}
          <a href={`mailto:${site.contatos.email || "contato@srguimaraes.com.br"}`} style={{ color: "#E0531A" }}>
            {site.contatos.email || "contato@casanovaimoveistga.com.br"}
          </a>
        </p>
      </div>
    </div>
  );
}
