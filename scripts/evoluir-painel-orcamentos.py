import re

caminho = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/src/plataforma/PainelPropostasOrcamentosErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    codigo = f.read()

# 1. Atualizar imports para incluir as funções e tipos de composicoesEngenhariaGuimaraes
novo_import_comp = """import {
  COMPOSICOES_GUIMARAES,
  type ComposicaoEngenharia,
  buscarComposicoesGuimaraes,
  obterComposicoesPorEtapa,
  projetarCurvaS,
} from "./composicoesEngenhariaGuimaraes";
"""

if "composicoesEngenhariaGuimaraes" not in codigo:
    codigo = codigo.replace('import { reais } from "../lib/formato";', f'import {{ reais }} from "../lib/formato";\n{novo_import_comp}')

# 2. Atualizar estado abaCriacao para permitir "curva_s" e novos estados de seleção de composição
antigo_estado_aba = 'const [abaCriacao, setAbaCriacao] = useState<"analitico" | "parametrico">("analitico");'
novo_estado_aba = """const [abaCriacao, setAbaCriacao] = useState<"analitico" | "parametrico" | "curva_s">("analitico");
  const [tipoSeletor, setTipoSeletor] = useState<"materiais" | "composicoes">("composicoes");
  const [buscaComposicao, setBuscaComposicao] = useState("");
  const [etapaComposicaoFiltro, setEtapaComposicaoFiltro] = useState("");
  const [cpuExpandidaId, setCpuExpandidaId] = useState<string | null>(null);
  const [abaDetalheProposta, setAbaDetalheProposta] = useState<"timbrado" | "curva_s" | "bdi" | "curva_abc">("timbrado");"""

if antigo_estado_aba in codigo:
    codigo = codigo.replace(antigo_estado_aba, novo_estado_aba)

# 3. Adicionar composições filtradas e handleSelecionarComposicao
trecho_handler = """  const handleSelecionarComposicaoCatalogo = (comp: ComposicaoEngenharia, quantidade = 1) => {
    const mapaEtapas: Record<string, { id: string; nome: string }> = {
      preliminares: { id: "01", nome: "01. Serviços Preliminares e Licenciamentos" },
      fundacoes: { id: "02", nome: "02. Movimento de Terra e Fundações" },
      estrutura: { id: "03", nome: "03. Estrutura (Concreto Armado e Aço)" },
      alvenaria: { id: "04", nome: "04. Alvenarias, Fechamentos e Divisórias" },
      cobertura: { id: "05", nome: "05. Cobertura, Telhado e Impermeabilização" },
      instalacoes: { id: "06", nome: "06. Instalações Hidrossanitárias e Gás" },
      revestimentos: { id: "08", nome: "08. Revestimentos Cerâmicos, Porcelanatos e Pisos" },
      pintura: { id: "09", nome: "09. Pinturas, Vernizes e Tratamentos" },
      esquadrias: { id: "10", nome: "10. Esquadrias, Portas, Janelas e Vidros" },
      loucas: { id: "08", nome: "08. Revestimentos Cerâmicos, Porcelanatos e Pisos" },
      limpeza: { id: "11", nome: "11. Limpeza de Obra e Desmobilização" },
    };

    const etapa = mapaEtapas[comp.etapaId] || { id: "04", nome: "04. Alvenarias, Fechamentos e Divisórias" };

    const novo: ItemProposta = {
      id: `cpu-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      etapaId: etapa.id,
      etapaNome: etapa.nome,
      descricao: `${comp.titulo} (${comp.normaAbnt})`,
      tipo: "servico",
      codigoSinapi: comp.codigo,
      ncm: "00000000",
      quantidade,
      unidade: comp.unidade,
      valorUnitario: comp.custoDireto,
      valorDesconto: 0,
      subtotal: comp.custoDireto * quantidade,
    };
    setFormItens([...formItens, novo]);
    setModalSeletorMaterial(false);
    exibirToast?.(`Composição ${comp.codigo} inserida no orçamento com sucesso!`);
  };

  const composicoesFiltradas = useMemo(() => {
    return COMPOSICOES_GUIMARAES.filter((c) => {
      if (etapaComposicaoFiltro && c.etapaId !== etapaComposicaoFiltro) return false;
      if (buscaComposicao) {
        const termo = buscaComposicao.toLowerCase();
        return (
          c.titulo.toLowerCase().includes(termo) ||
          c.codigo.toLowerCase().includes(termo) ||
          c.sinapiReferencia.toLowerCase().includes(termo) ||
          c.etapaNome.toLowerCase().includes(termo)
        );
      }
      return true;
    });
  }, [buscaComposicao, etapaComposicaoFiltro]);

  const dadosCurvaSForm = useMemo(() => {
    return projetarCurvaS(calculoOrcamentoForm.totalComBdi, 10);
  }, [calculoOrcamentoForm.totalComBdi]);

  const dadosCurvaSDetalhe = useMemo(() => {
    if (!propostaDetalhe) return [];
    return projetarCurvaS(propostaDetalhe.totalGeral, 10);
  }, [propostaDetalhe]);
"""

