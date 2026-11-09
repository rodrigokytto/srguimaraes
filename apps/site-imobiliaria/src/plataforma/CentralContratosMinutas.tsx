import { CheckCircle2, Download, Eye, FileCheck, FileText, Printer, ShieldCheck, Sparkles } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import "./contratos-minutas.css";

type MinutaGerada = Awaited<ReturnType<typeof api.construtora.compras.gerarMinutaContrato.mutate>>;

const centavosParaReais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function CentralContratosMinutas() {
  const ambiente = useAmbiente();
  const podeGerar = temPermissao(ambiente, "construtora.orcar");

  const [abaAtiva, setAbaAtiva] = useState<"novo" | "visualizar" | "acervo">("novo");
  const [minutas, setMinutas] = useState<MinutaGerada[]>([]);
  const [minutaAtiva, setMinutaAtiva] = useState<MinutaGerada | null>(null);

  // Formulário
  const [tipoContrato, setTipoContrato] = useState<
    | "compra_venda_imovel"
    | "construcao_empreitada"
    | "fornecimento_materiais"
    | "termo_quitacao_definitivo"
    | "vistoria_entrega_chaves"
  >("compra_venda_imovel");

  const [obraNome, setObraNome] = useState("Residencial Tarumã - Lote 12");
  const [imovelDescricao, setImovelDescricao] = useState(
    "Lote 12, Quadra 04, Loteamento Residencial Tarumã, Tangará da Serra - MT",
  );
  const [nomeCliente, setNomeCliente] = useState("Lucas Fernandes de Souza");
  const [cpfCliente, setCpfCliente] = useState("842.193.001-52");
  const [rgCliente, setRgCliente] = useState("18.490.112 SSP-MT");
  const [estadoCivil, setEstadoCivil] = useState("Casado(a)");
  const [profissao, setProfissao] = useState("Engenheiro Agrônomo");
  const [enderecoCliente, setEnderecoCliente] = useState("Rua Sebastião Barreto, 240, Tangará da Serra - MT");

  const [valorTotal, setValorTotal] = useState(380000); // R$ 380.000,00
  const [sinalEntrada, setSinalEntrada] = useState(60000); // R$ 60.000,00
  const [saldoFinanciamento, setSaldoFinanciamento] = useState(320000);
  const [prazoExecucaoDias, setPrazoExecucaoDias] = useState(180);
  const [condicaoPagamento, setCondicaoPagamento] = useState("Financiamento Caixa Econômica Federal (SBPE / MCMV)");

  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");
  const [demonstracaoDisponivel, setDemonstracaoDisponivel] = useState(false);
  const [sucesso, setSucesso] = useState("");

  const carregarMinutas = async () => {
    try {
      const res = await api.construtora.compras.listarMinutas.query();
      setDemonstracaoDisponivel(true);
      setMinutas(res);
      if (res[0] && !minutaAtiva) {
        setMinutaAtiva(res[0]);
      }
    } catch (e) {
      setErro(mensagemErro(e));
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
  useEffect(() => {
    void carregarMinutas();
  }, []);

  async function handleGerarMinuta(e: FormEvent) {
    e.preventDefault();
    setGerando(true);
    setErro("");
    setSucesso("");

    try {
      const novaMinuta = await api.construtora.compras.gerarMinutaContrato.mutate({
        tipo: tipoContrato,
        obraNome,
        imovelDescricao,
        partes: {
          contratante: {
            nome: nomeCliente,
            documento: cpfCliente,
            rg: rgCliente,
            estadoCivil,
            profissao,
            endereco: enderecoCliente,
          },
          contratada: {
            nome: "CASA NOVA EMPREENDIMENTOS & CONSTRUTORA LTDA",
            documento: "12.345.678/0001-90",
            representante: "Rodrigo Gonçalves",
            cargo: "Diretor Executivo",
            creciCrea: "CRECI-MT J 6949 / CREA-MT 12345",
            endereco: "Av. Brasil, Tangará da Serra - MT",
          },
        },
        valores: {
          valorTotalCentavos: Math.round(valorTotal * 100),
          sinalEntradaCentavos: Math.round(sinalEntrada * 100),
          saldoFinanciamentoCentavos: Math.round(saldoFinanciamento * 100),
          quantidadeParcelas: 1,
          valorParcelaCentavos: Math.round(saldoFinanciamento * 100),
          condicaoPagamento,
        },
        prazos: {
          prazoExecucaoDias,
          indiceReajuste: "INCC-DI / FGV",
        },
        cidadeComarca: "Tangará da Serra - MT",
      });

      setMinutaAtiva(novaMinuta);
      setSucesso(`Minuta ${novaMinuta.numeroContrato} gerada e auditada com sucesso!`);
      setAbaAtiva("visualizar");
      await carregarMinutas();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setGerando(false);
    }
  }

  function baixarDocx() {
    if (!minutaAtiva) return;
    const blob = new Blob([minutaAtiva.conteudoHtml], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${minutaAtiva.numeroContrato}_${minutaAtiva.tipo}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function imprimirPdf() {
    if (!minutaAtiva) return;
    const janela = window.open("", "_blank");
    if (!janela) return;
    janela.document.write(minutaAtiva.conteudoHtml);
    janela.document.close();
    janela.focus();
    setTimeout(() => janela.print(), 250);
  }

  if (!demonstracaoDisponivel) {
    return (
      <section>
        <h1>Central de Contratos e Minutas</h1>
        {erro ? <p role="alert">{erro}</p> : <p role="status">Conferindo disponibilidade…</p>}
      </section>
    );
  }

  return (
    <div className="cm-container">
      <p role="status">Demonstração com dados fictícios, sem emissão de pedidos reais ou aprovação jurídica.</p>
      {/* Topo Executivo */}
      <div className="cm-header">
        <div className="cm-titulo-bloco">
          <h1>
            <FileCheck size={28} color="#0080a9" />
            Central de Contratos e Minutas em Minutos
          </h1>
          <p>
            Gerador e auditor jurídico automatizado de contratos para a Nossa Casa (Compra e Venda, Empreitada,
            Fornecimento e Quitação).
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "#f0fdf4",
              color: "#166534",
              border: "1px solid #bbf7d0",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <ShieldCheck size={16} />
            Auditor IA (LLM-as-a-Judge) Ativo
          </span>
        </div>
      </div>

      {erro && (
        <div
          style={{
            padding: "12px 16px",
            background: "#fef2f2",
            color: "#991b1b",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #fecaca",
          }}
        >
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          style={{
            padding: "12px 16px",
            background: "#f0fdf4",
            color: "#166534",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #bbf7d0",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          {sucesso}
        </div>
      )}

      {/* Navegação de Abas */}
      <div className="cm-abas">
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "novo" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("novo")}
        >
          <Sparkles size={16} />
          Gerar Novo Contrato em 1 Minuto
        </button>
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "visualizar" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("visualizar")}
          disabled={!minutaAtiva}
        >
          <Eye size={16} />
          Visualizador & Auditoria IA {minutaAtiva ? `(${minutaAtiva.numeroContrato})` : ""}
        </button>
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "acervo" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("acervo")}
        >
          <FileText size={16} />
          Acervo de Contratos ({minutas.length})
        </button>
      </div>

      {/* Aba 1: Formulário de Geração */}
      {abaAtiva === "novo" && (
        <div className="cm-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 8px 0", color: "#0f172a" }}>Parâmetros da Minuta Oficial</h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 24px 0" }}>
            Selecione o modelo desejado e revise os dados preenchidos automaticamente pelo sistema. A IA gerará as
            cláusulas personalizadas e o parecer preventivo.
          </p>

          <form onSubmit={handleGerarMinuta} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="cm-form-grid">
              <label className="cm-campo" style={{ gridColumn: "1 / -1" }}>
                <span>Tipo de Instrumento Contratual</span>
                <select value={tipoContrato} onChange={(e) => setTipoContrato(e.target.value as typeof tipoContrato)}>
                  <option value="compra_venda_imovel">
                    Contrato de Promessa de Compra e Venda de Imóvel / Terreno
                  </option>
                  <option value="construcao_empreitada">
                    Contrato de Prestação de Serviços de Construção Civil e Empreitada
                  </option>
                  <option value="fornecimento_materiais">
                    Contrato de Fornecimento Contínuo de Materiais e Suprimentos
                  </option>
                  <option value="termo_quitacao_definitivo">Termo de Quitação Ampla, Geral e Definitiva</option>
                  <option value="vistoria_entrega_chaves">Termo de Vistoria Final e Entrega de Chaves</option>
                </select>
              </label>

              <label className="cm-campo">
                <span>Obra / Empreendimento</span>
                <input
                  type="text"
                  value={obraNome}
                  onChange={(e) => setObraNome(e.target.value)}
                  placeholder="Nome do canteiro ou loteamento"
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Descrição do Imóvel / Objeto</span>
                <input
                  type="text"
                  value={imovelDescricao}
                  onChange={(e) => setImovelDescricao(e.target.value)}
                  placeholder="Lote, Quadra, Matrícula, Área"
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Nome do Contratante / Comprador(a)</span>
                <input type="text" value={nomeCliente} onChange={(e) => setNomeCliente(e.target.value)} required />
              </label>

              <label className="cm-campo">
                <span>CPF ou CNPJ</span>
                <input type="text" value={cpfCliente} onChange={(e) => setCpfCliente(e.target.value)} required />
              </label>

              <label className="cm-campo">
                <span>RG / Órgão Emissor</span>
                <input type="text" value={rgCliente} onChange={(e) => setRgCliente(e.target.value)} required />
              </label>

              <label className="cm-campo">
                <span>Estado Civil</span>
                <input type="text" value={estadoCivil} onChange={(e) => setEstadoCivil(e.target.value)} required />
              </label>

              <label className="cm-campo">
                <span>Profissão</span>
                <input type="text" value={profissao} onChange={(e) => setProfissao(e.target.value)} required />
              </label>

              <label className="cm-campo">
                <span>Endereço de Domicílio</span>
                <input
                  type="text"
                  value={enderecoCliente}
                  onChange={(e) => setEnderecoCliente(e.target.value)}
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Valor Total do Negócio (R$)</span>
                <input
                  type="number"
                  value={valorTotal}
                  onChange={(e) => setValorTotal(Number(e.target.value))}
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Sinal / Entrada (R$)</span>
                <input
                  type="number"
                  value={sinalEntrada}
                  onChange={(e) => setSinalEntrada(Number(e.target.value))}
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Saldo Devedor / Financiamento (R$)</span>
                <input
                  type="number"
                  value={saldoFinanciamento}
                  onChange={(e) => setSaldoFinanciamento(Number(e.target.value))}
                  required
                />
              </label>

              <label className="cm-campo">
                <span>Prazo de Execução / Entrega (Dias)</span>
                <input
                  type="number"
                  value={prazoExecucaoDias}
                  onChange={(e) => setPrazoExecucaoDias(Number(e.target.value))}
                  required
                />
              </label>

              <label className="cm-campo" style={{ gridColumn: "1 / -1" }}>
                <span>Condição de Pagamento do Saldo</span>
                <input
                  type="text"
                  value={condicaoPagamento}
                  onChange={(e) => setCondicaoPagamento(e.target.value)}
                  required
                />
              </label>
            </div>

            <div style={{ marginTop: 12 }}>
              <button
                type="submit"
                disabled={gerando || !podeGerar}
                style={{
                  background: "#0080a9",
                  color: "white",
                  border: "none",
                  padding: "14px 28px",
                  borderRadius: 8,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Sparkles size={18} />
                {gerando ? "Redigindo e Auditando com IA..." : "Gerar Minuta Oficial em 1 Minuto"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Aba 2: Visualizador e Auditoria */}
      {abaAtiva === "visualizar" && minutaAtiva && (
        <div className="cm-painel-bloco">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <span style={{ fontFamily: "monospace", color: "#0080a9", fontWeight: 700, fontSize: 16 }}>
                {minutaAtiva.numeroContrato}
              </span>
              <h2 style={{ fontSize: 18, margin: "4px 0 0 0", color: "#0f172a" }}>{minutaAtiva.titulo}</h2>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={baixarDocx}
                className="cm-btn-exportar cm-btn-docx"
                style={{ width: "auto", padding: "8px 16px" }}
              >
                <Download size={16} />
                Baixar DOCX Editável
              </button>
              <button
                type="button"
                onClick={imprimirPdf}
                className="cm-btn-exportar cm-btn-pdf"
                style={{ width: "auto", padding: "8px 16px", margin: 0 }}
              >
                <Printer size={16} />
                Imprimir / Salvar PDF Oficial
              </button>
            </div>
          </div>

          <div className="cm-minuta-preview-container">
            {/* Folha do Documento Diagramado */}
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: preview do documento oficial */}
            <div className="cm-documento-folha" dangerouslySetInnerHTML={{ __html: minutaAtiva.conteudoHtml }} />

            {/* Painel Lateral com Parecer da IA */}
            <div className="cm-parecer-lateral">
              <div className="cm-parecer-card">
                <div className="cm-score-bloco">
                  <div>
                    <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                      Pontuação ilustrativa
                    </span>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>Conformidade Legal</div>
                  </div>
                  <span className="cm-score-numero">{minutaAtiva.parecerIa.scoreConformidade}/100</span>
                </div>

                <div style={{ fontSize: 13, color: "#1e293b", marginBottom: 12 }}>
                  <strong style={{ color: "#0080a9" }}>Legislação Aplicada:</strong>
                  <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 12, color: "#475569" }}>
                    {minutaAtiva.parecerIa.legislacaoAplicada.map((leg) => (
                      <li key={leg}>{leg}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ fontSize: 13, color: "#1e293b", marginBottom: 12 }}>
                  <strong style={{ color: "#16a34a" }}>Pontos Fortes da Minuta:</strong>
                  <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 12, color: "#166534" }}>
                    {minutaAtiva.parecerIa.pontosFortes.map((pf) => (
                      <li key={pf}>{pf}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ fontSize: 13, color: "#1e293b" }}>
                  <strong style={{ color: "#d97706" }}>Recomendações Preventivas:</strong>
                  <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 12, color: "#92400e" }}>
                    {minutaAtiva.parecerIa.recomendacoesPreventivas.map((rec) => (
                      <li key={rec}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="cm-parecer-card" style={{ background: "#f0fdfa", borderColor: "#99f6e4" }}>
                <strong style={{ fontSize: 13, color: "#0f766e", display: "block", marginBottom: 6 }}>
                  Pronto para Assinatura
                </strong>
                <p style={{ fontSize: 12, color: "#134e4a", margin: 0, lineHeight: 1.5 }}>
                  O documento já contempla os campos para assinatura do comprador, vendedor e duas testemunhas para
                  conferir força de título executivo extrajudicial.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aba 3: Acervo de Contratos */}
      {abaAtiva === "acervo" && (
        <div className="cm-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 12px 0", color: "#0f172a" }}>
            Acervo de Contratos e Minutas Emitidos
          </h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
            Histórico de minutas geradas em demonstração, com dados de exemplo arquivados.
          </p>

          <div className="cm-contratos-lista">
            {minutas.map((m) => (
              <div key={m.id} className="cm-contrato-item">
                <div>
                  <span style={{ fontFamily: "monospace", color: "#0080a9", fontWeight: 700, fontSize: 14 }}>
                    {m.numeroContrato}
                  </span>
                  <strong style={{ display: "block", fontSize: 15, color: "#0f172a", marginTop: 2 }}>{m.titulo}</strong>
                  <span style={{ fontSize: 13, color: "#64748b" }}>
                    Partes: {m.partes.contratada.nome} × {m.partes.contratante.nome} (
                    {centavosParaReais(m.valores.valorTotalCentavos)})
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span
                    style={{
                      fontSize: 12,
                      background: "#ecfdf5",
                      color: "#047857",
                      padding: "4px 10px",
                      borderRadius: 12,
                      fontWeight: 600,
                    }}
                  >
                    Pontuação ilustrativa: {m.parecerIa.scoreConformidade}/100
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMinutaAtiva(m);
                      setAbaAtiva("visualizar");
                    }}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "8px 14px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    Abrir Minuta
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
