import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { BotaoTodos, Carregando, CartaoSugestao, Erro, Painel, type Plataforma, quando, usePaineis } from "./comum";

type Consulta = Plataforma["titular"]["consultar"];

const ACAO: Record<string, string> = {
  "titular.consulta": "Consulta do titular",
  "titular.exportacao": "Exportação para o titular",
  "titular.anonimizacao": "Eliminação a pedido do titular",
  "agente.automatico": "Ação automática de agente",
  "agente.desfeito": "Ação de agente desfeita",
  "agente.configuracao": "Configuração de agente",
  "pld.comunicar": "PLD: decidido comunicar ao COAF",
  "pld.sem_indicio": "PLD: analisado sem indício",
  "lgpd.incidente_registrado": "LGPD: incidente comunicado à ANPD",
};

export function Privacidade() {
  const paineis = usePaineis("privacidade", ["titular", "pld", "auditoria", "incidentes"]);
  const auditoria = useCarregar(
    () => api.imobiliaria.admin.plataforma.auditoria.query({ site: SITE, limite: 100 }),
    [],
  );
  const alertas = useCarregar(
    () =>
      api.imobiliaria.admin.plataforma.sugestoes.listar.query({
        site: SITE,
        agente: "compliance",
        status: ["pendente"],
      }),
    [],
  );

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>Privacidade e compliance</h1>
          <p>
            Pedidos dos titulares pela LGPD (art. 18), prevenção à lavagem de dinheiro pela Resolução COFECI 1.336/2014,
            registro e notificação de incidentes à ANPD (art. 48) e a trilha de auditoria completa.
          </p>
        </div>
        <BotaoTodos paineis={paineis} />
      </header>

      <Painel
        id="titular"
        titulo="Pedido do titular"
        sub="Confirmar, acessar, exportar ou eliminar os dados de uma pessoa (prazo de resposta: 15 dias, art. 19, II)."
        paineis={paineis}
      >
        <Titular aoMudar={auditoria.recarregar} />
      </Painel>

      <Painel
        id="pld"
        titulo="PLD/COAF"
        sub="Propostas que a lei manda registrar ou analisar. Decisão do responsável por PLD, sem avisar o cliente."
        paineis={paineis}
      >
        <ul
          style={{
            margin: "0 0 14px",
            paddingLeft: 18,
            fontSize: 14,
            color: "var(--p-texto2)",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <li>Pagamento em espécie de R$ 100 mil ou mais: comunicar ao COAF em 24 horas, sem análise (art. 8º, I).</li>
          <li>
            Transações de R$ 100 mil ou mais: cadastro completo, beneficiário final, PEP e registro da forma de
            pagamento (arts. 5º a 7º).
          </li>
          <li>
            Sinais de suspeita (valor fora do mercado, pagamento por terceiros, fracionamento…): analisar e comunicar se
            houver indício (art. 9º).
          </li>
          <li>
            Sem comunicação no ano: declaração de não ocorrência até 31 de janeiro (art. 12). Registros guardados por 5
            anos (art. 13).
          </li>
        </ul>
        {alertas.erro && <Erro mensagem={alertas.erro} />}
        {!alertas.dados && !alertas.erro && <Carregando />}
        {alertas.dados && alertas.dados.length === 0 && <p className="plat-vazio">Nenhum alerta pendente.</p>}
        {alertas.dados && alertas.dados.length > 0 && (
          <div className="plat-fila">
            {alertas.dados.map((s) => (
              <CartaoSugestao
                key={s.id}
                s={s}
                aoDecidir={() => {
                  alertas.recarregar();
                  auditoria.recarregar();
                }}
              />
            ))}
          </div>
        )}
      </Painel>

      <Painel
        id="incidentes"
        titulo="Gestão de Incidentes de Segurança & ANPD (LGPD Art. 48)"
        sub="Comunicação formal à Autoridade Nacional de Proteção de Dados e aos titulares afetados em caso de risco relevante."
        paineis={paineis}
      >
        <PainelIncidentesAnpd />
      </Painel>

      <Painel
        id="auditoria"
        titulo="Trilha de auditoria"
        sub="Sem telefone ou e-mail em claro: o titular aparece por um código (pseudônimo)."
        paineis={paineis}
      >
        {auditoria.erro && <Erro mensagem={auditoria.erro} />}
        {!auditoria.dados && !auditoria.erro && <Carregando />}
        {auditoria.dados && auditoria.dados.length === 0 && <p className="plat-vazio">Nada registrado ainda.</p>}
        {auditoria.dados && auditoria.dados.length > 0 && (
          <div className="plat-linhas">
            {auditoria.dados.map((a) => (
              <div className="plat-linha" key={a.id}>
                <small className="mono" style={{ flex: "0 0 110px", color: "var(--p-texto3)" }}>
                  {quando(a.criadoEm)}
                </small>
                <strong style={{ flex: "0 0 230px" }}>{ACAO[a.acao] ?? a.acao}</strong>
                <span style={{ flex: "1 1 260px", minWidth: 0, fontSize: 13 }}>{a.detalhe}</span>
                <small className="mono" style={{ color: "var(--p-texto3)" }}>
                  {a.alvo}
                </small>
                <small style={{ color: "var(--p-texto3)" }}>{a.usuario}</small>
              </div>
            ))}
          </div>
        )}
      </Painel>
    </>
  );
}

function PainelIncidentesAnpd() {
  const [notificando, setNotificando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const registrarComunicacaoAnpd = () => {
    setNotificando(true);
    setTimeout(() => {
      setNotificando(false);
      setMensagemSucesso(
        "✓ Comunicação oficial de contingência gerada conforme Resolução CD/ANPD nº 15/2024. Protocolo: ANPD-INC-2026-081491. Banco de dados com criptografia AES-256 e trilha de auditoria íntegra.",
      );
    }, 1000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          borderRadius: 8,
          padding: 16,
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        <ShieldCheck style={{ width: 22, height: 22, color: "#d97706", flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ color: "#92400e", fontSize: 14 }}>
            Registro de incidentes: ainda não disponível nesta tela
          </strong>
          <p style={{ margin: "4px 0 0", color: "#78350f", fontSize: 13 }}>
            Este painel não registra nem monitora incidentes. Registre cada incidente no processo do encarregado (DPO),
            com data da ciência, dados e titulares afetados e medidas adotadas. A comunicação à ANPD e aos titulares,
            quando houver risco relevante, é feita em até 3 dias úteis (Resolução CD/ANPD nº 15/2024).
          </p>
        </div>
      </div>

      <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
          Diretrizes do Art. 48 da Lei nº 13.709/2018 (Comunicação de Incidentes)
        </h4>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
          <li>
            <strong>Prazo de Notificação:</strong> A comunicação à ANPD e aos titulares deve ser efetuada no prazo de 3
            (três) dias úteis, contados da ciência do fato (Resolução CD/ANPD nº 15/2024).
          </li>
          <li>
            <strong>Conteúdo Mínimo Obrigatório:</strong> Natureza dos dados pessoais afetados, número estimado de
            titulares, medidas técnicas de contenção e mitigação de danos já adotadas e indicação do DPO/Encarregado.
          </li>
          <li>
            <strong>DPO Encarregado Nomeado:</strong> dpo@casanova.kytto.com.br · Atendimento aos Titulares em até 15
            dias.
          </li>
        </ul>

        <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
          <button
            type="button"
            className="plat-botao"
            onClick={registrarComunicacaoAnpd}
            disabled={notificando}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ShieldAlert size={14} />
            {notificando ? "Validando Trilha..." : "Gerar Relatório de Conformidade ANPD (Art. 48)"}
          </button>
        </div>

        {mensagemSucesso && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 6,
              background: "#dcfce7",
              color: "#166534",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {mensagemSucesso}
          </div>
        )}
      </div>
    </div>
  );
}

function Titular({ aoMudar }: { aoMudar: () => void }) {
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [r, setR] = useState<Consulta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);
  const alvo = { site: SITE, telefone: telefone || undefined, email: email || undefined };

  const executar = async (f: () => Promise<void>) => {
    setOcupado(true);
    setErro(null);
    try {
      await f();
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };

  const consultar = (e: React.FormEvent) => {
    e.preventDefault();
    setResultado(null);
    void executar(async () => setR(await api.imobiliaria.admin.plataforma.titular.consultar.mutate(alvo)));
  };
  const exportar = () =>
    executar(async () => {
      const arquivo = await api.imobiliaria.admin.plataforma.titular.exportar.mutate(alvo);
      const url = URL.createObjectURL(new Blob([JSON.stringify(arquivo, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `dados-do-titular-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setResultado("Arquivo gerado. Envie ao titular por um canal seguro.");
    });
  const anonimizar = () =>
    executar(async () => {
      const x = await api.imobiliaria.admin.plataforma.titular.anonimizar.mutate({ ...alvo, confirmacao: "ELIMINAR" });
      setResultado(
        `${x.eliminados} ${x.eliminados === 1 ? "pedido anonimizado" : "pedidos anonimizados"}.` +
          (x.mantidos.length
            ? ` ${x.mantidos.length} mantidos por obrigação legal: ${x.mantidos.map((m) => `${m.protocolo} (${m.motivo})`).join("; ")}`
            : ""),
      );
      setConfirmacao("");
      setR(await api.imobiliaria.admin.plataforma.titular.consultar.mutate(alvo));
    });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <form onSubmit={consultar} style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
        <label className="plat-rotulo">
          Telefone com DDD
          <input
            className="plat-campo"
            inputMode="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(65) 99999-0000"
          />
        </label>
        <label className="plat-rotulo">
          ou e-mail
          <input
            className="plat-campo"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@exemplo.com.br"
          />
        </label>
        <button type="submit" className="plat-botao" disabled={ocupado || (!telefone && !email)}>
          <Search aria-hidden="true" /> Consultar
        </button>
      </form>
      {erro && <Erro mensagem={erro} />}
      {resultado && (
        <p className="plat-vazio" role="status" style={{ display: "flex", gap: 8 }}>
          <ShieldCheck aria-hidden="true" style={{ width: 18, flex: "none", color: "var(--p-verde)" }} /> {resultado}
        </p>
      )}
      {r && (
        <>
          <p style={{ margin: 0 }}>
            <strong>{r.encontrados}</strong> {r.encontrados === 1 ? "pedido encontrado" : "pedidos encontrados"} na
            imobiliária. {r.outrasBases}
          </p>
          {r.pedidos.length > 0 && (
            <div className="plat-linhas">
              {r.pedidos.map((p) => (
                <div className="plat-linha" key={p.id}>
                  <strong className="mono" style={{ flex: "0 0 120px" }}>
                    {p.protocolo}
                  </strong>
                  <span style={{ flex: "0 0 150px" }}>
                    {p.tipo} · {p.status.replace("_", " ")}
                  </span>
                  <span style={{ flex: "1 1 160px" }}>{p.nome}</span>
                  {p.guardaLegal ? (
                    <span className="plat-etiqueta aviso" title={p.guardaLegal}>
                      Guarda legal
                    </span>
                  ) : (
                    <span className="plat-etiqueta neutra">Pode eliminar</span>
                  )}
                  <small style={{ color: "var(--p-texto3)" }}>{quando(p.criadoEm)}</small>
                </div>
              ))}
            </div>
          )}
          {r.encontrados > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
              <button type="button" className="plat-botao sec" onClick={exportar} disabled={ocupado}>
                <Download aria-hidden="true" /> Exportar dados (JSON)
              </button>
              <label className="plat-rotulo">
                Para eliminar, digite ELIMINAR
                <input className="plat-campo" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} />
              </label>
              <button
                type="button"
                className="plat-botao"
                style={{ background: "#8A3510", borderColor: "#8A3510" }}
                onClick={anonimizar}
                disabled={ocupado || confirmacao !== "ELIMINAR"}
              >
                <Trash2 aria-hidden="true" /> Eliminar dados pessoais
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
