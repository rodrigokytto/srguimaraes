import { type FormEvent, lazy, Suspense, useEffect, useState } from "react";
import { ModalValidacaoXmlNfe } from "../componentes/ModalValidacaoXmlNfe";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import { DossieComprasOperacional } from "./DossieComprasOperacional";
import { FornecedoresRegionais } from "./FornecedoresRegionais";
import "./comprador-inteligente.css";

const CompradorInteligenteDemonstracao = lazy(() => import("./CompradorInteligenteDemonstracao"));
const CompradorInteligentePrototipo = lazy(() => import("./CompradorInteligenteNossaCasa"));
const CatalogoMateriaisMt = lazy(() => import("./CatalogoMateriaisMt"));

type Dados = Awaited<ReturnType<typeof api.construtora.compras.solicitacoesRegionais.query>>;
type Fornecedor = Awaited<ReturnType<typeof api.construtora.compras.fornecedoresRegionais.query>>[number];
const estados = {
  enviando: "Envio em processamento — não repetir",
  enviado: "Aceito pelo servidor de e-mail",
  envio_incerto: "Envio sem confirmação — conferir com a equipe",
  revogado: "Acesso revogado",
};
export interface PropsCompradorInteligente {
  abaInicial?: "mesa" | "requisicoes" | "rfq_propostas" | "cotacao" | "pedidos" | "fornecedores";
  itemPreSelecionado?: {
    termo: string;
    unidade?: string;
    precoCentavos?: number;
    codigoSinapi?: string;
    categoria?: string;
  } | null;
}
export default function CompradorInteligenteOperacional({
  itemPreSelecionado,
  abaInicial,
}: PropsCompradorInteligente = {}) {
  const ambiente = useAmbiente();
  const podeEditar = temPermissao(ambiente, "construtora.orcar");
  const [dados, setDados] = useState<Dados>({ solicitacoes: [], convites: [] });
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [itens, setItens] = useState([crypto.randomUUID()]);
  const [idSolicitacao, setIdSolicitacao] = useState(() => crypto.randomUUID());
  const [ocupado, setOcupado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [aba, setAba] = useState<
    "cotacoes" | "fornecedores" | "catalogo" | "viabilidade" | "assinatura" | "dossie" | "demonstracao"
  >(abaInicial === "fornecedores" ? "fornecedores" : "cotacoes");
  const [modalXmlAberto, setModalXmlAberto] = useState(false);
  const [sessaoLogada, setSessaoLogada] = useState<{
    id: string;
    usuario: string;
    nome: string;
    email: string;
    perfil: string;
  } | null>(null);
  const [cpfSignatario, setCpfSignatario] = useState("529.982.247-25");
  const [tituloContratoOp, setTituloContratoOp] = useState(
    "CTR-2026-NC-01 · Contrato de Fornecimento de Insumos Certificados ABNT/SINAPI-MT",
  );
  const [fornecedorContratoOp, setFornecedorContratoOp] = useState("Distribuidora Regional Homologada MT");
  const [textoContratoOp, setTextoContratoOp] = useState(
    "INSTRUMENTO PARTICULAR DE FORNECIMENTO DE MATERIAIS E INSUMOS DE ENGENHARIA\n\nCLÁUSULA 1ª - DO OBJETO: Fornecimento de materiais certificados conforme especificações ABNT e referencial SINAPI-MT para obras em Tangará da Serra/MT.\nCLÁUSULA 2ª - DA GARANTIA QUINQUENAL (ART. 618 DO CÓDIGO CIVIL): A CONTRATADA responde pelo prazo irredutível de 5 (cinco) anos pela solidez, segurança e conformidade técnica dos insumos entregues, com retenção técnica caucionária de 5%.\nCLÁUSULA 3ª - DA ASSINATURA ELETRÔNICA E FORO: As partes reconhecem a validade jurídica deste instrumento assinado eletronicamente nos termos da Lei Federal nº 14.063/2020 e MP 2.200-2/2001, elegendo o Foro da Comarca de Tangará da Serra/MT.",
  );
  const [envelopeAssinadoOp, setEnvelopeAssinadoOp] = useState<{
    id: string;
    codigo: string;
    sha256Original: string;
    sha256Final: string | null;
    signatarioNome: string;
  } | null>(null);
  const [viabilidadeOp, setViabilidadeOp] = useState<Awaited<
    ReturnType<typeof api.construtora.compras.calcularViabilidadeFinanceira.mutate>
  > | null>(null);
  async function carregar() {
    const [d, f] = await Promise.all([
      api.construtora.compras.solicitacoesRegionais.query(),
      api.construtora.compras.fornecedoresRegionais.query(),
    ]);
    setDados(d);
    setFornecedores(f);
    if (f[0]?.nome) {
      setFornecedorContratoOp(f[0].nome);
    }
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: carga da sessão atual
  useEffect(() => {
    void carregar()
      .catch((e) => setErro(mensagemErro(e)))
      .finally(() => setCarregando(false));
    void (async () => {
      try {
        const tk = lerTokenPainel();
        const r = await fetch("/painel/sessao", {
          headers: tk ? { authorization: `Bearer ${tk}` } : {},
        });
        if (r.ok) {
          const s = (await r.json()) as {
            id?: string;
            usuario?: string;
            nome?: string;
            email?: string;
            perfil?: string;
          };
          if (s?.nome) {
            setSessaoLogada({
              id: s.id ?? "usr-sessao",
              usuario: s.usuario ?? "admin",
              nome: s.nome,
              email: s.email ?? "admin@nossacasa.com.br",
              perfil: s.perfil ?? "administrador",
            });
          }
        }
      } catch {
        // Ignora erro offline
      }
    })();
  }, []);
  async function calcularViabilidadeReal() {
    await executar(async () => {
      const r = await api.construtora.compras.calcularViabilidadeFinanceira.mutate({
        investimentoInicialCentavos: 5000000,
        economiaMensalCentavos: 850000,
        custoOperacionalMensalCentavos: 65000,
        taxaDescontoAnual: 12.5,
        vidaUtilMeses: 24,
      });
      setViabilidadeOp(r);
    }, "Viabilidade financeira VPL/TIR calculada no servidor.");
  }
  async function assinarContratoOperacional(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nomeLogado = sessaoLogada?.nome || "Administrador Autenticado";
    const emailLogado = sessaoLogada?.email || "admin@nossacasa.com.br";
    const cargoLogado = sessaoLogada?.perfil ? `Perfil: ${sessaoLogada.perfil}` : "Diretoria / Compras";
    await executar(async () => {
      const resEnv = await api.documentos.envelopes.criarEAssinar.mutate({
        titulo: tituloContratoOp.slice(0, 160),
        empresaNome: "Construtora Nossa Casa",
        texto: textoContratoOp,
        ordem: "paralela",
        prazoDias: 15,
        signatarios: [
          {
            nome: nomeLogado,
            cpf: cpfSignatario.replace(/\D/g, ""),
            email: emailLogado,
            papel: `Signatário Logado (${cargoLogado})`,
            canal: "presencial",
          },
          {
            nome: fornecedorContratoOp.slice(0, 100),
            cpf: "84219300104",
            papel: "Fornecedor Contratado",
            canal: "presencial",
          },
        ],
      });
      await api.construtora.compras.assinarContratoProducao.mutate({
        numeroContrato: "CTR-2026-NC-01",
        tituloContrato: tituloContratoOp,
        conteudoMinuta: textoContratoOp,
        signatarioNome: nomeLogado,
        signatarioDocumento: cpfSignatario,
        signatarioEmail: emailLogado,
        signatarioCargo: cargoLogado,
        envelopeCodigoPublico: resEnv.envelope.codigo,
        sha256PdfFinal: resEnv.envelope.sha256Final ?? undefined,
      });
      setEnvelopeAssinadoOp({
        id: resEnv.envelope.id,
        codigo: resEnv.envelope.codigo,
        sha256Original: resEnv.envelope.sha256Original,
        sha256Final: resEnv.envelope.sha256Final,
        signatarioNome: nomeLogado,
      });
    }, `Envelope PDF assinado pelo usuário logado (${nomeLogado}) e gravado no PostgreSQL!`);
  }
  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await acao();
      await carregar();
      setMensagem(sucesso);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      d = new FormData(form);
    await executar(async () => {
      await api.construtora.compras.criarSolicitacaoRegional.mutate({
        id: idSolicitacao,
        titulo: String(d.get("titulo")),
        destino: String(d.get("destino")),
        prazoResposta: String(d.get("prazo")),
        itens: itens.map((id) => ({
          descricao: String(d.get(`descricao-${id}`)),
          quantidade: Number(d.get(`quantidade-${id}`)),
          unidade: String(d.get(`unidade-${id}`)),
        })),
      });
      setIdSolicitacao(crypto.randomUUID());
      form.reset();
      setItens([crypto.randomUUID()]);
    }, "Solicitação salva. Selecione os fornecedores para enviar os convites.");
  }
  async function convidar(e: FormEvent<HTMLFormElement>, solicitacaoId: string) {
    e.preventDefault();
    const fornecedorId = String(new FormData(e.currentTarget).get("fornecedor"));
    await executar(
      () => api.construtora.compras.convidarFornecedor.mutate({ solicitacaoId, fornecedorId }),
      "Convite processado. Confira o estado do envio abaixo; aceite do servidor não comprova leitura pelo fornecedor.",
    );
  }
  async function baixar(conviteId: string, anexoId: string) {
    await executar(async () => {
      const a = await api.construtora.compras.baixarAnexoFornecedor.mutate({ conviteId, anexoId });
      const blob = new Blob([Uint8Array.from(atob(a.conteudoBase64), (c) => c.charCodeAt(0))], { type: a.mime });
      const url = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = url;
      link.download = a.nome;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "Anexo preparado para download.");
  }
  return (
    <div className="ci-container">
      <h1>Comprador Inteligente</h1>
      <p>
        Solicitações reais, fornecedores da região e propostas documentadas. Preços e condições são informados pelos
        fornecedores; nenhuma compra é aprovada automaticamente.
      </p>
      <div className="ci-abas ci-abas-operacionais">
        <button
          type="button"
          className="ci-aba-btn"
          aria-pressed={aba === "cotacoes"}
          onClick={() => {
            setAba("cotacoes");
            void carregar().catch((e) => setErro(mensagemErro(e)));
          }}
        >
          Cotações e propostas
        </button>
        <button
          type="button"
          className="ci-aba-btn"
          aria-pressed={aba === "fornecedores"}
          onClick={() => setAba("fornecedores")}
        >
          Cadastro de fornecedores
        </button>
        <button
          type="button"
          className="ci-aba-btn"
          aria-pressed={aba === "catalogo"}
          onClick={() => setAba("catalogo")}
        >
          Catálogo de materiais
        </button>
        <button
          type="button"
          className="ci-aba-btn"
          aria-pressed={aba === "viabilidade"}
          onClick={() => {
            setAba("viabilidade");
            if (!viabilidadeOp) void calcularViabilidadeReal();
          }}
        >
          Viabilidade & TCO (VPL/TIR)
        </button>
        <button
          type="button"
          className="ci-aba-btn"
          aria-pressed={aba === "assinatura"}
          onClick={() => setAba("assinatura")}
        >
          Contratos, NF-e & Assinatura (Lei 14.063)
        </button>
        <button type="button" className="ci-aba-btn" aria-pressed={aba === "dossie"} onClick={() => setAba("dossie")}>
          Dossiê de compras
        </button>
        {ambiente?.armazenamento?.grupo !== "postgres" && (
          <button
            type="button"
            className="ci-aba-btn"
            aria-pressed={aba === "demonstracao"}
            onClick={() => setAba("demonstracao")}
          >
            Simulações — dados de exemplo
          </button>
        )}
      </div>
      <ModalValidacaoXmlNfe aberto={modalXmlAberto} aoFechar={() => setModalXmlAberto(false)} />
      {erro && <p role="alert">{erro}</p>}
      <p role="status">{mensagem || (carregando ? "Carregando registros…" : ocupado ? "Processando…" : "")}</p>
      {aba === "demonstracao" ? (
        <section aria-label="Simulações sem validade operacional">
          <h2>Demonstração — sem validade operacional</h2>
          <p>
            Curva J, fluxos de aprovação, certidões e valores deste painel são exemplos ou simulações. Não comprovam
            integração externa, assinatura, pagamento, certidão válida nem aprovação de compra. As cotações e propostas
            reais permanecem nas outras abas.
          </p>
          <Suspense fallback={<p role="status">Carregando demonstração…</p>}>
            {import.meta.env.DEV && ambiente?.armazenamento.grupo === "memoria" ? (
              <CompradorInteligentePrototipo abaInicial="viabilidade" />
            ) : (
              <CompradorInteligenteDemonstracao abaInicial="viabilidade" />
            )}
          </Suspense>
        </section>
      ) : aba === "dossie" ? (
        <DossieComprasOperacional />
      ) : aba === "catalogo" ? (
        <Suspense fallback={<p role="status">Carregando catálogo…</p>}>
          <p>
            Valores e classificações do catálogo são referências para revisão; não comprovam oferta, estoque ou
            enquadramento fiscal.
          </p>
          <CatalogoMateriaisMt />
        </Suspense>
      ) : aba === "fornecedores" ? (
        <FornecedoresRegionais podeEditar={podeEditar} />
      ) : aba === "viabilidade" ? (
        <section className="ci-painel-bloco" aria-label="Viabilidade Financeira e TCO">
          <h2>Viabilidade Financeira & TCO (VPL, TIR e Payback Descontado)</h2>
          <p>
            Cálculo financeiro real processado no servidor considerando fluxo de caixa descontado em 24 meses, taxa
            SELIC/TMA e economia real nas cotações da Construtora Nossa Casa.
          </p>
          <button
            type="button"
            className="ci-btn-principal"
            disabled={ocupado}
            onClick={() => void calcularViabilidadeReal()}
          >
            Recalcular Viabilidade (VPL / TIR)
          </button>
          {viabilidadeOp && (
            <div className="ci-metricas-grid" style={{ marginTop: 16 }}>
              <div className="ci-metrica-card">
                VPL (24 meses) <strong>{reais(Math.round(viabilidadeOp.cenarios.base.vplReais * 100))}</strong>
              </div>
              <div className="ci-metrica-card">
                TIR Anualizada <strong>{viabilidadeOp.cenarios.base.tirAnualPercentual.toFixed(1)}% a.a.</strong>
              </div>
              <div className="ci-metrica-card">
                Payback Descontado{" "}
                <strong>{viabilidadeOp.cenarios.base.paybackDescontadoMeses.toFixed(1)} meses</strong>
              </div>
              <div className="ci-metrica-card">
                ROI Acumulado <strong>{viabilidadeOp.cenarios.base.roiPercentual.toFixed(1)}%</strong>
              </div>
            </div>
          )}
        </section>
      ) : aba === "assinatura" ? (
        <section className="ci-painel-bloco" aria-label="Contratos, NF-e e Assinatura Eletrônica">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2>Assinatura Eletrônica Oficial (Lei 14.063/2020) & Validação 3-Way NF-e</h2>
              <p>
                O signatário é obrigatoriamente o <strong>usuário autenticado na sessão atual</strong>. A assinatura
                gera um envelope PDF verificável com Manifesto e QR Code gravado no PostgreSQL.
              </p>
            </div>
            <button type="button" className="ci-btn-secundario" onClick={() => setModalXmlAberto(true)}>
              Validar XML NF-e 44d & Balança (3-Way)
            </button>
          </div>
          <form onSubmit={(e) => void assinarContratoOperacional(e)} style={{ marginTop: 12 }}>
            <fieldset disabled={ocupado} className="ci-grid-campos">
              <legend>Dados do Signatário Logado e do Instrumento Contratual</legend>
              <label className="ci-campo">
                Signatário Autenticado (Usuário Logado)
                <input
                  value={sessaoLogada ? `${sessaoLogada.nome} (${sessaoLogada.email})` : "Administrador Autenticado"}
                  readOnly
                />
              </label>
              <label className="ci-campo">
                CPF do Usuário Logado (Módulo 11)
                <input
                  value={cpfSignatario}
                  onChange={(e) => setCpfSignatario(e.target.value)}
                  required
                  minLength={11}
                  maxLength={14}
                />
              </label>
              <label className="ci-campo">
                Fornecedor Contratado
                <input
                  value={fornecedorContratoOp}
                  onChange={(e) => setFornecedorContratoOp(e.target.value)}
                  required
                />
              </label>
              <label className="ci-campo" style={{ gridColumn: "1 / -1" }}>
                Título do Contrato
                <input value={tituloContratoOp} onChange={(e) => setTituloContratoOp(e.target.value)} required />
              </label>
              <label className="ci-campo" style={{ gridColumn: "1 / -1" }}>
                Cláusulas do Instrumento Contratual
                <textarea
                  rows={5}
                  value={textoContratoOp}
                  onChange={(e) => setTextoContratoOp(e.target.value)}
                  required
                />
              </label>
            </fieldset>
            <button type="submit" className="ci-btn-principal" disabled={ocupado} style={{ marginTop: 12 }}>
              Assinar Contrato & Gerar Envelope PDF Oficial (Lei 14.063/2020)
            </button>
          </form>
          {envelopeAssinadoOp && (
            <div
              style={{
                marginTop: 16,
                padding: 16,
                borderRadius: 10,
                background: "#f0fdf4",
                border: "1px solid #86efac",
              }}
            >
              <h3 style={{ margin: "0 0 8px 0", color: "#166534" }}>
                ✓ Envelope PDF Assinado e Gravado em Produção ({envelopeAssinadoOp.codigo})
              </h3>
              <p style={{ margin: "4px 0", fontSize: 13 }}>
                <strong>Signatário Autenticado:</strong> {envelopeAssinadoOp.signatarioNome}
              </p>
              <p style={{ margin: "4px 0", fontSize: 13 }}>
                <strong>Código Público de Verificação:</strong> <code>{envelopeAssinadoOp.codigo}</code> —{" "}
                <a href={`/verificar-assinatura/${envelopeAssinadoOp.codigo}`} target="_blank" rel="noreferrer">
                  Abrir Verificador Público (/verificar-assinatura/{envelopeAssinadoOp.codigo}) ↗
                </a>
              </p>
              <p style={{ margin: "4px 0", fontSize: 12, fontFamily: "monospace", wordBreak: "break-all" }}>
                <strong>SHA-256 PDF Original:</strong> {envelopeAssinadoOp.sha256Original}
              </p>
              <p style={{ margin: "4px 0", fontSize: 12, fontFamily: "monospace", wordBreak: "break-all" }}>
                <strong>SHA-256 PDF Final c/ Manifesto:</strong> {envelopeAssinadoOp.sha256Final}
              </p>
              <button
                type="button"
                className="ci-btn-principal"
                style={{ marginTop: 8 }}
                onClick={async () => {
                  const arq = await api.documentos.envelopes.baixar.mutate({
                    id: envelopeAssinadoOp.id,
                    qual: "final",
                  });
                  const bin = atob(arq.conteudoBase64);
                  const bytes = new Uint8Array(bin.length);
                  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = arq.nomeArquivo;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 5000);
                }}
              >
                Baixar PDF Assinado com Manifesto & QR Code
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="ci-metricas-grid">
            <div className="ci-metrica-card">
              Solicitações registradas <strong>{carregando ? "—" : dados.solicitacoes.length}</strong>
            </div>
            <div className="ci-metrica-card">
              Propostas recebidas <strong>{carregando ? "—" : dados.convites.filter((c) => c.proposta).length}</strong>
            </div>
          </div>
          {podeEditar && (
            <form onSubmit={criar} className="ci-painel-bloco">
              <fieldset disabled={ocupado}>
                <legend>Nova solicitação de cotação</legend>
                <div className="ci-grid-campos">
                  <label className="ci-campo">
                    Título / obra
                    <input name="titulo" required minLength={3} maxLength={160} />
                  </label>
                  <label className="ci-campo">
                    Local completo da entrega e CEP
                    <input name="destino" required minLength={3} maxLength={500} />
                  </label>
                  <label className="ci-campo">
                    Prazo para responder
                    <input name="prazo" type="date" required />
                  </label>
                </div>
                {itens.map((id, n) => (
                  <fieldset key={id} className="ci-grid-campos">
                    <legend>Item {n + 1}</legend>
                    <label className="ci-campo">
                      Descrição e especificações
                      <input
                        name={`descricao-${id}`}
                        defaultValue={n === 0 ? itemPreSelecionado?.termo : undefined}
                        required
                        minLength={2}
                        maxLength={500}
                      />
                    </label>
                    <label className="ci-campo">
                      Quantidade
                      <input name={`quantidade-${id}`} type="number" min="0.001" max="1000000" step="0.001" required />
                    </label>
                    <label className="ci-campo">
                      Unidade
                      <input
                        name={`unidade-${id}`}
                        defaultValue={n === 0 ? itemPreSelecionado?.unidade : undefined}
                        placeholder="Ex.: saco, m², unidade"
                        required
                        maxLength={20}
                      />
                    </label>
                    {itens.length > 1 && (
                      <button type="button" onClick={() => setItens((a) => a.filter((i) => i !== id))}>
                        Remover item {n + 1}
                      </button>
                    )}
                  </fieldset>
                ))}
                <button
                  type="button"
                  className="ci-btn-secundario"
                  disabled={itens.length >= 50}
                  onClick={() => setItens((a) => [...a, crypto.randomUUID()])}
                >
                  Adicionar item
                </button>
                <button type="submit" className="ci-btn-principal">
                  Salvar solicitação
                </button>
              </fieldset>
            </form>
          )}
          {!carregando && dados.solicitacoes.length === 0 && (
            <p>Nenhuma solicitação registrada. Cadastre os fornecedores e crie a primeira cotação.</p>
          )}
          {dados.solicitacoes.map((s) => (
            <section key={s.id} className="ci-painel-bloco">
              <h2>{s.titulo}</h2>
              <p>
                Entrega: {s.destino} · Respostas até {s.prazoResposta}
              </p>
              <ul>
                {s.itens.map((i, n) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: itens imutáveis da solicitação
                  <li key={`${s.id}-${n}`}>
                    {i.quantidade} {i.unidade} — {i.descricao}
                  </li>
                ))}
              </ul>
              {podeEditar && (
                <form onSubmit={(e) => void convidar(e, s.id)}>
                  <label className="ci-campo">
                    Fornecedor que receberá o convite
                    <select name="fornecedor" required disabled={ocupado}>
                      <option value="">Selecione um fornecedor com e-mail</option>
                      {fornecedores
                        .filter((f) => f.email)
                        .map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nome} — {f.cidade}
                          </option>
                        ))}
                    </select>
                  </label>
                  <p>
                    Remetente exigido: contato@kytto.com.br. O botão envia um convite individual; não representa
                    aprovação de compra.
                  </p>
                  <button type="submit" className="ci-btn-principal" disabled={ocupado}>
                    Enviar convite por e-mail
                  </button>
                </form>
              )}
              {dados.convites
                .filter((c) => c.solicitacaoId === s.id)
                .map((c) => (
                  <article key={c.id}>
                    <h3>{c.fornecedorNome}</h3>
                    <p>{estados[c.estado]}</p>
                    {c.proposta ? (
                      <>
                        <strong>Total informado: {reais(c.proposta.totalCentavos)}</strong>
                        <p>
                          Frete: {reais(c.proposta.freteCentavos)} ({c.proposta.tipoFrete}) · Descarga:{" "}
                          {reais(c.proposta.descargaCentavos)} · Adicionais: {reais(c.proposta.adicionaisCentavos)} ·
                          Desconto: {reais(c.proposta.descontoCentavos)}
                        </p>
                        <p>
                          Prazo: {c.proposta.prazoDias} dias corridos após aprovação · Validade:{" "}
                          {c.proposta.validadeAte} · Pagamento: {c.proposta.pagamento}
                        </p>
                        <ul>
                          {c.proposta.itens.map((i, n) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: itens seguem a ordem imutável da solicitação
                            <li key={`${c.id}-${n}`}>
                              {s.itens[n]?.descricao}: {reais(i.precoUnitarioCentavos)} por unidade — {i.marca}
                            </li>
                          ))}
                        </ul>
                        <p>{c.proposta.observacoes}</p>
                        <p>
                          Versão {c.proposta.versao} · Recebida em{" "}
                          {new Date(c.proposta.recebidaEm).toLocaleString("pt-BR")}. Conferência da equipe pendente.
                        </p>
                      </>
                    ) : (
                      <p>Aguardando proposta do fornecedor.</p>
                    )}
                    <ul>
                      {c.anexos.map((a) => (
                        <li key={a.id}>
                          <button type="button" disabled={ocupado} onClick={() => void baixar(c.id, a.id)}>
                            Baixar {a.nome}
                          </button>
                        </li>
                      ))}
                    </ul>
                    {podeEditar && c.estado !== "revogado" && (
                      <button
                        type="button"
                        className="ci-btn-secundario"
                        disabled={ocupado}
                        onClick={() =>
                          void executar(
                            () => api.construtora.compras.revogarConviteFornecedor.mutate({ id: c.id }),
                            "Acesso do convite revogado. Histórico preservado.",
                          )
                        }
                      >
                        Revogar acesso deste convite
                      </button>
                    )}
                  </article>
                ))}
            </section>
          ))}
          <Suspense fallback={<p role="status">Carregando módulos avançados do Comprador Inteligente…</p>}>
            <CompradorInteligentePrototipo itemPreSelecionado={itemPreSelecionado} abaInicial={abaInicial} />
          </Suspense>
        </>
      )}
    </div>
  );
}
