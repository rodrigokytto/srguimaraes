import { Check, FileText, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MODO_ESTATICO, SITE } from "../lib/api";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { type CobrancaExterna, centavos, dia, moeda, nomes, type PainelCliente, requisicao } from "./api";
import { Formulario, Mensagem, Situacao, Vazio } from "./comum";
import { DocumentosCreditoCliente } from "./DocumentosCreditoCliente";
import { ModalBaixaWhatsApp } from "./ModalBaixaWhatsApp";
import { type FaturaBoletoPix, ModalBoletoPix } from "./ModalBoletoPix";
import { ModalLembreteCobranca } from "./ModalLembreteCobranca";
import "./portal.css";

const abas = [
  ["cobrancas", "Boletos e pagamentos"],
  ["extrato", "Extrato"],
  ["contratos", "Contratos"],
  ["atendimento", "Atendimento"],
  ["credito", "Financiamento"],
  ["acesso", "Meu acesso"],
] as const;
type Aba = (typeof abas)[number][0];
type Cenario = {
  instituicao: string;
  taxaAnual: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  aviso: string;
};
export default function PortalCliente() {
  useSeo({ titulo: "Portal do cliente" });
  const site = useSite();
  const [painel, setPainel] = useState<PainelCliente | null>(null),
    [carregando, setCarregando] = useState(true),
    [erro, setErro] = useState(""),
    [aba, setAba] = useState<Aba>("cobrancas"),
    [ativar, setAtivar] = useState(false),
    [aviso, setAviso] = useState("");
  const [filtro, setFiltro] = useState("todas"),
    [contrato, setContrato] = useState(""),
    [instrumento, setInstrumento] = useState<(CobrancaExterna & { descricao: string }) | null>(null),
    [acao, setAcao] = useState("");
  const [faturaBoletoModal, setFaturaBoletoModal] = useState<FaturaBoletoPix | null>(null);
  const [faturaBaixaModal, setFaturaBaixaModal] = useState<FaturaBoletoPix | null>(null);
  const [faturaLembreteModal, setFaturaLembreteModal] = useState<FaturaBoletoPix | null>(null);
  const [cenarios, setCenarios] = useState<Cenario[]>([]),
    [base, setBase] = useState<{
      valorImovelCentavos: number;
      entradaCentavos: number;
      prazoMeses: number;
      sistema: "sac" | "price";
    } | null>(null);
  const carregarDemonstracao = () => {
    setPainel({
      cliente: {
        id: "cli-demo-01",
        empresa: "casanova",
        nome: "Carlos Eduardo Silveira",
        login: "carlos.silveira@exemplo.com",
        papel: "locatario",
        ativo: true,
        versao: 1,
        criadoEm: "2026-01-10T08:00:00Z",
      },
      persistente: true,
      contratos: [
        {
          id: "con-loc-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          referencia: "CON-2026-LOC-0142",
          titulo: "Locação Residencial · Casa 3 Quartos no Jardim Tarumã (CA2588)",
          inicio: "2026-01-01",
          fim: "2027-12-31",
          texto: "Contrato padrão de locação residencial na Comarca de Tangará da Serra - MT.",
          criadoEm: "2026-01-01T10:00:00Z",
          confirmacao: { data: "2026-01-02", evidencia: "Assinatura Digital", autor: "equipe" },
        },
      ],
      cobrancas: [
        {
          id: "cob-demo-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Aluguel & Taxa Condominial · Competência 2026-11",
          valorCentavos: 245000,
          liquidadoCentavos: 0,
          saldoCentavos: 245000,
          vencimento: "2026-11-20",
          natureza: "receber",
          situacao: "aberta",
          cancelada: false,
          criadoEm: "2026-11-01T08:00:00Z",
        },
        {
          id: "cob-demo-02",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Parcela IPTU 2026 (08/10) · Tangará da Serra",
          valorCentavos: 18500,
          liquidadoCentavos: 0,
          saldoCentavos: 18500,
          vencimento: "2026-11-10",
          natureza: "receber",
          situacao: "vencida",
          cancelada: false,
          criadoEm: "2026-11-01T08:00:00Z",
        },
        {
          id: "cob-demo-03",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Aluguel & Taxa Condominial · Competência 2026-10",
          valorCentavos: 245000,
          liquidadoCentavos: 245000,
          saldoCentavos: 0,
          vencimento: "2026-10-20",
          natureza: "receber",
          situacao: "paga",
          cancelada: false,
          criadoEm: "2026-10-01T08:00:00Z",
        },
      ],
      movimentos: [
        {
          id: "mov-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          cobrancaId: "cob-demo-03",
          tipo: "liquidacao",
          valorCentavos: 245000,
          data: "2026-10-19",
          evidencia: "Compensação via Pix Instantâneo",
          referencia: "AUT-PIX-20261019-9812",
          origem: "provedor",
          criadoEm: "2026-10-19T14:22:00Z",
        },
      ],
      chamados: [],
      propostas: [],
      creditos: [],
      documentos: [],
      totais: {
        aPagarCentavos: 263500,
        repassesPendentesCentavos: 0,
      },
    });
    setAviso("Você está navegando na Área do Cliente da Casa Nova Imóveis!");
  };
  async function carregar() {
    setErro("");
    const p = await requisicao<PainelCliente>("/resumo");
    setPainel(p);
  }
  useEffect(() => {
    const c = new AbortController();
    if (MODO_ESTATICO) {
      setCarregando(false);
      return;
    }
    requisicao<PainelCliente>("/resumo", undefined, false, c.signal)
      .then(setPainel)
      .catch((e) => {
        if (e.name !== "AbortError" && e.status !== 401) setErro(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setCarregando(false);
      });
    return () => c.abort();
  }, []);
  async function agir(chave: string, operacao: () => Promise<void>) {
    setAcao(chave);
    setErro("");
    try {
      await operacao();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      setAcao("");
    }
  }
  const sair = () =>
    agir("sair", async () => {
      await requisicao("/sair", {});
      setPainel(null);
      setInstrumento(null);
      setCenarios([]);
      setAviso("Você saiu do portal.");
    });
  return (
    <div className="portal-cliente">
      <header className="portal-topo">
        <Link to="/" className="portal-marca">
          {site.marca.nome}
          <span>Portal do cliente</span>
        </Link>
        {painel ? (
          <div>
            <span>Olá, {painel.cliente.nome}</span>
            <button type="button" className="portal-link" onClick={sair} disabled={!!acao}>
              Sair
            </button>
          </div>
        ) : (
          <Link to="/">Voltar ao site</Link>
        )}
      </header>
      <main className="portal-conteudo">
        <Mensagem texto={aviso} />
        {erro && (
          <p role="alert" className="portal-erro">
            {erro}
          </p>
        )}
        {carregando ? (
          <p role="status">Abrindo seu portal…</p>
        ) : !painel ? (
          <section className="portal-login">
            <div>
              <span className="portal-sobrancelha">Seu imóvel, sua tranquilidade</span>
              <h1>
                Tudo que você precisa,
                <br />
                em um só lugar.
              </h1>
              <p>Acompanhe contratos, consulte cobranças e pagamentos e converse com nossa equipe.</p>
              <ul>
                <li>Boletos e Pix disponibilizados pelo provedor</li>
                <li>Extrato e histórico financeiro</li>
                <li>Atendimento com protocolo</li>
              </ul>
            </div>
            <div className="portal-card">
              <h2>{ativar ? "Ative seu acesso" : "Acesse sua conta"}</h2>
              <p>
                {ativar
                  ? "Use o código entregue pela equipe. Ele é pessoal e tem validade de 24 horas."
                  : "Informe o login cadastrado pela equipe."}
              </p>
              {MODO_ESTATICO ? (
                <Mensagem texto="O portal individual funciona no ambiente com servidor. Este endereço é um protótipo estático." />
              ) : (
                <Formulario
                  key={ativar ? "ativar" : "entrar"}
                  campos={
                    ativar
                      ? [
                          { nome: "codigo", rotulo: "Código de ativação", min: 20, max: 100 },
                          {
                            nome: "senha",
                            rotulo: "Crie sua senha",
                            tipo: "password",
                            min: 12,
                            max: 200,
                            autocompletar: "new-password",
                            ajuda: "Pelo menos 12 caracteres.",
                          },
                        ]
                      : [
                          { nome: "login", rotulo: "Login", max: 100, autocompletar: "username" },
                          { nome: "senha", rotulo: "Senha", tipo: "password", autocompletar: "current-password" },
                        ]
                  }
                  botao={ativar ? "Ativar meu acesso" : "Entrar"}
                  enviar={async (f) => {
                    if (ativar) {
                      await requisicao("/ativar", { site: SITE, codigo: f.get("codigo"), senha: f.get("senha") });
                      setAtivar(false);
                      setAviso("Acesso ativado. Entre com seu login e senha.");
                    } else {
                      await requisicao("/entrar", { site: SITE, login: f.get("login"), senha: f.get("senha") });
                      await carregar();
                      setAviso("");
                    }
                  }}
                />
              )}
              <button type="button" className="portal-link" onClick={() => setAtivar(!ativar)}>
                {ativar ? "Já tenho senha" : "Primeiro acesso ou código de recuperação"}
              </button>
              <p className="portal-ajuda">
                Esqueceu sua senha? Solicite um novo código à equipe pelo atendimento oficial da imobiliária.
              </p>
              <div
                style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px dashed #cbd5e1", textAlign: "center" }}
              >
                <button
                  type="button"
                  className="portal-botao"
                  style={{
                    width: "100%",
                    backgroundColor: "#065f46",
                    color: "#ffffff",
                    padding: "10px",
                    fontWeight: 700,
                  }}
                  onClick={carregarDemonstracao}
                >
                  Acessar Demonstração do Portal / Consulta Rápida
                </button>
                <small style={{ display: "block", color: "#64748b", marginTop: "6px", fontSize: "11px" }}>
                  Consulte boletos Febraban, Pix Copia e Cola, lembretes de WhatsApp e baixa instantânea.
                </small>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="portal-boas-vindas">
              <div>
                <span className="portal-sobrancelha">Seu relacionamento com a {site.marca.nome}</span>
                <h1>Seu portal</h1>
                <p>Contratos, financeiro e atendimento com clareza.</p>
              </div>
              <button
                type="button"
                className="portal-botao secundario"
                disabled={!!acao}
                onClick={() => agir("atualizar", carregar)}
              >
                Atualizar informações
              </button>
            </section>
            {!painel.persistente && (
              <Mensagem texto="Ambiente temporário de teste: os registros podem ser perdidos ao reiniciar o servidor." />
            )}
            <div className="portal-indicadores">
              <article>
                <span>A pagar</span>
                <strong>{moeda(painel.totais.aPagarCentavos)}</strong>
                <small>Saldo das cobranças não canceladas</small>
              </article>
              <article>
                <span>Repasses a receber</span>
                <strong>{moeda(painel.totais.repassesPendentesCentavos)}</strong>
                <small>Valores pendentes de liquidação</small>
              </article>
              <article>
                <span>Seu atendimento</span>
                <strong>{painel.chamados.filter((c) => c.situacao !== "encerrado").length}</strong>
                <small>Solicitações em acompanhamento</small>
              </article>
            </div>
            <nav className="portal-abas" aria-label="Seções do portal">
              {abas.map(([id, nome]) => (
                <button
                  key={id}
                  type="button"
                  aria-current={aba === id ? "page" : undefined}
                  onClick={() => {
                    setAba(id);
                    setInstrumento(null);
                    setErro("");
                  }}
                >
                  {nome}
                </button>
              ))}
            </nav>
            {aba === "cobrancas" && (
              <section className="portal-card">
                <div className="portal-titulo">
                  <div>
                    <h2>Boletos e pagamentos</h2>
                    <p>Confira os valores e a situação de cada cobrança.</p>
                  </div>
                  <label>
                    Situação
                    <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                      <option value="todas">Todas</option>
                      <option value="pendentes">Em aberto e vencidas</option>
                      <option value="pagas">Liquidadas</option>
                    </select>
                  </label>
                </div>
                {instrumento && (
                  <section className="portal-instrumento" aria-label="Dados para pagamento">
                    <h3>{instrumento.descricao}</h3>
                    <p>
                      {moeda(instrumento.valorCentavos)} · Vencimento {dia(instrumento.vencimento)}
                    </p>
                    {instrumento.ambiente === "homologacao" && (
                      <Mensagem texto="Cobrança de homologação. Não efetue pagamento real." />
                    )}
                    {instrumento.boletoUrl && (
                      <a className="portal-botao" href={instrumento.boletoUrl} target="_blank" rel="noreferrer">
                        Abrir boleto no provedor
                      </a>
                    )}
                    {instrumento.faturaUrl && (
                      <a
                        className="portal-botao secundario"
                        href={instrumento.faturaUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver opções de pagamento
                      </a>
                    )}
                    {instrumento.linhaDigitavel && (
                      <label>
                        Linha digitável
                        <input readOnly value={instrumento.linhaDigitavel} onFocus={(e) => e.target.select()} />
                      </label>
                    )}
                    {instrumento.pix && (
                      <label>
                        Pix copia e cola
                        <textarea readOnly value={instrumento.pix} onFocus={(e) => e.target.select()} />
                      </label>
                    )}
                    <p>A compensação será registrada após a confirmação do provedor.</p>
                    <button type="button" className="portal-link" onClick={() => setInstrumento(null)}>
                      Fechar dados de pagamento
                    </button>
                  </section>
                )}
                <div className="portal-lista">
                  {painel.cobrancas
                    .filter(
                      (c) =>
                        filtro === "todas" ||
                        (filtro === "pagas" ? c.situacao === "paga" : !["paga", "cancelada"].includes(c.situacao)),
                    )
                    .map((c) => (
                      <article className="portal-linha" key={c.id}>
                        <div>
                          <span className="portal-sobrancelha">{nomes[c.natureza]}</span>
                          <h3>{c.descricao}</h3>
                          <p>
                            Vencimento {dia(c.vencimento)} · <Situacao valor={c.situacao} />
                          </p>
                          <small>
                            {c.contratoId
                              ? painel.contratos.find((x) => x.id === c.contratoId)?.referencia
                              : "Sem contrato vinculado"}
                          </small>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                          <strong>{moeda(c.saldoCentavos || c.valorCentavos)}</strong>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="portal-botao"
                              style={{
                                padding: "6px 10px",
                                fontSize: "12px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                              onClick={() => {
                                const fatura: FaturaBoletoPix = {
                                  id: c.id,
                                  codigo: `FAT-${c.id.slice(0, 8)}`,
                                  descricao: c.descricao,
                                  competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                  vencimento: c.vencimento,
                                  valorCentavos: c.saldoCentavos || c.valorCentavos,
                                  situacao: c.situacao as FaturaBoletoPix["situacao"],
                                  pagadorNome: painel.cliente.nome,
                                  imovelReferencia:
                                    painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                    "Imóvel Tangará da Serra",
                                  bancoEmissor: "sicredi",
                                };
                                setFaturaBoletoModal(fatura);
                              }}
                            >
                              <FileText size={14} /> Boleto / Pix
                            </button>

                            {c.natureza === "receber" && !["paga", "cancelada"].includes(c.situacao) && (
                              <>
                                <button
                                  type="button"
                                  className="portal-botao secundario"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: "12px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    borderColor: "#22c55e",
                                    color: "#15803d",
                                  }}
                                  onClick={() => {
                                    const fatura: FaturaBoletoPix = {
                                      id: c.id,
                                      codigo: `FAT-${c.id.slice(0, 8)}`,
                                      descricao: c.descricao,
                                      competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                      vencimento: c.vencimento,
                                      valorCentavos: c.saldoCentavos || c.valorCentavos,
                                      situacao: c.situacao as FaturaBoletoPix["situacao"],
                                      pagadorNome: painel.cliente.nome,
                                      imovelReferencia:
                                        painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                        "Imóvel Tangará da Serra",
                                      bancoEmissor: "sicredi",
                                    };
                                    setFaturaLembreteModal(fatura);
                                  }}
                                >
                                  <MessageCircle size={14} /> Lembrete Whats
                                </button>

                                <button
                                  type="button"
                                  className="portal-botao"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: "12px",
                                    backgroundColor: "#059669",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                  onClick={() => {
                                    const fatura: FaturaBoletoPix = {
                                      id: c.id,
                                      codigo: `FAT-${c.id.slice(0, 8)}`,
                                      descricao: c.descricao,
                                      competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                      vencimento: c.vencimento,
                                      valorCentavos: c.saldoCentavos || c.valorCentavos,
                                      situacao: c.situacao as FaturaBoletoPix["situacao"],
                                      pagadorNome: painel.cliente.nome,
                                      imovelReferencia:
                                        painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                        "Imóvel Tangará da Serra",
                                      bancoEmissor: "sicredi",
                                    };
                                    setFaturaBaixaModal(fatura);
                                  }}
                                >
                                  <Check size={14} /> Baixar Whats
                                </button>
                              </>
                            )}

                            {c.situacao === "paga" && (
                              <button
                                type="button"
                                className="portal-botao secundario"
                                style={{
                                  padding: "6px 10px",
                                  fontSize: "12px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  color: "#059669",
                                  borderColor: "#059669",
                                }}
                                onClick={() => {
                                  const fatura: FaturaBoletoPix = {
                                    id: c.id,
                                    codigo: `FAT-${c.id.slice(0, 8)}`,
                                    descricao: c.descricao,
                                    competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-10",
                                    vencimento: c.vencimento,
                                    valorCentavos: c.valorCentavos,
                                    situacao: "paga",
                                    pagadorNome: painel.cliente.nome,
                                    imovelReferencia:
                                      painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                      "Imóvel Tangará da Serra",
                                  };
                                  setFaturaBaixaModal(fatura);
                                }}
                              >
                                <Check size={14} /> Recibo de Quitação
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
                {!painel.cobrancas.length && <Vazio>Nenhuma cobrança publicada para seu acesso.</Vazio>}
              </section>
            )}
            {aba === "extrato" && (
              <section className="portal-card">
                <div className="portal-titulo">
                  <div>
                    <h2>Extrato financeiro</h2>
                    <p>
                      Somente liquidações e estornos registrados. Valores de repasse e cobrança são identificados
                      separadamente.
                    </p>
                  </div>
                  <a
                    className="portal-botao secundario"
                    href={`/api/cliente/extrato.csv${contrato ? `?contratoId=${encodeURIComponent(contrato)}` : ""}`}
                  >
                    Baixar CSV
                  </a>
                </div>
                <label>
                  Contrato
                  <select value={contrato} onChange={(e) => setContrato(e.target.value)}>
                    <option value="">Todos os contratos</option>
                    {painel.contratos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.referencia} · {c.titulo}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="portal-tabela">
                  <table>
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Descrição</th>
                        <th>Natureza</th>
                        <th>Movimento</th>
                        <th>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {painel.movimentos
                        .filter(
                          (m) =>
                            !contrato || painel.cobrancas.find((c) => c.id === m.cobrancaId)?.contratoId === contrato,
                        )
                        .map((m) => (
                          <tr key={m.id}>
                            <td>{dia(m.data)}</td>
                            <td>{painel.cobrancas.find((c) => c.id === m.cobrancaId)?.descricao}</td>
                            <td>{nomes[painel.cobrancas.find((c) => c.id === m.cobrancaId)?.natureza ?? ""]}</td>
                            <td>{nomes[m.tipo]}</td>
                            <td>{moeda(m.valorCentavos)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {!painel.movimentos.length && <Vazio>Seu extrato ainda não possui movimentações.</Vazio>}
              </section>
            )}
            {aba === "contratos" && (
              <section className="portal-card">
                <h2>Seus contratos e documentos</h2>
                <p>Consulte as condições disponibilizadas pela equipe.</p>
                {painel.contratos.map((c) => (
                  <details className="portal-documento" key={c.id}>
                    <summary>
                      {c.referencia} · {c.titulo}
                    </summary>
                    <p>
                      Início {dia(c.inicio)}
                      {c.fim ? ` · Término ${dia(c.fim)}` : ""}
                    </p>
                    <pre>{c.texto}</pre>
                    <p>
                      Conteúdo disponibilizado pela equipe. Assinatura eletrônica e anexos serão identificados quando
                      houver integração.
                    </p>
                  </details>
                ))}
                <h3>Documentos PDF</h3>
                {painel.documentos.map((d) => (
                  <article key={d.id} className="portal-documento">
                    <strong>{d.nome}</strong>
                    <p>
                      Publicado em {dia(d.criadoEm)} · {Math.ceil(d.tamanho / 1024)} KB
                    </p>
                    <a className="portal-botao secundario" href={`/api/cliente/documentos/${d.id}`}>
                      Baixar PDF
                    </a>
                  </article>
                ))}
                {!painel.contratos.length && !painel.documentos.length && (
                  <Vazio>Nenhum contrato ou documento disponibilizado.</Vazio>
                )}
              </section>
            )}
            {aba === "atendimento" && (
              <section className="portal-duas-colunas">
                <div className="portal-card">
                  <h2>Como podemos ajudar?</h2>
                  <Formulario
                    campos={[
                      { nome: "assunto", rotulo: "Assunto", max: 200 },
                      {
                        nome: "categoria",
                        rotulo: "Categoria",
                        tipo: "select",
                        opcoes: ["financeiro", "manutencao", "contrato", "cadastro", "outro"].map((v) => ({
                          valor: v,
                          rotulo:
                            {
                              financeiro: "Financeiro",
                              manutencao: "Manutenção",
                              contrato: "Contrato",
                              cadastro: "Cadastro",
                              outro: "Outro",
                            }[v] ?? v,
                        })),
                      },
                      { nome: "mensagem", rotulo: "Descreva sua solicitação", tipo: "textarea", min: 10, max: 5000 },
                    ]}
                    botao="Enviar solicitação"
                    enviar={async (f) => {
                      await requisicao("/chamados", Object.fromEntries(f));
                      await carregar();
                      setAviso("Solicitação registrada. Acompanhe o protocolo ao lado.");
                    }}
                  />
                </div>
                <div className="portal-card">
                  <h2>Seus protocolos</h2>
                  {painel.chamados.map((c) => (
                    <details className="portal-documento" key={c.id}>
                      <summary>
                        {c.assunto} · {nomes[c.situacao]}
                      </summary>
                      <small>Protocolo {c.id}</small>
                      {c.mensagens.map((m) => (
                        <div className="portal-mensagem" key={m.id}>
                          <strong>{m.autor === "equipe" ? "Equipe" : "Você"}</strong>
                          <small>{dia(m.em)}</small>
                          <p>{m.texto}</p>
                        </div>
                      ))}
                      <Formulario
                        campos={[{ nome: "mensagem", rotulo: "Sua resposta", tipo: "textarea", min: 2, max: 5000 }]}
                        botao="Responder"
                        enviar={async (f) => {
                          await requisicao(`/chamados/${c.id}/responder`, { mensagem: f.get("mensagem") });
                          await carregar();
                        }}
                      />
                    </details>
                  ))}
                  {!painel.chamados.length && <Vazio>Você ainda não abriu solicitações.</Vazio>}
                </div>
              </section>
            )}
            {aba === "credito" && (
              <section className="portal-duas-colunas">
                <div className="portal-card">
                  <h2>Compare cenários de financiamento</h2>
                  <p>
                    Informe taxas obtidas nas instituições. A estimativa não inclui seguros, tarifas, indexadores nem
                    representa CET ou aprovação.
                  </p>
                  <Formulario
                    campos={[
                      { nome: "valor", rotulo: "Valor do imóvel (R$)", tipo: "number", min: 1, passo: "0.01" },
                      { nome: "entrada", rotulo: "Entrada (R$)", tipo: "number", min: 0, passo: "0.01" },
                      { nome: "prazo", rotulo: "Prazo em meses", tipo: "number", min: 12, max: 420 },
                      {
                        nome: "sistema",
                        rotulo: "Amortização",
                        tipo: "select",
                        opcoes: [
                          { valor: "sac", rotulo: "SAC" },
                          { valor: "price", rotulo: "Price" },
                        ],
                      },
                      ...Array.from({ length: 3 }, (_, i) => [
                        { nome: `banco${i}`, rotulo: `Instituição ${i + 1}`, opcional: i > 0, max: 100 },
                        {
                          nome: `taxa${i}`,
                          rotulo: `Taxa efetiva anual ${i + 1} (%)`,
                          tipo: "number" as const,
                          min: 0,
                          max: 40,
                          passo: "0.01",
                          opcional: i > 0,
                        },
                      ]).flat(),
                    ]}
                    limparAoEnviar={false}
                    className="portal-form-financiamento"
                    botao="Comparar cenários"
                    enviar={async (f) => {
                      const b = {
                        valorImovelCentavos: centavos(f.get("valor")),
                        entradaCentavos: centavos(f.get("entrada")),
                        prazoMeses: Number(f.get("prazo")),
                        sistema: f.get("sistema") as "sac" | "price",
                      };
                      for (let i = 0; i < 3; i++) {
                        const banco = String(f.get(`banco${i}`) ?? "").trim();
                        const taxa = String(f.get(`taxa${i}`) ?? "").trim();
                        if (!!banco !== !!taxa)
                          throw new Error("Informe instituição e taxa para cada cenário preenchido.");
                      }
                      const cs = Array.from({ length: 3 }, (_, i) => ({
                        instituicao: String(f.get(`banco${i}`) ?? "").trim(),
                        taxaAnual: Number(f.get(`taxa${i}`)),
                      })).filter((c) => c.instituicao);
                      setCenarios(await requisicao<Cenario[]>("/simular", { ...b, cenarios: cs }));
                      setBase(b);
                    }}
                  />
                  {cenarios.map((c) => (
                    <article className="portal-documento" key={c.instituicao}>
                      <h3>{c.instituicao}</h3>
                      <p>Taxa informada: {c.taxaAnual}% a.a.</p>
                      <p>
                        Primeira parcela: {moeda(Math.round(c.primeiraParcela * 100))}
                        <br />
                        Última: {moeda(Math.round(c.ultimaParcela * 100))}
                        <br />
                        Total estimado: {moeda(Math.round(c.totalPago * 100))}
                      </p>
                      <button
                        type="button"
                        className="portal-botao"
                        disabled={!!acao}
                        onClick={() =>
                          agir("proposta", async () => {
                            await requisicao("/propostas", {
                              ...base,
                              instituicao: c.instituicao,
                              taxaAnual: c.taxaAnual,
                            });
                            await carregar();
                            setAviso("Solicitação registrada para atendimento. Ainda não foi enviada ao banco.");
                          })
                        }
                      >
                        Solicitar atendimento deste cenário
                      </button>
                    </article>
                  ))}
                </div>
                <div className="portal-card">
                  <h2>Suas solicitações de crédito</h2>
                  {painel.propostas.map((p) => (
                    <details key={p.id} className="portal-documento">
                      <summary>
                        {p.instituicao} · {nomes[p.situacao]}
                      </summary>
                      <p>
                        Imóvel {moeda(p.valorImovelCentavos)} · Entrada {moeda(p.entradaCentavos)} · {p.prazoMeses}{" "}
                        meses
                      </p>
                      {p.historico.map((h) => (
                        <p key={h.id}>
                          {nomes[h.situacao]} · {h.evidencia}
                          {h.protocolo ? ` · Protocolo ${h.protocolo}` : ""}
                        </p>
                      ))}
                    </details>
                  ))}
                  {painel.creditos.length > 0 && (
                    <section aria-label="Operações na mesa de crédito">
                      <h2>Acompanhamento da mesa de crédito</h2>
                      <p>
                        As etapas internas organizam o encaminhamento. A concessão e as condições finais dependem da
                        instituição.
                      </p>
                      {painel.creditos.map((d) => (
                        <article className="portal-cartao" key={d.id}>
                          <h3>{d.referencia}</h3>
                          <p>
                            {
                              {
                                documentacao: "Conferência da documentação",
                                revisao: "Análise e revisão da equipe",
                                aprovada_internamente: "Encaminhamento autorizado internamente",
                                recusada_internamente: "Análise interna encerrada",
                                cancelada: "Operação cancelada",
                              }[d.situacao]
                            }
                          </p>
                          <DocumentosCreditoCliente dossie={d.id} />
                          {d.instituicoes.map((i) => (
                            <p key={i.instituicao}>
                              {i.instituicao} ·{" "}
                              {
                                {
                                  enviada: "Envio registrado",
                                  pendente: "Pendências na instituição",
                                  aprovada: "Aprovação externa registrada",
                                  recusada: "Recusa externa registrada",
                                  contratada: "Contratação registrada",
                                  liberada: "Liberação externa registrada",
                                  cancelada: "Proposta cancelada",
                                }[i.situacao]
                              }
                              {i.validade ? ` · Validade ${dia(i.validade)}` : ""}
                            </p>
                          ))}
                        </article>
                      ))}
                    </section>
                  )}
                  {!painel.propostas.length && <Vazio>Nenhuma solicitação de crédito registrada.</Vazio>}
                </div>
              </section>
            )}
            {aba === "acesso" && (
              <section className="portal-card portal-estreito">
                <h2>Meu acesso</h2>
                <p>
                  {painel.cliente.nome} · {nomes[painel.cliente.papel]}
                </p>
                <Formulario
                  campos={[
                    { nome: "atual", rotulo: "Senha atual", tipo: "password", autocompletar: "current-password" },
                    {
                      nome: "nova",
                      rotulo: "Nova senha",
                      tipo: "password",
                      min: 12,
                      max: 200,
                      autocompletar: "new-password",
                    },
                  ]}
                  botao="Alterar senha e sair"
                  enviar={async (f) => {
                    await requisicao("/senha", Object.fromEntries(f));
                    setPainel(null);
                    setInstrumento(null);
                    setCenarios([]);
                    setAviso("Senha alterada. Entre novamente.");
                  }}
                />
              </section>
            )}
          </>
        )}
      </main>
      <footer className="portal-rodape">
        {site.marca.nome} · <Link to="/privacidade">Privacidade</Link> · <Link to="/">Site da imobiliária</Link>
      </footer>
      {/* Modais Integrados de Boleto, Lembrete e Baixa WhatsApp */}
      {faturaBoletoModal && (
        <ModalBoletoPix
          fatura={faturaBoletoModal}
          aoFechar={() => setFaturaBoletoModal(null)}
          aoAbrirBaixa={(fat) => setFaturaBaixaModal(fat)}
        />
      )}
      {faturaLembreteModal && (
        <ModalLembreteCobranca
          fatura={faturaLembreteModal}
          telefoneCliente="65999887766"
          aoFechar={() => setFaturaLembreteModal(null)}
        />
      )}
      {faturaBaixaModal && (
        <ModalBaixaWhatsApp
          fatura={faturaBaixaModal}
          aoFechar={() => setFaturaBaixaModal(null)}
          aoSucessoBaixa={(recibo) => {
            if (painel) {
              setPainel({
                ...painel,
                cobrancas: painel.cobrancas.map((cb) =>
                  cb.id === recibo.cobrancaId ? { ...cb, situacao: "paga" as const, saldoCentavos: 0 } : cb,
                ),
              });
            }
          }}
        />
      )}
    </div>
  );
}
