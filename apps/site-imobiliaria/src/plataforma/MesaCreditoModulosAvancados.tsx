import { avaliarCincoCsCredito } from "@plataforma/mod-credito/cinco-cs";
import {
  aprovarCreditoCasaNovaCorban,
  criarPropostasPadraoTangara,
  enquadrarMcmv,
  gerarDossieProbatorioCorban,
  registrarSegundoVotoColegiadoCorban,
  simularFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import { Award, Building, CheckCircle2, FileCheck2, Lock, Scale } from "lucide-react";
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
                {d.pontos} / {d.peso} pts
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
      aprovarCreditoCasaNovaCorban({
        proposta: p,
        analistaResponsavel: "Analista Sênior Corban Casa Nova",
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
  const dossie = p ? gerarDossieProbatorioCorban(p) : ({} as any);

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
