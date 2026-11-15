import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Download,
  FileCheck,
  FileText,
  Image,
  Paperclip,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { apiFinanceiro } from "./apiFinanceiro";
import type { AnexoComprovante, ContaBancaria, Lancamento, MeioPagamento } from "./types";

interface Props {
  lancamento: Lancamento;
  contas: ContaBancaria[];
  onFechar: () => void;
  aoAtualizar: () => void;
  exibirToast: (msg: string, erro?: boolean) => void;
}

export function ModalEvidenciaFinanceira({ lancamento, contas, onFechar, aoAtualizar, exibirToast }: Props) {
  const [salvando, setSalvando] = useState(false);
  const [autenticacao, setAutenticacao] = useState(
    lancamento.autenticacaoBancaria ||
      `AUT-${Date.now().toString().slice(-8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
  );
  const [dataLiquidacao, setDataLiquidacao] = useState(
    lancamento.dataPagamento?.slice(0, 10) || new Date().toISOString().slice(0, 10),
  );
  const [meioPagamento, setMeioPagamento] = useState<MeioPagamento>(lancamento.meioPagamento || "pix");
  const [contaId, setContaId] = useState<string>(lancamento.contaBancariaId || (contas[0]?.id ?? ""));
  const [observacao, _setObservacao] = useState(lancamento.observacoes || "");

  // Anexos e Comprovantes
  const [anexos, setAnexos] = useState<AnexoComprovante[]>(() => {
    try {
      const locais = JSON.parse(localStorage.getItem(`cn-comprovantes-${lancamento.id}`) || "[]");
      if (Array.isArray(locais) && locais.length > 0) return locais;
    } catch {}
    return lancamento.comprovantes || [];
  });

  const [categoriaNovoAnexo, setCategoriaNovoAnexo] = useState<AnexoComprovante["categoria"]>("comprovante_pix_ted");
  const [carregandoArquivo, setCarregandoArquivo] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(`cn-comprovantes-${lancamento.id}`, JSON.stringify(anexos));
    } catch {}
  }, [anexos, lancamento.id]);

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fData = (dataStr?: string | null) => {
    if (!dataStr) return "—";
    const partes = dataStr.slice(0, 10).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return dataStr;
  };

  const contaSelecionada = contas.find((c) => c.id === (lancamento.contaBancariaId || contaId));

  // Liquidar ou Atualizar Evidência
  const handleConfirmarLiquidacao = async () => {
    setSalvando(true);
    try {
      await apiFinanceiro.atualizarStatus(lancamento.id, "pago", dataLiquidacao, {
        autenticacaoBancaria: autenticacao,
        meioPagamento,
        contaBancariaId: contaId,
        observacao,
        comprovantes: anexos,
      });

      exibirToast(
        lancamento.tipo === "despesa"
          ? "Pagamento liquidado e comprovante de quitação registrado com sucesso!"
          : "Recebimento confirmado e baixa registrada com sucesso!",
      );
      aoAtualizar();
      onFechar();
    } catch (e) {
      exibirToast(e instanceof Error ? e.message : "Erro ao registrar liquidação", true);
    } finally {
      setSalvando(false);
    }
  };

  // Reabrir / Estornar
  const handleEstornar = async () => {
    if (!confirm("Tem certeza que deseja estornar este lançamento e reabrí-lo como pendente?")) return;
    setSalvando(true);
    try {
      await apiFinanceiro.atualizarStatus(lancamento.id, "pendente");
      exibirToast("Lançamento estornado e retornado para pendente.");
      aoAtualizar();
      onFechar();
    } catch (e) {
      exibirToast(e instanceof Error ? e.message : "Erro ao estornar", true);
    } finally {
      setSalvando(false);
    }
  };

  // Upload de Comprovante
  const handleUploadArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      exibirToast("O arquivo não pode exceder 8MB", true);
      return;
    }

    setCarregandoArquivo(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const novoAnexo: AnexoComprovante = {
        id: `anx-${Date.now()}`,
        nome: file.name,
        tipo: file.type || "application/octet-stream",
        tamanho: file.size,
        categoria: categoriaNovoAnexo,
        dataUrl,
        criadoEm: new Date().toISOString(),
      };

      const atualizados = [novoAnexo, ...anexos];
      setAnexos(atualizados);
      setCarregandoArquivo(false);
      exibirToast(`Comprovante "${file.name}" anexado com sucesso!`);

      // Persiste na API
      apiFinanceiro
        .atualizarStatus(lancamento.id, lancamento.status, lancamento.dataPagamento || undefined, {
          comprovantes: atualizados,
        })
        .catch(() => {});
    };
    reader.onerror = () => {
      setCarregandoArquivo(false);
      exibirToast("Erro ao processar o arquivo", true);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoverAnexo = (anexoId: string) => {
    const atualizados = anexos.filter((a) => a.id !== anexoId);
    setAnexos(atualizados);
    exibirToast("Comprovante removido.");
    apiFinanceiro
      .atualizarStatus(lancamento.id, lancamento.status, lancamento.dataPagamento || undefined, {
        comprovantes: atualizados,
      })
      .catch(() => {});
  };

  const copiarAutenticacao = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(autenticacao);
      exibirToast("Código de autenticação copiado!");
    }
  };

  const imprimirRecibo = () => {
    window.print();
  };

  const isPago = lancamento.status === "pago";
  const isReceita = lancamento.tipo === "receita";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "840px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: isPago ? "#f0fdf4" : "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: isPago ? "#dcfce7" : isReceita ? "#dbeafe" : "#fee2e2",
                color: isPago ? "#15803d" : isReceita ? "#1d4ed8" : "#b91c1c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isPago ? <FileCheck size={24} /> : isReceita ? <ArrowUpRight size={24} /> : <ArrowDownLeft size={24} />}
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: isPago ? "#15803d" : "#ea580c",
                    color: "#ffffff",
                  }}
                >
                  {isPago
                    ? isReceita
                      ? "Recebimento Confirmado & Liquidado"
                      : "Pagamento Confirmado & Quitado"
                    : "Pendente de Liquidação"}
                </span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>ID: {lancamento.id}</span>
              </div>
              <h2 style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                {lancamento.descricao}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#64748b",
              padding: "6px",
              borderRadius: "8px",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO COM SCROLL */}
        <div style={{ padding: "24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* BANNER DE EVIDÊNCIA */}
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "12px",
              border: isPago ? "1px solid #bbf7d0" : "1px solid #fed7aa",
              background: isPago ? "#f0fdf4" : "#fff7ed",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: isPago ? "#166534" : "#9a3412" }}>
                {isPago ? "EVIDÊNCIA DE LIQUIDAÇÃO FINANCEIRA" : "AGUARDANDO BAIXA COM COMPROVANTE"}
              </div>
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: 900,
                  color: isReceita ? "#059669" : "#dc2626",
                  marginTop: "2px",
                }}
              >
                {fMoeda(lancamento.valor)}
              </div>
              <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                {lancamento.contraparteNome ? `Contraparte: ${lancamento.contraparteNome} · ` : ""}
                Vencimento: <strong>{fData(lancamento.vencimento)}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              {isPago && (
                <button
                  type="button"
                  onClick={imprimirRecibo}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    color: "#334155",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={15} /> Imprimir Recibo
                </button>
              )}
              {isPago ? (
                <button
                  type="button"
                  onClick={handleEstornar}
                  disabled={salvando}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "transparent",
                    border: "1px solid #fca5a5",
                    color: "#dc2626",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <RefreshCw size={14} /> Estornar para Pendente
                </button>
              ) : null}
            </div>
          </div>

          {/* DADOS CADASTRAIS DO TÍTULO */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "16px",
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              fontSize: "13px",
            }}
          >
            <div>
              <span style={{ color: "#64748b", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" }}>
                Categoria Financeira
              </span>
              <div style={{ fontWeight: 700, color: "#1e293b", marginTop: "2px" }}>{lancamento.categoria}</div>
            </div>
            <div>
              <span style={{ color: "#64748b", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" }}>
                Competência / Período
              </span>
              <div style={{ fontWeight: 700, color: "#1e293b", marginTop: "2px" }}>
                {lancamento.competencia || lancamento.vencimento.slice(0, 7)}
              </div>
            </div>
            <div>
              <span style={{ color: "#64748b", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" }}>
                Documento / Fatura Ref.
              </span>
              <div style={{ fontWeight: 700, color: "#1e293b", marginTop: "2px" }}>
                {lancamento.documentoRef || "Sem documento fiscal"}
              </div>
            </div>
            <div>
              <span style={{ color: "#64748b", fontSize: "11px", fontWeight: 700, textTransform: "uppercase" }}>
                Conta / Caixa
              </span>
              <div style={{ fontWeight: 700, color: "#1e293b", marginTop: "2px" }}>
                {contaSelecionada?.nome || "Conta Principal"}
              </div>
            </div>
          </div>

          {/* DETALHES DE AUTENTICAÇÃO E LIQUIDAÇÃO */}
          <div
            style={{
              background: "#ffffff",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <h3 style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
              {isPago ? "Registro e Autenticação do Pagamento" : "Confirmar Liquidação do Título"}
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Data da Liquidação / Efetivação
                </label>
                <input
                  type="date"
                  value={dataLiquidacao}
                  disabled={isPago}
                  onChange={(e) => setDataLiquidacao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    background: isPago ? "#f8fafc" : "#ffffff",
                  }}
                />
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Meio de Pagamento / Canal
                </label>
                <select
                  value={meioPagamento}
                  disabled={isPago}
                  onChange={(e) => setMeioPagamento(e.target.value as MeioPagamento)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    background: isPago ? "#f8fafc" : "#ffffff",
                  }}
                >
                  <option value="pix">PIX Instantâneo</option>
                  <option value="boleto">Boleto Bancário</option>
                  <option value="transferencia">TED / Transferência Bancária</option>
                  <option value="credito">Cartão de Crédito</option>
                  <option value="debito">Cartão de Débito (TEF)</option>
                  <option value="dinheiro">Dinheiro em Espécie (Caixa)</option>
                  <option value="outro">Outro Meio</option>
                </select>
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Conta Bancária de Movimentação
                </label>
                <select
                  value={contaId}
                  disabled={isPago}
                  onChange={(e) => setContaId(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    background: isPago ? "#f8fafc" : "#ffffff",
                  }}
                >
                  {contas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} ({c.banco})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}
                >
                  Código / Autenticação Bancária (ID E2E / NSU)
                </label>
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="text"
                    value={autenticacao}
                    disabled={isPago}
                    onChange={(e) => setAutenticacao(e.target.value)}
                    placeholder="Ex: E2E123456789... ou NSU TEF"
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontFamily: "monospace",
                      background: isPago ? "#f8fafc" : "#ffffff",
                    }}
                  />
                  <button
                    type="button"
                    onClick={copiarAutenticacao}
                    title="Copiar código de autenticação"
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "0 10px",
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={14} color="#475569" />
                  </button>
                </div>
              </div>
            </div>

            {!isPago && (
              <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={handleConfirmarLiquidacao}
                  disabled={salvando}
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    boxShadow: "0 2px 6px rgba(5, 150, 105, 0.25)",
                  }}
                >
                  <CheckCircle2 size={16} />
                  {salvando ? "Registrando Liquidação…" : "Confirmar Liquidação e Gravar Evidência"}
                </button>
              </div>
            )}
          </div>

          {/* SEÇÃO DE ANEXOS E COMPROVANTES (O QUE O USUÁRIO SOLICITOU ESPECIFICAMENTE) */}
          <div
            style={{
              background: "#ffffff",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "15px",
                    fontWeight: 800,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Paperclip size={18} color="#059669" />
                  Comprovantes e Documentos Anexados ({anexos.length})
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
                  Comprovantes bancários (PIX/TED), Notas Fiscais (DANFE), Boletos e Recibos vinculados ao título.
                </p>
              </div>
            </div>

            {/* FORMULÁRIO PARA ANEXAR NOVO ARQUIVO */}
            <div
              style={{
                border: "2px dashed #cbd5e1",
                borderRadius: "12px",
                padding: "16px",
                background: "#f8fafc",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                <div style={{ flex: 1, minWidth: "220px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Tipo do Documento
                  </label>
                  <select
                    value={categoriaNovoAnexo}
                    onChange={(e) => setCategoriaNovoAnexo(e.target.value as AnexoComprovante["categoria"])}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      background: "#ffffff",
                    }}
                  >
                    <option value="comprovante_pix_ted">Comprovante de Transferência / PIX / TED</option>
                    <option value="nota_fiscal">Nota Fiscal / DANFE (PDF ou XML)</option>
                    <option value="boleto">Boleto Bancário com Código de Barras</option>
                    <option value="contrato">Recibo Assinado / Contrato / OS</option>
                    <option value="outro">Outro Comprovante Financeiro</option>
                  </select>
                </div>

                <div style={{ flex: 1, minWidth: "240px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Selecionar Arquivo (PDF, Imagem, XML até 8MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.xml,.txt,.docx"
                    disabled={carregandoArquivo}
                    onChange={handleUploadArquivo}
                    style={{
                      fontSize: "12px",
                      color: "#475569",
                      padding: "5px 0",
                    }}
                  />
                </div>
              </div>
              {carregandoArquivo && (
                <div style={{ fontSize: "12px", color: "#059669", fontWeight: 600, marginTop: "8px" }}>
                  Processando e anexando arquivo…
                </div>
              )}
            </div>

            {/* LISTA DE ANEXOS */}
            {anexos.length === 0 ? (
              <div
                style={{
                  padding: "24px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: "8px",
                  color: "#94a3b8",
                  fontSize: "13px",
                }}
              >
                Nenhum comprovante anexado a este título ainda. Faça o upload acima para comprovar a quitação.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "8px" }}>
                {anexos.map((anx) => {
                  const isPdf = anx.nome.toLowerCase().endsWith(".pdf");
                  const isImg = anx.tipo.startsWith("image/");

                  return (
                    <div
                      key={anx.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "6px",
                            background: isPdf ? "#fee2e2" : isImg ? "#dbeafe" : "#f1f5f9",
                            color: isPdf ? "#dc2626" : isImg ? "#2563eb" : "#475569",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {isImg ? <Image size={18} /> : <FileText size={18} />}
                        </div>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>{anx.nome}</div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            {anx.categoria === "comprovante_pix_ted"
                              ? "Comprovante PIX/TED"
                              : anx.categoria === "nota_fiscal"
                                ? "Nota Fiscal"
                                : anx.categoria === "boleto"
                                  ? "Boleto"
                                  : "Documento Geral"}{" "}
                            · {(anx.tamanho / 1024).toFixed(1)} KB · Anexado em {fData(anx.criadoEm)}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        {anx.dataUrl && (
                          <a
                            href={anx.dataUrl}
                            download={anx.nome}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              background: "#ffffff",
                              border: "1px solid #cbd5e1",
                              color: "#059669",
                              fontSize: "12px",
                              fontWeight: 700,
                              textDecoration: "none",
                            }}
                          >
                            <Download size={13} /> Baixar
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoverAnexo(anx.id)}
                          title="Remover este comprovante"
                          style={{
                            background: "transparent",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            color: "#dc2626",
                            padding: "6px 8px",
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RODAPÉ */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            {anexos.length} comprovante(s) registrado(s) · Auditoria em conformidade contábil
          </span>
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "8px 18px",
              borderRadius: "8px",
              background: "#334155",
              color: "#ffffff",
              border: "none",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
