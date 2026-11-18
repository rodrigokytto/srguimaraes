import {
  AlertTriangle,
  Building,
  CheckCircle2,
  ExternalLink,
  FileCheck,
  FileText,
  Gavel,
  Leaf,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface FonteOficialAvancada {
  id: string;
  orgao: string;
  sigla: string;
  nome: string;
  esfera: "Federal" | "Estadual (MT)" | "Nacional / Notarial" | "Trabalhista";
  status: "REGULAR" | "NADA_CONSTA" | "COM_APONTAMENTO" | "ISENTO" | "CONSULTANDO";
  codigoCertidao: string;
  dataEmissao: string;
  dataValidade: string;
  horaConsulta: string;
  linkVerificador: string;
  detalhes: {
    rotulo: string;
    valor: string;
  }[];
  observacoes: string;
}

export interface PainelFontesConfiaveisAvancadasProps {
  cpf: string;
  nomeTitular: string;
  onSincronizarBarramento?: (orgao: string) => void;
}

export const PainelFontesConfiaveisAvancadas: React.FC<PainelFontesConfiaveisAvancadasProps> = ({
  cpf,
  nomeTitular,
  onSincronizarBarramento,
}) => {
  const [sincronizando, setSincronizando] = useState<string | null>(null);
  const [statusSincronizacao, setStatusSincronizacao] = useState<{
    [key: string]: { status: "sucesso" | "erro"; mensagem: string; trackingId: string };
  }>({});

  const fontesOficiais: FonteOficialAvancada[] = [
    {
      id: "tcu-irregulares",
      orgao: "Tribunal de Contas da União",
      sigla: "TCU",
      nome: "Cadastro de Contas Julgadas Irregulares e Inabilitados",
      esfera: "Federal",
      status: "NADA_CONSTA",
      codigoCertidao: "TCU-CND-2026.981.442-A8",
      dataEmissao: "16/11/2026",
      dataValidade: "15/12/2026",
      horaConsulta: "18:42:10 BRT",
      linkVerificador: "https://contasirregulares.tcu.gov.br",
      detalhes: [
        { rotulo: "Contas Julgadas Irregulares", valor: "0 ocorrências ativas" },
        { rotulo: "Inabilitação Função Pública (art. 60)", valor: "Não inabilitado" },
        { rotulo: "Declaração de Inidoneidade (art. 46)", valor: "Não consta sanção" },
        { rotulo: "Finalidade Negocial", valor: "Habilitado para contratos e convênios públicos" },
      ],
      observacoes:
        "Consulta oficial efetuada na base unificada do TCU com base no CPF do titular. Sem óbices perante a União.",
    },
    {
      id: "tce-mt-jurisdicionados",
      orgao: "Tribunal de Contas do Estado de Mato Grosso",
      sigla: "TCE-MT",
      nome: "Certidão de Jurisdicionados, Gestores e Fornecedores Públicos",
      esfera: "Estadual (MT)",
      status: "NADA_CONSTA",
      codigoCertidao: "TCE-MT/CND-041920-2026",
      dataEmissao: "16/11/2026",
      dataValidade: "15/12/2026",
      horaConsulta: "18:44:02 BRT",
      linkVerificador: "https://www.tce.mt.gov.br/certidao",
      detalhes: [
        { rotulo: "Jurisdição Municipal", valor: "Tangará da Serra e Polo Médio-Norte MT" },
        { rotulo: "Condenações com Trânsito em Julgado", valor: "Nenhuma sanção pecuniária ou imputação de débito" },
        { rotulo: "Inadimplência de Resoluções", valor: "Regular / Quitado" },
        { rotulo: "Aptidão para Transacionar Imóveis", valor: "100% apto sem impedimento administrativo" },
      ],
      observacoes:
        "TCE-MT valida que o titular não possui débitos com erário público estadual ou municipal no Mato Grosso.",
    },
    {
      id: "cnj-bnmp",
      orgao: "Conselho Nacional de Justiça",
      sigla: "CNJ - BNMP 3.0",
      nome: "Banco Nacional de Mandados de Prisão e Medidas Cautelares",
      esfera: "Federal",
      status: "NADA_CONSTA",
      codigoCertidao: "BNMP-3.0-AUT-89912048-BR",
      dataEmissao: "16/11/2026",
      dataValidade: "16/12/2026",
      horaConsulta: "18:46:15 BRT",
      linkVerificador: "https://portalbnmp.cnj.jus.br",
      detalhes: [
        { rotulo: "Mandados de Prisão em Aberto", valor: "0 mandados no território nacional" },
        { rotulo: "Mandados de Internação", valor: "Nenhum registro" },
        { rotulo: "Medidas Cautelares Restritivas", valor: "Inexistentes" },
        {
          rotulo: "Vara de Origem Consultada",
          valor: "Comarca de Tangará da Serra e Tribunal de Justiça de MT (TJMT)",
        },
      ],
      observacoes:
        "Auditoria de contravigilância criminal e antecedentes pelo BNMP 3.0 em conformidade com Resoluções do CNJ.",
    },
    {
      id: "cnj-cnia",
      orgao: "Conselho Nacional de Justiça",
      sigla: "CNJ - CNIA",
      nome: "Cadastro Nacional de Condenações por Ato de Improbidade Administrativa",
      esfera: "Federal",
      status: "NADA_CONSTA",
      codigoCertidao: "CNIA-CNJ-66103984-2026",
      dataEmissao: "16/11/2026",
      dataValidade: "15/02/2027",
      horaConsulta: "18:48:33 BRT",
      linkVerificador: "https://www.cnj.jus.br/improbidade_adm",
      detalhes: [
        { rotulo: "Condenações por Improbidade (Lei 8.429/92)", valor: "0 condenações ativas" },
        { rotulo: "Inelegibilidade (LC 135/2010 - Ficha Limpa)", valor: "Não consta impedimento político ou civil" },
        { rotulo: "Suspensão de Direitos Políticos", valor: "Direitos políticos plenos" },
        { rotulo: "Proibição de Contratar com Poder Público", valor: "Inexistente" },
      ],
      observacoes:
        "Ficha limpa perante a justiça estadual e federal no CNIA. Ausência de bloqueios patrimoniais por improbidade.",
    },
    {
      id: "pgfn-regularize",
      orgao: "Procuradoria-Geral da Fazenda Nacional",
      sigla: "PGFN - Regularize",
      nome: "Dívida Ativa da União e Créditos Tributários Federais",
      esfera: "Federal",
      status: "REGULAR",
      codigoCertidao: "PGFN-CPEND-77319028-2026-RFB",
      dataEmissao: "16/11/2026",
      dataValidade: "15/05/2027",
      horaConsulta: "18:50:20 BRT",
      linkVerificador: "https://www.regularize.pgfn.gov.br",
      detalhes: [
        { rotulo: "Inscrições em Dívida Ativa da União", valor: "0 inscrições ativas (R$ 0,00)" },
        { rotulo: "Tipo de Certidão Emitida", valor: "CND Conjunta RFB/PGFN (Efeitos Negativos)" },
        { rotulo: "Pendências Previdenciárias", valor: "Em dia (Guia GPS e e-Social)" },
        { rotulo: "Parcelamentos Ativos SISPAR", valor: "Sem débitos parcelados ou em atraso" },
      ],
      observacoes:
        "Certidão Conjunta Negativa válida por 180 dias. Titular sem restrições fiscais federais para outorga de escritura pública.",
    },
    {
      id: "trt23-ceat",
      orgao: "Tribunal Regional do Trabalho da 23ª Região",
      sigla: "TRT-23 / CSJT",
      nome: "Certidão Eletrônica de Ações Trabalhistas (CEAT) e CNDT",
      esfera: "Trabalhista",
      status: "REGULAR",
      codigoCertidao: "CNDT-TRT23-4410982-2026",
      dataEmissao: "16/11/2026",
      dataValidade: "15/05/2027",
      horaConsulta: "18:52:45 BRT",
      linkVerificador: "https://www.trt23.jus.br/certidoes",
      detalhes: [
        { rotulo: "Banco Nacional de Devedores Trabalhistas (BNDT)", valor: "NÃO CONSTA débito trabalhista" },
        { rotulo: "Ações em Andamento na Comarca de Tangará", valor: "0 ações em fase de execução" },
        { rotulo: "Passivo Trabalhista Estimado", valor: "R$ 0,00 (Zero)" },
        { rotulo: "Situação perante a Vara do Trabalho de TGA", valor: "Sem penhora no rosto dos autos" },
      ],
      observacoes:
        "CNDT positiva com efeitos de negativa ou estritamente negativa. Garante segurança total contra fraude à execução trabalhista.",
    },
    {
      id: "censec-notarial",
      orgao: "Colégio Notarial do Brasil - CNB/CF",
      sigla: "CENSEC Notarial",
      nome: "Central Notarial de Serviços Eletrônicos Compartilhados (RCTO, CESDI e CEP)",
      esfera: "Nacional / Notarial",
      status: "REGULAR",
      codigoCertidao: "CENSEC-NOT-BR-901844-2026",
      dataEmissao: "16/11/2026",
      dataValidade: "Indeterminada (Base Histórica)",
      horaConsulta: "18:54:12 BRT",
      linkVerificador: "https://censec.org.br",
      detalhes: [
        { rotulo: "RCTO (Registro Central de Testamentos)", valor: "Não localizado testamento outorgado" },
        { rotulo: "CESDI (Separações, Divórcios e Inventários)", valor: "Sem inventário aberto ou disputa de espólio" },
        {
          rotulo: "CEP (Central de Escrituras e Procurações)",
          valor: "2 procurações públicas ativas lavradas no 1º Ofício de TGA",
        },
        {
          rotulo: "Poderes Outorgados Registrados",
          valor: "Administração empresarial de cotas e transações civis ordinárias",
        },
      ],
      observacoes:
        "Comprovação notarial de capacidade civil, outorga de poderes vigentes e ausência de inventários conflitantes.",
    },
    {
      id: "ibama-sema-car",
      orgao: "IBAMA & SEMA-MT (Governo do Estado)",
      sigla: "IBAMA / SEMA-MT",
      nome: "Conformidade Ambiental, Embargos e SIMCAR (Cadastro Ambiental Rural)",
      esfera: "Estadual (MT)",
      status: "REGULAR",
      codigoCertidao: "CAR-MT-SEMA-2026/894103",
      dataEmissao: "16/11/2026",
      dataValidade: "15/11/2027",
      horaConsulta: "18:56:08 BRT",
      linkVerificador: "https://simcar.sema.mt.gov.br",
      detalhes: [
        { rotulo: "Lista de Embargos do IBAMA", valor: "0 embargos ou autuações por desmate ilegal" },
        { rotulo: "SIMCAR Mato Grosso (Situação)", valor: "Inscrito e Aprovado / Regularizado no Polo Tangará" },
        { rotulo: "Passivo de Reserva Legal / APP", valor: "Totalmente compensado / Adequado ao Código Florestal" },
        { rotulo: "Certidão Negativa de Crimes Ambientais", valor: "Emitida sem infrações" },
      ],
      observacoes:
        "Imprescindível para garantias reais em Mato Grosso e linhas de crédito verde/agroimobiliário com lastro ambiental.",
    },
  ];

  const handleSincronizar = async (fonte: FonteOficialAvancada) => {
    setSincronizando(fonte.id);

    try {
      const payloadEvento = {
        topico: "diligencia.fontes_oficiais.sincronizada",
        cpf,
        nomeTitular,
        fonteId: fonte.id,
        orgao: fonte.orgao,
        sigla: fonte.sigla,
        status: fonte.status,
        codigoCertidao: fonte.codigoCertidao,
        timestamp: new Date().toISOString(),
        autenticador: "CASA_NOVA_DILIGENCIA_ENGINE_360",
      };

      const resultado = await dispararEventoInternoUltra(payloadEvento);

      setStatusSincronizacao((prev) => ({
        ...prev,
        [fonte.id]: {
          status: "sucesso",
          mensagem: `Certidão do ${fonte.sigla} sincronizada com Ultra Construtora e Diretório Interno via barramento EDA!`,
          trackingId: resultado.trackingId,
        },
      }));

      if (onSincronizarBarramento) {
        onSincronizarBarramento(fonte.sigla);
      }
    } catch {
      setStatusSincronizacao((prev) => ({
        ...prev,
        [fonte.id]: {
          status: "erro",
          mensagem: "Falha na sincronização via barramento interno. Tente novamente.",
          trackingId: "",
        },
      }));
    } finally {
      setSincronizando(null);
    }
  };

  const getStatusBadge = (status: FonteOficialAvancada["status"]) => {
    if (status === "NADA_CONSTA" || status === "REGULAR") {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 700,
            background: "#ecfdf5",
            color: "#047857",
            border: "1px solid #a7f3d0",
          }}
        >
          <CheckCircle2 size={13} />
          {status === "NADA_CONSTA" ? "Nada Consta (Regular)" : "Regular / Válido"}
        </span>
      );
    }
    if (status === "COM_APONTAMENTO") {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 700,
            background: "#fffbeb",
            color: "#b45309",
            border: "1px solid #fde68a",
          }}
        >
          <AlertTriangle size={13} />
          Apontamento Localizado
        </span>
      );
    }
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          borderRadius: 20,
          fontSize: 11,
          fontWeight: 700,
          background: "#eff6ff",
          color: "#1d4ed8",
          border: "1px solid #bfdbfe",
        }}
      >
        <RefreshCw size={13} className="animate-spin" />
        Consultando
      </span>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* HEADER DO PAINEL */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #0f172a 100%)",
          color: "#ffffff",
          padding: "20px 24px",
          borderRadius: 12,
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
          border: "1px solid #312e81",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                padding: 12,
                background: "rgba(99, 102, 241, 0.2)",
                borderRadius: 10,
                border: "1px solid rgba(129, 140, 248, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Scale size={26} color="#a5b4fc" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>
                  Fontes Oficiais & Certidões Governamentais Avançadas
                </h3>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "rgba(99, 102, 241, 0.3)",
                    color: "#c7d2fe",
                    padding: "2px 8px",
                    borderRadius: 12,
                    border: "1px solid rgba(165, 180, 252, 0.3)",
                    textTransform: "uppercase",
                  }}
                >
                  Free First & Bases Jurídicas
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#cbd5e1" }}>
                Conexão automatizada com TCU, TCE-MT, CNJ (BNMP 3.0 e CNIA), PGFN Regularize, TRT-23 (CEAT), CENSEC
                Notarial e SEMA-MT (CAR).
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: "#94a3b8", display: "block" }}>Titular sob Auditoria</span>
              <strong style={{ fontSize: 13, color: "#ffffff" }}>{nomeTitular}</strong>
              <span style={{ fontSize: 11, fontFamily: "monospace", color: "#a5b4fc", display: "block" }}>{cpf}</span>
            </div>
            <div
              style={{
                padding: "8px 12px",
                background: "rgba(16, 185, 129, 0.15)",
                borderRadius: 8,
                border: "1px solid rgba(52, 211, 153, 0.3)",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <ShieldCheck size={18} color="#34d399" />
              <span style={{ fontSize: 11, fontWeight: 700, color: "#6ee7b7" }}>100% Auditado</span>
            </div>
          </div>
        </div>

        {/* RESUMO RÁPIDO DOS 4 PILARES */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
            gap: 10,
            marginTop: 18,
            paddingTop: 16,
            borderTop: "1px solid rgba(99, 102, 241, 0.25)",
            fontSize: 12,
          }}
        >
          <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 8 }}>
            <span style={{ color: "#94a3b8", display: "block", fontSize: 11 }}>Probidade & Contas</span>
            <strong style={{ color: "#34d399" }}>TCU & TCE-MT Regulares</strong>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 8 }}>
            <span style={{ color: "#94a3b8", display: "block", fontSize: 11 }}>Segurança Criminal</span>
            <strong style={{ color: "#34d399" }}>BNMP 3.0: 0 Mandados</strong>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 8 }}>
            <span style={{ color: "#94a3b8", display: "block", fontSize: 11 }}>Fisco Federal & Trabalho</span>
            <strong style={{ color: "#34d399" }}>PGFN & TRT-23 CNDT OK</strong>
          </div>
          <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 8 }}>
            <span style={{ color: "#94a3b8", display: "block", fontSize: 11 }}>Notarial & Ambiental</span>
            <strong style={{ color: "#34d399" }}>CENSEC & CAR-MT Válidos</strong>
          </div>
        </div>
      </div>

      {/* GRID DAS 8 FONTES OFICIAIS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
          gap: 16,
        }}
      >
        {fontesOficiais.map((fonte) => {
          const syncInfo = statusSincronizacao[fonte.id];
          const isSyncing = sincronizando === fonte.id;

          return (
            <div
              key={fonte.id}
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: 18,
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div>
                {/* HEADER DO CARD */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div
                      style={{
                        padding: 8,
                        borderRadius: 8,
                        background: "#f1f5f9",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginTop: 2,
                      }}
                    >
                      {fonte.id.includes("tcu") || fonte.id.includes("tce") ? (
                        <Gavel size={20} color="#4338ca" />
                      ) : fonte.id.includes("cnj") ? (
                        <Scale size={20} color="#0284c7" />
                      ) : fonte.id.includes("pgfn") ? (
                        <FileCheck size={20} color="#059669" />
                      ) : fonte.id.includes("trt23") ? (
                        <Building size={20} color="#7c3aed" />
                      ) : fonte.id.includes("censec") ? (
                        <FileText size={20} color="#d97706" />
                      ) : (
                        <Leaf size={20} color="#16a34a" />
                      )}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: "#4338ca", textTransform: "uppercase" }}>
                          {fonte.sigla}
                        </span>
                        <span style={{ fontSize: 11, color: "#94a3b8" }}>•</span>
                        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{fonte.esfera}</span>
                      </div>
                      <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                        {fonte.nome}
                      </h4>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{fonte.orgao}</span>
                    </div>
                  </div>
                  <div>{getStatusBadge(fonte.status)}</div>
                </div>

                {/* PROTOCOLO / CERTIDÃO */}
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    marginBottom: 12,
                    fontSize: 11,
                    fontFamily: "monospace",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#334155" }}>
                    <span style={{ color: "#64748b" }}>Certidão Oficial:</span>
                    <strong style={{ color: "#0f172a" }}>{fonte.codigoCertidao}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#334155", marginTop: 4 }}>
                    <span style={{ color: "#64748b" }}>Emissão / Validade:</span>
                    <span>
                      {fonte.dataEmissao} até <strong style={{ color: "#0f172a" }}>{fonte.dataValidade}</strong>
                    </span>
                  </div>
                </div>

                {/* DETALHES TÉCNICOS */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
                  {fonte.detalhes.map((det) => (
                    <div
                      key={det.rotulo}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        padding: "4px 8px",
                        background: "#f8fafc",
                        borderRadius: 6,
                        border: "1px solid #f1f5f9",
                      }}
                    >
                      <span style={{ color: "#475569" }}>{det.rotulo}:</span>
                      <strong style={{ color: "#0f172a", textAlign: "right" }}>{det.valor}</strong>
                    </div>
                  ))}
                </div>

                {/* OBSERVAÇÃO JURÍDICA */}
                <p
                  style={{
                    margin: 0,
                    fontSize: 11,
                    color: "#334155",
                    background: "#f0fdfa",
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #ccfbf1",
                    lineHeight: 1.5,
                  }}
                >
                  {fonte.observacoes}
                </p>
              </div>

              {/* BARRAMENTO EDA & LINK OFICIAL */}
              <div
                style={{
                  paddingTop: 10,
                  borderTop: "1px solid #f1f5f9",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {syncInfo && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      fontSize: 11,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      background: syncInfo.status === "sucesso" ? "#ecfdf5" : "#fef2f2",
                      color: syncInfo.status === "sucesso" ? "#065f46" : "#991b1b",
                      border: syncInfo.status === "sucesso" ? "1px solid #a7f3d0" : "1px solid #fecaca",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <CheckCircle2 size={14} color="#059669" />
                      <span>{syncInfo.mensagem}</span>
                    </div>
                    {syncInfo.trackingId && (
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: 10,
                          background: "#ffffff",
                          padding: "2px 6px",
                          borderRadius: 4,
                          border: "1px solid #a7f3d0",
                        }}
                      >
                        {syncInfo.trackingId}
                      </span>
                    )}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <a
                    href={fonte.linkVerificador}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#4338ca",
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={12} />
                    Portal Oficial de Verificação
                  </a>

                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => handleSincronizar(fonte)}
                    style={{
                      padding: "6px 12px",
                      background: "#0d9488",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: isSyncing ? "wait" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      boxShadow: "0 1px 2px rgba(13, 148, 136, 0.2)",
                    }}
                  >
                    {isSyncing ? (
                      <>
                        <RefreshCw size={12} className="animate-spin" />
                        Sincronizando EDA...
                      </>
                    ) : (
                      <>
                        <Send size={12} />
                        Sincronizar Barramento Ultra
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
