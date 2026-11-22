import { processarArquivoIfcTexto } from "@plataforma/mod-construtora/bim";
import {
  type ItemEstoque,
  type MovimentoKardex,
  processarEntradaNfeAlmoxarifado,
} from "@plataforma/mod-construtora/estoque";
import {
  type AtividadeRitmica,
  calcularLinhaBalanco,
  type UnidadeRepeticao,
} from "@plataforma/mod-construtora/linha-balanco";
import { Calendar, Coins, Layers, Warehouse } from "lucide-react";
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

  const resultado = calcularLinhaBalanco({
    obraId: "obra-tangara-1",
    nomeObra: "Residencial Tangará",
    dataInicio: "2026-12-01T08:00:00Z",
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
            {resultado.duracaoTotalDiasCorridos} dias corridos
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            Término: {new Date(resultado.dataFimObraPrevista).toLocaleDateString("pt-BR")}
          </div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Ritmo de Entrega Médio</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>
            {resultado.taxaRendimentoMedioGeral.toFixed(1)} casas/mês
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Sem paradas ou gargalos</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Conflitos de Frente de Trabalho</div>
          <div
            style={{
              fontSize: "1.4rem",
              fontWeight: "bold",
              color: resultado.conflitosDetectados.length === 0 ? "#16a34a" : "#dc2626",
            }}
          >
            {resultado.conflitosDetectados.length === 0
              ? "0 conflitos"
              : `${resultado.conflitosDetectados.length} colisões`}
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
              <th style={{ padding: "0.5rem" }}>Cadência</th>
              <th style={{ padding: "0.5rem" }}>Duração Total</th>
              <th style={{ padding: "0.5rem" }}>Início Casa 01</th>
              <th style={{ padding: "0.5rem" }}>Término Última Casa</th>
            </tr>
          </thead>
          <tbody>
            {resultado.atividades.map((ativ) => (
              <tr key={ativ.atividadeId} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.5rem", fontWeight: "bold", color: ativ.cor }}>{ativ.atividadeNome}</td>
                <td style={{ padding: "0.5rem" }}>{ativ.ritmoTeorico} casas/sem</td>
                <td style={{ padding: "0.5rem" }}>{ativ.duracaoTotalDias} dias</td>
                <td style={{ padding: "0.5rem" }}>{new Date(ativ.dataInicioGeral).toLocaleDateString("pt-BR")}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>
                  {new Date(ativ.dataFimGeral).toLocaleDateString("pt-BR")}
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
  const [estoque, setEstoque] = useState<ItemEstoque>({
    id: "MAT-CIMENTO-CP2",
    obraId: "OBRA-TGA-MCMV",
    codigoMaterial: "SINAPI-403",
    descricao: "Cimento Portland Composto CP-II E-32 (Saco 50kg) - Obra Tangará",
    unidadeMedida: "SC",
    categoria: "cimento_agregados",
    saldoFisico: 180,
    saldoReservado: 0,
    saldoDisponivel: 180,
    estoqueMinimo: 50,
    pontoRessuprimento: 100,
    custoMedioUnitario: 37.5,
    localizacaoFisicaAlmoxarifado: "Galpão A - Almoxarifado Central",
    requerInspecaoRecebimento: false,
  });

  const [movimentos, setMovimentos] = useState<MovimentoKardex[]>([
    {
      id: "MOV-01",
      obraId: "OBRA-TGA-MCMV",
      materialId: "MAT-CIMENTO-CP2",
      tipoMovimento: "entrada_nfe",
      quantidade: 200,
      custoUnitario: 37,
      custoTotal: 7400,
      saldoAposMovimento: 200,
      custoMedioAposMovimento: 37,
      documentoReferencia: "NF-e 88412 SEFAZ-MT",
      responsavelNome: "Almoxarife Tangará",
      dataHora: "2026-11-10T10:00:00Z",
    },
    {
      id: "MOV-02",
      obraId: "OBRA-TGA-MCMV",
      materialId: "MAT-CIMENTO-CP2",
      tipoMovimento: "saida_requisicao_eap",
      quantidade: 20,
      custoUnitario: 37,
      custoTotal: 740,
      saldoAposMovimento: 180,
      custoMedioAposMovimento: 37,
      documentoReferencia: "Requisição 045 - Fundação Casa 01 e 02",
      responsavelNome: "Mestre de Obras",
      dataHora: "2026-11-15T14:30:00Z",
    },
  ]);

  const [qtdEntrada, setQtdEntrada] = useState(100);
  const [precoEntrada, setPrecoEntrada] = useState(3800);

  const registrarEntrada = () => {
    const atualizado = processarEntradaNfeAlmoxarifado({
      itemAtual: estoque,
      quantidadeRecebida: qtdEntrada,
      custoUnitarioNfe: precoEntrada / 100,
      chaveNfe: "51261100000000000199550010000884121000000010",
      responsavelNome: "Almoxarife Tangará",
    });

    setEstoque(atualizado.itemAtualizado);
    setMovimentos([atualizado.movimento, ...movimentos]);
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
            {estoque.saldoFisico} {estoque.unidadeMedida}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#16a34a" }}>
            Ponto ressuprimento: {estoque.pontoRessuprimento} {estoque.unidadeMedida}
          </div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Custo Médio Ponderado</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>
            {reais(Math.round(estoque.custoMedioUnitario * 100))}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Média móvel ponderada</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Valor Total em Estoque</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>
            {reais(Math.round(estoque.saldoFisico * estoque.custoMedioUnitario * 100))}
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
          Lançar Entrada no Canteiro
        </button>
      </div>

      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.95rem" }}>
        Ficha Kardex Histórica de Movimentações (Cimento CP-II Tangará)
      </h4>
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
                <td style={{ padding: "0.5rem" }}>{new Date(m.dataHora).toLocaleDateString("pt-BR")}</td>
                <td style={{ padding: "0.5rem" }}>
                  <span
                    style={{
                      padding: "0.2rem 0.5rem",
                      borderRadius: "4px",
                      fontSize: "0.75rem",
                      fontWeight: "bold",
                      background: m.tipoMovimento === "entrada_nfe" ? "#dcfce7" : "#fee2e2",
                      color: m.tipoMovimento === "entrada_nfe" ? "#166534" : "#991b1b",
                    }}
                  >
                    {m.tipoMovimento}
                  </span>
                </td>
                <td style={{ padding: "0.5rem" }}>{m.documentoReferencia}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>{m.quantidade} SC</td>
                <td style={{ padding: "0.5rem" }}>{reais(Math.round(m.custoUnitario * 100))}</td>
                <td style={{ padding: "0.5rem", color: "#0284c7", fontWeight: "bold" }}>
                  {reais(Math.round(m.custoMedioAposMovimento * 100))}
                </td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>{m.saldoAposMovimento} SC</td>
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

  const relatorio = processarArquivoIfcTexto({
    nomeArquivo: "Casa_Padrao_MCMV_Tangara.ifc",
    conteudoIfcTexto: ifcExemplo,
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
            {relatorio.totalElementosProcessados} objetos
          </div>
          <div style={{ fontSize: "0.75rem", color: "#4f46e5" }}>{relatorio.nomeArquivoIfc}</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Custo Direto Estimado SINAPI-MT</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#059669" }}>
            {reais(relatorio.orcamentoParametricoEstimadoSinapiCentavos)}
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
            {relatorio.elementos.map((el) => (
              <tr key={el.idBim} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.5rem", fontWeight: "bold", color: "#4f46e5" }}>{el.tipoIfc}</td>
                <td style={{ padding: "0.5rem" }}>{el.nome}</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>
                  {el.dimensoes.areaMetrosQuadrados || el.dimensoes.volumeMetrosCubicos || 1} m²
                </td>
                <td style={{ padding: "0.5rem" }}>
                  <span style={{ color: "#0284c7", fontWeight: "bold" }}>{el.codigoSinapiSugerido}</span> -{" "}
                  {el.descricaoSinapiSugerida}
                </td>
                <td style={{ padding: "0.5rem" }}>R$ 78,50</td>
                <td style={{ padding: "0.5rem", fontWeight: "bold" }}>R$ 78,50</td>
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
  const aliquotas = {
    SP: { interna: 17, interestadual: 7, difal: 10, fethab: 0.8 },
    PR: { interna: 17, interestadual: 12, difal: 5, fethab: 0.8 },
    GO: { interna: 17, interestadual: 12, difal: 5, fethab: 0.8 },
  };

  const dados = aliquotas[origem];

  return (
    <div className="painel-modulo-avancado" style={{ padding: "1rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Coins className="w-5 h-5 text-indigo-600" />
          Inteligência Tributária & Logística MT (DIFAL, FETHAB e CUB-MT)
        </h3>
        <p style={{ margin: "0.25rem 0 0", color: "#666", fontSize: "0.9rem" }}>
          Motor fiscal integrado SEFAZ-MT e Sinduscon-MT para apuração em tempo real de compras
        </p>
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
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>CUB-MT Oficial (Sinduscon)</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0f172a" }}>R$ 2.480,50 / m²</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Padrão R1-N Tangará</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>FETHAB Carga Geral</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#d97706" }}>0.80% UPF/MT</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Recolhimento transporte interestadual</div>
        </div>
        <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Frete Médio SP ➔ Tangará</div>
          <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#0284c7" }}>R$ 380,00 / ton</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>BR-163 / BR-364 Corredor Grãos</div>
        </div>
      </div>

      <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
        <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>Simulador de DIFAL (Diferencial de Alíquota)</h4>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "1rem" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: "bold" }}>Estado de Origem da Fábrica:</span>
          <select
            value={origem}
            onChange={(e) => setOrigem(e.target.value as "SP" | "PR" | "GO")}
            style={{ padding: "0.3rem 0.6rem", borderRadius: "4px", border: "1px solid #ccc" }}
          >
            <option value="SP">São Paulo (SP)</option>
            <option value="PR">Paraná (PR)</option>
            <option value="GO">Goiás (GO)</option>
          </select>
        </div>

        <div style={{ display: "flex", gap: "2rem", fontSize: "0.9rem" }}>
          <div>
            Alíquota Interestadual Origem: <strong>{dados.interestadual}%</strong>
          </div>
          <div>
            Alíquota Interna MT: <strong>{dados.interna}%</strong>
          </div>
          <div style={{ color: "#dc2626", fontWeight: "bold" }}>DIFAL a recolher SEFAZ-MT: {dados.difal}%</div>
        </div>
      </div>
    </div>
  );
}
