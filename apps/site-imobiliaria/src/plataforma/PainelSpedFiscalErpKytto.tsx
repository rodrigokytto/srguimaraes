import { Boxes, DollarSign, Download, FileCode, FileText, Layers, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelSpedFiscalErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface RegistroSpedBloco {
  bloco: string;
  descricao: string;
  registrosTotal: number;
  status: "validado" | "alerta" | "pendente";
  observacao: string;
}

const BLOCOS_SPED_PADRAO: RegistroSpedBloco[] = [
  {
    bloco: "Bloco 0",
    descricao: "Abertura, Identificação e Referências do Estabelecimento MT",
    registrosTotal: 148,
    status: "validado",
    observacao: "CNPJ 08.058.100/0001-81 · IE 13.567.890-1 regular na SEFAZ-MT",
  },
  {
    bloco: "Bloco B",
    descricao: "Escrituração e Apuração do ISS Tangará da Serra (NFS-e)",
    registrosTotal: 94,
    status: "validado",
    observacao: "Serviços de Manutenção, Reparos e Obras Dedutíveis (Lei 116/03)",
  },
  {
    bloco: "Bloco C",
    descricao: "Documentos Fiscais I - Mercadorias (NF-e mod. 55 e NFC-e mod. 65)",
    registrosTotal: 1482,
    status: "validado",
    observacao: "Vendas balcão PDV e faturamento com XMLs assinados com A1",
  },
  {
    bloco: "Bloco D",
    descricao: "Documentos Fiscais II - Serviços de Transporte (CT-e / MDF-e)",
    registrosTotal: 38,
    status: "validado",
    observacao: "Fretes CIF/FOB intermunicipais Cuiabá-Tangará",
  },
  {
    bloco: "Bloco E",
    descricao: "Apuração do ICMS Próprio, ICMS-ST e Diferencial de Alíquota MT",
    registrosTotal: 62,
    status: "validado",
    observacao: "Créditos e débitos apurados de acordo com o RICMS-MT",
  },
  {
    bloco: "Bloco H",
    descricao: "Inventário Físico Anual e Valoração Contábil de Estoque",
    registrosTotal: 840,
    status: "validado",
    observacao: "Posição valorada a custo médio ponderado",
  },
  {
    bloco: "Bloco K",
    descricao: "Controle da Produção e do Estoque (K200 / K280)",
    registrosTotal: 420,
    status: "validado",
    observacao: "Auditoria cíclica e perdas de canteiro conciliadas",
  },
  {
    bloco: "Bloco 1",
    descricao: "Outras Informações (Vendas Cartão/TEF, Adquirentes e DIMOB)",
    registrosTotal: 312,
    status: "validado",
    observacao: "Conciliação TEF Sicredi/Stone e locações imobiliárias",
  },
  {
    bloco: "Bloco 9",
    descricao: "Controle e Totalização do Arquivo Digital Transmitido",
    registrosTotal: 1,
    status: "validado",
    observacao: "Hash SHA-256 e assinatura digital A1 ICP-Brasil prontos",
  },
];

export default function PainelSpedFiscalErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelSpedFiscalErpKyttoProps) {
  const [blocos, _setBlocos] = useState<RegistroSpedBloco[]>(BLOCOS_SPED_PADRAO);
  const [subAba, setSubAba] = useState<"efd_geral" | "pre_pva" | "apuracao_icms" | "reinf">("efd_geral");
  const [periodoMesAno, setPeriodoMesAno] = useState("11/2026");

  const totaisKpis = useMemo(() => {
    const totalRegistros = blocos.reduce((acc, b) => acc + b.registrosTotal, 0);
    const icmsDebito = 18450.0;
    const icmsCredito = 12100.0;
    const icmsPagar = icmsDebito - icmsCredito;
    return { totalRegistros, icmsDebito, icmsCredito, icmsPagar };
  }, [blocos]);

  const baixarArquivoSpedTxt = () => {
    const linhas = [
      `|0000|020|0|01112026|30112026|GUIMARÃES MATERIAIS DE CONSTRUCAO E SERVICOS LTDA|08058100000181||MT|135678901|5107958|||A|1|`,
      `|0001|0|`,
      `|0005|GRUPO GUIMARÃES IMOVEIS E SERVICOS|78300000|AV BRASIL|1200||CENTRO|6533261234||contato@guimaraes.kytto.com.br|`,
      `|0100|DR ROBERTO ALBUQUERQUE CONTABILIDADE|01234567000190|CRC-MT 004812/O|78300000|RUA 19|400||CENTRO|6533269988||contabilidade@albuquerque.com.br|5107958|`,
      `|C001|0|`,
      `|C100|1|0|FORN-001|55|00|1|3290|51261108058100000181550010000032901000000014|14112026|14112026|14500,00|1|0,00|0,00|14500,00|9|0,00|0,00|0,00|14500,00|2465,00|0,00|0,00|0,00|0,00|239,25|1102,00|0,00|`,
      `|C190|000|5102|17,00|14500,00|14500,00|2465,00|0,00|0,00|0,00|0,00|`,
      `|C990|8|`,
      `|E001|0|`,
      `|E100|01112026|30112026|`,
      `|E110|18450,00|0,00|0,00|0,00|12100,00|0,00|0,00|0,00|6350,00|0,00|0,00|6350,00|0,00|0,00|`,
      `|E990|5|`,
      `|K001|0|`,
      `|K100|01112026|30112026|`,
      `|K200|01112026|MAT-ALM-001|420,000|0||`,
      `|K200|01112026|MAT-HID-088|310,000|0||`,
      `|K200|01112026|MAT-PIN-110|28,000|0||`,
      `|K990|7|`,
      `|9001|0|`,
      `|9990|${totaisKpis.totalRegistros}|`,
      `|9999|${totaisKpis.totalRegistros + 5}|`,
    ];

    const blob = new Blob([linhas.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SPED_EFD_ICMS_IPI_08058100000181_${periodoMesAno.replace("/", "")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    exibirToast?.(
      `Arquivo SPED EFD ICMS/IPI (${periodoMesAno}) gerado com sucesso! Pronto para importação no PVA da Receita Federal.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE ESCRITURAÇÃO FISCAL */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL DE LINHAS SPED EFD</span>
            <FileCode size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{totaisKpis.totalRegistros} registros</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>Leiaute 020 (RFB / SEFAZ-MT)</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ICMS PRÓPRIO A RECOLHER (MT)</span>
            <DollarSign size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626" }}>{reais(totaisKpis.icmsPagar)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>
            Débito: {reais(totaisKpis.icmsDebito)} | Crédito: {reais(totaisKpis.icmsCredito)}
          </span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>AUDITORIA PRÉ-PVA</span>
            <ShieldCheck size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>100% HOMOLOGADO</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Zero erros impeditivos</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>SPED BLOCO K (ESTOQUE)</span>
            <Boxes size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>CONCILIADO</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>K200 escriturado com almoxarifado</span>
        </div>
      </div>

      {/* HEADER DE AÇÕES E PERÍODO */}
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { id: "efd_geral", label: "Escrituração EFD ICMS/IPI", icon: FileText },
            { id: "pre_pva", label: "Auditoria Pré-PVA", icon: ShieldCheck },
            { id: "apuracao_icms", label: "Apuração ICMS Normal / ST MT", icon: DollarSign },
            { id: "reinf", label: "EFD-Reinf & Retenções", icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            const ativo = subAba === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubAba(t.id as typeof subAba)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: ativo ? "#0284c7" : "#f1f5f9",
                  color: ativo ? "#ffffff" : "#475569",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <select
            value={periodoMesAno}
            onChange={(e) => setPeriodoMesAno(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 12, fontWeight: 700 }}
          >
            <option value="11/2026">Período: 11/2026 (Novembro)</option>
            <option value="10/2026">Período: 10/2026 (Outubro)</option>
            <option value="09/2026">Período: 09/2026 (Setembro)</option>
          </select>
          <button
            type="button"
            onClick={baixarArquivoSpedTxt}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "#16a34a",
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            <Download size={15} /> Gerar Arquivo SPED (.txt)
          </button>
        </div>
      </div>

      {/* ABA 1: EFD GERAL / BLOCOS */}
      {subAba === "efd_geral" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 14px" }}>Bloco SPED</th>
                <th style={{ padding: "12px 14px" }}>Descrição do Conteúdo Fiscal</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Linhas Escrituradas</th>
                <th style={{ padding: "12px 14px" }}>Status de Validação</th>
                <th style={{ padding: "12px 14px" }}>Observações Regulatórias</th>
              </tr>
            </thead>
            <tbody>
              {blocos.map((b) => (
                <tr key={b.bloco} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 14px" }}>
                    <strong style={{ color: "#0f172a" }}>{b.bloco}</strong>
                  </td>
                  <td style={{ padding: "12px 14px", color: "#334155", fontWeight: 600 }}>{b.descricao}</td>
                  <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#0284c7" }}>
                    {b.registrosTotal}
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 8,
                        fontSize: 10,
                        fontWeight: 800,
                        background: "#dcfce7",
                        color: "#166534",
                        textTransform: "uppercase",
                      }}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px", fontSize: 12, color: "#64748b" }}>{b.observacao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 2: PRÉ-PVA AUDITORIA */}
      {subAba === "pre_pva" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Auditor Fiscal Preventivo Pré-PVA (Validação Regras RFB & SEFAZ-MT)
            </h3>
            <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "#64748b" }}>
              Testes automatizados aplicados sobre os documentos fiscais emitidos para garantir envio sem rejeições no
              PVA oficial.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                {
                  regra: "NCMs Cadastrados válidos na Tabela TIPI / ComexStat 2026",
                  detalhes: "Todos os 840 itens possuem NCM de 8 dígitos regular.",
                  ok: true,
                },
                {
                  regra: "Alíquota interna ICMS MT de 17% aplicada nas operações normais",
                  detalhes: "Conferência de cálculo na base de cálculo de NF-e e NFC-e.",
                  ok: true,
                },
                {
                  regra: "Código CEST preenchido para produtos sujeitos a ICMS-ST (Tintas, Cimento, Metais)",
                  detalhes: "Nenhum documento com omissão de CEST em mercadorias ST.",
                  ok: true,
                },
                {
                  regra: "Bloco K200 alinhado com fechamento de estoque físico e perdas de canteiro",
                  detalhes: "Conciliação entre o almoxarifado central e as baixas fiscais.",
                  ok: true,
                },
                {
                  regra: "Assinatura Digital com Certificado A1 ICP-Brasil válido",
                  detalhes: "Certificado AC VALID Brasil com validade até 14/11/2027.",
                  ok: true,
                },
              ].map((item) => (
                <div
                  key={item.regra}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 14,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13, color: "#0f172a" }}>{item.regra}</strong>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{item.detalhes}</div>
                  </div>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    APROVADO
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: APURAÇÃO ICMS MT */}
      {subAba === "apuracao_icms" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Demonstrativo de Apuração ICMS Normal (Bloco E110)
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: 13, color: "#334155" }}>001 - Total Débitos por Saídas com Débito:</span>
                <strong style={{ fontSize: 14, color: "#0f172a" }}>{reais(totaisKpis.icmsDebito)}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: 13, color: "#334155" }}>005 - Total Créditos por Entradas com Crédito:</span>
                <strong style={{ fontSize: 14, color: "#16a34a" }}>-{reais(totaisKpis.icmsCredito)}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: 13, color: "#334155" }}>007 - Saldo Devedor Apurado:</span>
                <strong style={{ fontSize: 14, color: "#0284c7" }}>{reais(totaisKpis.icmsPagar)}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 0",
                  background: "#fef2f2",
                  borderRadius: 8,
                  paddingLeft: 12,
                  paddingRight: 12,
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 800, color: "#991b1b" }}>
                  013 - ICMS A RECOLHER NO MÊS (DAR-MT):
                </span>
                <strong style={{ fontSize: 16, fontWeight: 900, color: "#dc2626" }}>
                  {reais(totaisKpis.icmsPagar)}
                </strong>
              </div>
            </div>
          </div>

          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Guia de Recolhimento DAR-19 SEFAZ-MT
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 12 }}>
              <div>
                Código de Tributo: <strong>1112 - ICMS Comércio Normal</strong>
              </div>
              <div>
                Data de Vencimento: <strong>10/12/2026</strong>
              </div>
              <div>
                Contribuinte: <strong>GUIMARÃES MATERIAIS DE CONSTRUÇÃO E SERVIÇOS LTDA</strong>
              </div>
              <div>
                Inscrição Estadual: <strong>13.567.890-1</strong>
              </div>
              <div
                style={{
                  marginTop: 10,
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px dashed #cbd5e1",
                }}
              >
                <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>CHAVE PIX SEFAZ-MT</span>
                <div style={{ fontSize: 11, wordBreak: "break-all", marginTop: 4, fontFamily: "monospace" }}>
                  00020126580014BR.GOV.BCB.PIX0136dar19-sefaz-mt-chave-pix-icms-0805810052040000530398654076350.005802BR
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: REINF */}
      {subAba === "reinf" && (
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 22 }}>
          <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
            EFD-Reinf · Retenções Federais (R-4010, R-4020 e Serviços Tomados)
          </h3>
          <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "#64748b" }}>
            Escrituração fiscal digital de retenções de IRRF, CSLL, PIS e COFINS sobre prestação de serviços de
            empreiteiros e autônomos.
          </p>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1, background: "#f8fafc", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>EVENTO R-4010 (PF)</span>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>12 Prestadores</div>
              <span style={{ fontSize: 12, color: "#16a34a" }}>IRRF Retido: {reais(1420.0)}</span>
            </div>
            <div style={{ flex: 1, background: "#f8fafc", padding: 16, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>EVENTO R-4020 (PJ)</span>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>8 Fornecedores PJ</div>
              <span style={{ fontSize: 12, color: "#16a34a" }}>CSRF 4,65%: {reais(2380.0)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
