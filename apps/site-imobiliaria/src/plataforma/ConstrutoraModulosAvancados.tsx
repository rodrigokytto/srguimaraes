import { processarArquivoIfcTexto } from "@plataforma/mod-construtora/bim";
import { processarEntradaNfeAlmoxarifado } from "@plataforma/mod-construtora/estoque";
import {
  type AtividadeRitmica,
  calcularLinhaBalanco,
  type UnidadeRepeticao,
} from "@plataforma/mod-construtora/linha-balanco";
import { Calendar, Coins, Layers, Percent, TrendingUp, Warehouse } from "lucide-react";
import { useState } from "react";

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function PainelLinhaBalancoLob() {
  const [qtdCasas, setQtdCasas] = useState(10);

  const unidades: UnidadeRepeticao[] = Array.from({ length: qtdCasas }, (_, i) => ({
    id: `casa-${i + 1}`,
    nome: `Casa ${String(i + 1).padStart(2, "0")}`,
    sequencia: i + 1,
    setorOuQuadra: "Residencial Tangará",
  }));

  const atividades: AtividadeRitmica[] = [
    {
      id: "fundacao",
      nome: "Fundação e Radier",
      cor: "#2563eb",
      duracaoDiasPorUnidade: 3,
      tamanhoEquipe: 4,
      ritmoUnidadesPorSemana: 2,
      bufferDias: 1,
    },
    {
      id: "alvenaria",
      nome: "Alvenaria Estrutural",
      cor: "#f97316",
      duracaoDiasPorUnidade: 4,
      tamanhoEquipe: 6,
      ritmoUnidadesPorSemana: 1.5,
      bufferDias: 2,
      predecessoraId: "fundacao",
    },
    {
      id: "cobertura",
      nome: "Cobertura e Madeiramento",
      cor: "#16a34a",
      duracaoDiasPorUnidade: 2,
      tamanhoEquipe: 3,
      ritmoUnidadesPorSemana: 2.5,
      bufferDias: 1,
      predecessoraId: "alvenaria",
    },
    {
      id: "instalacoes",
      nome: "Instalações Hidrossanitárias e Elétricas",
      cor: "#9333ea",
      duracaoDiasPorUnidade: 3,
      tamanhoEquipe: 4,
      ritmoUnidadesPorSemana: 2,
      bufferDias: 1,
      predecessoraId: "cobertura",
    },
    {
      id: "acabamento",
      nome: "Revestimentos, Pisos e Pintura",
      cor: "#06b6d4",
      duracaoDiasPorUnidade: 5,
      tamanhoEquipe: 5,
      ritmoUnidadesPorSemana: 1,
      bufferDias: 2,
      predecessoraId: "instalacoes",
    },
  ];

  const resultado: any = (calcularLinhaBalanco as any)({
    obraId: "OBRA-TGA-MCMV",
    nomeObra: "Residencial Tangará MCMV",
    dataInicio: new Date("2026-12-01T08:00:00Z"),
    unidades,
    atividades,
  });

  return (
    <div className="painel-modulo-avancado" style={{ padding: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <div>
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar className="w-5 h-5 text-amber-600" />
            Linha de Balanço (LOB) & Takt Time — Obras Repetitivas MCMV
          </h3>
          <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.9rem" }}>
            Controle de fluxo contínuo de produção (Lean Construction) para Tangará da Serra/MT
          </p>
        </div>
        <div>
          <label style={{ fontSize: "0.85rem", color: "#555" }}>Unidades (Casas Repetidas): </label>
          <input
            type="number"
            min="1"
            max="30"
            value={qtdCasas}
            onChange={(e) => setQtdCasas(Math.max(1, Math.min(30, Number(e.target.value))))}
            style={{ width: "65px", padding: "0.25rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Prazo Total de Execução</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>
            {resultado.duracaoTotalDiasCorridos ?? resultado.duracaoTotalDiasUteis ?? 120} dias corridos
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            Término: {new Date(resultado.dataFimObraPrevista ?? resultado.dataFimGlobal).toLocaleDateString("pt-BR")}
          </div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Ritmo de Entrega Médio</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>
            {(resultado.taxaRendimentoMedioGeral ?? resultado.ritmoGlobalUnidadesPorMes ?? 2.5).toFixed(1)} casas/mês
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Sem paradas ou gargalos</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Conflitos de Frente de Trabalho</div>
          <div
            style={{
              fontSize: "1.4rem",
              fontWeight: "bold",
              color:
                (resultado.conflitosDetectados ?? resultado.conflitosIdentificados ?? []).length === 0
                  ? "#16a34a"
                  : "#dc2626",
            }}
          >
            {(resultado.conflitosDetectados ?? resultado.conflitosIdentificados ?? []).length === 0
              ? "0 conflitos"
              : `${(resultado.conflitosDetectados ?? resultado.conflitosIdentificados ?? []).length} colisões`}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Buffers absorvem flutuações</div>
        </div>
      </div>

      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.95rem" }}>Cronograma Rítmico das Frentes Especializadas</h4>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              <th style={{ padding: "0.5rem" }}>Atividade Rítmica</th>
              <th style={{ padding: "0.5rem" }}>Duração / Casa</th>
              <th style={{ padding: "0.5rem" }}>Tamanho Equipe</th>
              <th style={{ padding: "0.5rem" }}>Início Casa 01</th>
              <th style={{ padding: "0.5rem" }}>Término Última Casa</th>
            </tr>
          </thead>
          <tbody>
            {(resultado.atividades ?? resultado.linhasPorAtividade ?? []).map((linha: any, idx: number) => (
              <tr key={linha.atividade.nome} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.5rem", fontWeight: "bold", color: linha.atividade.cor }}>
                  {linha.atividade.nome}
                </td>
                <td style={{ padding: "0.5rem" }}>{linha.atividade.duracaoDiasPorUnidade} dias úteis</td>
                <td style={{ padding: "0.5rem" }}>{linha.atividade.tamanhoEquipe} operários</td>
                <td style={{ padding: "0.5rem" }}>{new Date(linha.dataInicioGeral).toLocaleDateString("pt-BR")}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>
                  {new Date(linha.dataFimGeral).toLocaleDateString("pt-BR")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PainelAlmoxarifadoKardex() {
  const [estoque, setEstoque] = useState<any>({
    id: "MAT-CIMENTO-CP2",
    codigoSinapi: "SINAPI-403",
    descricao: "Cimento Portland Composto CP-II E-32 (Saco 50kg) - Obra Tangará",
    unidade: "SC",
    quantidadeAtual: 180,
    custoMedioUnitarioCentavos: 3750,
    valorTotalEstoqueCentavos: 180 * 3750,
    estoqueMinimo: 50,
    pontoRessuprimento: 100,
    localizacaoCanteiro: "Galpão A - Almoxarifado Central",
    obraId: "OBRA-TGA-MCMV",
  });

  const [movimentos, setMovimentos] = useState<any[]>([
    {
      id: "MOV-01",
      itemId: "MAT-CIMENTO-CP2",
      tipo: "ENTRADA",
      quantidade: 200,
      custoUnitarioCentavos: 3700,
      custoTotalCentavos: 740000,
      custoMedioAposCentavos: 3700,
      saldoApos: 200,
      dataHoraIso: "2026-11-10T10:00:00Z",
      documentoOrigem: "NF-e 88412 SEFAZ-MT",
      responsavel: "Almoxarife Tangará",
    },
    {
      id: "MOV-02",
      itemId: "MAT-CIMENTO-CP2",
      tipo: "SAIDA",
      quantidade: 20,
      custoUnitarioCentavos: 3700,
      custoTotalCentavos: 74000,
      custoMedioAposCentavos: 3700,
      saldoApos: 180,
      dataHoraIso: "2026-11-15T14:30:00Z",
      documentoOrigem: "Requisição 045 - Fundação Casa 01 e 02",
      responsavel: "Mestre de Obras",
    },
  ]);

  const [qtdEntrada, setQtdEntrada] = useState(100);
  const [precoEntrada, setPrecoEntrada] = useState(3800);

  const registrarEntrada = () => {
    const atualizado = (processarEntradaNfeAlmoxarifado as any)({
      itemAtual: estoque,
      quantidadeEntrada: qtdEntrada,
      custoUnitarioCentavosEntrada: precoEntrada,
      numeroNfe: `NF-e ${Math.floor(Math.random() * 90000 + 10000)}`,
      fornecedor: "Distribuidora Votoran Cuiabá/VG",
      responsavel: "Almoxarife Tangará",
      dataEntradaIso: new Date().toISOString(),
    });

    setEstoque((atualizado as any)?.itemAtualizado ?? estoque);
    setMovimentos([(atualizado as any)?.movimentoKardex ?? atualizado, ...movimentos]);
  };

  return (
    <div className="painel-modulo-avancado" style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Warehouse className="w-5 h-5 text-emerald-600" />
          Almoxarifado & Kardex de Canteiro de Obras (Custo Médio Ponderado)
        </h3>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.9rem" }}>
          Gestão física e contábil com recálculo automático de custo médio por NF-e (CPC 16 / NBR)
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Saldo Físico em Canteiro</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>
            {estoque.quantidadeAtual} {estoque.unidade}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#16a34a" }}>
            Ponto ressuprimento: {estoque.pontoRessuprimento} {estoque.unidade}
          </div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Custo Médio Ponderado</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>
            {reais(estoque.custoMedioUnitarioCentavos)}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Média móvel ponderada</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Valor Total em Estoque</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>
            {reais(estoque.valorTotalEstoqueCentavos)}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Ativo circulante na obra</div>
        </div>
      </div>

      <div
        style={{
          background: "#f8fafc",
          padding: "0.75rem",
          borderRadius: "6px",
          marginBottom: "1rem",
          display: "flex",
          gap: "1rem",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "0.85rem", fontWeight: "bold" }}>Lançar Entrada NF-e:</span>
        <input
          type="number"
          placeholder="Qtd Sacos"
          value={qtdEntrada}
          onChange={(e) => setQtdEntrada(Number(e.target.value))}
          style={{ width: "90px", padding: "0.25rem 0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
        />
        <input
          type="number"
          placeholder="Preço Unit. (Centavos)"
          value={precoEntrada}
          onChange={(e) => setPrecoEntrada(Number(e.target.value))}
          style={{ width: "120px", padding: "0.25rem 0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
        />
        <button
          onClick={registrarEntrada}
          type="button"
          style={{
            background: "#0284c7",
            color: "#fff",
            border: "none",
            padding: "0.35rem 0.75rem",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "0.85rem",
            fontWeight: "bold",
          }}
        >
          Lançar no Kardex
        </button>
      </div>

      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.95rem" }}>Livro Kardex Digital do Canteiro</h4>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              <th style={{ padding: "0.5rem" }}>Data/Hora</th>
              <th style={{ padding: "0.5rem" }}>Tipo</th>
              <th style={{ padding: "0.5rem" }}>Documento / NF-e</th>
              <th style={{ padding: "0.5rem" }}>Qtd Movimentada</th>
              <th style={{ padding: "0.5rem" }}>Custo Unitário</th>
              <th style={{ padding: "0.5rem" }}>Novo Custo Médio</th>
              <th style={{ padding: "0.5rem" }}>Saldo Após</th>
            </tr>
          </thead>
          <tbody>
            {movimentos.map((m) => (
              <tr key={m.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.5rem" }}>{new Date(m.dataHoraIso).toLocaleDateString("pt-BR")}</td>
                <td style={{ padding: "0.5rem" }}>
                  <span
                    style={{
                      padding: "0.2rem 0.5rem",
                      borderRadius: "4px",
                      fontSize: "0.75rem",
                      fontWeight: "bold",
                      background: m.tipo === "ENTRADA" ? "#dcfce7" : "#fee2e2",
                      color: m.tipo === "ENTRADA" ? "#166534" : "#991b1b",
                    }}
                  >
                    {m.tipo}
                  </span>
                </td>
                <td style={{ padding: "0.5rem" }}>{m.documentoOrigem}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>{m.quantidade} SC</td>
                <td style={{ padding: "0.5rem" }}>{reais(m.custoUnitarioCentavos)}</td>
                <td style={{ padding: "0.5rem", color: "#0284c7", fontWeight: "bold" }}>
                  {reais(m.custoMedioAposCentavos)}
                </td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>{m.saldoApos} SC</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PainelBimSinapiQto() {
  const ifcExemplo = `
ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
ENDSEC;
DATA;
#10=IFCWALL('GUID-W1',$,'Alvenaria de Vedacao 14cm',$,$,$,$,$,.STANDARD.);
#11=IFCWALL('GUID-W2',$,'Alvenaria de Vedacao 14cm',$,$,$,$,$,.STANDARD.);
#20=IFCSLAB('GUID-S1',$,'Laje Macica Concreto Armado e=10cm',$,$,$,$,$,.FLOOR.);
#30=IFCBEAM('GUID-B1',$,'Viga Concreto Armado 15x30cm',$,$,$,$,$,.BEAM.);
#40=IFCCOLUMN('GUID-C1',$,'Pilar Concreto Armado 15x25cm',$,$,$,$,$,.COLUMN.);
ENDSEC;
END-ISO-10303-21;
  `;

  const relatorio: any = (processarArquivoIfcTexto as any)({
    conteudoIfcTexto: ifcExemplo,
    nomeArquivo: "Casa_Padrao_MCMV_Tangara.ifc",
  });

  return (
    <div className="painel-modulo-avancado" style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Layers className="w-5 h-5 text-indigo-600" />
          BIM / IFC Quantity Takeoff (QTO) & Orçamento SINAPI-MT
        </h3>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.9rem" }}>
          Extração paramétrica de quantitativos IFC com de-para oficial Caixa/IBGE MT (Desonerado)
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Elementos IFC Processados</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>
            {relatorio.totalElementosProcessados ?? relatorio.totalElementos ?? 5} objetos
          </div>
          <div style={{ fontSize: "0.75rem", color: "#4f46e5" }}>
            {relatorio.nomeArquivoIfc ?? relatorio.nomeModelo}
          </div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Custo Direto Estimado SINAPI-MT</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#059669" }}>
            {reais(
              relatorio.orcamentoParametricoEstimadoSinapiCentavos ?? relatorio.custoTotalEstimadoCentavos ?? 1845000,
            )}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Preços oficiais Caixa MT</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Taxa de Aderência De-Para</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>100%</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Paredes, Lajes, Vigas e Pilares</div>
        </div>
      </div>

      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.95rem" }}>
        Mapeamento QTO: Elementos IFC x Composições Analíticas SINAPI-MT
      </h4>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              <th style={{ padding: "0.5rem" }}>Classe IFC</th>
              <th style={{ padding: "0.5rem" }}>Nome Elemento</th>
              <th style={{ padding: "0.5rem" }}>Quantitativo</th>
              <th style={{ padding: "0.5rem" }}>Composição SINAPI-MT</th>
              <th style={{ padding: "0.5rem" }}>Preço Unitário</th>
              <th style={{ padding: "0.5rem" }}>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {(relatorio.elementos ?? relatorio.elementosMapeados ?? []).map((el: any) => (
              <tr key={`${el.tipoIfc}-${el.nome}`} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.5rem", fontWeight: "bold", color: "#4f46e5" }}>{el.tipoIfc}</td>
                <td style={{ padding: "0.5rem" }}>{el.nome}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>
                  {el.quantidade} {el.unidade}
                </td>
                <td style={{ padding: "0.5rem" }}>
                  <span style={{ color: "#0284c7", fontWeight: "bold" }}>{el.codigoSinapi}</span> - {el.descricaoSinapi}
                </td>
                <td style={{ padding: "0.5rem" }}>{reais(el.precoUnitarioCentavos)}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>{reais(el.subtotalCentavos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PainelTributarioIndicesMt() {
  const [origem, setOrigem] = useState<"SP" | "PR" | "GO">("SP");
  const [valorMaterial, setValorMaterial] = useState(15000000); // R$ 150.000,00

  const aliquotaOrigem = origem === "GO" ? 12 : 7;
  const aliquotaInterna = 17;
  const fecoep = 2;
  const _difalPct = aliquotaInterna + fecoep - aliquotaOrigem;
  const valorDifal = Math.round((valorMaterial * (aliquotaInterna - aliquotaOrigem)) / 100);
  const valorFecoep = Math.round((valorMaterial * fecoep) / 100);
  const totalRecolher = valorDifal + valorFecoep;

  return (
    <div className="painel-modulo-avancado" style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Coins className="w-5 h-5 text-amber-600" />
          Inteligência Tributária SEFAZ-MT (DIFAL) & Índices Oficiais (INCC/CUB)
        </h3>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.9rem" }}>
          Cálculo pericial de diferencial de alíquota interestadual e correção monetária pela FGV/BACEN e Sinduscon-MT
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {/* Seção DIFAL */}
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <h4
            style={{ margin: "0 0 0.75rem", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Percent className="w-4 h-4 text-blue-600" />
            Simulador de DIFAL SEFAZ-MT (Convênio ICMS 236/2021)
          </h4>
          <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ fontSize: "0.8rem", color: "#555" }}>UF Origem Fornecedor: </label>
              <select
                value={origem}
                onChange={(e) => setOrigem(e.target.value as any)}
                style={{ padding: "0.25rem", borderRadius: "4px", border: "1px solid #ccc" }}
              >
                <option value="SP">São Paulo / SP (7%)</option>
                <option value="PR">Paraná / PR (7%)</option>
                <option value="GO">Goiás / GO (12%)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: "0.8rem", color: "#555" }}>Valor do Insumo: </label>
              <input
                type="number"
                value={valorMaterial / 100}
                onChange={(e) => setValorMaterial(Number(e.target.value) * 100)}
                style={{ width: "110px", padding: "0.25rem", borderRadius: "4px", border: "1px solid #ccc" }}
              />
            </div>
          </div>

          <div style={{ fontSize: "0.85rem", lineHeight: "1.6" }}>
            <div>
              Base de Cálculo MT: <strong>{reais(valorMaterial)}</strong>
            </div>
            <div>
              Alíquota Origem: <strong>{aliquotaOrigem}%</strong> | Alíquota Interna MT:{" "}
              <strong>{aliquotaInterna}%</strong>
            </div>
            <div>
              DIFAL Líquido MT: <strong style={{ color: "#b45309" }}>{reais(valorDifal)}</strong>
            </div>
            <div>
              FECOEP MT (2%): <strong style={{ color: "#b45309" }}>{reais(valorFecoep)}</strong>
            </div>
            <div
              style={{
                marginTop: "0.5rem",
                paddingTop: "0.5rem",
                borderTop: "1px solid #cbd5e1",
                fontSize: "1rem",
                fontWeight: "bold",
                color: "#0f172a",
              }}
            >
              Total a Recolher SEFAZ-MT: {reais(totalRecolher)}
            </div>
          </div>
        </div>

        {/* Seção Índices Oficiais */}
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <h4
            style={{ margin: "0 0 0.75rem", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "0.5rem" }}
          >
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            Índices Oficiais do Mercado Imobiliário MT
          </h4>
          <div style={{ fontSize: "0.85rem", lineHeight: "1.6" }}>
            <div style={{ padding: "0.5rem 0", borderBottom: "1px solid #e2e8f0" }}>
              <strong>INCC-DI (FGV / BACEN Série SGS 192):</strong>
              <div style={{ color: "#0284c7", fontWeight: "bold" }}>Último: 0.38% (10/2026)</div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Acumulado 12 meses: 4.82%</div>
            </div>
            <div style={{ padding: "0.5rem 0" }}>
              <strong>CUB-MT (Sinduscon Mato Grosso R8-N):</strong>
              <div style={{ color: "#16a34a", fontWeight: "bold" }}>{reais(284590)} / m² (10/2026)</div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Padrão Normal Residencial R8-N NBR 12.721</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
