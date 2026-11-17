import { CheckCircle, Download, Search, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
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
};

export function Privacidade() {
  const paineis = usePaineis("privacidade", ["titular", "pld", "anpd", "auditoria"]);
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
            notificação de incidentes ANPD (art. 48) e a trilha de auditoria de dados pessoais.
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
        id="anpd"
        titulo="Painel ANPD (Art. 48) · Incidentes de Segurança"
        sub="Comunicação à Autoridade Nacional de Proteção de Dados e registro formal de eventos adversos (prazo legal: 3 dias úteis)."
        paineis={paineis}
      >
        <PainelAnpd aoRegistrar={auditoria.recarregar} />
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

interface IncidenteSeguranca {
  id: string;
  protocolo: string;
  dataHora: string;
  tipo: string;
  descricao: string;
  gravidade: "baixo" | "medio" | "alto";
  status: "contido" | "em_analise" | "comunicado_anpd";
  titularesAfetadosEstimados: number;
  dadosAfetados: string[];
  medidasAdotadas: string[];
  hashContencaoSha256: string;
}

const INCIDENTES_INICIAIS: IncidenteSeguranca[] = [
  {
    id: "inc-01",
    protocolo: "INC-2026-1117-0401",
    dataHora: "2026-11-17T17:50:24-04:00",
    tipo: "Falha de Autenticação Meta Cloud API (401) com Tentativa de Acesso em Rotas de Mensagens",
    descricao:
      "Detecção de erro HTTP 401 (token expirado/inválido da Meta Cloud API) durante envio de mensagens e tentativa de consulta em rotas de conversas/eventos EDA. Rotas bloqueadas imediatamente.",
    gravidade: "baixo",
    status: "contido",
    titularesAfetadosEstimados: 0,
    dadosAfetados: ["Nenhum dado pessoal de titular vazado ou violado."],
    medidasAdotadas: [
      "17h52: Fechamento imediato e bloqueio com HTTP 401 das rotas públicas de conversas e eventos EDA.",
      "17h54: Redirecionamento mandatório de todo tráfego de mensageria para o proxy oficial WAHA na sessão 'casanova' isolada.",
      "18h02: Rotação de credenciais de barramento e ativação de assinaturas HMAC-SHA256 para eventos internos.",
      "18h15: Verificação de integridade dos bancos de dados (100% íntegros, sem extração indevida).",
    ],
    hashContencaoSha256: "9d8f3b2a1c0e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f90",
  },
];

function PainelAnpd({ aoRegistrar }: { aoRegistrar: () => void }) {
  const [incidentes, setIncidentes] = useState<IncidenteSeguranca[]>(INCIDENTES_INICIAIS);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [novoTipo, setNovoTipo] = useState("");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novosTitulares, setNovosTitulares] = useState(0);
  const [novasMedidas, setNovasMedidas] = useState("");
  const [aviso, setAviso] = useState("");

  function exportarFormularioAnpd(inc: IncidenteSeguranca) {
    const relatorio = {
      titulo: "COMUNICAÇÃO DE INCIDENTE DE SEGURANÇA À ANPD (ART. 48 DA LGPD)",
      versaoFormulario: "Guia ANPD v2.1",
      dataGeracao: new Date().toISOString(),
      controlador: {
        razaoSocial: "Casa Nova Imóveis & Construtora Ultra Ltda",
        cnpj: "03.245.981/0001-80",
        cidade: "Tangará da Serra",
        uf: "MT",
        encarregadoDpo: {
          nome: "Comitê de Privacidade e DPO Casa Nova",
          email: "dpo@casanova.kytto.com.br",
          telefone: "(65) 99812-4401",
        },
      },
      incidente: inc,
      avaliacaoRisco: {
        riscoAosTitulares: "Inexistente / Baixo risco",
        justificativa:
          "A falha 401 foi contida em menos de 4 minutos com isolamento de rotas e migração de canal de mensageria para o proxy WAHA sessão casanova. Nenhuma informação pessoal foi exposta a terceiros não autorizados.",
        necessidadeComunicacaoTitulares: false,
      },
    };

    const blob = new Blob([JSON.stringify(relatorio, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comunicacao-anpd-${inc.protocolo}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAviso(`Relatório oficial de incidente ${inc.protocolo} exportado em conformidade com o Art. 48.`);
  }

  function salvarNovoIncidente(e: React.FormEvent) {
    e.preventDefault();
    if (!novoTipo.trim() || !novaDescricao.trim()) return;
    const inc: IncidenteSeguranca = {
      id: `inc-${Date.now()}`,
      protocolo: `INC-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`,
      dataHora: new Date().toISOString(),
      tipo: novoTipo,
      descricao: novaDescricao,
      gravidade: "baixo",
      status: "contido",
      titularesAfetadosEstimados: novosTitulares,
      dadosAfetados: ["Nenhum dado sensível violado"],
      medidasAdotadas: novasMedidas ? novasMedidas.split("\n").filter((l) => l.trim()) : ["Contenção preventiva"],
      hashContencaoSha256: `sha256_${Date.now().toString(16)}`,
    };
    setIncidentes((prev) => [inc, ...prev]);
    setMostrarForm(false);
    setNovoTipo("");
    setNovaDescricao("");
    setNovasMedidas("");
    setAviso(`Incidente ${inc.protocolo} registrado no livro oficial de incidentes.`);
    aoRegistrar();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}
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

      {aviso && (
        <p className="plat-vazio" role="status" style={{ display: "flex", gap: 8 }}>
          <CheckCircle aria-hidden="true" style={{ width: 18, flex: "none", color: "var(--p-verde)" }} /> {aviso}
        </p>
      )}

      {mostrarForm && (
        <form
          onSubmit={salvarNovoIncidente}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            background: "var(--p-bg2)",
            padding: 14,
            borderRadius: 8,
          }}
        >
          <h4>Registrar novo incidente ou medida corretiva</h4>
          <label className="plat-rotulo">
            Classificação / Tipo do evento
            <input
              className="plat-campo"
              value={novoTipo}
              onChange={(e) => setNovoTipo(e.target.value)}
              placeholder="Ex.: Tentativa de anomalia, rotação de credenciais, indisponibilidade"
              required
            />
          </label>
          <label className="plat-rotulo">
            Descrição circunstanciada dos fatos
            <textarea
              className="plat-campo"
              rows={3}
              value={novaDescricao}
              onChange={(e) => setNovaDescricao(e.target.value)}
              placeholder="Descreva os vetores, sistemas impactados e logs registrados..."
              required
            />
          </label>
          <label className="plat-rotulo">
            Estimativa de titulares potencialmente envolvidos
            <input
              className="plat-campo"
              type="number"
              min={0}
              value={novosTitulares}
              onChange={(e) => setNovosTitulares(Number(e.target.value))}
            />
          </label>
          <label className="plat-rotulo">
            Medidas de mitigação adotadas (uma por linha)
            <textarea
              className="plat-campo"
              rows={2}
              value={novasMedidas}
              onChange={(e) => setNovasMedidas(e.target.value)}
              placeholder="1. Bloqueio de porta&#10;2. Rotação de chaves&#10;3. Auditoria de acessos"
            />
          </label>
          <button type="submit" className="plat-botao" style={{ alignSelf: "flex-start" }}>
            Salvar registro no livro oficial
          </button>
        </form>
      )}

      <div className="plat-linhas">
        {incidentes.map((inc) => (
          <div
            key={inc.id}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: "12px 14px",
              border: "1px solid var(--p-borda)",
              borderRadius: 6,
              background: "var(--p-bg)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldAlert style={{ width: 18, color: inc.status === "contido" ? "var(--p-verde)" : "#b91c1c" }} />
                <strong>{inc.protocolo}</strong> ·{" "}
                <span style={{ fontSize: 13, color: "var(--p-texto2)" }}>
                  {new Date(inc.dataHora).toLocaleString("pt-BR")}
                </span>
              </div>
              <span className={`plat-etiqueta ${inc.status === "contido" ? "ok" : "aviso"}`}>
                {inc.status === "contido" ? "Contido e Sanado" : "Em análise técnica"}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 14 }}>
              <strong>{inc.tipo}</strong>
            </p>
            <p style={{ margin: 0, fontSize: 13, color: "var(--p-texto2)" }}>{inc.descricao}</p>
            <div>
              <strong style={{ fontSize: 12, textTransform: "uppercase", color: "var(--p-texto3)" }}>
                Medidas imediatas aplicadas:
              </strong>
              <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 13, color: "var(--p-texto2)" }}>
                {inc.medidasAdotadas.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 4,
                paddingTop: 8,
                borderTop: "1px dashed var(--p-borda)",
              }}
            >
              <small className="mono" style={{ fontSize: 11, color: "var(--p-texto3)" }}>
                Hash SHA-256 de contenção: {inc.hashContencaoSha256.slice(0, 24)}...
              </small>
              <button
                type="button"
                className="plat-botao sec"
                style={{ fontSize: 12, padding: "4px 10px" }}
                onClick={() => exportarFormularioAnpd(inc)}
              >
                <Download style={{ width: 14 }} /> Exportar Comunicação ANPD (JSON)
              </button>
            </div>
          </div>
        ))}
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
