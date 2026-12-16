import { ArrowDownCircle, ArrowUpCircle, Paperclip, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type {
  ComprovanteAnexo,
  ObraConstrucao,
  TituloContasPagarObra,
  TituloContasReceberObra,
} from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  tipoInicial?: "pagar" | "receber";
  servicoPreSelecionadoId?: string;
  onSalvarTituloPagar: (novoTitulo: TituloContasPagarObra, comprovante?: ComprovanteAnexo) => void;
  onSalvarTituloReceber: (novoTitulo: TituloContasReceberObra, comprovante?: ComprovanteAnexo) => void;
  onFechar: () => void;
  onExibirToast: (mensagem: string) => void;
}

export default function ModalLancamentoFinanceiro({
  obra,
  tipoInicial = "pagar",
  servicoPreSelecionadoId,
  onSalvarTituloPagar,
  onSalvarTituloReceber,
  onFechar,
  onExibirToast,
}: Props) {
  const [tipo, setTipo] = useState<"pagar" | "receber">(tipoInicial);
  const [servicoId, setServicoId] = useState<string>(servicoPreSelecionadoId || "");
  const [numeroDocumento, setNumeroDocumento] = useState<string>(
    `${tipo === "pagar" ? "NF-OBRA" : "FAT-REC"}-${Math.floor(1000 + Math.random() * 9000)}/2026`,
  );
  const [nomePessoa, setNomePessoa] = useState<string>(
    tipo === "pagar" ? "Comércio de Materiais Parecis Ltda" : "Cliente Contratante Obra",
  );
  const [documentoPessoa, setDocumentoPessoa] = useState<string>(
    tipo === "pagar" ? "14.281.902/0001-44" : "09.384.192/0001-83",
  );
  const [descricao, setDescricao] = useState<string>("");
  const [categoria, setCategoria] = useState<string>(
    tipo === "pagar" ? "Materiais & Suprimentos SINAPI" : "medicao_cliente",
  );
  const [valorBruto, setValorBruto] = useState<number>(15000);
  const [retencoes, setRetencoes] = useState<number>(1500);
  const [vencimento, setVencimento] = useState<string>(
    new Date(Date.now() + 15 * 86400000).toLocaleDateString("pt-BR"),
  );

  // OPÇÃO DE BAIXA IMEDIATA
  const [darBaixaImediata, setDarBaixaImediata] = useState<boolean>(false);
  const [formaLiquidacao, setFormaLiquidacao] = useState<"pix" | "ted" | "boleto" | "cartao" | "deposito">("pix");
  const [contaBancaria, setContaBancaria] = useState<string>("Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)");
  const [dataLiquidacao, setDataLiquidacao] = useState<string>(new Date().toLocaleDateString("pt-BR"));
  const [chavePix, _setChavePix] = useState<string>("financeiro@fornecedorparedao.com.br");

  // ANEXO DE COMPROVANTE
  const [nomeComprovante, setNomeComprovante] = useState<string>("");
  const [arquivoComprovante, setArquivoComprovante] = useState<File | null>(null);

  const valorLiquido = Math.max(0, valorBruto - retencoes);

  const handleTipoChange = (novoTipo: "pagar" | "receber") => {
    setTipo(novoTipo);
    setNumeroDocumento(
      `${novoTipo === "pagar" ? "NF-OBRA" : "FAT-REC"}-${Math.floor(1000 + Math.random() * 9000)}/2026`,
    );
    if (novoTipo === "pagar") {
      setNomePessoa("Comércio de Materiais Parecis Ltda");
      setDocumentoPessoa("14.281.902/0001-44");
      setCategoria("Materiais & Suprimentos SINAPI");
    } else {
      setNomePessoa(obra.nome.includes("Léo Pastel") ? "Comercial Léo Pastel Ltda" : "Cliente Investidor Tangará");
      setDocumentoPessoa("18.293.441/0001-20");
      setCategoria("medicao_cliente");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      onExibirToast("Por favor, preencha a descrição do lançamento financeiro.");
      return;
    }

    const autenticacao = darBaixaImediata
      ? `FEBRABAN-${tipo === "pagar" ? "PAG" : "REC"}-${formaLiquidacao.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`
      : undefined;

    let comprovanteObj: ComprovanteAnexo | undefined;
    if (nomeComprovante.trim() || arquivoComprovante) {
      comprovanteObj = {
        id: `cmp-${Date.now()}`,
        nome: nomeComprovante.trim() || arquivoComprovante?.name || `Comprovante_${numeroDocumento}.pdf`,
        tamanhoKb: arquivoComprovante ? Math.round(arquivoComprovante.size / 1024) : 450,
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        tipoMime: arquivoComprovante?.type || "application/pdf",
        categoria: tipo === "pagar" ? "comprovante_pix" : "comprovante_pix",
      };
    }

    if (tipo === "pagar") {
      const novoTituloPagar: TituloContasPagarObra = {
        id: `cp-${Date.now()}`,
        obraId: obra.id,
        servicoEapId: servicoId || undefined,
        numeroDocumento,
        favorecido: nomePessoa,
        documentoFavorecido: documentoPessoa,
        descricao,
        categoria,
        valorBruto,
        retencoes,
        valorLiquido,
        vencimento,
        status: darBaixaImediata ? "pago" : "pendente",
        baixadoEmContasAPagar: darBaixaImediata,
        dataPagamento: darBaixaImediata ? dataLiquidacao : undefined,
        formaPagamento: darBaixaImediata ? (formaLiquidacao as any) : undefined,
        contaOrigem: darBaixaImediata ? contaBancaria : undefined,
        chavePix: darBaixaImediata && formaLiquidacao === "pix" ? chavePix : undefined,
        autenticacaoBancaria: autenticacao,
        comprovanteNome: comprovanteObj?.nome,
        comprovantes: comprovanteObj ? [comprovanteObj] : [],
      };

      onSalvarTituloPagar(novoTituloPagar, comprovanteObj);
      onExibirToast(
        darBaixaImediata
          ? `✓ Título ${numeroDocumento} de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} lançado e BAIXADO no Contas a Pagar! Protocolo: ${autenticacao}`
          : `✓ Título a pagar ${numeroDocumento} lançado com sucesso no valor de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}!`,
      );
    } else {
      const novoTituloReceber: TituloContasReceberObra = {
        id: `cr-${Date.now()}`,
        obraId: obra.id,
        servicoEapId: servicoId || undefined,
        numeroDocumento,
        clienteSacado: nomePessoa,
        documentoCliente: documentoPessoa,
        descricao,
        origemRecurso: categoria as any,
        valorBruto,
        deducoesTaxas: retencoes,
        valorLiquido,
        vencimento,
        status: darBaixaImediata ? "recebido" : "pendente",
        baixadoEmContasAReceber: darBaixaImediata,
        dataRecebimento: darBaixaImediata ? dataLiquidacao : undefined,
        formaRecebimento: darBaixaImediata ? (formaLiquidacao as any) : undefined,
        contaDestino: darBaixaImediata ? contaBancaria : undefined,
        autenticacaoBancaria: autenticacao,
        comprovanteNome: comprovanteObj?.nome,
        comprovantes: comprovanteObj ? [comprovanteObj] : [],
      };

      onSalvarTituloReceber(novoTituloReceber, comprovanteObj);
      onExibirToast(
        darBaixaImediata
          ? `✓ Título a receber ${numeroDocumento} de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} lançado e BAIXADO com liquidação em conta! Protocolo: ${autenticacao}`
          : `✓ Título a receber ${numeroDocumento} cadastrado com sucesso no valor de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}!`,
      );
    }

    onFechar();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 640,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: tipo === "pagar" ? "#fff7ed" : "#f0fdf4",
                border: `1px solid ${tipo === "pagar" ? "#fed7aa" : "#bbf7d0"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: tipo === "pagar" ? "#e0531a" : "#16a34a",
              }}
            >
              {tipo === "pagar" ? <ArrowDownCircle size={20} /> : <ArrowUpCircle size={20} />}
            </div>
            <div>
              <strong style={{ fontSize: 16, color: "#0f172a", display: "block" }}>
                Novo Lançamento Financeiro da Obra
              </strong>
              <span style={{ fontSize: 12, color: "#64748b" }}>{obra.nome} · Canteiro Tangará da Serra</span>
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
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* FORMULÁRIO ROLÁVEL */}
        <form
          onSubmit={handleSubmit}
          style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}
        >
          {/* SELETOR: CONTAS A PAGAR OU CONTAS A RECEBER */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Natureza do Lançamento
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                onClick={() => handleTipoChange("pagar")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipo === "pagar" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: tipo === "pagar" ? "#fff7ed" : "#ffffff",
                  color: tipo === "pagar" ? "#c2410c" : "#64748b",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <ArrowDownCircle size={18} /> Contas a Pagar (Despesa / Obra)
              </button>

              <button
                type="button"
                onClick={() => handleTipoChange("receber")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipo === "receber" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                  background: tipo === "receber" ? "#f0fdf4" : "#ffffff",
                  color: tipo === "receber" ? "#166534" : "#64748b",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <ArrowUpCircle size={18} /> Contas a Receber (Receita / Aporte)
              </button>
            </div>
          </div>

          {/* DADOS BÁSICOS */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Número do Título / NF-e
              </label>
              <input
                type="text"
                required
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontFamily: "monospace",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Data de Vencimento
              </label>
              <input
                type="text"
                required
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
                placeholder="DD/MM/AAAA"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                {tipo === "pagar" ? "Favorecido (Fornecedor / Empreiteiro)" : "Sacado (Cliente / Investidor)"}
              </label>
              <input
                type="text"
                required
                value={nomePessoa}
                onChange={(e) => setNomePessoa(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                CNPJ / CPF
              </label>
              <input
                type="text"
                required
                value={documentoPessoa}
                onChange={(e) => setDocumentoPessoa(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Descrição do Serviço / Medição / Material
            </label>
            <input
              type="text"
              required
              placeholder={
                tipo === "pagar"
                  ? "Ex: Fornecimento de Concreto Usinado fck=30MPa ou Mão de Obra Elétrica"
                  : "Ex: Faturamento Medição 04 · Piso Epóxi e Conclusão de Fachada"
              }
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
              }}
            />
          </div>

          {/* VÍNCULO COM SERVIÇO TÉCNICO EAP DA OBRA */}
          {obra.servicosTecnicos && obra.servicosTecnicos.length > 0 && (
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Vincular à Atividade do Cronograma / EAP (Opcional)
              </label>
              <select
                value={servicoId}
                onChange={(e) => setServicoId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              >
                <option value="">Sem vínculo específico (Custo Geral da Obra)</option>
                {obra.servicosTecnicos.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.itemEap} · {s.descricao} ({s.codigoSinapi})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* VALORES E RETENÇÕES */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Valor Bruto (R$)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={valorBruto}
                onChange={(e) => setValorBruto(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dc2626", marginBottom: 4 }}>
                {tipo === "pagar" ? "Retenções (INSS/ISS/Caução)" : "Taxas / Deduções (R$)"}
              </label>
              <input
                type="number"
                step="0.01"
                value={retencoes}
                onChange={(e) => setRetencoes(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #fecaca",
                  fontSize: 13,
                  color: "#dc2626",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#166534", marginBottom: 4 }}>
                Valor Líquido {tipo === "pagar" ? "a Pagar" : "a Receber"}
              </label>
              <div
                style={{
                  padding: "8px 12px",
                  background: tipo === "pagar" ? "#fff7ed" : "#f0fdf4",
                  border: `1px solid ${tipo === "pagar" ? "#fed7aa" : "#bbf7d0"}`,
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 900,
                  color: tipo === "pagar" ? "#c2410c" : "#15803d",
                }}
              >
                {valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>
          </div>

          {/* ANEXAR COMPROVANTE NESTE LANÇAMENTO */}
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Paperclip size={16} color="#e0531a" />
              <strong style={{ fontSize: 12, color: "#0f172a" }}>Anexar Comprovante / NF-e / Documento</strong>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input
                type="text"
                placeholder="Nome do comprovante (ex: Comprovante_NF1024.pdf)"
                value={nomeComprovante}
                onChange={(e) => setNomeComprovante(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />

              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.xml"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setArquivoComprovante(f);
                    if (!nomeComprovante) setNomeComprovante(f.name);
                  }
                }}
                style={{ fontSize: 11 }}
              />
            </div>
          </div>

          {/* CHECKBOX: DAR BAIXA IMEDIATA NO ERP */}
          <div
            style={{
              background: darBaixaImediata ? "#f0fdf4" : "#ffffff",
              border: `1px solid ${darBaixaImediata ? "#86efac" : "#cbd5e1"}`,
              borderRadius: 8,
              padding: 12,
              transition: "all 0.2s",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
              <input
                type="checkbox"
                checked={darBaixaImediata}
                onChange={(e) => setDarBaixaImediata(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: "#16a34a" }}
              />
              <strong style={{ color: darBaixaImediata ? "#166534" : "#0f172a" }}>
                ✓ Dar baixa completa agora mesmo no {tipo === "pagar" ? "Contas a Pagar" : "Contas a Receber"}
              </strong>
            </label>

            {darBaixaImediata && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: "1px solid #bbf7d0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}
                    >
                      Forma de Liquidação
                    </label>
                    <select
                      value={formaLiquidacao}
                      onChange={(e) => setFormaLiquidacao(e.target.value as any)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 12,
                      }}
                    >
                      <option value="pix">PIX Instantâneo</option>
                      <option value="ted">Transferência Bancária TED</option>
                      <option value="boleto">Boleto Bancário Liquidado</option>
                      <option value="cartao">Cartão Corporativo</option>
                      <option value="deposito">Depósito em Conta</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}
                    >
                      Data do Pagamento / Crédito
                    </label>
                    <input
                      type="text"
                      value={dataLiquidacao}
                      onChange={(e) => setDataLiquidacao(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}>
                    Conta Bancária {tipo === "pagar" ? "Debitada (Saída)" : "Creditada (Entrada)"}
                  </label>
                  <select
                    value={contaBancaria}
                    onChange={(e) => setContaBancaria(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #86efac",
                      fontSize: 12,
                    }}
                  >
                    <option value="Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)">
                      Banco do Brasil · Ag 0894 · C/C 28940-1 (Canteiro Léo Pastel)
                    </option>
                    <option value="Sicoob Parecis C/C 11200-5 (Guimarães Matriz)">
                      Sicoob Parecis · Ag 3302 · C/C 11200-5 (Guimarães Matriz)
                    </option>
                    <option value="Caixa Econômica C/C 09412-8 (Obras CEF)">
                      Caixa Econômica Federal · Ag 1420 · C/C 09412-8 (Habitação/CEF)
                    </option>
                  </select>
                </div>

                <div
                  style={{
                    fontSize: 11,
                    color: "#15803d",
                    background: "#dcfce7",
                    padding: "6px 10px",
                    borderRadius: 4,
                  }}
                >
                  ⚡ O sistema gerará automaticamente o protocolo oficial FEBRABAN e atualizará o fluxo de caixa da
                  obra.
                </div>
              </div>
            )}
          </div>

          {/* BOTÕES */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              style={{
                padding: "8px 20px",
                borderRadius: 6,
                border: "none",
                background: tipo === "pagar" ? "#e0531a" : "#16a34a",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
              }}
            >
              ✓ Salvar Lançamento no ERP
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
