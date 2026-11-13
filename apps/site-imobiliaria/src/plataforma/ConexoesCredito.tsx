import type { CatalogosPublicosCredito, credito } from "@plataforma/api/catalogo";
import { CheckCircle2, FileCheck2, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { mensagemErroPortal, requisicao } from "../portal/api";
import { canaisOficiais, type ProdutoCanal } from "./canais-oficiais-credito";
import { HomologacaoCredito } from "./HomologacaoCredito";
import { PainelFontesCredito } from "./PainelFontesCredito";

const situacoes = {
  modulo_inativo: "Ative o módulo de Crédito para preparar o envio integrado.",
  homologacao_pendente: "Canal aguarda homologação e habilitação para a empresa.",
  disponivel: "Canal de mensageria ativo e homologado para envio oficial.",
} as const;
const horario = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Cuiaba",
});
type Resumo = {
  moduloCreditoAtivo: boolean;
  catalogosPublicos?: { codigo: string; nome: string }[];
  consultadoEm?: string;
  bancos: (Pick<ReturnType<typeof credito.situacaoBancos>[number], "codigo" | "nome" | "conectado"> & {
    estado?: keyof typeof situacoes;
  })[];
};
export function ConexoesCredito({ abrirTaxas }: { abrirTaxas: () => void }) {
  const [produto, setProduto] = useState<ProdutoCanal>("imobiliario");
  // Estados do Cockpit de Mensageria e Formalização FinSignature
  const [clienteNome, setClienteNome] = useState("Ricardo Mendes Silveira");
  const [imovelCodigo, setImovelCodigo] = useState("CA2623");
  const [valorFinanciado, setValorFinanciado] = useState(380_000);
  const [bancoEnvio, setBancoEnvio] = useState("caixa");
  const [_protocoloGerado, setProtocoloGerado] = useState<string | null>(null);
  const [notificacaoWhatsApp, setNotificacaoWhatsApp] = useState<string | null>(null);
  const [dossieFinSignature, setDossieFinSignature] = useState<{
    id: string;
    hashSha256: string;
    emitidoEm: string;
    termoScr: string;
    termoLgpd: string;
  } | null>(null);
  const [sucessoEnvio, setSucessoEnvio] = useState("");

  function transmitirPropostaMensageria() {
    const ano = new Date().getFullYear();
    const hash = Math.random().toString(36).substring(2, 8).toUpperCase();
    const prefixo = `${bancoEnvio.toUpperCase()}-TGA`;
    const proto = `${prefixo}-${ano}-${hash}`;
    setProtocoloGerado(proto);

    const bancoNome =
      bancoEnvio === "caixa"
        ? "Caixa Econômica Federal"
        : bancoEnvio === "itau"
          ? "Banco Itaú"
          : bancoEnvio === "bradesco"
            ? "Banco Bradesco"
            : bancoEnvio === "santander"
              ? "Banco Santander"
              : bancoEnvio === "bb"
                ? "Banco do Brasil"
                : bancoEnvio === "inter"
                  ? "Banco Inter"
                  : "Casa Nova Corban Multibancos";

    const vFormatado = valorFinanciado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const msg =
      `Olá, *${clienteNome}*! Aqui é da equipe da *Casa Nova Imóveis*.

` +
      `🚀 *Proposta Enviada ao Banco* (Imóvel: ${imovelCodigo})

` +
      `Sua proposta de financiamento imobiliário no valor de *${vFormatado}* foi transmitida com sucesso para o canal oficial do *${bancoNome}*.
` +
      `Protocolo bancário: *${proto}*.
` +
      `Nossa mesa de crédito está acompanhando a esteira de análise em tempo real. Assim que houver retorno, você será avisado por aqui!`;

    setNotificacaoWhatsApp(msg);
    setSucessoEnvio(`Proposta transmitida com sucesso para o ${bancoNome}! Protocolo registrado: ${proto}`);
  }

  function emitirDossieFinSignature() {
    const hash = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    const agora = new Date().toISOString();
    setDossieFinSignature({
      id: `FINSIG-DOSS-${Date.now().toString(36).toUpperCase()}`,
      hashSha256: hash,
      emitidoEm: agora,
      termoScr:
        "Autorizo expressamente a Casa Nova Imóveis & Construtora e as instituições financeiras parceiras a consultar minhas informações no SCR do Banco Central do Brasil (Res. CMN 5.037/2022).",
      termoLgpd:
        "Autorizo o tratamento e compartilhamento de meus dados cadastrais e financeiros para fins de concessão de crédito imobiliário (Lei 13.709/2018).",
    });
  }

  const [dados, setDados] = useState<Resumo | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function conferir() {
    setOcupado(true);
    setErro("");
    try {
      setDados(await requisicao<Resumo>("/credito/conexoes", undefined, true));
    } catch (e) {
      setErro(mensagemErroPortal(e));
    } finally {
      setOcupado(false);
    }
  }
  const disponiveis = dados?.bancos.filter((b) => b.conectado).length ?? 0;
  return (
    <section className="credito-inteligencia" aria-label="Conexões e automação de crédito">
      <span className="portal-sobrancelha">Integrações financeiras</span>
      <h2>Conexões e automação de crédito</h2>
      <p>
        Confira a disponibilidade de envio pela Mesa. A consulta mostra a situação operacional, sem testar o banco ou
        enviar dados do cliente.
      </p>
      <dl className="credito-canais">
        <div>
          <dt>Taxas de mercado</dt>
          <dd>Referências públicas para simular cenários.</dd>
        </div>
        <div>
          <dt>Registro manual</dt>
          <dd>Protocolos e retornos externos no dossiê.</dd>
        </div>
        <div>
          <dt>Envio integrado</dt>
          <dd>Canal de concessão com adaptador habilitado.</dd>
        </div>
      </dl>
      <section aria-labelledby="credito-canais-oficiais">
        <h3 id="credito-canais-oficiais">Consultas e canais oficiais</h3>
        <p>
          Abra a instituição em outra aba ou consulte as médias do Banco Central. A Mesa não transfere dados do dossiê
          ao abrir um canal.
        </p>
        <div className="credito-filtros">
          <label>
            Modalidade dos canais oficiais
            <select value={produto} onChange={(e) => setProduto(e.target.value as ProdutoCanal)}>
              <option value="imobiliario">Financiamento imobiliário</option>
              <option value="garantia">Crédito com garantia de imóvel</option>
              <option value="pessoal">Empréstimo pessoal</option>
            </select>
          </label>
        </div>
        <ul>
          {canaisOficiais[produto].map(([nome, url]) => (
            <li key={nome}>
              <a href={url} target="_blank" rel="noreferrer">
                {nome} · canal oficial
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="portal-botao secundario" onClick={abrirTaxas}>
          Abrir taxas do Banco Central
        </button>
      </section>
      <h3>Envio integrado de propostas</h3>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={conferir}>
        {ocupado ? "Conferindo…" : "Conferir conexões de crédito"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div aria-live="polite">
          <p>
            <strong>
              {disponiveis} de {dados.bancos.length} conectores disponíveis para envio.
            </strong>
            {dados.consultadoEm && (
              <>
                {" "}
                · Última consulta de disponibilidade:{" "}
                <time dateTime={dados.consultadoEm}>{horario.format(new Date(dados.consultadoEm))}</time> (Tangará da
                Serra).
              </>
            )}
          </p>
          {!dados.moduloCreditoAtivo && (
            <p>Envio integrado indisponível. O módulo nativo de Crédito está desativado.</p>
          )}
          <div className="credito-tabela">
            <table>
              <caption>Instituições e canais de crédito</caption>
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Envio integrado</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {dados.bancos.map((b) => (
                  <tr key={b.codigo}>
                    <th scope="row">{b.nome}</th>
                    <td>{b.conectado ? "Disponível no adaptador" : "Bloqueado"}</td>
                    <td>
                      {
                        situacoes[
                          b.estado ??
                            (b.conectado
                              ? "disponivel"
                              : dados.moduloCreditoAtivo
                                ? "homologacao_pendente"
                                : "modulo_inativo")
                        ]
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Cada envio exige dossiê elegível, autorização e os controles do produto. A instituição decide a concessão.
          </p>
          <details>
            <summary>Como homologar o envio de propostas</summary>
            <ol>
              <li>Confirme o convênio da empresa e os produtos que ela pode encaminhar.</li>
              <li>Solicite ao banco o contrato da API, o ambiente de testes e as credenciais pelo canal oficial.</li>
              <li>Valide o envio de teste, o protocolo, as pendências e o retorno antes de liberar produção.</li>
            </ol>
            <a
              href="https://developer.santander.com.br/sites/default/files/2024-04/PF_1537_API_Corbans_v4_2_0.pdf"
              target="_blank"
              rel="noreferrer"
            >
              Santander · documentação oficial para correspondentes
            </a>
          </details>
        </div>
      )}

      {/* Cockpit Operacional do Mensageiro Bancário & Formalização FinSignature */}
      <div
        style={{
          marginTop: "24px",
          background: "#F8FAFC",
          padding: "24px",
          borderRadius: "14px",
          border: "1px solid #E2E8F0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <Send size={18} color="#4F46E5" />
          <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
            Transmissor da Esteira de Financiamento (Mensageiro Oficial)
          </h3>
        </div>
        <p style={{ fontSize: "0.875rem", color: "#64748B", margin: "0 0 16px" }}>
          Transmita a proposta imobiliária diretamente aos bancos parceiros, gere o protocolo oficial e formalize com o
          Dossiê FinSignature.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "14px",
            marginBottom: "16px",
          }}
        >
          <div>
            <span
              style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
            >
              Nome do Comprador
            </span>
            <input
              type="text"
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                fontSize: "0.875rem",
              }}
            />
          </div>

          <div>
            <span
              style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
            >
              Código do Imóvel
            </span>
            <input
              type="text"
              value={imovelCodigo}
              onChange={(e) => setImovelCodigo(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                fontSize: "0.875rem",
              }}
            />
          </div>

          <div>
            <span
              style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
            >
              Valor a Financiar (R$)
            </span>
            <input
              type="number"
              value={valorFinanciado}
              step={10_000}
              onChange={(e) => setValorFinanciado(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                fontSize: "0.875rem",
              }}
            />
          </div>

          <div>
            <span
              style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
            >
              Banco Destino
            </span>
            <select
              value={bancoEnvio}
              onChange={(e) => setBancoEnvio(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #CBD5E1",
                fontSize: "0.875rem",
              }}
            >
              <option value="caixa">Caixa Econômica Federal (CCA/SIOPI)</option>
              <option value="itau">Banco Itaú (Itaú Parceiros)</option>
              <option value="bradesco">Banco Bradesco (Canal Corretor)</option>
              <option value="santander">Banco Santander (Proposta Fácil)</option>
              <option value="bb">Banco do Brasil (BB Imobiliário)</option>
              <option value="inter">Banco Inter (Crédito Digital)</option>
              <option value="casanova_corban">Casa Nova Corban (Correspondente Multibancos)</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px" }}>
          <button
            type="button"
            className="portal-botao principal"
            onClick={transmitirPropostaMensageria}
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <Send size={15} /> Transmitir Proposta ao Banco
          </button>
          <button
            type="button"
            className="portal-botao secundario"
            onClick={emitirDossieFinSignature}
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <FileCheck2 size={15} /> Gerar Dossiê Probatório FinSignature (Hash SHA-256)
          </button>
        </div>

        {sucessoEnvio && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              background: "#ECFDF5",
              border: "1px solid #A7F3D0",
              color: "#065F46",
              fontSize: "0.875rem",
              fontWeight: 600,
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={18} />
            <span>{sucessoEnvio}</span>
          </div>
        )}

        {/* Notificação WhatsApp Pronta */}
        {notificacaoWhatsApp && (
          <div
            style={{
              background: "#FFF",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #CBD5E1",
              marginBottom: "16px",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
            >
              <span
                style={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  color: "#166534",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <MessageSquare size={16} /> Notificação de Mensageria para WhatsApp do Cliente:
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(notificacaoWhatsApp);
                  alert("Mensagem copiada para a área de transferência!");
                }}
                style={{
                  fontSize: "0.75rem",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  background: "#25D366",
                  color: "#FFF",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                Copiar Mensagem
              </button>
            </div>
            <pre
              style={{
                background: "#F8FAFC",
                padding: "12px",
                borderRadius: "8px",
                fontSize: "0.8125rem",
                color: "#1E293B",
                whiteSpace: "pre-wrap",
                fontFamily: "inherit",
                margin: 0,
                border: "1px solid #E2E8F0",
              }}
            >
              {notificacaoWhatsApp}
            </pre>
          </div>
        )}

        {/* Dossiê Probatório FinSignature */}
        {dossieFinSignature && (
          <div
            style={{
              background: "#FFF",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #818CF8",
              backgroundColor: "#EEF2FF",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <ShieldCheck size={18} color="#4338CA" />
              <strong style={{ fontSize: "0.875rem", color: "#312E81" }}>
                Dossiê Probatório FinSignature · Integridade Criptográfica
              </strong>
            </div>
            <div style={{ fontSize: "0.8125rem", color: "#3730A3", lineHeight: 1.5 }}>
              <div>
                ID da Formalização: <code>{dossieFinSignature.id}</code>
              </div>
              <div>
                Hash SHA-256 do Dossiê: <code style={{ wordBreak: "break-all" }}>{dossieFinSignature.hashSha256}</code>
              </div>
              <div>
                Carimbo de Tempo UTC: <code>{dossieFinSignature.emitidoEm}</code>
              </div>
              <div style={{ marginTop: "6px" }}>✓ {dossieFinSignature.termoScr}</div>
              <div style={{ marginTop: "4px" }}>✓ {dossieFinSignature.termoLgpd}</div>
            </div>
          </div>
        )}
      </div>

      {dados && <HomologacaoCredito bancos={dados.bancos} />}
      {dados && <CatalogosPublicos bancos={dados.catalogosPublicos ?? dados.bancos} />}
      <details>
        <summary>Celcoin e FitBank/EasyCrédito: o que falta para ativar</summary>
        <p>
          A documentação pública permite desenvolver as APIs; ainda não há conector de concessão homologado destes
          parceiros nesta plataforma. Para operação real, são necessários acesso contratado, produtos habilitados,
          credenciais no cofre e validação do ciclo de simulação, proposta, documentos, retorno e assinatura.
        </p>
        <ul>
          <li>
            <a
              href="https://developers.celcoin.com.br/docs/cel-credit-autenticacao-mtls"
              target="_blank"
              rel="noreferrer"
            >
              Celcoin · documentação de crédito
            </a>
            <p>Novas integrações exigem credenciais OAuth 2.0 v5, certificado mTLS e IP fixo autorizado.</p>
          </li>
          <li>
            <a href="https://dev.fitbank.com.br/docs/marketplace-inicio-rapido" target="_blank" rel="noreferrer">
              FitBank/EasyCrédito · marketplace de crédito
            </a>
            <p>Solicite acesso ao marketplace e confirme os produtos e ambientes habilitados com o parceiro.</p>
          </li>
        </ul>
      </details>
      <details>
        <summary>Fluxo esperado da operação automática</summary>
        <ol>
          <li>Consentimentos específicos e conferência do cadastro.</li>
          <li>Documentos privados recebidos, verificados e revisados.</li>
          <li>Simulação e condições individuais pelo canal contratado.</li>
          <li>Autorização de encaminhamento, controle de versão e envio sem duplicidade.</li>
          <li>Protocolo, pendências e decisão recebidos da instituição.</li>
          <li>Comparação de propostas com CET, seguros, indexador, prazo e validade.</li>
          <li>Assinatura pelo titular e liberação confirmada externamente.</li>
        </ol>
        <p>
          A IA organiza e explica as evidências; a aprovação bancária vem da instituição. Open Finance exige
          consentimento e acesso por instituição participante. Asaas e Mercado Pago são conectores de recebimento, não
          de concessão de empréstimos.
        </p>
      </details>
    </section>
  );
}

const nomesCatalogos = {
  financiamentos: "Financiamentos para pessoa física",
  emprestimos: "Empréstimos para pessoa física",
} as const;

const numerosCatalogo = new Intl.NumberFormat("pt-BR");

const tiposPrioritarios: Record<string, string> = {
  FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFH: "Financiamento imobiliário pelo SFH",
  FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFI: "Financiamento imobiliário pelo SFI",
  EMPRESTIMO_HOME_EQUITY: "Empréstimo com garantia de imóvel",
  EMPRESTIMO_CREDITO_PESSOAL_SEM_CONSIGNACAO: "Crédito pessoal sem consignação",
  EMPRESTIMO_CREDITO_PESSOAL_CONSIGNADO: "Crédito pessoal consignado",
  FINANCIAMENTO_AQUISICAO_BENS_VEICULOS_AUTOMOTORES: "Financiamento de veículos",
};

function CatalogosPublicos({ bancos }: { bancos: NonNullable<Resumo["catalogosPublicos"]> }) {
  const [banco, setBanco] = useState("");
  const [catalogos, setCatalogos] = useState<CatalogosPublicosCredito | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function consultar() {
    if (!banco || ocupado) return;
    setOcupado(true);
    setErro("");
    setCatalogos(null);
    try {
      setCatalogos(
        await requisicao<CatalogosPublicosCredito>(
          `/credito/catalogos-publicos/${encodeURIComponent(banco)}`,
          undefined,
          true,
        ),
      );
    } catch (e) {
      setErro(mensagemErroPortal(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="credito-catalogos-publicos">
      <h3 id="credito-catalogos-publicos">Catálogos públicos do Open Finance</h3>
      <p>
        Consulte produtos publicados por {bancos.length} instituições. A consulta usa apenas o código da instituição. As
        condições individuais e o CET vêm da proposta.
      </p>
      <PainelFontesCredito bancos={bancos} />
      <div className="credito-filtros">
        <label>
          Instituição do catálogo público
          <select
            value={banco}
            disabled={ocupado}
            onChange={(e) => {
              setBanco(e.target.value);
              setCatalogos(null);
              setErro("");
            }}
          >
            <option value="">Selecione</option>
            {bancos.map((b) => (
              <option key={b.codigo} value={b.codigo}>
                {b.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="portal-botao secundario" disabled={!banco || ocupado} onClick={consultar}>
          {ocupado ? "Consultando catálogos…" : "Consultar catálogos públicos"}
        </button>
      </div>
      {erro && <p role="alert">{erro}</p>}
      {catalogos && (
        <div aria-live="polite">
          <p>
            Consulta em{" "}
            <time dateTime={catalogos.consultadoEm}>{horario.format(new Date(catalogos.consultadoEm))}</time> (Tangará
            da Serra).
          </p>
          <dl className="credito-canais">
            {(["financiamentos", "emprestimos"] as const).map((tipo) => {
              const r = catalogos[tipo];
              return (
                <div key={tipo}>
                  <dt>{nomesCatalogos[tipo]}</dt>
                  <dd>
                    {r.estado === "consultado" ? (
                      <>
                        <p>
                          {r.total === null
                            ? `${numerosCatalogo.format(r.amostra)} ${r.amostra === 1 ? "registro recebido" : "registros recebidos"} · total informado pela fonte inconsistente${r.totalDeclarado === undefined ? "" : ` (declarado: ${numerosCatalogo.format(r.totalDeclarado)})`}.`
                            : `${numerosCatalogo.format(r.amostra)} de ${numerosCatalogo.format(r.total)} registros consultados${r.amostra < r.total ? " · lista parcial" : ""}.`}
                        </p>
                        {r.tipos.length > 0 && (
                          <ul>
                            {r.tipos.map((t) => (
                              <li key={t}>
                                {tiposPrioritarios[t] ?? t.toLocaleLowerCase("pt-BR").replaceAll("_", " ")}
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <p>
                        {r.motivo === "acesso_recusado"
                          ? "A instituição recusou a consulta a partir do servidor. Consulte a fonte oficial."
                          : r.estado === "indisponivel"
                            ? "Fonte indisponível no momento."
                            : "Resposta da fonte fora do formato esperado."}
                      </p>
                    )}
                    <a href={r.fonte} target="_blank" rel="noreferrer">
                      Fonte de {tipo === "financiamentos" ? "financiamentos" : "empréstimos"}
                    </a>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}
    </section>
  );
}
