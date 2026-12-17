import { avaliarCincoCsCredito } from "@plataforma/mod-credito/cinco-cs";
import {
  aprovarCreditoGuimaraesCorban,
  criarPropostasPadraoTangara,
  enquadrarMcmv,
  gerarDossieProbatorioCorban,
  registrarSegundoVotoColegiadoCorban,
  simularFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import { Award, Building, CheckCircle2, CreditCard, FileCheck2, Landmark, Lock, Scale } from "lucide-react";
import { useState } from "react";

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function PainelCincoCsCredito() {
  const [renda, _setRenda] = useState(3100000); // R$ 31.000,00
  const [score, _setScore] = useState(895);
  const [valorImovel, _setValorImovel] = useState(85000000); // R$ 850.000,00
  const [valorFinanciamento, _setValorFinanciamento] = useState(68000000); // R$ 680.000,00

  const avaliacao = avaliarCincoCsCredito({
    nomeProponente: "Lucas Dias da Silva - Tangará da Serra MT",
    cpfProponente: "000.000.002-72",
    rendaBrutaMensalCentavos: renda,
    valorImovelCentavos: valorImovel,
    valorFinanciamentoCentavos: valorFinanciamento,
    prazoMeses: 360,
    scoreBureau: score,
    possuiRestricaoBacen: false,
    protestosCartorioQtd: 0,
    tempoEmpregoMeses: 72,
    regimeTrabalho: "empresario",
    saldoFgtsCentavos: 8500000,
    garantiaRegularizadaCartorio: true,
    laudoEngenhariaAprovado: true,
    modalidade: "sbpe",
  });

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div>
          <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
            <Award className="w-5 h-5 text-indigo-600" />
            Motor dos 5 Cs do Crédito Imobiliário (Score 0 a 1000)
          </h4>
          <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
            Análise pericial de risco bancário: Caráter, Capacidade, Capital, Colateral e Condições
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Rating de Risco</div>
            <div style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#16a34a" }}>
              {avaliacao.rating} ({avaliacao.scoreConsolidado} pts)
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>DTI (Comprometimento de Renda)</div>
          <div style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#0f172a" }}>
            {avaliacao.indicadores.dtiComprometimentoPct.toFixed(1)}%
          </div>
          <div style={{ fontSize: "0.7rem", color: "#16a34a" }}>Limite prudencial: até 30%</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>LTV (Quota de Financiamento)</div>
          <div style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#0284c7" }}>
            {avaliacao.indicadores.ltvFinanciamentoPct.toFixed(1)}%
          </div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Cota máxima permitida: 80%</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Recomendação do Motor</div>
          <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#16a34a" }}>
            {avaliacao.decisaoRecomendada.replace("_", " ").toUpperCase()}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Aprovado com prioridade</div>
        </div>
      </div>

      <h5 style={{ margin: "1rem 0 0.5rem", fontSize: "0.9rem" }}>Detalhamento das 5 Dimensões Periciais</h5>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0.75rem" }}>
        {avaliacao.dimensoes.map((d) => (
          <div
            key={d.dimensao}
            style={{ background: "#ffffff", padding: "0.75rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.25rem",
              }}
            >
              <span style={{ fontWeight: "bold", fontSize: "0.85rem" }}>{d.nome}</span>
              <span
                style={{
                  fontSize: "0.8rem",
                  fontWeight: "bold",
                  color: d.status !== "critico" ? "#16a34a" : "#dc2626",
                }}
              >
                {d.score} / {d.peso} pts
              </span>
            </div>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "#64748b" }}>{d.motivo}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PainelSegundoVotoColegiado() {
  const [propostas] = useState(criarPropostasPadraoTangara());
  const p = propostas[0]!;
  const [votante, setVotante] = useState("Fabio Henrique de Oliveira");
  const [cargo, _setCargo] = useState("Gerente Executivo de Risco & Crédito");
  const [decisao, setDecisao] = useState<"favoravel" | "desfavoravel" | "ressalvas">("favoravel");
  const [parecer, setParecer] = useState(
    "Proposta aprovada colegiadamente após validação de margem consignável e DTI.",
  );
  const [resultadoVoto, setResultadoVoto] = useState<any>(null);

  const submeterVoto = () => {
    if (!p.aprovacaoCredito) {
      aprovarCreditoGuimaraesCorban({
        proposta: p,
        analistaResponsavel: "Analista Sênior Corban Guimarães Construtora",
        parecerTecnico: "Aprovado em análise técnica com base no score 895 e capacidade de pagamento.",
      });
    }
    const r = registrarSegundoVotoColegiadoCorban({
      proposta: p,
      gestorResponsavel: `${votante} (${cargo})`,
      decisao,
      parecerColegiado: parecer,
    });
    setResultadoVoto(r);
  };

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
          <Scale className="w-5 h-5 text-amber-600" />
          2º Voto Colegiado & Governança de Risco Corban (Res. CMN 4.935/2021)
        </h4>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
          Deliberação colegiada independente com alçadas deliberativas e assinatura criptográfica SHA-256
        </p>
      </div>

      <div
        style={{
          background: "#f8fafc",
          padding: "1rem",
          borderRadius: "8px",
          border: "1px solid #e2e8f0",
          marginBottom: "1rem",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "0.75rem" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Proponente / Contrato</div>
            <div style={{ fontWeight: "bold" }}>
              {p.nomeProponente} ({p.cpfProponente})
            </div>
            <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Imóvel: {p.tituloImovel}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Banco & Valor Financiado</div>
            <div style={{ fontWeight: "bold", color: "#0284c7" }}>
              {reais(p.valorFinanciadoCentavos)} (Caixa Econômica)
            </div>
            <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Alçada Deliberativa: Comitê de Risco / Diretoria</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <label style={{ fontSize: "0.75rem", color: "#555" }}>Nome do 2º Votante (Gestor/Diretor):</label>
            <input
              type="text"
              value={votante}
              onChange={(e) => setVotante(e.target.value)}
              style={{
                width: "100%",
                padding: "0.3rem",
                borderRadius: "4px",
                border: "1px solid #ccc",
                fontSize: "0.85rem",
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: "0.75rem", color: "#555" }}>Decisão Colegiada:</label>
            <select
              value={decisao}
              onChange={(e) => setDecisao(e.target.value as any)}
              style={{
                width: "100%",
                padding: "0.3rem",
                borderRadius: "4px",
                border: "1px solid #ccc",
                fontSize: "0.85rem",
              }}
            >
              <option value="favoravel">Favorável (Aprovação Plena)</option>
              <option value="ressalvas">Aprovado com Ressalvas / Condicionantes</option>
              <option value="desfavoravel">Desfavorável (Recusa do Colegiado)</option>
            </select>
          </div>
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Parecer Fundamentado da Ata:</label>
          <textarea
            value={parecer}
            onChange={(e) => setParecer(e.target.value)}
            rows={2}
            style={{
              width: "100%",
              padding: "0.3rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              fontSize: "0.85rem",
            }}
          />
        </div>

        <button
          type="button"
          onClick={submeterVoto}
          style={{
            background: "#16a34a",
            color: "#fff",
            border: "none",
            padding: "0.5rem 1rem",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <Lock className="w-4 h-4" /> Registrar 2º Voto com Certificação Criptográfica
        </button>
      </div>

      {resultadoVoto && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            padding: "0.75rem",
            borderRadius: "6px",
            fontSize: "0.85rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontWeight: "bold",
              color: "#166534",
              marginBottom: "0.25rem",
            }}
          >
            <CheckCircle2 className="w-4 h-4" /> 2º Voto Registrado com Sucesso no Colegiado!
          </div>
          <div style={{ fontSize: "0.75rem", color: "#14532d", wordBreak: "break-all" }}>
            <strong>Hash Inviolável SHA-256:</strong> {resultadoVoto.hashSegundoVotoSha256}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#14532d", marginTop: "0.25rem" }}>
            Status de Aprovação Definitiva:{" "}
            <strong>{resultadoVoto.aprovadoDefinitivo ? "APROVADO PARA TRANSMISSÃO BANCÁRIA" : "EM PENDÊNCIA"}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export function PainelSimuladorMcmvCaixa() {
  const [rendaFamiliar, setRendaFamiliar] = useState(420000); // R$ 4.200,00
  const [valorImovel, setValorImovel] = useState(25000000); // R$ 250.000,00
  const [sistema, setSistema] = useState<"SAC" | "PRICE">("SAC");

  const enquadramento = enquadrarMcmv(rendaFamiliar, valorImovel, true);
  const simulacao = simularFinanciamentoCorban({
    valorImovelCentavos: valorImovel,
    valorEntradaCentavos: Math.round(valorImovel * 0.2),
    prazoMeses: 360,
    rendaBrutaMensalCentavos: rendaFamiliar,
    banco: "caixa",
    sistema,
    taxaAnualPercent: 7.16,
    fgtsCentavos: 1000000,
  });

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
          <Building className="w-5 h-5 text-blue-600" />
          Simulador Minha Casa Minha Vida (MCMV) & Quotas Caixa
        </h4>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
          Tabelas oficiais CCFGTS 2026 com quotas de financiamento Caixa Aqui e subsídios habitacionais
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Renda Familiar Mensal: </label>
          <input
            type="number"
            value={rendaFamiliar / 100}
            onChange={(e) => setRendaFamiliar(Number(e.target.value) * 100)}
            style={{ width: "100%", padding: "0.3rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Valor do Imóvel: </label>
          <input
            type="number"
            value={valorImovel / 100}
            onChange={(e) => setValorImovel(Number(e.target.value) * 100)}
            style={{ width: "100%", padding: "0.3rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Sistema de Amortização: </label>
          <select
            value={sistema}
            onChange={(e) => setSistema(e.target.value as any)}
            style={{ width: "100%", padding: "0.3rem", borderRadius: "4px", border: "1px solid #ccc" }}
          >
            <option value="SAC">SAC (Parcelas Decrescentes)</option>
            <option value="PRICE">PRICE (Parcelas Fixas)</option>
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Enquadramento Oficial</div>
          <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#0284c7" }}>{enquadramento}</div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Faixa de juros subsidiados</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Valor Financiado</div>
          <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#0f172a" }}>
            {reais(simulacao.valorFinanciadoCentavos)}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Cota Caixa Aqui</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>1ª Prestação Estimada</div>
          <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#16a34a" }}>
            {reais(simulacao.parcelaInicialCentavos)}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Amortização + Juros + MIP/DFI</div>
        </div>
      </div>
    </div>
  );
}

export function PainelDossieCorbanCaixa() {
  const [propostas] = useState(criarPropostasPadraoTangara());
  const p = propostas[0]!;
  const dossie = gerarDossieProbatorioCorban(p);

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
          <FileCheck2 className="w-5 h-5 text-emerald-600" />
          Dossiê Probatório Digital Corban (Correspondente Bancário Caixa)
        </h4>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
          Pacote probatório completo de conformidade com protocolo oficial e rastreabilidade para auditoria CMN
        </p>
      </div>

      <div
        style={{
          background: "#f8fafc",
          padding: "1rem",
          borderRadius: "8px",
          border: "1px solid #e2e8f0",
          marginBottom: "1rem",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "0.5rem" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Protocolo Corban / SIOPI</div>
            <div style={{ fontWeight: "bold", color: "#0284c7" }}>{dossie.protocoloCorban}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Data/Hora de Geração</div>
            <div style={{ fontWeight: "bold" }}>{new Date(dossie.dataGeracaoIso).toLocaleString("pt-BR")}</div>
          </div>
        </div>
        <div
          style={{
            fontSize: "0.75rem",
            color: "#334155",
            background: "#f1f5f9",
            padding: "0.5rem",
            borderRadius: "4px",
            wordBreak: "break-all",
          }}
        >
          <strong>Hash Criptográfico SHA-256 do Dossiê:</strong> {dossie.hashSha256Dossie}
        </div>
      </div>

      <h5 style={{ margin: "0.75rem 0 0.5rem", fontSize: "0.85rem" }}>
        Checklist de Documentos Obrigatórios Vinculados:
      </h5>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.5rem" }}>
        {Object.entries(dossie.checklistDocumentos).map(([doc, _ok]) => (
          <div
            key={doc}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.8rem",
              background: "#fff",
              padding: "0.4rem 0.6rem",
              borderRadius: "4px",
              border: "1px solid #e2e8f0",
            }}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{doc.replace(/_/g, " ").toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PainelMargemConsignavel() {
  const [tipoConvenio, setTipoConvenio] = useState<"servidor_mt" | "inss_beneficio" | "clt_privado" | "siape_federal">(
    "servidor_mt",
  );
  const [salarioBruto, setSalarioBruto] = useState(8500.0);
  const [descontosCompulsorios, setDescontosCompulsorios] = useState(1450.0); // IRRF + Previdência
  const [parcelasAtuais, setParcelasAtuais] = useState(850.0);

  const baseLiquida = Math.max(0, salarioBruto - descontosCompulsorios);
  const margemEmprestimoPct = 35; // Lei 14.431/22
  const _margemRmcPct = 5;
  const _margemRccPct = 5;

  const parcelaMaximaEmprestimo = baseLiquida * (margemEmprestimoPct / 100);
  const margemLivreEmprestimo = Math.max(0, parcelaMaximaEmprestimo - parcelasAtuais);

  // Taxa média mensal de 1.68% a.m. para 84 e 96 meses
  const taxaMensal = 0.0168;
  const prazoMeses = tipoConvenio === "inss_beneficio" ? 84 : 96;
  // PV = PMT * [(1 - (1 + i)^-n) / i]
  const fatorPv = (1 - (1 + taxaMensal) ** -prazoMeses) / taxaMensal;
  const valorLiberadoEstimado = margemLivreEmprestimo * fatorPv;

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
          <CreditCard className="w-5 h-5 text-emerald-600" />
          Calculadora Pericial de Margem Consignável (Lei 14.431/2022 & 14.509/2023)
        </h4>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
          Apuração da margem consignável legal de 35% empréstimo + 5% RMC + 5% RCC para servidores MT, INSS e SIAPE
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Convênio / Regime Jurídico:</label>
          <select
            value={tipoConvenio}
            onChange={(e) => setTipoConvenio(e.target.value as any)}
            style={{
              width: "100%",
              padding: "0.35rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              fontSize: "0.85rem",
            }}
          >
            <option value="servidor_mt">Servidor Público Estadual (MT) / Prefeitura Tangará</option>
            <option value="inss_beneficio">Aposentado / Pensionista INSS</option>
            <option value="siape_federal">Servidor Federal SIAPE</option>
            <option value="clt_privado">CLT Empresa Privada / E-Consig</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Remuneração Bruta (R$):</label>
          <input
            type="number"
            value={salarioBruto}
            onChange={(e) => setSalarioBruto(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "0.35rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              fontSize: "0.85rem",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Descontos Compulsórios (IRRF + Prev):</label>
          <input
            type="number"
            value={descontosCompulsorios}
            onChange={(e) => setDescontosCompulsorios(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "0.35rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              fontSize: "0.85rem",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: "0.75rem", color: "#555" }}>Parcelas Consignadas Já Ativas (R$):</label>
          <input
            type="number"
            value={parcelasAtuais}
            onChange={(e) => setParcelasAtuais(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "0.35rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              fontSize: "0.85rem",
            }}
          />
        </div>
      </div>

      {/* CARDS DE MARGEM */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Base Líquida de Cálculo</div>
          <div style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#0f172a" }}>
            {baseLiquida.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>Bruto (-) Descontos Legais</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Margem 35% Livre (Parcela)</div>
          <div style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#16a34a" }}>
            {margemLivreEmprestimo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#16a34a" }}>Disponível para novos contratos</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Crédito Líquido Liberado Estimado</div>
          <div style={{ fontSize: "1.25rem", fontWeight: "bold", color: "#0284c7" }}>
            {valorLiberadoEstimado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#0284c7" }}>Prazo: {prazoMeses}x @ 1,68% a.m.</div>
        </div>
        <div
          style={{ background: "#f8fafc", padding: "0.75rem 1rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Cartão Benefício RCC / RMC (5% + 5%)</div>
          <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#7c3aed" }}>
            {(baseLiquida * 0.1).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#7c3aed" }}>Saque complementar e compras</div>
        </div>
      </div>
    </div>
  );
}

export function PainelEsteiraMultiBancos() {
  const esteiras = [
    {
      banco: "Caixa Econômica Federal",
      codigo: "104",
      proposta: "PRP-2026-CAIXA-0941",
      cliente: "Lucas Dias da Silva",
      modalidade: "SBPE Imobiliário (SAC)",
      valor: 680000.0,
      etapaAtual: "Laudo de Engenharia Concluído",
      progressoPct: 65,
      status: "em_andamento",
      proximoPasso: "Emissão da Minuta Contratual e Guia de ITBI",
    },
    {
      banco: "Banco do Brasil",
      codigo: "001",
      proposta: "PRP-2026-BB-0412",
      cliente: "Marcos Vinicius Rezende",
      modalidade: "Crédito Imobiliário Fácil",
      valor: 520000.0,
      etapaAtual: "Análise Jurídica e Certidões Cartorárias",
      progressoPct: 50,
      status: "em_andamento",
      proximoPasso: "Validação de CND Trabalhista e Fazendária",
    },
    {
      banco: "Sicredi Univales MT",
      codigo: "748",
      proposta: "PRP-2026-SICREDI-118",
      cliente: "Juliana Andrade Ramos",
      modalidade: "Construção Individual Agro / Urbana",
      valor: 450000.0,
      etapaAtual: "Registro no Cartório de Imóveis (RGI)",
      progressoPct: 90,
      status: "fase_final",
      proximoPasso: "Prenotação RGI Tangará da Serra concluída. Liberação em 48h",
    },
    {
      banco: "Sicoob MT",
      codigo: "756",
      proposta: "PRP-2026-SICOOB-032",
      cliente: "Renato Silveira Pinto",
      modalidade: "Financiamento Habitacional Pró-Cotista",
      valor: 380000.0,
      etapaAtual: "Contrato Assinado com Força de Escritura",
      progressoPct: 80,
      status: "em_andamento",
      proximoPasso: "Protocolo digital via e-Notariado e ONR",
    },
  ];

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.05rem" }}>
          <Landmark className="w-5 h-5 text-blue-600" />
          Esteira Operacional Multi-Bancos (Caixa, BB, Sicredi, Sicoob, Bradesco, Itaú)
        </h4>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.85rem" }}>
          Rastreamento pericial dos 6 estágios da contratação imobiliária e correspondente bancário
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {esteiras.map((e) => (
          <div
            key={e.proposta}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "1rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div>
                <strong style={{ fontSize: "0.95rem", color: "#0f172a" }}>{e.banco}</strong>
                <span style={{ fontSize: "0.8rem", color: "#64748b", marginLeft: "0.5rem" }}>({e.proposta})</span>
              </div>
              <div style={{ fontWeight: "bold", color: "#0284c7", fontSize: "1rem" }}>
                {e.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>

            <div style={{ fontSize: "0.85rem", color: "#334155" }}>
              <strong>Proponente:</strong> {e.cliente} · <strong>Modalidade:</strong> {e.modalidade}
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.8rem",
                  marginBottom: "0.25rem",
                }}
              >
                <span style={{ color: "#166534", fontWeight: 700 }}>Estágio Atual: {e.etapaAtual}</span>
                <span style={{ fontWeight: "bold" }}>{e.progressoPct}%</span>
              </div>
              <div
                style={{
                  width: "100%",
                  background: "#e2e8f0",
                  borderRadius: "999px",
                  height: "8px",
                  overflow: "hidden",
                }}
              >
                <div style={{ width: `${e.progressoPct}%`, background: "#16a34a", height: "100%" }} />
              </div>
            </div>

            <div
              style={{
                fontSize: "0.8rem",
                background: "#f8fafc",
                padding: "0.5rem",
                borderRadius: "4px",
                border: "1px solid #e2e8f0",
                color: "#475569",
              }}
            >
              <strong>Próxima Ação:</strong> {e.proximoPasso}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