if "handleSelecionarComposicaoCatalogo" not in codigo:
    codigo = codigo.replace("  const handleSelecionarMaterialCatalogo = (material: any) => {", f"{trecho_handler}\n  const handleSelecionarMaterialCatalogo = (material: any) => {{")

# 4. Adicionar botão da aba Curva S no modal de criação
tabs_criacao_antigo = """                  <button
                    type="button"
                    onClick={() => setAbaCriacao("parametrico")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: abaCriacao === "parametrico" ? "#ffffff" : "transparent",
                      color: abaCriacao === "parametrico" ? "#E0531A" : "#64748b",
                      boxShadow: abaCriacao === "parametrico" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    }}
                  >
                    Estimativa Rápida CUB-MT
                  </button>"""

tabs_criacao_novo = """                  <button
                    type="button"
                    onClick={() => setAbaCriacao("parametrico")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: abaCriacao === "parametrico" ? "#ffffff" : "transparent",
                      color: abaCriacao === "parametrico" ? "#E0531A" : "#64748b",
                      boxShadow: abaCriacao === "parametrico" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    }}
                  >
                    Estimativa Rápida CUB-MT
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbaCriacao("curva_s")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: abaCriacao === "curva_s" ? "#ffffff" : "transparent",
                      color: abaCriacao === "curva_s" ? "#E0531A" : "#64748b",
                      boxShadow: abaCriacao === "curva_s" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    }}
                  >
                    Cronograma & Curva S (EVM)
                  </button>"""

if tabs_criacao_antigo in codigo:
    codigo = codigo.replace(tabs_criacao_antigo, tabs_criacao_novo)

