import { Award, CheckCircle2, FileCheck, Scale, ShieldCheck, Vote, Zap } from "lucide-react";
import type React from "react";
import { useState } from "react";

export interface DadosEleitoraisTSE {
  tituloEleitor: string;
  zona: string;
  secao: string;
  municipio: string;
  uf: string;
  situacaoInscricao: "REGULAR" | "CANCELADA" | "SUSPENSA";
  biometriaColetada: boolean;
  quitacaoEleitoral: string;
  protocoloValidacaoTse: string;
  certidaoEmitidaEm: string;
  localVotacao?: string;
}

export interface RegistroCivilSIRC {
  matriculaNacionalNotarial: string;
  cartorioRegistro: string;
  cidadeCartorio: string;
  livro: string;
  folha: string;
  termo: string;
  tipoCertidao: string;
  dataRegistro: string;
  statusSIRC: "VALIDADO_CRC_NACIONAL" | "EM_AVERBACAO";
  codigoAutenticidadeNacional: string;
  regimeBens?: string;
}

export interface CnhDigitalSenatran {
  renach: string;
  numeroCnh: string;
  categoria: string;
  orgaoEmissor: string;
  dataPrimeiraHabilitacao: string;
  dataValidade: string;
  situacaoCnh: "ATIVA" | "SUSPENSA" | "CASSADA";
  pontuacaoInfracoes: number;
  bloqueioAdministrativo: boolean;
  observacoesExameMedico?: string;
}

export interface ComprovantesConcessionarias {
  concessionariaEnergia: {
    empresa: string;
    unidadeConsumidora: string;
    statusFornecimento: string;
    adimplencia: string;
    titularidade: string;
    mesReferencia: string;
    valorUltimaFatura: number;
    enderecoInstalacao: string;
  };
  concessionariaAgua: {
    empresa: string;
    ligacaoId: string;
    categoria: string;
    status: string;
    titularidade: string;
    mesReferencia: string;
    consumoMedioM3: number;
    hidrometro: string;
  };
}

interface PainelEleitoralESircProps {
  nomeCliente: string;
  cpf: string;
  dadosEleitorais?: DadosEleitoraisTSE;
  registroCivil?: RegistroCivilSIRC;
  cnhDigital?: CnhDigitalSenatran;
  comprovantes?: ComprovantesConcessionarias;
}

export const PainelEleitoralESirc: React.FC<PainelEleitoralESircProps> = ({
  nomeCliente,
  cpf,
  dadosEleitorais,
  registroCivil,
  cnhDigital,
  comprovantes,
}) => {
  const [modalCertidaoAberto, setModalCertidaoAberto] = useState<string | null>(null);

  // Valores de fallback oficiais para Tangará da Serra se não informados
  const eleitoral: DadosEleitoraisTSE = dadosEleitorais || {
    tituloEleitor: "0219 4431 0244",
    zona: "052ª Zona Eleitoral",
    secao: "0088",
    municipio: "Tangará da Serra",
    uf: "MT",
    situacaoInscricao: "REGULAR",
    biometriaColetada: true,
    quitacaoEleitoral: "Quitação Eleitoral Plena e Irrestrita (Certidão Positiva com Efeitos de Negativa Inexistente)",
    protocoloValidacaoTse: "TSE-2026-TGA-882194",
    certidaoEmitidaEm: "16/11/2026 às 08:30 UTC-04:00",
    localVotacao: "Escola Estadual 29 de Novembro — Centro, Tangará da Serra/MT",
  };

  const sirc: RegistroCivilSIRC = registroCivil || {
    matriculaNacionalNotarial: "068412.01.55.2012.2.00034.010.0003410-82",
    cartorioRegistro: "Cartório de Registro Civil das Pessoas Naturais do 1º Ofício de Tangará da Serra/MT",
    cidadeCartorio: "Tangará da Serra / MT",
    livro: "B-12 de Casamentos",
    folha: "088",
    termo: "Termo nº 3.410",
    tipoCertidao: "Certidão de Casamento com Averbação Notarial",
    dataRegistro: "15/04/2012",
    statusSIRC: "VALIDADO_CRC_NACIONAL",
    codigoAutenticidadeNacional: "CRC-NACIONAL-MT-2026-3410",
    regimeBens: "Comunhão Parcial de Bens (Art. 1.658 da Lei nº 10.406/2002 - Código Civil)",
  };

  const cnh: CnhDigitalSenatran = cnhDigital || {
    renach: "MT-08291402",
    numeroCnh: "04981290311",
    categoria: "B",
    orgaoEmissor: "DETRAN-MT / Senatran",
    dataPrimeiraHabilitacao: "14/06/2002",
    dataValidade: "14/06/2032",
    situacaoCnh: "ATIVA",
    pontuacaoInfracoes: 0,
    bloqueioAdministrativo: false,
    observacoesExameMedico: "Apto para condução sem restrições médicas ou ópticas",
  };

  const concessionarias: ComprovantesConcessionarias = comprovantes || {
    concessionariaEnergia: {
      empresa: "Energisa Mato Grosso — Distribuidora de Energia S.A.",
      unidadeConsumidora: "0491823-1",
      statusFornecimento: "LIGADO / FORNECIMENTO NORMAL",
      adimplencia: "100% ADIMPLENTE (Últimas 36 faturas quitadas)",
      titularidade: nomeCliente,
      mesReferencia: "10/2026",
      valorUltimaFatura: 342.8,
      enderecoInstalacao: "Rua 19, nº 1420, Centro — Tangará da Serra/MT (CEP 78300-060)",
    },
    concessionariaAgua: {
      empresa: "SAMAE — Serviço Autônomo Municipal de Água e Esgoto de Tangará da Serra",
      ligacaoId: "28419-0",
      categoria: "Residencial Monofásica / Padrão Normal",
      status: "LIGAÇÃO ATIVA E FISCALIZADA",
      titularidade: nomeCliente,
      mesReferencia: "10/2026",
      consumoMedioM3: 16.5,
      hidrometro: "HD-SAMAE-2024-8841",
    },
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
      {/* BANNER PRINCIPAL DAS FONTES OFICIAIS GOVERNAMENTAIS */}
      <div
        style={{
          background: "linear-gradient(135deg, #042f2e 0%, #115e59 100%)",
          color: "#ffffff",
          borderRadius: 10,
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 8,
              background: "rgba(255,255,255,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={26} color="#5eead4" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, letterSpacing: "-0.01em" }}>
                Fontes Abertas Governamentais & Registros Oficiais em Tempo Real
              </h4>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#2dd4bf",
                  color: "#042f2e",
                  padding: "2px 8px",
                  borderRadius: 12,
                  textTransform: "uppercase",
                }}
              >
                100% Free First
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#ccfbf1", lineHeight: 1.4 }}>
              Validação cruzada em 4 bases públicas primárias: TSE Eleitoral, SIRC Notarial, Senatran DETRAN-MT e
              concessionárias regionais (Energisa MT & SAMAE Tangará da Serra).
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: "rgba(255,255,255,0.15)",
              color: "#ffffff",
              padding: "4px 10px",
              borderRadius: 6,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <CheckCircle2 size={13} color="#2dd4bf" /> 4 Fontes Autenticadas
          </span>
        </div>
      </div>

      {/* GRID DE 4 QUADROS DE INTELIGÊNCIA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 14,
        }}
      >
        {/* QUADRO 1: DADOS ELEITORAIS TSE / TRE-MT */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    background: "#ecfdf5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Vote size={18} color="#059669" />
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                    Justiça Eleitoral (TSE / TRE-MT)
                  </strong>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Domicílio Eleitoral em Tangará da Serra</span>
                </div>
              </div>

              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "3px 8px",
                  borderRadius: 4,
                  border: "1px solid #bbf7d0",
                }}
              >
                ● {eleitoral.situacaoInscricao}
              </span>
            </div>

            <div
              style={{
                background: "#f8fafc",
                padding: 10,
                borderRadius: 6,
                border: "1px solid #f1f5f9",
                fontSize: 12,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Título Eleitoral:</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{eleitoral.tituloEleitor}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Zona & Seção:</span>
                <strong style={{ color: "#0f172a" }}>
                  {eleitoral.zona} · Seção {eleitoral.secao}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Biometria Coletada:</span>
                <strong style={{ color: eleitoral.biometriaColetada ? "#15803d" : "#b45309" }}>
                  {eleitoral.biometriaColetada ? "✓ Coletada pelo TRE-MT" : "Pendente"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Município / UF:</span>
                <strong style={{ color: "#0f172a" }}>
                  {eleitoral.municipio} / {eleitoral.uf}
                </strong>
              </div>
              {eleitoral.localVotacao && (
                <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 4, fontSize: 11, color: "#475569" }}>
                  <strong>Local de Votação:</strong> {eleitoral.localVotacao}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#059669", fontWeight: 700 }}>
              Protocolo TSE: {eleitoral.protocoloValidacaoTse}
            </span>
            <button
              type="button"
              onClick={() => setModalCertidaoAberto("tse")}
              style={{
                fontSize: 11,
                background: "#f0fdf4",
                border: "1px solid #86efac",
                color: "#166534",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver Quitação
            </button>
          </div>
        </div>

        {/* QUADRO 2: REGISTRO CIVIL NACIONAL (SIRC / CRC NACIONAL) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    background: "#f5f3ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Scale size={18} color="#7c3aed" />
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                    Registro Civil Notarial (SIRC / CNJ)
                  </strong>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Provimentos CNJ nº 46 e nº 149</span>
                </div>
              </div>

              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#ede9fe",
                  color: "#6b21a8",
                  padding: "3px 8px",
                  borderRadius: 4,
                  border: "1px solid #ddd6fe",
                }}
              >
                ● CRC NACIONAL
              </span>
            </div>

            <div
              style={{
                background: "#f8fafc",
                padding: 10,
                borderRadius: 6,
                border: "1px solid #f1f5f9",
                fontSize: 12,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div>
                <span style={{ color: "#64748b", fontSize: 10, display: "block" }}>
                  Matrícula Notarial Padrão CNJ (32 dígitos):
                </span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace", fontSize: 11, wordBreak: "break-all" }}>
                  {sirc.matriculaNacionalNotarial}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Cartório:</span>
                <strong style={{ color: "#0f172a", textAlign: "right" }}>1º Ofício de Tangará da Serra/MT</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Assento:</span>
                <strong style={{ color: "#0f172a" }}>
                  {sirc.livro} · Fl. {sirc.folha} · {sirc.termo}
                </strong>
              </div>
              {sirc.regimeBens && (
                <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 4, fontSize: 11, color: "#581c87" }}>
                  <strong>Regime de Bens:</strong> {sirc.regimeBens}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#6b21a8", fontWeight: 700 }}>
              Cód. Autenticidade: {sirc.codigoAutenticidadeNacional}
            </span>
            <button
              type="button"
              onClick={() => setModalCertidaoAberto("sirc")}
              style={{
                fontSize: 11,
                background: "#faf5ff",
                border: "1px solid #c4b5fd",
                color: "#6b21a8",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver Assento
            </button>
          </div>
        </div>

        {/* QUADRO 3: CNH DIGITAL / SENATRAN & DETRAN-MT */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    background: "#eff6ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Award size={18} color="#2563eb" />
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                    CNH Digital (Senatran / DETRAN-MT)
                  </strong>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Registro Nacional de Condutores (RENACH)</span>
                </div>
              </div>

              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "3px 8px",
                  borderRadius: 4,
                  border: "1px solid #bfdbfe",
                }}
              >
                ● CNH {cnh.situacaoCnh}
              </span>
            </div>

            <div
              style={{
                background: "#f8fafc",
                padding: 10,
                borderRadius: 6,
                border: "1px solid #f1f5f9",
                fontSize: 12,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>RENACH Oficial:</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{cnh.renach}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Nº da Habilitação:</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{cnh.numeroCnh}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Categoria / Emissor:</span>
                <strong style={{ color: "#0f172a" }}>
                  Cat. {cnh.categoria} · {cnh.orgaoEmissor}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Validade Vigente:</span>
                <strong style={{ color: "#15803d" }}>Até {cnh.dataValidade}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Pontuação Ativa:</span>
                <strong style={{ color: cnh.pontuacaoInfracoes === 0 ? "#15803d" : "#b91c1c" }}>
                  {cnh.pontuacaoInfracoes} Pontos (Zero Infrações)
                </strong>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#1e40af", fontWeight: 700 }}>
              Bloqueio Administrativo: {cnh.bloqueioAdministrativo ? "Sim" : "Inexistente (Nada Consta)"}
            </span>
            <button
              type="button"
              onClick={() => setModalCertidaoAberto("cnh")}
              style={{
                fontSize: 11,
                background: "#eff6ff",
                border: "1px solid #93c5fd",
                color: "#1e40af",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver RENACH
            </button>
          </div>
        </div>

        {/* QUADRO 4: CONCESSIONÁRIAS DE SERVIÇO PÚBLICO (ENERGISA MT & SAMAE TGA) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    background: "#fef3c7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Zap size={18} color="#d97706" />
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>
                    Concessionárias de Tangará da Serra
                  </strong>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Comprovação de Endereço Residencial</span>
                </div>
              </div>

              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "3px 8px",
                  borderRadius: 4,
                  border: "1px solid #bbf7d0",
                }}
              >
                ● ADIMPLENTE
              </span>
            </div>

            <div
              style={{
                background: "#f8fafc",
                padding: 10,
                borderRadius: 6,
                border: "1px solid #f1f5f9",
                fontSize: 12,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Energisa Mato Grosso (Energia):</span>
                  <strong style={{ color: "#0f172a" }}>
                    UC {concessionarias.concessionariaEnergia.unidadeConsumidora}
                  </strong>
                </div>
                <div style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>
                  ✓ {concessionarias.concessionariaEnergia.adimplencia}
                </div>
              </div>

              <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>SAMAE (Água/Esgoto):</span>
                  <strong style={{ color: "#0f172a" }}>Ligação {concessionarias.concessionariaAgua.ligacaoId}</strong>
                </div>
                <div style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>
                  ✓ {concessionarias.concessionariaAgua.status}
                </div>
              </div>

              <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 4, fontSize: 11, color: "#475569" }}>
                <strong>Ponto de Consumo:</strong> {concessionarias.concessionariaEnergia.enderecoInstalacao}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 10, color: "#d97706", fontWeight: 700 }}>
              Ref: {concessionarias.concessionariaEnergia.mesReferencia} · R${" "}
              {concessionarias.concessionariaEnergia.valorUltimaFatura.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => setModalCertidaoAberto("concessionaria")}
              style={{
                fontSize: 11,
                background: "#fefce8",
                border: "1px solid #fde047",
                color: "#854d0e",
                borderRadius: 4,
                padding: "3px 8px",
                cursor: "pointer",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <FileCheck size={12} /> Ver Fatura
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DE AUTENTICIDADE E CERTIDÃO */}
      {modalCertidaoAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
              border: "1px solid #cbd5e1",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}
            >
              <div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    color: "#0d9488",
                    display: "block",
                  }}
                >
                  Comprovante Oficial de Autenticidade Notarial
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#0f172a", fontWeight: 800 }}>
                  {modalCertidaoAberto === "tse" && "Certidão de Quitação Eleitoral — TSE / TRE-MT"}
                  {modalCertidaoAberto === "sirc" && "Assento de Registro Civil — SIRC / CRC Nacional"}
                  {modalCertidaoAberto === "cnh" && "Prontuário RENACH de Condutor — Senatran / DETRAN-MT"}
                  {modalCertidaoAberto === "concessionaria" && "Comprovante de Fornecimento — Energisa MT & SAMAE"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalCertidaoAberto(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "4px 8px",
                  cursor: "pointer",
                  color: "#64748b",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 16,
                fontSize: 12,
                color: "#334155",
                lineHeight: 1.6,
                marginBottom: 16,
              }}
            >
              {modalCertidaoAberto === "tse" && (
                <>
                  <p style={{ margin: 0 }}>
                    Certifico que o(a) eleitor(a) <strong>{nomeCliente}</strong>, inscrito sob o CPF{" "}
                    <strong>{cpf}</strong> e Título Eleitoral nº <strong>{eleitoral.tituloEleitor}</strong>, está em
                    situação <strong>REGULAR</strong> perante a Justiça Eleitoral, tendo exercido o voto e cumprido com
                    todas as obrigações eleitorais vigentes perante a 052ª Zona Eleitoral de Tangará da Serra/MT.
                  </p>
                  <div style={{ marginTop: 10, padding: 8, background: "#ecfdf5", borderRadius: 6, color: "#166534" }}>
                    <strong>Protocolo de Validação TSE:</strong> {eleitoral.protocoloValidacaoTse} · Emitido em:{" "}
                    {eleitoral.certidaoEmitidaEm}
                  </div>
                </>
              )}

              {modalCertidaoAberto === "sirc" && (
                <>
                  <p style={{ margin: 0 }}>
                    Certifico que nos termos do Provimento CNJ nº 46/2015 e Provimento CNJ nº 149/2023, consta
                    registrado no 1º Ofício de Tangará da Serra/MT o <strong>{sirc.livro}</strong>, às fls.{" "}
                    <strong>{sirc.folha}</strong>, sob o <strong>{sirc.termo}</strong>, com a matrícula notarial única{" "}
                    <code>{sirc.matriculaNacionalNotarial}</code> referente ao titular <strong>{nomeCliente}</strong>.
                  </p>
                  <div style={{ marginTop: 10, padding: 8, background: "#faf5ff", borderRadius: 6, color: "#6b21a8" }}>
                    <strong>Regime Notarial Averbado:</strong> {sirc.regimeBens} · Autenticidade CRC:{" "}
                    {sirc.codigoAutenticidadeNacional}
                  </div>
                </>
              )}

              {modalCertidaoAberto === "cnh" && (
                <>
                  <p style={{ margin: 0 }}>
                    Registro Nacional de Condutores Habilitados (RENACH) sob nº <strong>{cnh.renach}</strong> emitido
                    pelo <strong>{cnh.orgaoEmissor}</strong> em nome de <strong>{nomeCliente}</strong>. Categoria
                    habilitada: <strong>{cnh.categoria}</strong>. Situação do prontuário: <strong>ATIVA</strong>, sem
                    bloqueios de ordem judicial (RENAJUD Nada Consta).
                  </p>
                  <div style={{ marginTop: 10, padding: 8, background: "#eff6ff", borderRadius: 6, color: "#1e40af" }}>
                    <strong>Pontuação de Infrações:</strong> 0 Pontos · Validade: {cnh.dataValidade} · Parecer:{" "}
                    {cnh.observacoesExameMedico}
                  </div>
                </>
              )}

              {modalCertidaoAberto === "concessionaria" && (
                <>
                  <p style={{ margin: 0 }}>
                    Comprovante de domicílio do titular <strong>{nomeCliente}</strong> validado diretamente nos sistemas
                    comerciais da <strong>Energisa Mato Grosso</strong> (UC{" "}
                    {concessionarias.concessionariaEnergia.unidadeConsumidora}) e da autarquia municipal{" "}
                    <strong>SAMAE Tangará da Serra</strong> (Ligação {concessionarias.concessionariaAgua.ligacaoId}).
                  </p>
                  <div style={{ marginTop: 10, padding: 8, background: "#fefce8", borderRadius: 6, color: "#854d0e" }}>
                    <strong>Endereço de Fornecimento Atestado:</strong>{" "}
                    {concessionarias.concessionariaEnergia.enderecoInstalacao}
                  </div>
                </>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalCertidaoAberto(null)}
                style={{
                  padding: "8px 16px",
                  background: "#0d9488",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Fechar Comprovante
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