# 5. Adicionar renderização da aba Curva S no modal de criação
render_curva_s_criacao = """            {/* ABA 3: CRONOGRAMA FÍSICO-FINANCEIRO & CURVA S */}
            {abaCriacao === "curva_s" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0B192C" }}>
                        Curva S de Desembolso Previsto & Avanço Físico (10 Meses)
                      </h4>
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        Planejamento sigmoidal de fluxo financeiro baseado no valor orçado de {reais(calculoOrcamentoForm.totalComBdi)}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 16 }}>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ fontSize: 11, color: "#64748b" }}>Desembolso Médio/Mês:</span>
                        <div style={{ fontSize: 15, fontWeight: 900, color: "#0B192C" }}>
                          {reais(calculoOrcamentoForm.totalComBdi / 10)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ fontSize: 11, color: "#64748b" }}>Mês de Pico (Mês 05):</span>
                        <div style={{ fontSize: 15, fontWeight: 900, color: "#E0531A" }}>
                          {reais((calculoOrcamentoForm.totalComBdi * 0.18))} (18%)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* GRÁFICO SVG DINÂMICO DA CURVA S */}
                  <div style={{ background: "#ffffff", borderRadius: 8, padding: "16px 20px", border: "1px solid #e2e8f0", marginBottom: 16 }}>
                    <svg viewBox="0 0 700 200" style={{ width: "100%", height: 180, overflow: "visible" }}>
                      <defs>
                        <linearGradient id="gradCurvaS" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#E0531A" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#E0531A" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Linhas de Grade Horizontal (25%, 50%, 75%, 100%) */}
                      {[0.25, 0.5, 0.75, 1.0].map((val) => (
                        <g key={val}>
                          <line x1="40" y1={170 - val * 140} x2="680" y2={170 - val * 140} stroke="#f1f5f9" strokeWidth="1" />
                          <text x="10" y={174 - val * 140} fontSize="10" fill="#94a3b8" fontWeight="600">{val * 100}%</text>
                        </g>
                      ))}

                      {/* Barras Verticais de Desembolso Mensal */}
                      {dadosCurvaSForm.map((p, idx) => {
                        const x = 60 + idx * 62;
                        const barHeight = (p.percentualPrevistoMes / 20) * 120;
                        const y = 170 - barHeight;
                        return (
                          <g key={p.mes}>
                            <rect x={x - 14} y={y} width="28" height={barHeight} fill="#0B192C" rx="4" opacity="0.85" />
                            <text x={x} y="188" fontSize="11" fill="#64748b" textAnchor="middle" fontWeight="700">M{p.mes}</text>
                            <text x={x} y={y - 4} fontSize="9" fill="#0B192C" textAnchor="middle" fontWeight="800">{p.percentualPrevistoMes}%</text>
                          </g>
                        );
                      })}

                      {/* Linha da Curva S Acumulada */}
                      <path
                        d={dadosCurvaSForm.reduce((acc, p, idx) => {
                          const x = 60 + idx * 62;
                          const y = 170 - (p.percentualPrevistoAcumulado / 100) * 140;
                          return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
                        }, "")}
                        fill="none"
                        stroke="#E0531A"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />

                      {/* Pontos Marcadores na Curva */}
                      {dadosCurvaSForm.map((p, idx) => {
                        const x = 60 + idx * 62;
                        const y = 170 - (p.percentualPrevistoAcumulado / 100) * 140;
                        return (
                          <circle key={`pt-${p.mes}`} cx={x} cy={y} r="4.5" fill="#ffffff" stroke="#E0531A" strokeWidth="2.5" />
                        );
                      })}
                    </svg>

                    <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 12, fontSize: 11 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 12, height: 12, background: "#0B192C", borderRadius: 2 }} />
                        <span style={{ color: "#475569", fontWeight: 600 }}>Desembolso Mensal no Período (%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 16, height: 3, background: "#E0531A", borderRadius: 2 }} />
                        <span style={{ color: "#475569", fontWeight: 700 }}>Avanço Físico-Financeiro Acumulado (Curva S)</span>
                      </div>
                    </div>
                  </div>

                  {/* TABELA DE DESEMBOLSO MÊS A MÊS */}
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "#0B192C", color: "#ffffff", textAlign: "left" }}>
                        <th style={{ padding: "8px 12px" }}>Mês</th>
                        <th style={{ padding: "8px 12px" }}>Fases em Andamento</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>% Mês</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>% Acumulado</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>Desembolso do Mês</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>Total Acumulado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dadosCurvaSForm.map((item, idx) => {
                        const etapasTxt =
                          idx === 0
                            ? "Preliminares, Canteiro & Sondagem"
                            : idx === 1
                              ? "Fundações & Baldrames"
                              : idx < 4
                                ? "Estrutura Concreto & Alvenarias"
                                : idx < 6
                                  ? "Cobertura, Laje & Instalações"
                                  : idx < 8
                                    ? "Revestimentos, Pisos & Esquadrias"
                                    : "Pintura, Louças, Limpeza & Chaves";
                        return (
                          <tr key={item.mes} style={{ borderBottom: "1px solid #e2e8f0", background: idx % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                            <td style={{ padding: "8px 12px", fontWeight: 800, color: "#0B192C" }}>{item.rotuloMes}</td>
                            <td style={{ padding: "8px 12px", color: "#475569" }}>{etapasTxt}</td>
                            <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#0B192C" }}>{item.percentualPrevistoMes}%</td>
                            <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: "#E0531A" }}>{item.percentualPrevistoAcumulado}%</td>
                            <td style={{ padding: "8px 12px", textAlign: "right", color: "#1e293b" }}>{reais(item.valorPrevistoMesCentavos / 100)}</td>
                            <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: "#0B192C" }}>{reais(item.valorPrevistoAcumuladoCentavos / 100)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setAbaCriacao("analitico")}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 8,
                      border: "none",
                      background: "#E0531A",
                      color: "#ffffff",
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Voltar ao Orçamento Analítico
                  </button>
                </div>
              </div>
            )}
"""

if "{/* ABA 2: FORMULÁRIO ANALÍTICO DETALHADO */}" in codigo:
    codigo = codigo.replace("{/* ABA 2: FORMULÁRIO ANALÍTICO DETALHADO */}", f"{render_curva_s_criacao}\n            {{/* ABA 2: FORMULÁRIO ANALÍTICO DETALHADO */}}")

with open(caminho, "w", encoding="utf-8") as f:
    f.write(codigo)

print("PainelPropostasOrcamentosErpKytto.tsx atualizado com sucesso (Parte 1)!")
